import React, { useState } from 'react';
import './SideBar.css';
import hambergerIcon from '../../assets/hamberger_menu_icon.png';

function Sidebar() {
  const [isOpen, setIsOpen] = useState(true);

  const toggleSidebar = () => {
    setIsOpen((prev) => !prev);
  };

  return (
    <aside className={`sidebar ${isOpen ? 'open' : 'collapsed'}`}>
      <button type="button" className="sidebar__toggle" onClick={toggleSidebar}>
        <img src={hambergerIcon} alt="Toggle sidebar" className="sidebar__toggle-icon" />
      </button>

      <div className="sidebar__content">
        <div className="sidebar__section">
          <h4 className="sidebar__section-title">Trending</h4>
          <nav className="sidebar__links">
            <a href="#trending-best" className="sidebar__link">Best Sellers</a>
            <a href="#trending-new" className="sidebar__link">New Releases</a>
          </nav>
        </div>

        <div className="sidebar__section">
          <h4 className="sidebar__section-title">Category</h4>
          <nav className="sidebar__links">
            <a href="#category-sarees" className="sidebar__link">Sarees</a>
            <a href="#category-bedsheets" className="sidebar__link">Bedsheets</a>
          </nav>
        </div>

        <div className="sidebar__section">
          <h4 className="sidebar__section-title">Help and Settings</h4>
          <nav className="sidebar__links">
            <a href="#help-account" className="sidebar__link">Your Account</a>
            <a href="#help-service" className="sidebar__link">Customer Service</a>
            <a href="#help-signout" className="sidebar__link">Sign Out</a>
          </nav>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;


