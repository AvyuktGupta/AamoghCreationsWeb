// server/index.js
const express = require('express');
const cors = require('cors');
require('dotenv').config();
const pool = require('./db');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure database schema is ready (safe to run multiple times)
const ensureSchema = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS products (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      price NUMERIC(10,2) NOT NULL DEFAULT 0,
      old_price NUMERIC(10,2),
      image_url TEXT,
      category TEXT,
      best_seller BOOLEAN DEFAULT false
    )
  `);
  
  // Add old_price column if it doesn't exist (for existing databases)
  await pool.query(`
    DO $$ 
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'products' AND column_name = 'old_price'
      ) THEN
        ALTER TABLE products ADD COLUMN old_price NUMERIC(10,2);
      END IF;
    END $$;
  `);

  // Create product_images table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS product_images (
      id SERIAL PRIMARY KEY,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      image_url TEXT NOT NULL
    )
  `);
};

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

app.get('/', (req, res) => {
  res.send('API is running!');
});

// Example route to test DB connection
app.get('/api/test-db', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/signup', async (req, res) => {
  const { name, email, password } = req.body;
  try {
    // Check if user already exists
    const userExists = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (userExists.rows.length > 0) {
      return res.status(400).json({ error: 'User already exists' });
    }
    // Insert new user
    await pool.query(
      'INSERT INTO users (name, email, password) VALUES ($1, $2, $3)',
      [name, email, password]
    );
    res.status(201).json({ message: 'User registered successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Start server only after schema is ensured
(async () => {
  try {
    await ensureSchema();
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server', err);
    process.exit(1);
  }
})();

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (user.rows.length === 0) {
      return res.status(400).json({ error: 'User not found' });
    }
    if (user.rows[0].password !== password) {
      return res.status(400).json({ error: 'Incorrect password' });
    }
    // For now, just return success (later you can add JWT/session)
    res.json({ message: 'Login successful', user: { id: user.rows[0].id, name: user.rows[0].name, email: user.rows[0].email } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Set up storage for uploaded files
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + path.extname(file.originalname)); // unique filename
  }
});
const upload = multer({ storage: storage });

// Helper to coerce truthy/falsey values coming from multipart bodies
const parseBoolean = (value, fallback = false) => {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'boolean') return value;
  const normalized = String(value).toLowerCase();
  return normalized === 'true' || normalized === '1' || normalized === 'yes' || normalized === 'on';
};

// Serve the uploads folder statically
app.use('/uploads', express.static('uploads'));

// Add product endpoint with multiple image uploads
app.post('/api/products', upload.array('images', 10), async (req, res) => {
  const { name, description, price, old_price, category, best_seller } = req.body;
  const isBestSeller = parseBoolean(best_seller, false);
  const oldPrice = old_price && old_price.trim() !== '' ? old_price : null;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const insertResult = await client.query(
      'INSERT INTO products (name, description, price, old_price, category, best_seller) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id',
      [name, description, price, oldPrice, category, isBestSeller]
    );
    const productId = insertResult.rows[0].id;
    if (req.files && req.files.length) {
      for (const file of req.files) {
        await client.query(
          'INSERT INTO product_images (product_id, image_url) VALUES ($1, $2)',
          [productId, `/uploads/${file.filename}`]
        );
      }
    }
    await client.query('COMMIT');
    res.status(201).json({ message: 'Product added successfully' });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

// Edit product endpoint (add new images optional)
app.put('/api/products/:id', upload.array('images', 10), async (req, res) => {
  const { id } = req.params;
  const { name, description, price, old_price, category, best_seller } = req.body;
  const isBestSeller = parseBoolean(best_seller, false);
  const oldPrice = old_price && old_price.trim() !== '' ? old_price : null;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      'UPDATE products SET name = $1, description = $2, price = $3, old_price = $4, category = $5, best_seller = $6 WHERE id = $7',
      [name, description, price, oldPrice, category, isBestSeller, id]
    );
    if (req.files && req.files.length) {
      for (const file of req.files) {
        await client.query(
          'INSERT INTO product_images (product_id, image_url) VALUES ($1, $2)',
          [id, `/uploads/${file.filename}`]
        );
      }
    }
    await client.query('COMMIT');
    res.json({ message: 'Product updated successfully' });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

// Get all products, include all images in images array
app.get('/api/products', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM products ORDER BY id DESC');
    const products = result.rows;
    for (let product of products) {
      const imgs = await pool.query('SELECT image_url FROM product_images WHERE product_id = $1 ORDER BY id ASC', [product.id]);
      product.images = imgs.rows.map(row => row.image_url);
      // Ensure images is always an array, even if empty
      if (!Array.isArray(product.images)) {
        product.images = [];
      }
    }
    res.json({ products });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get a single product by id, include all images in images array
app.get('/api/products/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const prodRes = await pool.query('SELECT * FROM products WHERE id = $1', [id]);
    if (prodRes.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    const product = prodRes.rows[0];
    const imgs = await pool.query('SELECT image_url FROM product_images WHERE product_id = $1 ORDER BY id ASC', [id]);
    product.images = imgs.rows.map(row => row.image_url);
    // Ensure images is always an array, even if empty
    if (!Array.isArray(product.images)) {
      product.images = [];
    }
    res.json({ product });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/users/:id', async (req, res) => {
  const { id } = req.params;
  const { name, email } = req.body;
  try {
    await pool.query(
      'UPDATE users SET name = $1, email = $2 WHERE id = $3',
      [name, email, id]
    );
    res.json({ message: 'Profile updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update only the best_seller flag (JSON body)
app.patch('/api/products/:id/best-seller', async (req, res) => {
  const { id } = req.params;
  const { best_seller } = req.body;

  try {
    const existing = await pool.query('SELECT * FROM products WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const isBestSeller = parseBoolean(best_seller, existing.rows[0].best_seller);
    await pool.query('UPDATE products SET best_seller = $1 WHERE id = $2', [isBestSeller, id]);
    res.json({ message: 'Best seller flag updated', best_seller: isBestSeller });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete a product image
app.delete('/api/products/:productId/images', async (req, res) => {
  const { productId } = req.params;
  let { imageUrl } = req.query;
  
  if (!imageUrl) {
    return res.status(400).json({ error: 'imageUrl query parameter is required' });
  }

  // Decode the imageUrl in case it was URL encoded
  try {
    imageUrl = decodeURIComponent(imageUrl);
  } catch (decodeErr) {
    // If decoding fails, use the original value
    console.log('Warning: Could not decode imageUrl, using original:', decodeErr.message);
  }

  try {
    // Verify product exists
    const productCheck = await pool.query('SELECT * FROM products WHERE id = $1', [productId]);
    if (productCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Verify image exists for this product
    const imageCheck = await pool.query(
      'SELECT * FROM product_images WHERE product_id = $1 AND image_url = $2',
      [productId, imageUrl]
    );
    if (imageCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Image not found for this product' });
    }

    // Delete from database
    await pool.query(
      'DELETE FROM product_images WHERE product_id = $1 AND image_url = $2',
      [productId, imageUrl]
    );

    // Attempt to remove image file from filesystem
    if (imageUrl) {
      try {
        // Remove leading slash and construct path relative to project root (one level up from server/)
        const relativePath = imageUrl.replace(/^\//, '');
        // Try multiple possible paths
        const possiblePaths = [
          path.join(__dirname, '..', relativePath), // If server is in server/ folder
          path.join(process.cwd(), relativePath),   // If server runs from project root
          path.resolve(relativePath)                // Absolute path if relativePath is already absolute
        ];
        
        let fileDeleted = false;
        for (const filePath of possiblePaths) {
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath); // Use sync version to ensure it completes
            console.log('Successfully deleted file at:', filePath);
            fileDeleted = true;
            break;
          }
        }
        
        if (!fileDeleted) {
          console.log('File not found at any of these paths:', possiblePaths);
          console.log('Image URL was:', imageUrl);
        }
      } catch (fileErr) {
        // Log but don't fail the request if file deletion fails
        console.error('Error deleting file (non-critical):', fileErr.message);
      }
    }

    res.json({ message: 'Image deleted successfully' });
  } catch (err) {
    console.error('Error deleting image:', err);
    console.error('Stack trace:', err.stack);
    res.status(500).json({ error: err.message || 'Server error while deleting image' });
  }
});

// Delete a product
app.delete('/api/products/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const existing = await pool.query('SELECT * FROM products WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Attempt to remove image file if it exists
    const imagePath = existing.rows[0].image_url;
    if (imagePath) {
      const absolutePath = path.join(__dirname, imagePath.replace(/^\//, ''));
      fs.unlink(absolutePath, () => {
        // ignore unlink errors to avoid blocking response
      });
    }

    await pool.query('DELETE FROM products WHERE id = $1', [id]);
    res.json({ message: 'Product deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});