import React, { useEffect, useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import './HomePage.css';
import img1 from '../../assets/hero-background/1.jpg';
import img2 from '../../assets/hero-background/2.jpg';
import img3 from '../../assets/hero-background/3.jpg';
import img4 from '../../assets/hero-background/4.jpg';
import img5 from '../../assets/hero-background/5.jpg';
import img6 from '../../assets/hero-background/6.jpg';
import img7 from '../../assets/hero-background/7.jpg';

import { CartContext } from '../../CartContext';
import Navbar from '../../Compnent/Navbar/Navbar';
import Sidebar from '../../Compnent/SideBar/Sidebar';

function HomePage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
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

  // Filter products based on selectedCategory
  const filteredProducts = selectedCategory === 'All'
    ? products
    : products.filter(
        (product) =>
          product.category &&
          product.category.toLowerCase().includes(selectedCategory.toLowerCase())
      );

  const { addToCart } = useContext(CartContext);

  // Calculate discount percentage
  const calculateDiscount = (oldPrice, newPrice) => {
    if (!oldPrice || oldPrice <= 0 || !newPrice || newPrice <= 0) return 0;
    return Math.round(((oldPrice - newPrice) / oldPrice) * 100);
  };

  const handleShopNowClick = (e) => {
    e.preventDefault();
    const productsSection = document.getElementById('products');
    if (productsSection) {
      productsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="home-container">
      <Navbar
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
      />

      <div className="home-main">
        <Sidebar />

        <div className="home-content">
          <section className="hero-section">
            <div className="hero-images-marquee">
              <div className="marquee-track">
                <img src={img1} alt="hero1" />
                <img src={img2} alt="hero2" />
                <img src={img3} alt="hero3" />
                <img src={img4} alt="hero4" />
                <img src={img5} alt="hero5" />
                <img src={img6} alt="hero6" />
                <img src={img7} alt="hero7" />
                <img src={img1} alt="hero1 duplicate" />
                <img src={img2} alt="hero2 duplicate" />
                <img src={img3} alt="hero3 duplicate" />
                <img src={img4} alt="hero4 duplicate" />
                <img src={img5} alt="hero5 duplicate" />
                <img src={img6} alt="hero6 duplicate" />
                <img src={img7} alt="hero7 duplicate" />
              </div>
            </div>
            <div className="hero-content">
              <h2>Welcome to the Best Place for Bedsheets & Sarees!</h2>
              <p>Discover our exclusive collection and enjoy great deals.</p>
              <a className="shop-now-btn" href="#products" onClick={handleShopNowClick}>Shop Now</a>
            </div>
          </section>

          <hr />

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
                  filteredProducts.map((product) => {
                    const productImage = product.images && product.images.length > 0
                      ? product.images[0]
                      : product.image_url || '';
                    const imageUrl = productImage
                      ? `http://localhost:5000${productImage}`
                      : 'https://via.placeholder.com/260x180?text=No+Image';
                    
                    return (
                      <Link to={`/product/${product.id}`} key={product.id} className="product-link">
                        <div className="product-card">
                          <img src={imageUrl} alt={product.name} />
                          <h3>{product.name}</h3>
                          <p>{product.description}</p>
                          {product.old_price && product.old_price > 0 ? (
                            <div className="product-price-container">
                              <span className="product-new-price">₹{product.price}</span>
                              <span className="product-old-price">₹{product.old_price}</span>
                              {calculateDiscount(product.old_price, product.price) > 0 && (
                                <span className="discount-badge-small">{calculateDiscount(product.old_price, product.price)}% OFF</span>
                              )}
                            </div>
                          ) : (
                            <span className="product-new-price">₹{product.price}</span>
                          )}
                          <button onClick={e => { e.preventDefault(); addToCart({
                            id: product.id,
                            name: product.name,
                            price: product.price,
                            image: imageUrl,
                          }); }}>Add to Cart</button>
                        </div>
                      </Link>
                    );
                  })
                )}
              </div>
            )}
          </section>

          <footer className="home-footer">
            <p>&copy; {new Date().getFullYear()} Bedsheets & Sarees Store. All rights reserved.</p>
          </footer>
        </div>
      </div>
    </div>
  );
}

export default HomePage;
