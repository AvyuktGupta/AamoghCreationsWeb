import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../../Compnent/Navbar/Navbar';
import './AddProductPage.css';

const initialForm = {
  name: '',
  description: '',
  price: '',
  old_price: '',
  category: '',
  best_seller: false,
};

function AddProductPage() {
  const [form, setForm] = useState(initialForm);
  // Track two types: server images (image URLs) and local images (File objects)
  const [serverImages, setServerImages] = useState([]);
  const [images, setImages] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [filter, setFilter] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('http://localhost:5000/api/products');
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Failed to load products');
      } else {
        setProducts(data.products || []);
      }
    } catch (err) {
      setError('Server error while loading products.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
  };

  // Images input handler (add to new local images)
  const handleImageChange = (e) => {
    setImages(Array.from(e.target.files));
  };

  // On reset/resetForm
  const resetForm = () => {
    setForm(initialForm);
    setImages([]);
    setServerImages([]);
    setEditingId(null);
  };

  // On submit, send only new images
  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');

    if (!form.name || !form.price || !form.category) {
      setError('Name, price, and category are required.');
      return;
    }

    const formData = new FormData();
    formData.append('name', form.name);
    formData.append('description', form.description);
    formData.append('price', form.price);
    formData.append('old_price', form.old_price || '');
    formData.append('category', form.category);
    formData.append('best_seller', form.best_seller);
    images.forEach((img) => formData.append('images', img)); // only new images

    const method = editingId ? 'PUT' : 'POST';
    const url = editingId
      ? `http://localhost:5000/api/products/${editingId}`
      : 'http://localhost:5000/api/products';

    setSaving(true);
    try {
      const response = await fetch(url, {
        method,
        body: formData,
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Failed to save product');
      } else {
        setMessage(editingId ? 'Product updated successfully!' : 'Product added successfully!');
        await fetchProducts();
        resetForm();
      }
    } catch (err) {
      setError('Server error while saving product.');
    } finally {
      setSaving(false);
    }
  };

  // Editing logic
  const startEdit = async (product) => {
    setEditingId(product.id);
    setForm({
      name: product.name || '',
      description: product.description || '',
      price: product.price || '',
      old_price: product.old_price || '',
      category: product.category || '',
      best_seller: product.best_seller || false,
    });
    setImages([]); // local new files
    
    // First, get images from the product object passed in (immediate fallback)
    let initialImages = [];
    if (product.images && Array.isArray(product.images) && product.images.length > 0) {
      initialImages = [...product.images];
    }
    if (product.image_url && !initialImages.includes(product.image_url)) {
      initialImages = [product.image_url, ...initialImages];
    }
    
    // Fetch the product individually to ensure we have all images
    try {
      const response = await fetch(`http://localhost:5000/api/products/${product.id}`);
      const data = await response.json();
      if (response.ok && data.product) {
        let productImages = data.product.images && Array.isArray(data.product.images) 
          ? data.product.images 
          : [];
        
        // Also include image_url if it exists and is not already in the images array
        if (data.product.image_url && data.product.image_url.trim() !== '' && !productImages.includes(data.product.image_url)) {
          productImages = [data.product.image_url, ...productImages];
        }
        
        // If we still have no images, use the initial images from the product list
        if (productImages.length === 0 && initialImages.length > 0) {
          productImages = initialImages;
        }
        
        setServerImages(productImages);
      } else {
        // Use initial images from product list
        setServerImages(initialImages);
      }
    } catch (err) {
      // Use initial images from product list
      setServerImages(initialImages);
    }
    
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (productId) => {
    const confirmDelete = window.confirm('Delete this product?');
    if (!confirmDelete) return;

    setError('');
    setMessage('');
    try {
      const response = await fetch(`http://localhost:5000/api/products/${productId}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Failed to delete product');
      } else {
        setMessage('Product deleted.');
        setProducts((prev) => prev.filter((p) => p.id !== productId));
        if (editingId === productId) {
          resetForm();
        }
      }
    } catch (err) {
      setError('Server error while deleting product.');
    }
  };

  const toggleBestSeller = async (product) => {
    const desiredValue = !product.best_seller;
    setError('');
    setMessage('');
    try {
      const response = await fetch(
        `http://localhost:5000/api/products/${product.id}/best-seller`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ best_seller: desiredValue }),
        }
      );
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Failed to update best seller status.');
      } else {
        setProducts((prev) =>
          prev.map((p) =>
            p.id === product.id ? { ...p, best_seller: data.best_seller } : p
          )
        );
        setMessage('Best seller status updated.');
      }
    } catch (err) {
      setError('Server error while updating best seller flag.');
    }
  };

  const handleDeleteImage = async (imageUrl) => {
    if (!editingId) return;
    
    const confirmDelete = window.confirm('Delete this image?');
    if (!confirmDelete) return;

    setError('');
    setMessage('');
    try {
      // URL encode the imageUrl to handle special characters like /
      const encodedImageUrl = encodeURIComponent(imageUrl);
      const response = await fetch(
        `http://localhost:5000/api/products/${editingId}/images?imageUrl=${encodedImageUrl}`,
        {
          method: 'DELETE',
        }
      );
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Failed to delete image');
      } else {
        // Remove the image from the serverImages state
        setServerImages((prev) => prev.filter((url) => url !== imageUrl));
        setMessage('Image deleted successfully');
        // Refresh the products list to reflect the change
        await fetchProducts();
      }
      } catch (err) {
        setError('Server error while deleting image.');
      }
  };

  const filteredProducts = products.filter((p) => {
    if (!filter.trim()) return true;
    const term = filter.toLowerCase();
    return (
      (p.name && p.name.toLowerCase().includes(term)) ||
      (p.category && p.category.toLowerCase().includes(term))
    );
  });

  // Row navigation handler
  const handleProductClick = (productId, e) => {
    // Prevent navigating if Edit or Delete button was clicked
    if (
      e.target.closest('.actions') ||
      e.target.closest('input')
    ) return;
    navigate(`/product/${productId}`);
  };

  return (
    <>
      <Navbar />
      <div className="admin-page">
      <div className="admin-heading">
        <div>
          <p className="eyebrow">Admin only</p>
          <h2>{editingId ? 'Edit product' : 'Add new product'}</h2>
          <p className="subtitle">Create, update or delete products in one place.</p>
        </div>
        {editingId && (
          <button className="ghost-btn" onClick={resetForm}>
            Cancel edit
          </button>
        )}
      </div>

      <div className="admin-grid">
        <div className="card">
          <form className="add-product-form" onSubmit={handleSubmit} encType="multipart/form-data">
            <div className="form-row">
              <label>Name *</label>
              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="E.g. Floral Bedsheet"
                required
              />
            </div>
            <div className="form-row">
              <label>Description</label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                rows="3"
                placeholder="Short description for the product card"
              />
            </div>
            <div className="form-two-cols">
              <div className="form-row">
                <label>New Price (₹) *</label>
                <input
                  type="number"
                  name="price"
                  value={form.price}
                  onChange={handleChange}
                  min="0"
                  step="0.01"
                  required
                />
              </div>
              <div className="form-row">
                <label>Old Price (₹)</label>
                <input
                  type="number"
                  name="old_price"
                  value={form.old_price}
                  onChange={handleChange}
                  min="0"
                  step="0.01"
                  placeholder="Optional - for discount display"
                />
                <p className="helper-text">Leave empty if no discount</p>
              </div>
            </div>
            <div className="form-row">
              <label>Category *</label>
              <input
                type="text"
                name="category"
                value={form.category}
                onChange={handleChange}
                placeholder="Saree / Bedsheet"
                required
              />
            </div>
            <div className="form-row">
              <label>Images</label>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                multiple
              />
              {images.length > 0 && (
                <div style={{ display: 'flex', gap: '8px', margin: '8px 0', flexWrap: 'wrap' }}>
                  {images.map((img, idx) => (
                    <img
                      key={"new-" + idx}
                      src={URL.createObjectURL(img)}
                      alt={`New Preview ${idx}`}
                      style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '5px' }}
                    />
                  ))}
                </div>
              )}
              {editingId && (
                <p className="helper-text">Leave empty to keep the current images.</p>
              )}
            </div>
            {editingId && (
              <div className="form-row">
                <label>Current Product Images</label>
                {serverImages.length > 0 ? (
                  <div className="product-images-display">
                    {serverImages.map((imgUrl, idx) => (
                      <div key={`existing-img-${idx}`} className="product-image-item">
                        <div className="product-image-wrapper">
                          <img
                            src={`http://localhost:5000${imgUrl}`}
                            alt={`Product image ${idx + 1}`}
                            className="product-image-preview"
                            onError={(e) => {
                              e.target.style.display = 'none';
                            }}
                          />
                          <button
                            type="button"
                            className="delete-image-btn"
                            onClick={() => handleDeleteImage(imgUrl)}
                            aria-label="Delete image"
                          >
                            ×
                          </button>
                        </div>
                        <span className="image-index">Image {idx + 1}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="helper-text" style={{ marginTop: '8px' }}>
                    No images found for this product.
                  </p>
                )}
              </div>
            )}
            <div className="form-row best-seller-row">
              <label htmlFor="best_seller">Best Seller</label>
              <label className="toggle">
                <input
                  id="best_seller"
                  type="checkbox"
                  name="best_seller"
                  checked={form.best_seller}
                  onChange={handleChange}
                />
                <span className="toggle-slider" />
              </label>
            </div>
            <button type="submit" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Update product' : 'Add product'}
            </button>
          </form>
          {error && <div className="add-product-error">{error}</div>}
          {message && <div className="add-product-success">{message}</div>}
        </div>

        <div className="card">
          <div className="list-header">
            <div>
              <h3>Current products</h3>
              <p className="subtitle">Search and manage your catalogue.</p>
            </div>
            <input
              className="filter-input"
              type="text"
              placeholder="Search by name or category"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </div>

          {loading ? (
            <p>Loading products...</p>
          ) : filteredProducts.length === 0 ? (
            <p>No products found.</p>
          ) : (
            <div className="product-table">
              <div className="product-table-head">
                <span>Item</span>
                <span>Category</span>
                <span>Price</span>
                    <span>Best seller</span>
                <span>Actions</span>
              </div>
              {filteredProducts.map((product) => (
                <div
                  className="product-row"
                  key={product.id}
                >
                  <div className="product-main">
                    <img
                      src={
                        (product.images && product.images.length > 0)
                          ? `http://localhost:5000${product.images[0]}`
                          : product.image_url
                          ? `http://localhost:5000${product.image_url}`
                          : 'https://via.placeholder.com/64?text=No+Image'
                      }
                      alt={product.name}
                      style={{ cursor: 'pointer' }}
                      onClick={(e) => handleProductClick(product.id, e)}
                    />
                    <div>
                      <p
                        className="product-name"
                        style={{ cursor: 'pointer', margin: 0 }}
                        onClick={(e) => handleProductClick(product.id, e)}
                      >
                        {product.name}
                      </p>
                      <p className="product-description">{product.description}</p>
                    </div>
                  </div>
                  <span className="product-pill">{product.category || 'Uncategorised'}</span>
                  <span className="product-price">₹{product.price}</span>
                  <div className="best-seller-toggle">
                    <label className="toggle">
                      <input
                        type="checkbox"
                        checked={!!product.best_seller}
                        onChange={() => toggleBestSeller(product)}
                      />
                      <span className="toggle-slider" />
                    </label>
                    <span className="toggle-label">{product.best_seller ? 'On' : 'Off'}</span>
                  </div>
                  <div className="actions">
                    <button className="ghost-btn" onClick={() => startEdit(product)}>
                      Edit
                    </button>
                    <button className="danger-btn" onClick={() => handleDelete(product.id)}>
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      </div>
    </>
  );
}

export default AddProductPage;