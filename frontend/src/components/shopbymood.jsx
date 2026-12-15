
import React from "react";
import "./ShopByMood.css";

const moods = [
  {
    name: "Electronics",
    pieces: "30 PIECES",
    image:
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1200&q=85",
    className: "mood-electronics",
  },
  {
    name: "Fashion",
    pieces: "35 PIECES",
    image:
      "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=85",
    className: "mood-fashion",
  },
  {
    name: "Home & Kitchen",
    pieces: "30 PIECES",
    image:
      "https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=900&q=85",
    className: "mood-home",
  },
  {
    name: "Beauty & Personal Care",
    pieces: "25 PIECES",
    image:
      "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=900&q=85",
    className: "mood-beauty",
  },
  {
    name: "Footwear",
    pieces: "20 PIECES",
    image:
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=85",
    className: "mood-footwear",
  },
  {
    name: "Accessories",
    pieces: "20 PIECES",
    image:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=85",
    className: "mood-accessories",
  },
  {
    name: "Grocery & Lifestyle",
    pieces: "20 PIECES",
    image:
      "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=85",
    className: "mood-grocery",
  },
  {
    name: "Sports & Fitness",
    pieces: "20 PIECES",
    image:
      "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=900&q=85",
    className: "mood-sports",
  },
];

function ShopByMood() {
  return (
    <section className="shop-mood-section">
      <div className="shop-mood-container">

        <div className="shop-mood-header">
          <div>
            <span className="shop-mood-label">SHOP BY MOOD</span>
            <h2>A little something for every corner</h2>
          </div>

          <a href="/shop" className="shop-mood-browse">
            Browse all <span>→</span>
          </a>
        </div>

        <div className="shop-mood-grid">
          {moods.map((mood) => (
            <a
              href={`/shop?category=${encodeURIComponent(mood.name)}`}
              className={`mood-card ${mood.className}`}
              key={mood.name}
            >
              <img src={mood.image} alt={mood.name} />

              <div className="mood-card-overlay"></div>

              <div className="mood-card-content">
                <h3>{mood.name}</h3>
                <p>{mood.pieces}</p>
              </div>
            </a>
          ))}
        </div>

      </div>
    </section>
  );
}

export default ShopByMood;
