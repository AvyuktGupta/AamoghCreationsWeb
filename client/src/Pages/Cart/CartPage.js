import React, { useContext } from "react";
import { CartContext } from "../../CartContext";
import Navbar from "../../Compnent/Navbar/Navbar";
import "./Cart.css";
import { useNavigate } from "react-router-dom";

function Cart() {
  const { cartItems = [], removeFromCart, updateQuantity } = useContext(CartContext);
  const navigate = useNavigate();

  // Defensive: fallback to empty array if cartItems is malformed
  const safeCartItems = Array.isArray(cartItems) ? cartItems : [];

  const getTotal = () =>
    safeCartItems.reduce((acc, item) => acc + (Number(item.price) || 0) * (Number(item.quantity) || 1), 0);

  // Row navigation handler
  const handleCartItemClick = (id, e) => {
    // Prevent navigating if clicked button or quantity
    if (
      e.target.closest('.cart-quantity') ||
      e.target.className.includes('remove-btn')
    ) return;
    navigate(`/product/${id}`);
  };

  return (
    <>
      <Navbar />
      <div className="cart-page">

      <div className="cart-container">
        <h2>Your Shopping Cart</h2>
        {safeCartItems.length === 0 ? (
          <div className="empty-cart">Your cart is empty.</div>
        ) : (
          <>
            <div className="cart-list">
              {safeCartItems.map((item) => (
                <div
                  key={item.id || Math.random()}
                  className="cart-item clickable-row"
                  onClick={(e) => handleCartItemClick(item.id, e)}
                  style={{ cursor: "pointer" }}
                >
                  <img src={item.image || ""} alt={item.name || "Product"} />
                  <div className="cart-info">
                    <h4>{item.name || "No Name"}</h4>
                    <p>₹{Number(item.price).toFixed(2)}</p>
                    <div className="cart-quantity">
                      <button
                        className={item.quantity === 1 ? "disabled-qty-btn" : ""}
                        onClick={() => item.quantity > 1 && updateQuantity(item.id, -1)}
                        disabled={item.quantity === 1}
                      >
                        -
                      </button>
                      <span>{item.quantity || 1}</span>
                      <button onClick={() => updateQuantity(item.id, 1)}>+</button>
                    </div>
                    <button
                      className="remove-btn"
                      onClick={() => removeFromCart(item.id)}
                    >
                      Remove
                    </button>
                  </div>
                  <div className="item-total">
                    ₹{((Number(item.price) || 0) * (Number(item.quantity) || 1)).toFixed(2)}
                  </div>
                </div>
              ))}
            </div>
            <div className="cart-summary">
              <h3>
                Total: <span>₹{getTotal().toFixed(2)}</span>
              </h3>
              <button className="checkout-btn">Proceed to Checkout</button>
            </div>
          </>
        )}
      </div>
      </div>
    </>
  );
}

export default Cart;
