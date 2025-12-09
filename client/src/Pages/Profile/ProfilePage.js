import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import editIcon from '../../assets/edit_icon.png';
import Navbar from '../../Compnent/Navbar/Navbar';
import './ProfilePage.css';

const sidebarOptions = [
  { key: 'orders', label: 'My Orders' },
  { key: 'track', label: 'Track Order' },
  { key: 'searches', label: 'Recent Searches' },
  { key: 'about', label: 'About Me' },
];

function ProfilePage() {
  const navigate = useNavigate();
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user')));
  const [selected, setSelected] = useState('about');
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ name: user?.name || '', email: user?.email || '' });
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!user) {
      navigate('/login');
    }
  }, [user, navigate]);

  const handleEditClick = () => {
    setEditing(true);
    setMessage('');
  };

  const handleEditChange = (e) => {
    setEditForm({ ...editForm, [e.target.name]: e.target.value });
  };

  const handleSave = async () => {
    setMessage('');
    try {
      const response = await fetch(`http://localhost:5000/api/users/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });
      const data = await response.json();
      if (!response.ok) {
        setMessage(data.error || 'Failed to update profile');
      } else {
        setUser({ ...user, ...editForm });
        localStorage.setItem('user', JSON.stringify({ ...user, ...editForm }));
        setEditing(false);
        setMessage('Profile updated successfully!');
      }
    } catch (err) {
      setMessage('Server error');
    }
  };

  if (!user) return null;

  return (
    <>
      <Navbar />
      <div className="profile-layout">
        <aside className="profile-sidebar">
          <div className="profile-avatar">
            <span>{user.name ? user.name[0].toUpperCase() : 'U'}</span>
          </div>
          <ul>
            {sidebarOptions.map(opt => (
              <li
                key={opt.key}
                className={selected === opt.key ? 'active' : ''}
                onClick={() => setSelected(opt.key)}
              >
                {opt.label}
              </li>
            ))}
          </ul>
        </aside>
        <main className="profile-main">
          <button className="go-back-btn" onClick={() => navigate('/')}>
            ← Go back
          </button>
          {selected === 'about' && (
            <div>
              <h2>
                About Me
                {!editing && (
                  <img
                    src={editIcon}
                    alt="Edit"
                    className="edit-icon"
                    onClick={handleEditClick}
                    title="Edit"
                  />
                )}
              </h2>
              {editing ? (
                <div className="edit-form">
                  <label>
                    Name:
                    <input
                      type="text"
                      name="name"
                      value={editForm.name}
                      onChange={handleEditChange}
                    />
                  </label>
                  <label>
                    Email:
                    <input
                      type="email"
                      name="email"
                      value={editForm.email}
                      onChange={handleEditChange}
                    />
                  </label>
                  <button onClick={handleSave} className="save-btn">Save</button>
                  <button onClick={() => setEditing(false)} className="cancel-btn">Cancel</button>
                  {message && <div className="profile-message">{message}</div>}
                </div>
              ) : (
                <div>
                  <p><strong>Name:</strong> {user.name}</p>
                  <p><strong>Email:</strong> {user.email}</p>
                  {message && <div className="profile-message">{message}</div>}
                </div>
              )}
            </div>
          )}
          {selected === 'orders' && (
            <div>
              <h2>My Orders</h2>
              <p>No orders yet.</p>
            </div>
          )}
          {selected === 'track' && (
            <div>
              <h2>Track Order</h2>
              <p>Order tracking coming soon.</p>
            </div>
          )}
          {selected === 'searches' && (
            <div>
              <h2>Recent Searches</h2>
              <p>No recent searches.</p>
            </div>
          )}
        </main>
      </div>
    </>
  );
}

export default ProfilePage;