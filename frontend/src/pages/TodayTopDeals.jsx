
import React, { useEffect, useMemo, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { useTranslation } from "react-i18next";

import {
  Flame,
  ShoppingBag,
  ArrowRight,
  Zap,
  Tag,
  Sparkles,
  Clock3,
} from "lucide-react";

import { resolveMediaUrl } from "../utils/api.js";
import { fetchTodayTopDeals } from "../utils/store.js";
import "./TodayTopDeals.css";

// ==========================================
// PRODUCT IMAGE
// ONLY product_images RELATIONSHIP
// ==========================================

const getProductImage = (product) => {
  const images = Array.isArray(product?.product_images)
    ? product.product_images
    : [];

  const firstValidImage = images.find((item) => {
    const image =
      typeof item === "string"
        ? item
        : item?.image ||
          item?.image_url ||
          item?.url;

    return (
      typeof image === "string" &&
      image.trim().length > 0
    );
  });

  if (!firstValidImage) {
    return "";
  }

  const image =
    typeof firstValidImage === "string"
      ? firstValidImage
      : firstValidImage.image ||
        firstValidImage.image_url ||
        firstValidImage.url;

  return resolveMediaUrl(image);
};

// ==========================================
// TOP DEAL ACTIVE STATUS
// ==========================================

const isTopDealActive = (product, currentTime) => {
  if (
    product?.is_today_top_deal !== true ||
    !product?.today_top_deal_end
  ) {
    return false;
  }

  const expiryTime = new Date(
    product.today_top_deal_end
  ).getTime();

  if (!Number.isFinite(expiryTime)) {
    return false;
  }

  return expiryTime > currentTime;
};

// ==========================================
// COUNTDOWN FORMATTER
// ==========================================

const formatRemainingTime = (endTime, currentTime) => {
  const expiryTime = new Date(endTime).getTime();

  if (!Number.isFinite(expiryTime)) {
    return "00:00:00";
  }

  const remaining = Math.max(
    0,
    Math.floor((expiryTime - currentTime) / 1000)
  );

  const hours = Math.floor(remaining / 3600);

  const minutes = Math.floor(
    (remaining % 3600) / 60
  );

  const seconds = remaining % 60;

  return `${String(hours).padStart(2, "0")}:${String(
    minutes
  ).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
};

// ==========================================
// COMPONENT
// ==========================================

function TodayTopDeals() {
  const { t } = useTranslation();

  const outletContext = useOutletContext() || {};

  const { addToCart } = outletContext;

  const [products, setProducts] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [now, setNow] = useState(Date.now());

  // ==========================================
  // FETCH TODAY'S TOP DEALS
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
          const currentTime = Date.now();

          const activeDeals = data.filter((product) =>
            isTopDealActive(product, currentTime)
          );

          setProducts(activeDeals);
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
  // LIVE COUNTDOWN
  // ==========================================

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // ==========================================
  // REMOVE EXPIRED DEALS
  // ==========================================

  const activeProducts = useMemo(() => {
    return products.filter((product) =>
      isTopDealActive(product, now)
    );
  }, [products, now]);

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
  // ADD TO CART
  // ==========================================

  const handleAddToCart = (product) => {
    if (Number(product.stock_quantity || 0) <= 0) {
      alert(t("productCurrentlySoldOut"));
      return;
    }

    if (addToCart) {
      addToCart(product);
      return;
    }

    alert(
      t("productSelected", {
        name:
          product.product_name ||
          product.name,
      })
    );
  };

  // ==========================================
  // UI
  // ==========================================

  return (
    <main className="today-deals-page">

      {/* HERO SECTION */}

      <section className="today-deals-hero">
        <div className="today-deals-glow glow-one"></div>

        <div className="today-deals-glow glow-two"></div>

        <div className="today-deals-hero-content">
          <span className="today-deals-eyebrow">
            <Sparkles size={16} />
            {t("handpickedForToday")}
          </span>

          <h1>
            {t("todaysTop")}
            <br />
            <span>{t("dealsTitle")}</span>
          </h1>

          <p>{t("todayDealsHeroDescription")}</p>

          <a
            href="#today-deals-products"
            className="today-deals-cta"
          >
            {t("exploreTodaysDeals")}
            <ArrowRight size={18} />
          </a>

          <div className="today-deals-highlight">
            <Zap size={19} />
            <span>
              {t("exclusiveOffersLimitedStock")}
            </span>
          </div>
        </div>

        <div className="today-deals-hero-art">
          <div className="today-deals-ring ring-one"></div>

          <div className="today-deals-ring ring-two"></div>

          <div className="today-deals-flame">
            <Flame size={105} strokeWidth={1.3} />
          </div>

          <div className="today-deals-floating deal-float-one">
            <Tag size={16} />
            {t("hotDeal")}
          </div>

          <div className="today-deals-floating deal-float-two">
            <Zap size={16} />
            {t("todayOnly")}
          </div>
        </div>
      </section>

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

              <h3>
                {t("noDealsAvailableToday")}
              </h3>

              <p>
                {t("newDealsComingSoon")}
              </p>

              <Link to="/shop">
                {t("exploreAllProducts")}
                <ArrowRight size={17} />
              </Link>
            </div>
          )}

        {/* ACTIVE DEAL PRODUCTS */}

        {!loading &&
          !error &&
          activeProducts.length > 0 && (
            <div className="today-deals-grid">

              {activeProducts.map((product, index) => {
                const productId =
                  product.product_id || product.id;

                const name =
                  product.product_name ||
                  product.name ||
                  "ZAYLO Product";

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

                return (
                  <article
                    className="today-deals-card"
                    key={productId}
                  >
                    {/* PRODUCT IMAGE */}

                    <Link
                      to={`/product/${encodeURIComponent(
                        productId
                      )}`}
                      className="today-deals-image"
                    >
                      {image ? (
                        <img
                          src={image}
                          alt={name}
                          loading="lazy"
                          onError={(event) => {
                            event.currentTarget.onerror = null;
                            event.currentTarget.style.display =
                              "none";
                          }}
                        />
                      ) : (
                        <div className="today-deals-no-image">
                          <ShoppingBag size={38} />
                        </div>
                      )}

                      <span className="today-deals-hot-badge">
                        <Flame size={13} />
                        {t("todaysPick")}
                      </span>

                      {discount > 0 && (
                        <span className="today-deals-discount">
                          {discount}% {t("off")}
                        </span>
                      )}

                      {soldOut && (
                        <span className="today-deals-soldout">
                          {t("soldOut")}
                        </span>
                      )}

                      <span className="today-deals-number">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </Link>

                    {/* PRODUCT DETAILS */}

                    <div className="today-deals-card-content">

                      <span className="today-deals-brand">
                        {product.brand || "ZAYLO"}
                      </span>

                      <Link
                        to={`/product/${encodeURIComponent(
                          productId
                        )}`}
                        className="today-deals-name"
                      >
                        {name}
                      </Link>

                      {/* PRICE */}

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

                        <button
                          type="button"
                          disabled={soldOut}
                          onClick={() =>
                            handleAddToCart(product)
                          }
                          aria-label={t(
                            "addProductToCart",
                            { name }
                          )}
                        >
                          <ShoppingBag size={17} />
                        </button>
                      </div>

                      {/* TOP DEAL COUNTDOWN */}

                      <div className="today-deals-countdown">
                        <div className="today-deals-countdown-label">
                          <Clock3 size={15} />
                          <span>Deal ends in</span>
                        </div>

                        <strong>
                          {formatRemainingTime(
                            product.today_top_deal_end,
                            now
                          )}
                        </strong>
                      </div>

                      {/* STOCK STATUS */}

                      <div className="today-deals-stock">
                        <span></span>

                        {soldOut
                          ? t("currentlyUnavailable")
                          : t("dealAvailable")}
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

export default TodayTopDeals;
