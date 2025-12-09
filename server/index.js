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
      image_url TEXT,
      category TEXT,
      best_seller BOOLEAN DEFAULT false
    )
  `);

  await pool.query(
    `ALTER TABLE products ADD COLUMN IF NOT EXISTS best_seller BOOLEAN DEFAULT false`
  );

  await pool.query(`UPDATE products SET best_seller = false WHERE best_seller IS NULL`);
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

const bcrypt = require('bcrypt');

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

// Add product endpoint with image upload
app.post('/api/products', upload.single('image'), async (req, res) => {
  const { name, description, price, category, best_seller } = req.body;
  const image_url = req.file ? `/uploads/${req.file.filename}` : '';
  const isBestSeller = parseBoolean(best_seller, false);
  try {
    await pool.query(
      'INSERT INTO products (name, description, price, image_url, category, best_seller) VALUES ($1, $2, $3, $4, $5, $6)',
      [name, description, price, image_url, category, isBestSeller]
    );
    res.status(201).json({ message: 'Product added successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/products', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM products ORDER BY id DESC');
    res.json({ products: result.rows });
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

app.get('/api/products/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query('SELECT * FROM products WHERE id = $1', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json({ product: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update an existing product (optionally replacing image)
app.put('/api/products/:id', upload.single('image'), async (req, res) => {
  const { id } = req.params;
  const { name, description, price, category, best_seller } = req.body;

  try {
    const existing = await pool.query('SELECT * FROM products WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const current = existing.rows[0];
    const image_url = req.file ? `/uploads/${req.file.filename}` : current.image_url;
    const isBestSeller = parseBoolean(best_seller, current.best_seller);

    await pool.query(
      'UPDATE products SET name = $1, description = $2, price = $3, category = $4, image_url = $5, best_seller = $6 WHERE id = $7',
      [name, description, price, category, image_url, isBestSeller, id]
    );

    res.json({ message: 'Product updated successfully' });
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