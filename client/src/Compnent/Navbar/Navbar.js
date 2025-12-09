import React, { useContext, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import './Navbar.css';
import logo from '../../assets/logo.png';
import carrotIcon from '../../assets/carrot_icon.png';
import cartIcon from '../../assets/cart_icon.png';
import profileIcon from '../../assets/profile_icon.png';
import sareeIcon from '../../assets/saree_icon.png';
import bedsheetIcon from '../../assets/bedsheet_icon.png';
import { CartContext } from '../../CartContext';

function Navbar({ selectedCategory = 'All', onCategoryChange }) {
  const [activeCategory, setActiveCategory] = useState(selectedCategory || 'All');
  const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem('user'));
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const { cartItems = [] } = useContext(CartContext);
  const cartCount = cartItems.reduce((acc, item) => acc + (item.quantity || 1), 0);

  useEffect(() => {
    setActiveCategory(selectedCategory || 'All');
  }, [selectedCategory]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const q = params.get('q') || '';
    setSearchTerm(q);
  }, [location.search]);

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

  const handleCategorySelect = (category) => {
    setActiveCategory(category);
    if (onCategoryChange) {
      onCategoryChange(category);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    if (!trimmed) return;
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <header className="navbar">
      <Link to="/">
        <img src={logo} alt="Bedsheets & Sarees Store Logo" className="site-logo" />
      </Link>
      <nav>
        <form className="search-bar" onSubmit={handleSearchSubmit}>
          <input
            type="text"
            placeholder="Search products..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <button type="submit">Search</button>
        </form>

        <div className="products-dropdown">
          <span className="products-label">Products</span>
          <img src={carrotIcon} alt="Products" className="nav-icon carrot-icon" />
          <div className="products-dropdown-content">
            <button
              className={`dropdown-btn${activeCategory === 'All' ? ' active' : ''}`}
              onClick={() => handleCategorySelect('All')}
            >
              All
            </button>
            <button
              className={`dropdown-btn${activeCategory === 'Saree' ? ' active' : ''}`}
              onClick={() => handleCategorySelect('Saree')}
            >
              <img src={sareeIcon} alt="Sarees" className="nav-icon" /> Sarees
            </button>
            <button
              className={`dropdown-btn${activeCategory === 'Bedsheet' ? ' active' : ''}`}
              onClick={() => handleCategorySelect('Bedsheet')}
            >
              <img src={bedsheetIcon} alt="Bedsheets" className="nav-icon" /> Bedsheets
            </button>
          </div>
        </div>

        <Link to="/cart" className="cart-link">
          <img src={cartIcon} alt="Cart" className="nav-icon" />
          {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
          Cart
        </Link>

        <div className="profile-dropdown">
          <Link to="/profile">
            <img src={profileIcon} alt="Profile" className="nav-icon" /> Profile
          </Link>
          <div className="dropdown-content">
            {isLoggedIn ? (
              <button onClick={handleLogout} className="dropdown-btn">Log out</button>
            ) : (
              <Link to="/login">Login</Link>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
}

export default Navbar;

