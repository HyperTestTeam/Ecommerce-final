
import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import "./HomePage.css";

function HomePage() {
  const { t } = useTranslation();

  const [current, setCurrent] = useState(0);
  const [search, setSearch] = useState("");
  const [cartCount, setCartCount] = useState(0);
  const [wishlist, setWishlist] = useState([]);
  const [timeLeft, setTimeLeft] = useState(3600);

  const slides = [
    {
      title: t("discoverStyle"),
      description: t("heroDescription1"),
      image:
        "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1200",
    },
    {
      title: t("newSeason"),
      description: t("heroDescription2"),
      image:
        "https://images.unsplash.com/photo-1445205170230-053b83016050?w=1200",
    },
    {
      title: t("styleSpeaks"),
      description: t("heroDescription3"),
      image:
        "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=1200",
    },
  ];

  const products = [
    {
      id: 1,
      name: t("classicTShirt"),
      price: 599,
      category: "Fashion",
      image:
        "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600",
    },
    {
      id: 2,
      name: t("stylishSneakers"),
      price: 1299,
      category: "Footwear",
      image:
        "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600",
    },
    {
      id: 3,
      name: t("premiumWatch"),
      price: 999,
      category: "Accessories",
      image:
        "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600",
    },
    {
      id: 4,
      name: t("travelBackpack"),
      price: 1499,
      category: "Bags",
      image:
        "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600",
    },
  ];

  const trendingCollections = [
    {
      name: t("everydayFashion"),
      image:
        "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=700",
    },
    {
      name: t("sneakerTrends"),
      image:
        "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=700",
    },
    {
      name: t("classicAccessories"),
      image:
        "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=700",
    },
    {
      name: t("travelEssentials"),
      image:
        "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=700",
    },
  ];

  const topDeals = [
    { ...products[0], oldPrice: 799, discountKey: "discount25" },
    { ...products[1], oldPrice: 1599, discountKey: "discount19" },
    { ...products[2], oldPrice: 1299, discountKey: "discount23" },
    { ...products[3], oldPrice: 1899, discountKey: "discount21" },
  ];

  const flashDeals = [
    { ...products[1], oldPrice: 1599, discountKey: "limitedDeal" },
    { ...products[2], oldPrice: 1299, discountKey: "limitedDeal" },
  ];

  // HERO SLIDER
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % slides.length);
    }, 4000);

    return () => clearInterval(timer);
  }, [slides.length]);

  // FLASH DEAL COUNTDOWN
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 3600));
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // FORMAT COUNTDOWN
  const formatTime = () => {
    const hours = Math.floor(timeLeft / 3600);
    const minutes = Math.floor((timeLeft % 3600) / 60);
    const seconds = timeLeft % 60;

    return `${String(hours).padStart(2, "0")}:${String(minutes)
      .padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  };

  // SEARCH FILTER
  const filteredProducts = products.filter((product) =>
    product.name.toLowerCase().includes(search.toLowerCase())
  );

  // WISHLIST
  const toggleWishlist = (id) => {
    setWishlist((prev) =>
      prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id]
    );
  };

  // PRODUCT CARDS
  const renderProductCards = (items, showDiscount = false) =>
    items.map((product) => (
      <div
        className="product-card"
        key={`${product.id}-${product.discountKey || "regular"}`}
      >
        <div className="product-image">
          <img src={product.image} alt={product.name} />

          {showDiscount && (
            <span className="deal-badge">
              {t(product.discountKey)}
            </span>
          )}

          <button
            className="wishlist-btn"
            onClick={() => toggleWishlist(product.id)}
            aria-label={t("addToWishlist")}
          >
            {wishlist.includes(product.id) ? "♥" : "♡"}
          </button>
        </div>

        <div className="product-info">
          <span>{t(product.category.toLowerCase())}</span>

          <h3>{product.name}</h3>

          <p>
            ₹{product.price.toLocaleString("en-IN")}

            {showDiscount && (
              <del>
                {" "}₹{product.oldPrice.toLocaleString("en-IN")}
              </del>
            )}
          </p>

          <button
            className="add-cart-btn"
            onClick={() => setCartCount((count) => count + 1)}
          >
            {t("addToCart")} +
          </button>
        </div>
      </div>
    ));

  return (
    <div className="dashboard">

      {/* PROMO BAR */}
      <div className="promo-bar">
        {t("freeDeliveryPromo")}
      </div>

      {/* WELCOME SECTION */}
      <section className="welcome-section">
        <div className="welcome-text">
          <span className="small-heading">
            {t("welcomeToZaylo")}
          </span>

          <h1>
            {t("moreStyle")}
            <br />
            {t("more")} <span>{t("possibilities")}</span>
          </h1>

          <p>{t("homeDescription")}</p>

          <Link to="/shop" className="primary-btn">
            {t("shopNow")} →
          </Link>
        </div>

        {/* HERO CAROUSEL */}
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
              setCurrent(
                (current - 1 + slides.length) % slides.length
              )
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

      {/* CATEGORY SECTION */}
      <section className="category-section">
        <h2>{t("shopByCategory")}</h2>

        <div className="category-grid">
          <Link to="/shop" className="category-card fashion">
            <h3>{t("fashion")}</h3>
          </Link>

          <Link to="/shop" className="category-card footwear">
            <h3>{t("footwear")}</h3>
          </Link>

          <Link to="/shop" className="category-card accessories">
            <h3>{t("accessories")}</h3>
          </Link>

          <Link to="/shop" className="category-card bags">
            <h3>{t("bags")}</h3>
          </Link>
        </div>
      </section>

      {/* TRENDING COLLECTIONS */}
      <section className="trending-section">
        <div className="section-heading">
          <div>
            <span className="small-heading">
              {t("explorePopular")}
            </span>

            <h2>{t("trendingCollections")}</h2>
          </div>

          <Link to="/trending">
            {t("exploreAll")} →
          </Link>
        </div>

        <div className="trending-grid">
          {trendingCollections.map((item) => (
            <Link
              to="/trending"
              className="trending-card"
              key={item.name}
            >
              <img src={item.image} alt={item.name} />

              <div>
                <h3>{item.name}</h3>
                <span>{t("exploreCollection")} →</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* TOP DEALS */}
      <section className="deals-section">
        <div className="section-heading">
          <div>
            <span className="small-heading">
              {t("specialSavings")}
            </span>

            <h2>{t("todaysTopDeals")}</h2>
          </div>

          <Link to="/top-deals">
            {t("viewAll")} →
          </Link>
        </div>

        <div className="product-grid">
          {renderProductCards(topDeals, true)}
        </div>
      </section>

      {/* FLASH DEALS */}
      <section className="flash-section">
        <div className="flash-heading">
          <div>
            <span className="small-heading">
              {t("offersEndSoon")}
            </span>

            <h2>⚡ {t("flashDeals")}</h2>

            <p>{t("flashDescription")}</p>
          </div>

          <div className="countdown">
            <span>{t("endsIn")}</span>
            <strong>{formatTime()}</strong>
          </div>

          <Link to="/flash-deals" className="primary-btn">
            {t("viewAll")} →
          </Link>
        </div>

        <div className="product-grid">
          {renderProductCards(flashDeals, true)}
        </div>
      </section>

      {/* BEST SELLERS */}
      <section className="featured-section">
        <div className="section-heading">
          <div>
            <span className="small-heading">
              {t("customerFavourites")}
            </span>

            <h2>{t("bestSellers")}</h2>
          </div>

          <Link to="/best-sellers">
            {t("viewAll")} →
          </Link>
        </div>

        <p className="no-products">
          {t("bestSellersDescription")}
        </p>
      </section>

      {/* REGULAR PRODUCTS */}
      <section className="featured-section">
        <div className="section-heading">
          <div>
            <span className="small-heading">
              {t("handpickedForYou")}
            </span>

            <h2>{t("regularProducts")}</h2>
          </div>

          <Link to="/shop">
            {t("shopAll")} →
          </Link>
        </div>

        <div className="product-grid">
          {renderProductCards(filteredProducts)}
        </div>

        {filteredProducts.length === 0 && (
          <p className="no-products">
            {t("noMatchingProducts")}
          </p>
        )}
      </section>

      {/* NEW ARRIVALS */}
      <section className="arrival-banner">
        <div className="arrival-content">
          <span>{t("justArrived")}</span>

          <h2>
            {t("newSeasonHeading")}
            <br />
            {t("newPossibilities")}
          </h2>

          <p>{t("arrivalDescription")}</p>

          <Link to="/shop" className="arrival-btn">
            {t("discoverNewArrivals")} →
          </Link>
        </div>

        <div className="arrival-side">
          <span>{t("the")}</span>
          <h2>{t("new")}</h2>
          <h3>{t("collection")}</h3>
          <span>{t("isHere")} ✦</span>
        </div>
      </section>

      {/* BENEFITS */}
      <section className="benefits-section">
        <div>
          <span>🚚</span>
          <h3>{t("easyDelivery")}</h3>
          <p>{t("deliveryDescription")}</p>
        </div>

        <div>
          <span>↩</span>
          <h3>{t("easyReturns")}</h3>
          <p>{t("returnsDescription")}</p>
        </div>

        <div>
          <span>♡</span>
          <h3>{t("qualityProducts")}</h3>
          <p>{t("qualityDescription")}</p>
        </div>
      </section>

      {/* DISCOUNT BANNER */}
      <section className="discount-banner">
        <div className="discount-content">
          <span className="discount-label">
            {t("limitedTimeOffer")}
          </span>

          <h2>{t("littleMoreStyle")}</h2>

          <h1 className="savings-heading">
            {t("moreSavings")}
          </h1>

          <p>{t("discountDescription")}</p>

          <Link to="/top-deals" className="discount-btn">
            {t("exploreOffers")} →
          </Link>
        </div>

        <div className="discount-highlight">
          <h2>
            {t("upTo")} 30% {t("off")}
          </h2>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="dashboard-footer">
        <div className="footer-image">
          <div className="footer-image-text">
            <h2>{t("styleDefinesYou")}</h2>

            <p>{t("footerDescription")}</p>

            <Link to="/shop">
              {t("exploreNow")} →
            </Link>
          </div>

          <div className="footer-bottom">
            <h2>ZAYLO</h2>

            <p>{t("footerTagline")}</p>

            <p>{t("copyright")}</p>
          </div>
        </div>
      </footer>

    </div>
  );
}

export default HomePage;
