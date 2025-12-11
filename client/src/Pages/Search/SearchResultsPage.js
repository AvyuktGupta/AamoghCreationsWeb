import React, { useEffect, useMemo, useState, useContext } from 'react';
import { Link, useLocation } from 'react-router-dom';
import './SearchResultsPage.css';

import Navbar from '../../Compnent/Navbar/Navbar';
import { CartContext } from '../../CartContext';

function SearchResultsPage() {
  const location = useLocation();
  const { addToCart } = useContext(CartContext);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const query = useMemo(() => {
    const params = new URLSearchParams(location.search);
    return (params.get('q') || '').trim();
  }, [location.search]);

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      setError('');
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

  const filteredProducts = useMemo(() => {
    if (!query) return [];
    const keyword = query.toLowerCase();
    return products.filter((product) => {
      const haystack = `${product.name || ''} ${product.description || ''} ${product.category || ''}`.toLowerCase();
      return haystack.includes(keyword);
    });
  }, [products, query]);

  // Calculate discount percentage
  const calculateDiscount = (oldPrice, newPrice) => {
    if (!oldPrice || oldPrice <= 0 || !newPrice || newPrice <= 0) return 0;
    return Math.round(((oldPrice - newPrice) / oldPrice) * 100);
  };

  return (
    <div className="search-page">
      <Navbar />
      <main className="search-content">
        <header className="search-header">
          <h2>Search Results</h2>
          {query ? <p>Showing matches for "{query}"</p> : <p>Enter a keyword to search products.</p>}
        </header>

        {loading ? (
          <p className="search-status">Loading products...</p>
        ) : error ? (
          <div className="search-error">{error}</div>
        ) : !query ? (
          <div className="search-status">Try searching by product name, category, or description.</div>
        ) : filteredProducts.length === 0 ? (
          <div className="search-status">No products match your search.</div>
        ) : (
          <div className="products-grid">
            {filteredProducts.map((product) => {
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
                        <div className="product-price-row">
                          <span className="product-old-price">₹{product.old_price}</span>
                          {calculateDiscount(product.old_price, product.price) > 0 && (
                            <span className="discount-badge-small">{calculateDiscount(product.old_price, product.price)}% OFF</span>
                          )}
                        </div>
                        <span className="product-new-price">₹{product.price}</span>
                      </div>
                    ) : (
                      <span>₹{product.price}</span>
                    )}
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        addToCart({
                          id: product.id,
                          name: product.name,
                          price: product.price,
                          image: imageUrl,
                        });
                      }}
                    >
                      Add to Cart
                    </button>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

export default SearchResultsPage;