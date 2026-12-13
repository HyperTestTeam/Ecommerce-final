import React, { useState } from "react";
import {
  ShoppingBag,
  Search,
  Heart,
  UserRound,
  Bell,
  MapPin,
  ChevronDown
} from "lucide-react";

import {
  Link,
  useNavigate,
  useLocation
} from "react-router-dom";

import "./styles.css";

function Header() {
  const navigate = useNavigate();
  const location = useLocation();

  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  const categories = [
    "Shop All",
    "Fashion",
    "Electronics",
    "Home & Living",
    "Beauty",
    "Footwear",
    "Accessories",
    "Deals"
  ];

  const categoryLinks = [
    "/shop-all",
    "/products?category=Fashion",
    "/products?category=Electronics",
    "/products?category=Home%20%26%20Living",
    "/products?category=Beauty",
    "/products?category=Footwear",
    "/products?category=Accessories",
    "/products?deal=true"
  ];

  const handleSearch = (e) => {
    e.preventDefault();
    navigate("/products?q=" + encodeURIComponent(search));
  };

  return (
    <header className="site-header">

      {/* Main Navbar */}
      <div className="header-main">

        {/* Logo */}
        <Link to="/shop-all" className="brandmark">
          <span className="brand-symbol">Z</span>
          <span>
            ZAYLO
            <small>E-COMMERCE</small>
          </span>
        </Link>

        {/* Search */}
        <form className="searchbox" onSubmit={handleSearch}>
          <Search size={19} />

          <input
            type="text"
            placeholder="Search products, brands..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <button type="submit">
            <Search size={18} />
          </button>
        </form>

        {/* Location */}
        <button className="location-button">
          <MapPin size={17} />
          <span>
            <small>DELIVER TO</small>
            India
          </span>
          <ChevronDown size={14} />
        </button>

        {/* Actions */}
        <div className="head-actions">

          <Link to="/wishlist" className="wishlist-link">
            <Heart size={21} />
            Wishlist
          </Link>

          <Link to="/cart" className="cart-link">
            <ShoppingBag size={21} />
            Cart
          </Link>

          <Link to="/signup" className="account-link">
            <UserRound size={21} />
            Sign Up
          </Link>

          <button
            className="mobile-menu-btn"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            ☰
          </button>

        </div>
      </div>

      {/* Category Navigation */}
      <nav className="category-nav">

        {categories.map((category, index) => (
          <Link
            key={category}
            to={categoryLinks[index]}
            className={
              location.pathname === "/shop-all" &&
              index === 0
                ? "active"
                : ""
            }
          >
            {category}
          </Link>
        ))}

      </nav>

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="mobile-dropdown">
          {categories.map((category, index) => (
            <Link
              key={category}
              to={categoryLinks[index]}
              onClick={() => setMenuOpen(false)}
            >
              {category}
            </Link>
          ))}
        </div>
      )}

    </header>
  );
}

export default Header;