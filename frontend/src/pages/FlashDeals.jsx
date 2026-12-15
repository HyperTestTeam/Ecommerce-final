
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Zap,
  Clock,
  ShoppingBag,
  ArrowRight,
  Flame,
  Tag,
} from "lucide-react";
import { fetchFlashDeals } from "../utils/store.js";
import "./FlashDeals.css";

const API_BASE = "http://127.0.0.1:8000";

const getImage = (product) => {
  let image =
    product.product_images?.[0]?.image ||
    product.images?.[0] ||
    product.image ||
    "";

  if (!image) return "";

  if (image.startsWith("http") || image.startsWith("data:")) {
    return image;
  }

  return `${API_BASE}${image.startsWith("/") ? "" : "/"}${image}`;
};

const getDealEndTime = (product) => {
  const value = product.flash_deal_end || product.offer_ends_at;

  if (!value) return null;

  const timestamp = new Date(value).getTime();

  return Number.isNaN(timestamp) ? null : timestamp;
};

const isDealActive = (product, currentTime) => {
  const startValue = product.flash_deal_start;
  const endTime = getDealEndTime(product);
  const dealPrice = Number(product.flash_deal_price);

  if (!startValue || !endTime || !Number.isFinite(dealPrice)) {
    return false;
  }

  const startTime = new Date(startValue).getTime();

  return (
    !Number.isNaN(startTime) &&
    startTime <= currentTime &&
    currentTime < endTime &&
    dealPrice > 0
  );
};

const formatPrice = (price) =>
  Number(price || 0).toLocaleString("en-IN");

const getCountdown = (endTime, currentTime) => {
  const difference = Math.max(0, endTime - currentTime);

  const days = Math.floor(difference / (1000 * 60 * 60 * 24));
  const hours = Math.floor(
    (difference / (1000 * 60 * 60)) % 24
  );
  const minutes = Math.floor(
    (difference / (1000 * 60)) % 60
  );
  const seconds = Math.floor((difference / 1000) % 60);

  return [
    days > 0 ? `${days}d` : null,
    `${String(hours).padStart(2, "0")}h`,
    `${String(minutes).padStart(2, "0")}m`,
    `${String(seconds).padStart(2, "0")}s`,
  ]
    .filter(Boolean)
    .join(" : ");
};

function FlashDeals() {
  const { t } = useTranslation();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentTime, setCurrentTime] = useState(Date.now());

  // Update countdown every second.
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Fetch active Flash Deals from Django.
  useEffect(() => {
    let active = true;

    const loadDeals = async () => {
      try {
        const response = await fetchFlashDeals();

        const data = Array.isArray(response)
          ? response
          : response?.results || response?.data || [];

        if (active) {
          setProducts(data);
          setError("");
        }
      } catch (err) {
        console.error(err);

        if (active) {
          setError(err.message || t("unableToLoadDeals"));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadDeals();

    return () => {
      active = false;
    };
  }, [t]);

  // Remove expired deals automatically from the displayed list.
  const activeProducts = products.filter((product) =>
    isDealActive(product, currentTime)
  );

  const handleAddToCart = (product) => {
    if (Number(product.stock_quantity || 0) <= 0) {
      alert(t("soldOutAlert"));
      return;
    }

    alert(
      t("productSelectedAlert", {
        name: product.product_name || product.name,
      })
    );
  };

  return (
    <main className="flash-page">
      {/* HERO */}
      <section className="flash-hero">
        <div className="flash-hero-content">
          <span className="flash-eyebrow">
            <Zap size={15} fill="currentColor" />
            {t("exclusiveLimitedOffers")}
          </span>

          <h1>
            {t("flash")} <span>{t("dealsTitle")}</span>
            <br />
            {t("unmissablePrices")}
          </h1>

          <p>{t("flashHeroDescription")}</p>

          <Link to="/shop" className="flash-shop-btn">
            {t("exploreAllProducts")}
            <ArrowRight size={18} />
          </Link>
        </div>

        <div className="flash-hero-art">
          <div className="flash-glow"></div>

          <div className="flash-circle">
            <Zap size={105} fill="currentColor" />
          </div>

          <span className="flash-art-label">
            {t("hotDeals")}
          </span>

          <span className="flash-art-small">
            {t("limitedOffers")}
          </span>
        </div>

        <div className="flash-hero-bottom">
          <span>
            <Flame size={16} /> {t("hottestOffers")}
          </span>

          <span>
            <Clock size={16} /> {t("limitedStock")}
          </span>

          <span>
            <Tag size={16} /> {t("amazingDiscounts")}
          </span>
        </div>
      </section>

      {/* DEALS SECTION */}
      <section className="flash-products-section">
        <div className="flash-section-header">
          <div>
            <span className="flash-section-label">
              {t("dontMissOut")}
            </span>

            <h2>{t("todaysFlashDeals")}</h2>

            <p>{t("handpickedDeals")}</p>
          </div>

          <Link to="/shop" className="flash-view-all">
            {t("shopAll")}
            <ArrowRight size={17} />
          </Link>
        </div>

        {loading && (
          <div className="flash-message">
            {t("loadingAmazingDeals")}
          </div>
        )}

        {!loading && error && (
          <div className="flash-message">{error}</div>
        )}

        {!loading && !error && activeProducts.length === 0 && (
          <div className="flash-empty">
            <Zap size={45} />

            <h3>{t("noFlashDeals")}</h3>

            <p>{t("newOffersComingSoon")}</p>

            <Link to="/shop">{t("exploreShopAll")}</Link>
          </div>
        )}

        {!loading && !error && activeProducts.length > 0 && (
          <div className="flash-grid">
            {activeProducts.map((product) => {
              const name =
                product.product_name ||
                product.name ||
                "ZAYLO Product";

              // Flash Deal price is separate from normal selling price.
              const price = Number(product.flash_deal_price || 0);
              const mrp = Number(product.mrp || 0);

              const discount =
                mrp > price && mrp > 0
                  ? Math.round(((mrp - price) / mrp) * 100)
                  : 0;

              const soldOut =
                Number(product.stock_quantity || 0) <= 0;

              const endTime = getDealEndTime(product);

              return (
                <article
                  className="flash-card"
                  key={product.product_id || product.id}
                >
                  <Link
                    to={`/product/${product.product_id}`}
                    className="flash-image-wrap"
                  >
                    {getImage(product) ? (
                      <img
                        src={getImage(product)}
                        alt={name}
                        loading="lazy"
                      />
                    ) : (
                      <div className="flash-no-image">
                        <ShoppingBag size={36} />
                      </div>
                    )}

                    {discount > 0 && (
                      <span className="flash-discount">
                        {discount}% {t("off")}
                      </span>
                    )}

                    {soldOut && (
                      <span className="flash-sold">
                        {t("soldOut")}
                      </span>
                    )}
                  </Link>

                  <div className="flash-card-details">
                    <span className="flash-brand">
                      {product.brand || "ZAYLO"}
                    </span>

                    <Link
                      to={`/product/${product.product_id}`}
                      className="flash-product-name"
                    >
                      {name}
                    </Link>

                    {endTime && (
                      <div className="flash-countdown">
                        <Clock size={14} />
                        <span>
                          {getCountdown(endTime, currentTime)}
                        </span>
                      </div>
                    )}

                    <div className="flash-price-row">
                      <div>
                        <strong>₹{formatPrice(price)}</strong>

                        {mrp > price && (
                          <del>₹{formatPrice(mrp)}</del>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={soldOut}
                        onClick={() => handleAddToCart(product)}
                        aria-label={t("addToCart")}
                      >
                        {soldOut ? "×" : "+"}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

export default FlashDeals;
