import React, { useEffect, useState } from 'react';
import Navbar from '../../Compnent/Navbar/Navbar';
import './AddProductPage.css';

const initialForm = {
  name: '',
  description: '',
  price: '',
  category: '',
  best_seller: false,
};

function AddProductPage() {
  const [form, setForm] = useState(initialForm);
  const [image, setImage] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [filter, setFilter] = useState('');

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

  const handleImageChange = (e) => {
    setImage(e.target.files[0]);
  };

  const resetForm = () => {
    setForm(initialForm);
    setImage(null);
    setEditingId(null);
  };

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
    formData.append('category', form.category);
    formData.append('best_seller', form.best_seller);
    if (image) {
      formData.append('image', image);
    }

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

  const startEdit = (product) => {
    setEditingId(product.id);
    setForm({
      name: product.name || '',
      description: product.description || '',
      price: product.price || '',
      category: product.category || '',
      best_seller: product.best_seller || false,
    });
    setImage(null);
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

  const filteredProducts = products.filter((p) => {
    if (!filter.trim()) return true;
    const term = filter.toLowerCase();
    return (
      (p.name && p.name.toLowerCase().includes(term)) ||
      (p.category && p.category.toLowerCase().includes(term))
    );
  });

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
                <label>Price (₹) *</label>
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
            </div>
            <div className="form-row">
              <label>Image</label>
              <input type="file" accept="image/*" onChange={handleImageChange} />
              {editingId && (
                <p className="helper-text">Leave empty to keep the current image.</p>
              )}
            </div>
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
                <div className="product-row" key={product.id}>
                  <div className="product-main">
                    <img
                      src={
                        product.image_url
                          ? `http://localhost:5000${product.image_url}`
                          : 'https://via.placeholder.com/64?text=No+Image'
                      }
                      alt={product.name}
                    />
                    <div>
                      <p className="product-name">{product.name}</p>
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