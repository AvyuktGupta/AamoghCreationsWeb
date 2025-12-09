import React, { useEffect, useState, useContext } from 'react';
import { useParams, Link } from 'react-router-dom';
import './ProductPage.css';

import Navbar from '../../Compnent/Navbar/Navbar';
import { CartContext } from '../../CartContext';

function ProductPage() {
  const { addToCart } = useContext(CartContext);
  const { productId } = useParams();
  const [product, setProduct] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const response = await fetch(`http://localhost:5000/api/products/${productId}`);
        const data = await response.json();
        if (!response.ok) {
          setError(data.error || 'Failed to fetch product');
        } else {
          setProduct(data.product);
        }
      } catch (err) {
        setError('Server error');
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [productId]);

  useEffect(() => {
    // Fetch all products for similar matches
    const fetchSimilar = async () => {
      if (!product) return;
      try {
        const response = await fetch('http://localhost:5000/api/products');
        const data = await response.json();
        if (response.ok) {
          const matches = data.products.filter(
            (p) =>
              p.id !== product.id &&
              p.category &&
              product.category &&
              p.category.toLowerCase() === product.category.toLowerCase()
          );
          setSimilar(matches);
        }
      } catch (err) {
        // ignore
      }
    };
    fetchSimilar();
  }, [product]);

  let content;
  if (loading) {
    content = <div className="product-page-container">Loading...</div>;
  } else if (error) {
    content = <div className="product-page-container">{error}</div>;
  } else if (!product) {
    content = <div className="product-page-container">Product not found.</div>;
  }


  return (
    <div className="product-page-wrapper">
      <Navbar selectedCategory={product?.category || 'All'} />

      {content || (
        <div className="product-page-container">
          <div className="product-page-card">
            <img
              src={product.image_url ? `http://localhost:5000${product.image_url}` : 'https://via.placeholder.com/400x300?text=No+Image'}
              alt={product.name}
              className="product-page-image"
            />
            <div className="product-page-details">
              <h2>{product.name}</h2>
              <p className="product-page-category">{product.category}</p>
              <p className="product-page-description">{product.description}</p>
              <span className="product-page-price">₹{product.price}</span>
              <button
                className="product-page-addcart"
                onClick={() =>
                  addToCart({
                    id: product.id,
                    name: product.name,
                    price: product.price,
                    image: product.image_url ? `http://localhost:5000${product.image_url}` : 'https://via.placeholder.com/80',
                  })
                }
              >
                Add to Cart
              </button>
            </div>
          </div>
          {similar.length > 0 && (
            <div className="similar-products-section">
              <h3>Similar Products</h3>
              <div className="similar-products-grid">
                {similar.map((p) => (
                  <Link to={`/product/${p.id}`} key={p.id} className="product-link">
                    <div className="product-card">
                      <img src={p.image_url ? `http://localhost:5000${p.image_url}` : 'https://via.placeholder.com/260x180?text=No+Image'} alt={p.name} />
                      <h4>{p.name}</h4>
                      <span>₹{p.price}</span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default ProductPage;
