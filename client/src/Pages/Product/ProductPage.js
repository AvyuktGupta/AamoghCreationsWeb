import React, { useEffect, useState, useContext } from 'react';
import { useParams, Link } from 'react-router-dom';
import './ProductPage.css';

import Navbar from '../../Compnent/Navbar/Navbar';
import { CartContext } from '../../CartContext';
import leftArrowIcon from '../../assets/left_arrow_icon.png';
import rightArrowIcon from '../../assets/right_arrow_icon.png';

function ProductPage() {
  const { addToCart } = useContext(CartContext);
  const { productId } = useParams();
  const [product, setProduct] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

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

  // Reset image index when product changes
  useEffect(() => {
    setCurrentImageIndex(0);
  }, [product]);

  // Get all product images - ensure we always return all images
  const getProductImages = () => {
    if (!product) return [];
    
    // Always prioritize the images array from the database
    // This array contains all images from the product_images table
    if (product.images && Array.isArray(product.images) && product.images.length > 0) {
      return product.images;
    }
    
    // Fallback to image_url only if images array is empty or doesn't exist
    if (product.image_url) {
      return [product.image_url];
    }
    
    return [];
  };

  const images = getProductImages();
  const currentImage = images[currentImageIndex];

  const handlePreviousImage = () => {
    setCurrentImageIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const handleNextImage = () => {
    setCurrentImageIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  // Calculate discount percentage
  const calculateDiscount = (oldPrice, newPrice) => {
    if (!oldPrice || oldPrice <= 0 || !newPrice || newPrice <= 0) return 0;
    return Math.round(((oldPrice - newPrice) / oldPrice) * 100);
  };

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
            <div className="product-image-container">
              {currentImage && (
                <img
                  src={`http://localhost:5000${currentImage}`}
                  alt={`${product.name} ${currentImageIndex + 1}`}
                  className="product-main-image"
                />
              )}
              {images.length > 0 && (
                <div style={{ marginTop: '8px', fontSize: '14px', color: '#666' }}>
                  Image {currentImageIndex + 1} of {images.length}
                </div>
              )}
              {images.length > 1 && (
                <div className="product-image-navigation">
                  <button 
                    className="image-nav-button image-nav-button-left"
                    onClick={handlePreviousImage}
                    aria-label="Previous image"
                    type="button"
                  >
                    <img src={leftArrowIcon} alt="Previous" className="arrow-icon" onError={(e) => { e.target.style.display = 'none'; e.target.parentElement.innerHTML = '←'; }} />
                  </button>
                  <button 
                    className="image-nav-button image-nav-button-right"
                    onClick={handleNextImage}
                    aria-label="Next image"
                    type="button"
                  >
                    <img src={rightArrowIcon} alt="Next" className="arrow-icon" onError={(e) => { e.target.style.display = 'none'; e.target.parentElement.innerHTML = '→'; }} />
                  </button>
                </div>
              )}
            </div>
            <div className="product-page-details">
              <h2>{product.name}</h2>
              <p className="product-page-category">{product.category}</p>
              <p className="product-page-description">{product.description}</p>
              <div className="product-page-price-container">
                {product.old_price && product.old_price > 0 ? (
                  <div className="product-page-price-with-discount">
                    <div className="product-page-price-row">
                      <span className="product-page-old-price">₹{product.old_price}</span>
                      {calculateDiscount(product.old_price, product.price) > 0 && (
                        <span className="discount-badge">{calculateDiscount(product.old_price, product.price)}% OFF</span>
                      )}
                    </div>
                    <span className="product-page-price">₹{product.price}</span>
                  </div>
                ) : (
                  <span className="product-page-price">₹{product.price}</span>
                )}
              </div>
              <button
                className="product-page-addcart"
                onClick={() => {
                  const productImage = images.length > 0 ? images[0] : product.image_url || '';
                  const imageUrl = productImage
                    ? `http://localhost:5000${productImage}`
                    : 'https://via.placeholder.com/80';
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
          </div>
          {similar.length > 0 && (
            <div className="similar-products-section">
              <h3>Similar Products</h3>
              <div className="similar-products-grid">
                {similar.map((p) => {
                  const similarImage = p.images && p.images.length > 0
                    ? p.images[0]
                    : p.image_url || '';
                  const similarImageUrl = similarImage
                    ? `http://localhost:5000${similarImage}`
                    : 'https://via.placeholder.com/260x180?text=No+Image';
                  return (
                    <Link to={`/product/${p.id}`} key={p.id} className="product-link">
                      <div className="product-card">
                        <img src={similarImageUrl} alt={p.name} />
                        <h4>{p.name}</h4>
                        {p.old_price && p.old_price > 0 ? (
                          <div className="product-price-container">
                            <div className="product-price-row">
                              <span className="product-old-price">₹{p.old_price}</span>
                              {calculateDiscount(p.old_price, p.price) > 0 && (
                                <span className="discount-badge-small">{calculateDiscount(p.old_price, p.price)}% OFF</span>
                              )}
                            </div>
                            <span className="product-new-price">₹{p.price}</span>
                          </div>
                        ) : (
                          <span>₹{p.price}</span>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default ProductPage;
