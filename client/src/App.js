import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import HomePage from './Pages/Home/HomePage.js';
import LoginPage from './Pages/Login/LoginPage.js';
import CartPage from './Pages/Cart/CartPage';
import ProfilePage from './Pages/Profile/ProfilePage';
import AddProductPage from './Pages/AddProduct/AddProductPage';
import ProductPage from './Pages/Product/ProductPage';
import SearchResultsPage from './Pages/Search/SearchResultsPage';

import { CartProvider } from './CartContext';

function App() {
  return (
    <CartProvider>
      <Router>
        <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/admin" element={<AddProductPage />} />
        <Route path="/product/:productId" element={<ProductPage />} />
        <Route path="/search" element={<SearchResultsPage />} />
      </Routes>
    </Router>
    </CartProvider>
  );
}

export default App;