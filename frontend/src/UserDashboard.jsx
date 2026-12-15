
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import './UserDashboard.css';

function UserDashboard() {
  const [current, setCurrent] = useState(0);
  const [search, setSearch] = useState('');
  const [cartCount, setCartCount] = useState(0);
  const [wishlist, setWishlist] = useState([]);

  const slides = [
    {
      title: 'Discover Your Style',
      description: 'Find something special for every moment.',
      image: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1200'
    },
    {
      title: 'New Season, New Looks',
      description: 'Explore the latest trends and collections.',
      image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=1200'
    },
    {
      title: 'Style That Speaks',
      description: 'Refresh your wardrobe with ZAYLO.',
      image: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=1200'
    }
  ];

  const products = [
    {
      id: 1,
      name: 'Classic T-Shirt',
      price: 599,
      category: 'Fashion',
      image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600'
    },
    {
      id: 2,
      name: 'Stylish Sneakers',
      price: 1299,
      category: 'Footwear',
      image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600'
    },
    {
      id: 3,
      name: 'Premium Watch',
      price: 999,
      category: 'Accessories',
      image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600'
    },
    {
      id: 4,
      name: 'Travel Backpack',
      price: 1499,
      category: 'Bags',
      image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600'
    }
  ];

  const categories = ['Fashion', 'Footwear', 'Accessories', 'Bags'];

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % slides.length);
    }, 4000);

    return () => clearInterval(timer);
  }, [slides.length]);

  const filteredProducts = products.filter((product) =>
    product.name.toLowerCase().includes(search.toLowerCase())
  );

  const toggleWishlist = (id) => {
    setWishlist((prev) =>
      prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id]
    );
  };

  return (
    <div className="dashboard">

      {/* Promotion Bar */}
      <div className="promo-bar">
        FREE DELIVERY ON ORDERS OVER ₹999 ✦ EXPLORE THE LATEST COLLECTION
      </div>

      {/* Header */}
      <header className="dashboard-header">
        <Link to="/dashboard" className="brand">
          <span className="brand-icon">Z</span>
          ZAYLO
        </Link>

        <nav>
          <Link to="/dashboard">Home</Link>
          <Link to="/products">Shop All</Link>
          <Link to="/products">New Arrivals</Link>
          <Link to="/products">Offers</Link>
        </nav>

        <div className="header-actions">
          <input
            type="text"
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <Link to="/login" title="Logout">👤</Link>
          <button title="Wishlist">
            ♡ {wishlist.length}
          </button>
          <button title="Cart">
            🛍 {cartCount}
          </button>
        </div>
      </header>

      {/* Welcome Section */}
      <section className="welcome-section">
        <div className="welcome-text">
          <span className="small-heading">WELCOME TO ZAYLO</span>
          <h1>More Style.<br />More <span>Possibilities.</span></h1>
          <p>
            Discover thoughtful fashion, everyday essentials
            and products selected just for you.
          </p>

          <Link to="/products" className="primary-btn">
            Shop Now →
          </Link>
        </div>

        <div className="hero-carousel">
          <img
            src={slides[current].image}
            alt={slides[current].title}
          />

          <div className="slide-content">
            <h2>{slides[current].title}</h2>
            <p>{slides[current].description}</p>
          </div>

          <button
            className="slide-arrow previous"
            onClick={() =>
              setCurrent((current - 1 + slides.length) % slides.length)
            }
          >
            ❮
          </button>

          <button
            className="slide-arrow next"
            onClick={() =>
              setCurrent((current + 1) % slides.length)
            }
          >
            ❯
          </button>
        </div>
      </section>

      {/* Categories */}
      <section className="category-section">
        <h2>Shop by Category</h2>

        <div className="category-grid">
            <Link to="/products" className="category-card fashion">
            <h3>Fashion</h3>
            </Link>

            <Link to="/products" className="category-card footwear">
            <h3>Footwear</h3>
            </Link>

            <Link to="/products" className="category-card accessories">
            <h3>Accessories</h3>
            </Link>

            <Link to="/products" className="category-card bags">
            <h3>Bags</h3>
            </Link>
        </div>
      </section>

      {/* Featured Products */}
      <section className="featured-section">
        <div className="section-heading">
          <div>
            <span className="small-heading">HANDPICKED FOR YOU</span>
            <h2>Featured Products</h2>
          </div>
          <Link to="/products">Shop All →</Link>
        </div>

        <div className="product-grid">
          {filteredProducts.map((product) => (
            <div className="product-card" key={product.id}>
              <div className="product-image">
                <img src={product.image} alt={product.name} />

                <button
                  className="wishlist-btn"
                  onClick={() => toggleWishlist(product.id)}
                >
                  {wishlist.includes(product.id) ? '♥' : '♡'}
                </button>
              </div>

              <div className="product-info">
                <span>{product.category}</span>
                <h3>{product.name}</h3>
                <p>₹{product.price.toLocaleString('en-IN')}</p>

                <button
                  className="add-cart-btn"
                  onClick={() => setCartCount((count) => count + 1)}
                >
                  Add to Cart +
                </button>
              </div>
            </div>
          ))}
        </div>

        {filteredProducts.length === 0 && (
          <p className="no-products">No matching products found.</p>
        )}
      </section>


    {/* New Arrivals Banner */}
    <section className="arrival-banner">
    <div className="arrival-content">
        <span>JUST ARRIVED</span>
        <h2>NEW SEASON.<br />NEW POSSIBILITIES.</h2>
        <p>Discover fresh styles and find your next favourite.</p>

        <Link to="/products" className="arrival-btn">
        Discover New Arrivals →
        </Link>
    </div>

    <div className="arrival-side">
        <span>THE</span>
        <h2>NEW</h2>
        <h3>COLLECTION</h3>
        <span>IS HERE ✦</span>
    </div>
    </section>


      {/* Benefits */}
      <section className="benefits-section">
        <div>
          <span>🚚</span>
          <h3>Easy Delivery</h3>
          <p>Convenient delivery to your doorstep.</p>
        </div>

        <div>
          <span>↩</span>
          <h3>Easy Returns</h3>
          <p>Simple and convenient return process.</p>
        </div>

        <div>
          <span>♡</span>
          <h3>Quality Products</h3>
          <p>Products selected with care.</p>
        </div>
      </section>


    {/* Discount Banner */}
    <section className="discount-banner">
    <div className="discount-content">
        <span className="discount-label">LIMITED TIME OFFER</span>
        <h2>A LITTLE MORE STYLE,</h2>
        <h1 className="savings-heading">A LOT MORE SAVINGS!</h1>
        <p>Enjoy up to 30% OFF on selected collections.</p>

        <Link to="/products" className="discount-btn">
        Explore Offers →
        </Link>
    </div>


    <div className="discount-highlight">
        <h2>UP 30% OFF</h2>
    </div>
    </section>


      
    {/* Footer */}
    <footer className="dashboard-footer">
        <div className="footer-image">

            <div className="footer-image-text">
            <h2>STYLE THAT DEFINES YOU</h2>
            <p>Discover your favourite collection with ZAYLO.</p>
            <Link to="/products">Explore Now →</Link>
            </div>

            {/* Paste footer-bottom here */}
            <div className="footer-bottom">
            <h2>ZAYLO</h2>
            <p>Discover more. Shop better. Live stylishly.</p>
            <p>© 2026 ZAYLO. All rights reserved.</p>
            </div>

        </div>
    </footer>


    </div>
  );
}

export default UserDashboard;
