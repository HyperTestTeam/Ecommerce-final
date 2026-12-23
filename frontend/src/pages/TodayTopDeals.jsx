
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Flame,
  ArrowRight,
  Zap,
  Sparkles,
  Trophy,
  Clock3,
} from "lucide-react";

import { resolveMediaUrl } from "../utils/api.js";
import { fetchTodayTopDeals } from "../utils/store.js";

import "./TodayTopDeals.css";
import "./TrendingNow.css";

import PageBanner from "../components/PageBanner.jsx";
import ProductQuantityControl from "../components/ProductQuantityControl.jsx";

// ==========================================
// 24 HOURS DEAL TIMER CONFIGURATION
// ==========================================

const DEAL_DURATION = 24 * 60 * 60 * 1000;
const DEAL_STORAGE_KEY = "zaylo_today_top_deal_expiry";

// ==========================================
// GET SAVED EXPIRY DATA
// ==========================================

const getSavedDealExpiries = () => {
  try {
    return JSON.parse(
      localStorage.getItem(DEAL_STORAGE_KEY) || "{}"
    );
  } catch (error) {
    console.error("Deal expiry storage error:", error);
    return {};
  }
};

// ==========================================
// FORMAT COUNTDOWN
// ==========================================

const formatRemainingTime = (milliseconds) => {
  const totalSeconds = Math.max(
    0,
    Math.floor(milliseconds / 1000)
  );

  const hours = Math.floor(totalSeconds / 3600);

  const minutes = Math.floor(
    (totalSeconds % 3600) / 60
  );

  const seconds = totalSeconds % 60;

  return {
    hours: String(hours).padStart(2, "0"),
    minutes: String(minutes).padStart(2, "0"),
    seconds: String(seconds).padStart(2, "0"),
  };
};

// ==========================================
// PRODUCT IMAGE
// ==========================================

const getProductImage = (product) => {
  const image =
    product.product_images?.[0]?.image ||
    product.images?.[0] ||
    product.image ||
    "";

  return resolveMediaUrl(image);
};

// ==========================================
// PRODUCT CATEGORY
// ==========================================

const getProductCategory = (product) => {
  const category =
    product.category?.name ||
    product.category_name ||
    product.category ||
    product.brand ||
    "ZAYLO";

  return typeof category === "string"
    ? category
    : "ZAYLO";
};

// ==========================================
// TODAY TOP DEALS PAGE
// ==========================================

function TodayTopDeals() {
  const { t } = useTranslation();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Live countdown time
  const [currentTime, setCurrentTime] = useState(Date.now());

  // Saved product expiry times
  const [dealExpiries, setDealExpiries] = useState(
    getSavedDealExpiries
  );

  // ==========================================
  // COUNTDOWN TIMER - UPDATE EVERY SECOND
  // ==========================================

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // ==========================================
  // FETCH TODAY TOP DEALS
  // ==========================================

  useEffect(() => {
    let active = true;

    const loadDeals = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetchTodayTopDeals();

        const data = Array.isArray(response)
          ? response
          : response?.results || response?.data || [];

        if (active) {
          setProducts(data);
        }
      } catch (err) {
        console.error("Today's top deals error:", err);

        if (active) {
          setError(
            err.message || t("unableToLoadTodayDeals")
          );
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

  // ==========================================
  // INITIALIZE 24-HOUR EXPIRY
  // ==========================================

  useEffect(() => {
    if (!products.length) return;

    const saved = getSavedDealExpiries();
    const updated = { ...saved };

    products.forEach((product) => {
      const id = String(
        product.product_id || product.id
      );

      if (!id || id === "undefined") return;

      // Start timer only once.
      // Refresh chesina timer reset avvadu.
      if (!updated[id]) {
        updated[id] = Date.now() + DEAL_DURATION;
      }
    });

    localStorage.setItem(
      DEAL_STORAGE_KEY,
      JSON.stringify(updated)
    );

    setDealExpiries(updated);
  }, [products]);

  // ==========================================
  // FILTER EXPIRED PRODUCTS
  // ==========================================

  const activeProducts = products.filter((product) => {
    const id = String(
      product.product_id || product.id
    );

    const expiry = dealExpiries[id];

    return expiry && currentTime < expiry;
  });

  // ==========================================
  // PRICE FORMAT
  // ==========================================

  const formatPrice = (price) =>
    Number(price || 0).toLocaleString("en-IN");

  // ==========================================
  // DISCOUNT
  // ==========================================

  const getDiscount = (product) => {
    const mrp = Number(product.mrp || 0);

    const sellingPrice = Number(
      product.selling_price || 0
    );

    if (mrp <= sellingPrice || mrp <= 0) {
      return 0;
    }

    return Math.round(
      ((mrp - sellingPrice) / mrp) * 100
    );
  };

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <main className="today-deals-page">

      {/* PAGE BANNER */}

      <PageBanner
        image="/banners/zaylo-dark-top-deals.jpg"
        title="Today's Top Deals"
        anchor="#today-deals-products"
      />

      {/* PRODUCTS SECTION */}

      <section
        className="today-deals-products"
        id="today-deals-products"
      >

        <div className="today-deals-section-header">

          <div>
            <span className="today-deals-section-label">
              {t("dontMissOut")}
            </span>

            <h2>
              {t("dealsOfTheDay")}
              <Flame size={27} />
            </h2>

            <p>
              {t("todayDealsSectionDescription")}
            </p>
          </div>

          <Link
            to="/shop"
            className="today-deals-view-all"
          >
            {t("shopAll")}
            <ArrowRight size={17} />
          </Link>

        </div>

        {/* LOADING */}

        {loading && (
          <div className="today-deals-message">
            {t("loadingTodaysDeals")}
          </div>
        )}

        {/* ERROR */}

        {!loading && error && (
          <div className="today-deals-message">
            {error}
          </div>
        )}

        {/* EMPTY */}

        {!loading &&
          !error &&
          activeProducts.length === 0 && (
            <div className="today-deals-empty">

              <div className="today-deals-empty-icon">
                <Flame size={42} />
              </div>

              <h3>{t("noDealsAvailableToday")}</h3>

              <p>{t("newDealsComingSoon")}</p>

              <Link to="/shop">
                {t("exploreAllProducts")}
                <ArrowRight size={17} />
              </Link>

            </div>
          )}

        {/* PRODUCT GRID */}

        {!loading &&
          !error &&
          activeProducts.length > 0 && (
            <div className="today-deals-grid">

              {activeProducts.slice(0, 4).map(
                (product, index) => {

                  const name =
                    product.product_name ||
                    product.name ||
                    "ZAYLO Product";

                  const productId =
                    product.product_id || product.id;

                  const id = String(productId);

                  const price = Number(
                    product.selling_price || 0
                  );

                  const mrp = Number(
                    product.mrp || 0
                  );

                  const discount = getDiscount(product);

                  const soldOut =
                    Number(product.stock_quantity || 0) <= 0;

                  const image = getProductImage(product);

                  const category =
                    getProductCategory(product);

                  const fallbackImage =
                    `/banners/zaylo-sample-product-${(index % 4) + 1}.jpg`;

                  // 24 HOURS COUNTDOWN

                  const expiry = dealExpiries[id];

                  const remainingTime = expiry
                    ? Math.max(0, expiry - currentTime)
                    : 0;

                  const countdown =
                    formatRemainingTime(remainingTime);

                  return (
                    <article
                      className="today-deals-card"
                      key={productId}
                    >

                      {/* PRODUCT IMAGE */}

                      <Link
                        to={`/product/${productId}`}
                        className="today-deals-image"
                      >

                        {image ? (
                          <img
                            src={image}
                            alt={name}
                            loading="lazy"
                            onError={(event) => {
                              event.currentTarget.onerror = null;
                              event.currentTarget.src =
                                fallbackImage;
                            }}
                          />
                        ) : (
                          <img
                            className="today-deals-fallback-image"
                            src={fallbackImage}
                            alt={name}
                            loading="lazy"
                          />
                        )}

                        {/* DISCOUNT BADGE */}

                        {discount > 0 && (
                          <span className="today-deals-discount">
                            {discount}% {t("off")}
                          </span>
                        )}

                        {/* SOLD OUT */}

                        {soldOut && (
                          <span className="today-deals-soldout">
                            {t("soldOut")}
                          </span>
                        )}

                      </Link>

                      {/* PRODUCT DETAILS */}

                      <div className="today-deals-card-content">

                        {/* CATEGORY */}

                        <span className="today-deals-brand">
                          {category}
                        </span>

                        {/* PRODUCT NAME */}

                        <Link
                          to={`/product/${productId}`}
                          className="today-deals-name"
                        >
                          {name}
                        </Link>

                        {/* 24 HOURS COUNTDOWN */}

                        <div className="today-deals-countdown">

                          <Clock3 size={15} />

                          <span>Deal ends in</span>

                          <strong>
                            {countdown.hours}:
                            {countdown.minutes}:
                            {countdown.seconds}
                          </strong>

                        </div>

                        {/* PRICE + QUANTITY */}

                        <div className="today-deals-price-row">

                          <div className="today-deals-prices">

                            <strong>
                              ₹{formatPrice(price)}
                            </strong>

                            {mrp > price && (
                              <del>
                                ₹{formatPrice(mrp)}
                              </del>
                            )}

                          </div>

                          {soldOut ? (
                            <span className="today-deals-soldout-label">
                              {t("soldOut")}
                            </span>
                          ) : (
                            <ProductQuantityControl
                              product={product}
                            />
                          )}

                        </div>

                      </div>

                    </article>
                  );
                }
              )}

            </div>
          )}

      </section>

      {/* EXPLORE MORE COLLECTIONS */}

      <section
        className="trending-quick-links deals-quick-links"
        aria-label="Explore collections"
      >

        <div className="trending-quick-links-heading">

          <span>EXPLORE MORE</span>

          <h2>Shop Our Featured Collections</h2>

          <p>
            Choose a collection to explore the latest ZAYLO picks and offers.
          </p>

        </div>

        <div className="trending-quick-links-grid">

          <Link
            to="/trending"
            className="trending-quick-card trending-quick-card-purple"
          >
            <span className="trending-quick-icon">
              <Sparkles size={25} />
            </span>

            <span className="trending-quick-kicker">
              FRESH PICKS
            </span>

            <strong>Trending Now</strong>

            <small>What everyone loves</small>

            <ArrowRight
              size={19}
              className="trending-quick-arrow"
            />
          </Link>

          <Link
            to="/flash-deals"
            className="trending-quick-card trending-quick-card-orange"
          >
            <span className="trending-quick-icon">
              <Zap size={25} />
            </span>

            <span className="trending-quick-kicker">
              LIMITED TIME
            </span>

            <strong>Flash Deals</strong>

            <small>Big savings, short time</small>

            <ArrowRight
              size={19}
              className="trending-quick-arrow"
            />
          </Link>

          <Link
            to="/top-deals"
            className="trending-quick-card trending-quick-card-gold"
          >
            <span className="trending-quick-icon">
              <Flame size={25} />
            </span>

            <span className="trending-quick-kicker">
              TODAY ONLY
            </span>

            <strong>Today's Top Deals</strong>

            <small>Handpicked daily offers</small>

            <ArrowRight
              size={19}
              className="trending-quick-arrow"
            />
          </Link>

        </div>

      </section>

    </main>
  );
}

export default TodayTopDeals;
