import usePasswordValidation from '../../hooks/usePasswordValidation';
import './LoginPage.css';
import React, { useState, useEffect } from 'react';
import Navbar from '../../Compnent/Navbar/Navbar';

function LoginPage() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isSignUp, setIsSignUp] = useState(true);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Use the custom hook
  const { errors: passwordErrors, validate: validatePassword } = usePasswordValidation(form.password);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!validatePassword()) {
      setError('Password does not meet requirements.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    try {
      const response = await fetch('http://localhost:5000/api/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          password: form.password,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Sign up failed');
      } else {
        setSuccess('Sign up successful! You can now log in.');
        setForm({ name: '', email: '', password: '', confirmPassword: '' });
        setIsSignUp(false); // Switch to login form
      }
    } catch (err) {
      setError('Server error');
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      const response = await fetch('http://localhost:5000/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: form.email,
          password: form.password,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Login failed');
      } else {
        setSuccess('Login successful!');
        localStorage.setItem('user', JSON.stringify(data.user));
        window.location.href = '/'; // This will reload HomePage and update the state
      }
    } catch (err) {
      setError('Server error');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('user');
    window.dispatchEvent(new Event('storage')); // This will trigger the HomePage effect
  };

  

useEffect(() => {
  const handleStorage = () => {
    setIsLoggedIn(!!localStorage.getItem('user'));
  };
  window.addEventListener('storage', handleStorage);
  return () => window.removeEventListener('storage', handleStorage);
}, []);

  return (
    <>
      <Navbar />
      <div className="login-container">
        {isSignUp ? (
          <>
            <h2>Sign Up</h2>
            <form className="login-form" onSubmit={handleSignUp}>
              <div>
                <label>Name:</label>
                <input type="text" name="name" value={form.name} onChange={handleChange} required />
              </div>
              <div>
                <label>Email:</label>
                <input type="email" name="email" value={form.email} onChange={handleChange} required />
              </div>
              <div>
                <label>Password:</label>
                <input type="password" name="password" value={form.password} onChange={handleChange} required />
                {/* Show password validation errors */}
                {passwordErrors.length > 0 && (
                  <ul className="login-error" style={{ margin: 0, paddingLeft: 20 }}>
                    {passwordErrors.map((err, idx) => (
                      <li key={idx}>{err}</li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <label>Confirm Password:</label>
                <input type="password" name="confirmPassword" value={form.confirmPassword} onChange={handleChange} required />
              </div>
              <button type="submit">Sign Up</button>
            </form>
            <p style={{ textAlign: 'center', marginTop: 10 }}>
              Already have an account?{' '}
              <button
                type="button"
                className="link-button"
                onClick={() => setIsSignUp(false)}
              >
                Log In
              </button>
            </p>
          </>
        ) : (

          <>
            <h2>Log In</h2>
            <form className="login-form" onSubmit={handleLogin}>
              <div>
                <label>Email:</label>
                <input type="email" name="email" value={form.email} onChange={handleChange} required />
              </div>
              <div>
                <label>Password:</label>
                <input type="password" name="password" value={form.password} onChange={handleChange} required />
              </div>
              <button type="submit">Log In</button>
            </form>
            <p style={{ textAlign: 'center', marginTop: 10 }}>
              Don't have an account?{' '}
              <button
                type="button"
                className="link-button"
                onClick={() => setIsSignUp(true)}
              >
                Sign Up
              </button>
            </p>
          </>
        )}
        {error && <div className="login-error">{error}</div>}
        {success && <div className="login-success">{success}</div>}
      </div>
    </>
  );
};


export default LoginPage;
