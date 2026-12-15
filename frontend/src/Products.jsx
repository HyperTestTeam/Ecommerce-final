
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import './Products.css';

const productList = [
  {
    id: 1,
    name: 'Classic T-Shirt',
    price: 599,
    image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=500'
  },
  {
    id: 2,
    name: 'Casual Shoes',
    price: 1299,
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500'
  },
  {
    id: 3,
    name: 'Stylish Watch',
    price: 999,
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500'
  },
  {
    id: 4,
    name: 'Travel Backpack',
    price: 1499,
    image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500'
  }
];

function Products() {
  const [cartCount, setCartCount] = useState(0);

  const addToCart = () => {
    setCartCount(cartCount + 1);
  };

  return (
    <div className="products-page">

      <header className="products-header">
        <h2>ZAYLO</h2>

        <nav>
          <Link to="/">Home</Link>
          <Link to="/products">Products</Link>
          <Link to="/login">Login</Link>
          <Link to="/signup">Sign Up</Link>
          <span className="cart-count">Cart ({cartCount})</span>
        </nav>
      </header>

      <section className="products-banner">
        <h1>Explore Our Products</h1>
        <p>Discover quality products at amazing prices.</p>
      </section>

      <section className="products-container">
        <h2>Our Products</h2>

        <div className="products-grid">
          {productList.map((product) => (
            <div className="product-card" key={product.id}>
              <img src={product.image} alt={product.name} />

              <div className="product-info">
                <h3>{product.name}</h3>
                <p>₹{product.price}</p>

                <button onClick={addToCart}>
                  Add to Cart
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <footer className="products-footer">
        © 2026 Zaylo. All rights reserved.
      </footer>

    </div>
  );
}

export default Products;
