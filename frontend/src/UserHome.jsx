
import React from 'react';
import './UserHome.css';

function UserHome() {
  return (
    <div className="user-home">
      <header className="user-header">
        <h2>ZAYLO</h2>
        <nav>
          <a href="/">Home</a>
          <a href="/products">Products</a>
          <a href="/login">Login</a>
          <a href="/signup">Sign Up</a>
        </nav>
      </header>

      <section className="user-hero">
        <div>
          <h1>Discover Your Style with Zaylo</h1>
          <p>Explore amazing products at amazing prices.</p>
          <button>Shop Now</button>
        </div>
      </section>

      <section className="user-content">
        <h2>Welcome to Zaylo!</h2>
        <p>Your one-stop destination for online shopping.</p>
      </section>

      <footer>
        © 2026 Zaylo. All rights reserved.
      </footer>
    </div>
  );
}

export default UserHome;
