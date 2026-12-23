
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import "./landingpage.css";
import TrendingNow from "./TrendingNow";

const slides = [
  "/slide%201.png",
  "/slide%202.png",
  "/slide%203.png",
];

function LandingPage() {
  const { t } = useTranslation();

  const [currentSlide, setCurrentSlide] = useState(0);
  const [searchText, setSearchText] = useState("");

  const navigate = useNavigate();

  const goToLogin = () => {
    navigate("/login");
  };

  const handleLandingSearch = (event) => {
    event.preventDefault();
    const query = searchText.trim();
    navigate(query ? `/login?search=${encodeURIComponent(query)}` : "/login");
  };

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const categories = [
    {
      name: t("mensFashion"),
      image:
        "https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=800&q=85",
      tag: t("styleForHim"),
    },
    {
      name: t("womensFashion"),
      image:
        "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=800&q=85",
      tag: t("dressCollection"),
    },
    {
      name: t("kidsFashion"),
      image:
        "https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=800&q=85",
      tag: t("littleStyles"),
    },
    {
      name: t("electronics"),
      image:
        "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=85",
      tag: t("techPicks"),
    },
    {
      name: t("mobilesAccessories"),
      image:
        "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=85",
      tag: t("smartChoices"),
    },
    {
      name: t("homeKitchen"),
      image:
        "https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=800&q=85",
      tag: t("forYourHome"),
    },
    {
      name: t("beautyPersonalCare"),
      image:
        "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=800&q=85",
      tag: t("beautyPicks"),
    },
    {
      name: t("footwear"),
      image:
        "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=85",
      tag: t("stepInStyle"),
    },
  ];

  const moods = [
    {
      name: t("electronics"),
      pieces: `30 ${t("pieces")}`,
      image:
        "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1200&q=85",
      className: "mood-electronics",
    },
    {
      name: t("fashion"),
      pieces: `35 ${t("pieces")}`,
      image:
        "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=85",
      className: "mood-fashion",
    },
    {
      name: t("homeKitchen"),
      pieces: `30 ${t("pieces")}`,
      image:
        "https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=900&q=85",
      className: "mood-home",
    },
    {
      name: t("beautyPersonalCare"),
      pieces: `25 ${t("pieces")}`,
      image:
        "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=900&q=85",
      className: "mood-beauty",
    },
    {
      name: t("footwear"),
      pieces: `20 ${t("pieces")}`,
      image:
        "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=85",
      className: "mood-footwear",
    },
    {
      name: t("accessories"),
      pieces: `20 ${t("pieces")}`,
      image:
        "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=85",
      className: "mood-accessories",
    },
    {
      name: t("groceryLifestyle"),
      pieces: `20 ${t("pieces")}`,
      image:
        "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=85",
      className: "mood-grocery",
    },
    {
      name: t("sportsFitness"),
      pieces: `20 ${t("pieces")}`,
      image:
        "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=900&q=85",
      className: "mood-sports",
    },
  ];

  const benefits = [
    {
      icon: "🚚",
      title: t("freeShipping"),
      subtitle: t("ordersOver999"),
    },
    {
      icon: "💳",
      title: t("securePayments"),
      subtitle: t("secureCheckout"),
    },
    {
      icon: "↺",
      title: t("easyReturns"),
      subtitle: t("hassleFreeReturns"),
    },
    {
      icon: "🎧",
      title: t("support247"),
      subtitle: t("wereHereToHelp"),
    },
  ];

  return (
    <div className="home-page">
      <header className="landing-topbar">
        <button type="button" className="landing-brand" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="ZAYLO home">
          <img src="/zaylo-logo.png" alt="ZAYLO" />
        </button>
        <form className="landing-search" onSubmit={handleLandingSearch}>
          <span aria-hidden="true">⌕</span>
          <input value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Search products, styles..." aria-label="Search products" />
          <button type="submit">Search</button>
        </form>
        <div className="landing-auth-actions">
          <button type="button" className="landing-login" onClick={() => navigate("/login")}>Login</button>
          <button type="button" className="landing-signup" onClick={() => navigate("/signup")}>Sign Up</button>
        </div>
      </header>
      <main>
        {/* HERO SECTION */}
        <section
          className="hero"
          style={{
            backgroundImage: `url("${slides[currentSlide]}")`,
          }}
        >
          <div className="hero-copy">
            <div className="eyebrow">
              <i></i>
              {t("everydayThoughtfullyFound")}
            </div>

            <h1>ZAYLO</h1>

            <h2>{t("goodThingsEveryDay")}</h2>

            <div className="hero-buttons">
              <button
                type="button"
                className="zaylo-btn explore-unique"
                onClick={goToLogin}
              >
                <span className="explore-btn-content">
                  <strong>{t("exploreCollection")}</strong>
                </span>

                <span className="explore-btn-arrow">↗</span>
              </button>

              <button
                type="button"
                className="zaylo-btn browse-unique"
                onClick={goToLogin}
              >
                <span className="browse-btn-icon">✳</span>

                <span className="browse-btn-text">
                  {t("browseCategories")}
                </span>

                <span className="browse-btn-arrow">⟶</span>
              </button>
            </div>

            <small>
              ✓ &nbsp;{t("secureShoppingEssentials")}
            </small>
          </div>

          {/* SLIDER DOTS */}
          <div className="slider-dots">
            {slides.map((slide, index) => (
              <button
                key={slide}
                type="button"
                aria-label={t("showSlide", {
                  number: index + 1,
                })}
                className={currentSlide === index ? "active" : ""}
                onClick={() => setCurrentSlide(index)}
              />
            ))}
          </div>
        </section>

        {/* FOUR SHOPPING BENEFITS */}
        <section className="benefits-bar" id="shop" aria-label="Shopping benefits">
          {benefits.map((item, index) => (
            <div className="benefit-wrapper" key={index}>
              <div className={`benefit-item benefit-card-${index + 1}`}>
                <div className={`benefit-icon ${index === 1 ? "green" : ""}`} aria-hidden="true">
                  {item.icon}
                </div>
                <div className="benefit-text">
                  <strong>{item.title}</strong>
                  <span>{item.subtitle}</span>
                </div>
              </div>
            </div>
          ))}
        </section>

        {/* SHOP BY MOOD */}
        <section className="shop-mood-section">
          <div className="shop-mood-container">
            <div className="shop-mood-header">
              <div>
                <span className="shop-mood-label">
                  {t("shopByMood")}
                </span>

                <h2>{t("somethingForEveryCorner")}</h2>
              </div>

              <button
                type="button"
                className="shop-mood-browse"
                onClick={goToLogin}
              >
                {t("browseAll")} <span>→</span>
              </button>
            </div>

            <div className="shop-mood-grid">
              {moods.map((mood) => (
                <button
                  type="button"
                  className={`mood-card ${mood.className}`}
                  key={mood.className}
                  onClick={goToLogin}
                >
                  <img
                    src={mood.image}
                    alt={mood.name}
                    loading="lazy"
                  />

                  <div className="mood-card-overlay"></div>

                  <div className="mood-card-content">
                    <h3>{mood.name}</h3>
                    <p>{mood.pieces}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* TRENDING PRODUCTS */}
     

        {/* SHOP BY CATEGORY */}
        <section className="shop-categories" id="categories">
          <div className="category-heading">
            <div>
              <span className="category-label">
                {t("findYourFavourites")}
              </span>

              <h2 className="categories-title">
                {t("shopByCategory")}<span>.</span>
              </h2>
            </div>

            <button
              type="button"
              className="category-view-all"
              onClick={goToLogin}
            >
              {t("viewAll")} <span>↗</span>
            </button>
          </div>

          <div className="category-cards category-image-grid">
            {categories.map((item, index) => (
              <button
                type="button"
                className="category-image-card"
                key={index}
                onClick={goToLogin}
              >
                <div className="category-image-wrap">
                  <img
                    src={item.image}
                    alt={item.name}
                    loading="lazy"
                  />

                  <span className="category-image-tag">
                    {item.tag}
                  </span>

                  <span className="category-image-arrow">
                    ↗
                  </span>
                </div>

                <div className="category-image-info">
                  <h3>{item.name}</h3>
                  <span>{t("exploreCollection").toUpperCase()}</span>
                </div>
              </button>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

export default LandingPage;
