import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import './HomePage.css';
import logo from '../../assets/logo.png';
import carrotIcon from '../../assets/carrot_icon.png';
import cartIcon from '../../assets/cart_icon.png';
import profileIcon from '../../assets/profile_icon.png';
import sareeIcon from '../../assets/saree_icon.png';
import bedsheetIcon from '../../assets/bedsheet_icon.png';

function HomePage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem('user'));
  const [selectedCategory, setSelectedCategory] = useState('All');

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch('http://localhost:5000/api/products');
        const data = await response.json();
        if (!response.ok) {
          setError(data.error || 'Failed to fetch products');
        } else {
          setProducts(data.products || []);
        }
      } catch (err) {
        setError('Server error');
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, []);

  useEffect(() => {
    const handleStorage = () => {
      setIsLoggedIn(!!localStorage.getItem('user'));
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('user');
    setIsLoggedIn(false);
    window.location.href = '/';
  };

  // Filter products based on selectedCategory
  const filteredProducts = selectedCategory === 'All'
    ? products
    : products.filter(
        (product) =>
          product.category &&
          product.category.toLowerCase().includes(selectedCategory.toLowerCase())
      );

  return (
    <div className="home-container">
      <header className="home-header">
        <img src={logo} alt="Bedsheets & Sarees Store Logo" className="site-logo" />
        <nav>
          <div className="products-dropdown">
            <span className="products-label">Products</span>
            <img src={carrotIcon} alt="Products" className="nav-icon carrot-icon" />
            <div className="products-dropdown-content">
              <button className={`dropdown-btn${selectedCategory === 'All' ? ' active' : ''}`} onClick={() => setSelectedCategory('All')}>
                All
              </button>
              <button className={`dropdown-btn${selectedCategory === 'Saree' ? ' active' : ''}`} onClick={() => setSelectedCategory('Saree')}>
                <img src={sareeIcon} alt="Sarees" className="nav-icon" /> Sarees
              </button>
              <button className={`dropdown-btn${selectedCategory === 'Bedsheet' ? ' active' : ''}`} onClick={() => setSelectedCategory('Bedsheet')}>
                <img src={bedsheetIcon} alt="Bedsheets" className="nav-icon" /> Bedsheets
              </button>
            </div>
          </div>

          <a href="/cart">
            <img src={cartIcon} alt="Cart" className="nav-icon" /> Cart
          </a>
          <div className="profile-dropdown">
            <a href="/profile">
              <img src={profileIcon} alt="Profile" className="nav-icon" /> Profile
            </a>
            <div className="dropdown-content">
              {isLoggedIn ? (
                <button onClick={handleLogout} className="dropdown-btn">Log out</button>
              ) : (
                <a href="/login">Login</a>
              )}
            </div>
          </div>
        </nav>
      </header>
      <section className="hero-section">
        <div className="hero-content">
          <h2>Welcome to the Best Place for Bedsheets & Sarees!</h2>
          <p>Discover our exclusive collection and enjoy great deals.</p>
          <a className="shop-now-btn" href="#products">Shop Now</a>
        </div>
      </section>
      <hr className="section-divider" />
      <section className="products-section" id="products">
        <h2>Featured Products</h2>
        {loading ? (
          <p>Loading products...</p>
        ) : error ? (
          <div className="add-product-error">{error}</div>
        ) : (
          <div className="products-grid">
            {filteredProducts.length === 0 ? (
              <p>No products available.</p>
            ) : (
              filteredProducts.map((product) => (
                <Link to={`/product/${product.id}`} key={product.id} className="product-link">
                  <div className="product-card">
                    <img src={product.image_url ? `http://localhost:5000${product.image_url}` : 'https://via.placeholder.com/260x180?text=No+Image'} alt={product.name} />
                    <h3>{product.name}</h3>
                    <p>{product.description}</p>
                    <span>₹{product.price}</span>
                    <button>Add to Cart</button>
                  </div>
                </Link>
              ))
            )}
          </div>
        )}
      </section>
      <footer className="home-footer">
        <p>&copy; {new Date().getFullYear()} Bedsheets & Sarees Store. All rights reserved.</p>
      </footer>
    </div>
  );
}

export default HomePage;
