
import React, { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Zap,
  Clock,
  ShoppingBag,
  ArrowRight,
  Flame,
  Tag,
} from "lucide-react";

import { resolveMediaUrl } from "../utils/api.js";
import { fetchFlashDeals } from "../utils/store.js";
import "./FlashDeals.css";

import PageBanner from "../components/PageBanner.jsx";
import ProductQuantityControl from "../components/ProductQuantityControl.jsx";

// ==========================================
// PRODUCT IMAGE
// Uses product_images relationship only
// ==========================================

const getImage = (product) => {
  const productImages = Array.isArray(product?.product_images)
    ? product.product_images
    : [];

  const imageItem = productImages.find(
    (item) => item?.image
  );

  const imageUrl = imageItem?.image;

  if (!imageUrl || typeof imageUrl !== "string") {
    return "";
  }

  return resolveMediaUrl(imageUrl);
};

// ==========================================
// DEAL DATE HELPERS
// ==========================================

const getDealStart = (product) => {
  const value = product.flash_deal_start;
  return value ? new Date(value).getTime() : null;
};

const getDealEnd = (product) => {
  const value = product.flash_deal_end;
  return value ? new Date(value).getTime() : null;
};

// ==========================================
// COUNTDOWN FORMAT
// ==========================================

const formatCountdown = (endTime, currentTime) => {
  const difference = Math.max(0, endTime - currentTime);

  const days = Math.floor(
    difference / (1000 * 60 * 60 * 24)
  );

  const hours = Math.floor(
    (difference / (1000 * 60 * 60)) % 24
  );

  const minutes = Math.floor(
    (difference / (1000 * 60)) % 60
  );

  const seconds = Math.floor(
    (difference / 1000) % 60
  );

  return {
    days: String(days).padStart(2, "0"),
    hours: String(hours).padStart(2, "0"),
    minutes: String(minutes).padStart(2, "0"),
    seconds: String(seconds).padStart(2, "0"),
  };
};

// ==========================================
// FLASH DEALS PAGE
// ==========================================

function FlashDeals() {
  const { t } = useTranslation();

  const outletContext = useOutletContext() || {};
  const { addToCart } = outletContext;

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [currentTime, setCurrentTime] = useState(Date.now());

  // ==========================================
  // COUNTDOWN TIMER
  // ==========================================

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // ==========================================
  // FETCH FLASH DEAL PRODUCTS
  // ==========================================

  useEffect(() => {
    let active = true;

    const loadDeals = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetchFlashDeals();

        const data = Array.isArray(response)
          ? response
          : response?.results || response?.data || [];

        // Debug API response
        console.log("FLASH DEAL PRODUCT DATA:", data);

        if (active) {
          setProducts(data);
        }
      } catch (err) {
        console.error("Flash Deals loading error:", err);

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

  // ==========================================
  // ACTIVE FLASH DEALS
  // ==========================================

  const activeProducts = products.filter((product) => {
    const startTime = getDealStart(product);
    const endTime = getDealEnd(product);

    // Future deals should not appear yet.
    if (
      startTime &&
      !Number.isNaN(startTime) &&
      currentTime < startTime
    ) {
      return false;
    }

    // Expired deals should disappear automatically.
    if (
      endTime &&
      !Number.isNaN(endTime) &&
      currentTime >= endTime
    ) {
      return false;
    }

    return true;
  });

  // ==========================================
  // PRICE FORMAT
  // ==========================================

  const formatPrice = (price) =>
    Number(price || 0).toLocaleString("en-IN");

  // ==========================================
  // ADD TO CART
  // ==========================================

  const handleAddToCart = (product) => {
    if (Number(product.stock_quantity || 0) <= 0) {
      alert(t("soldOutAlert"));
      return;
    }

    const dealPrice = Number(
      product.flash_deal_price ||
      product.selling_price ||
      0
    );

    const cartProduct = {
      ...product,
      selling_price: dealPrice,
      price: dealPrice,
    };

    if (addToCart) {
      addToCart(cartProduct);
      return;
    }

    alert(
      t("productSelectedAlert", {
        name: product.product_name || product.name,
      })
    );
  };

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <main className="flash-page">

      {/* PAGE BANNER */}
      <PageBanner
        image="/banners/zaylo-dark-flash-deals.jpg"
        title="Flash Deals - Limited Time Offers"
        to="/shop"
      />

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

        {/* LOADING */}
        {loading && (
          <div className="flash-message">
            {t("loadingAmazingDeals")}
          </div>
        )}

        {/* ERROR */}
        {!loading && error && (
          <div className="flash-message">
            {error}
          </div>
        )}

        {/* EMPTY */}
        {!loading && !error && activeProducts.length === 0 && (
          <div className="flash-empty">

            <Zap size={45} />

            <h3>{t("noFlashDeals")}</h3>

            <p>{t("newOffersComingSoon")}</p>

            <Link to="/shop">
              {t("exploreShopAll")}
            </Link>

          </div>
        )}

        {/* PRODUCT GRID */}
        {!loading && !error && activeProducts.length > 0 && (
          <div className="flash-grid">

            {activeProducts.slice(0, 4).map((product) => {

              const name =
                product.product_name ||
                product.name ||
                "ZAYLO Product";

              const productId =
                product.product_id || product.id;

              // Flash deal price
              const price = Number(
                product.flash_deal_price ||
                product.selling_price ||
                0
              );

              // Original selling price
              const originalPrice = Number(
                product.selling_price || 0
              );

              // MRP
              const mrp = Number(product.mrp || 0);

              const discount =
                mrp > price && mrp > 0
                  ? Math.round(
                      ((mrp - price) / mrp) * 100
                    )
                  : 0;

              const soldOut =
                Number(product.stock_quantity || 0) <= 0;

              const endTime = getDealEnd(product);

              const validEndTime =
                endTime && !Number.isNaN(endTime);

              const countdown = validEndTime
                ? formatCountdown(endTime, currentTime)
                : null;

              // Pass flash deal price to cart control.
              const cartProduct = {
                ...product,
                selling_price: price,
                price,
              };

              const productImage = getImage(product);

              return (
                <article
                  className="flash-card"
                  key={productId}
                >

                  {/* PRODUCT IMAGE */}
                  <Link
                    to={`/product/${productId}`}
                    className="flash-image-wrap"
                  >

                    {productImage ? (
                      <>
                        <img
                          src={productImage}
                          alt={name}
                          loading="lazy"
                          onError={(event) => {
                            event.currentTarget.style.display = "none";

                            const fallback =
                              event.currentTarget.nextElementSibling;

                            if (fallback) {
                              fallback.style.display = "flex";
                            }
                          }}
                        />

                        <div
                          className="flash-no-image"
                          style={{ display: "none" }}
                        >
                          <ShoppingBag size={36} />
                        </div>
                      </>
                    ) : (
                      <div className="flash-no-image">
                        <ShoppingBag size={36} />
                      </div>
                    )}

                    <span className="flash-deal-badge">
                      <Zap size={13} fill="currentColor" />
                      FLASH DEAL
                    </span>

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

                  {/* PRODUCT DETAILS */}
                  <div className="flash-card-details">

                    <span className="flash-brand">
                      {product.brand || "ZAYLO"}
                    </span>

                    <Link
                      to={`/product/${productId}`}
                      className="flash-product-name"
                    >
                      {name}
                    </Link>

                    {/* COUNTDOWN */}
                    <div className="flash-countdown">

                      <div className="flash-countdown-heading">
                        <Clock size={15} />
                        <span>Deal ends in</span>
                      </div>

                      {countdown ? (
                        <div className="flash-timer-units">

                          <div className="flash-time-box">
                            <strong>{countdown.days}</strong>
                            <small>Days</small>
                          </div>

                          <span>:</span>

                          <div className="flash-time-box">
                            <strong>{countdown.hours}</strong>
                            <small>Hours</small>
                          </div>

                          <span>:</span>

                          <div className="flash-time-box">
                            <strong>{countdown.minutes}</strong>
                            <small>Min</small>
                          </div>

                          <span>:</span>

                          <div className="flash-time-box">
                            <strong>{countdown.seconds}</strong>
                            <small>Sec</small>
                          </div>

                        </div>
                      ) : (
                        <span className="flash-timer-unavailable">
                          Timer unavailable
                        </span>
                      )}

                    </div>

                    {/* PRICE */}
                    <div className="flash-price-row">

                      <div>
                        <strong>
                          ₹{formatPrice(price)}
                        </strong>

                        {originalPrice > price && (
                          <del>
                            ₹{formatPrice(originalPrice)}
                          </del>
                        )}

                        {originalPrice <= price && mrp > price && (
                          <del>
                            ₹{formatPrice(mrp)}
                          </del>
                        )}
                      </div>

                      {/* QUANTITY CONTROL */}
                      {soldOut ? (
                        <span className="flash-sold-label">
                          {t("soldOut")}
                        </span>
                      ) : (
                        <ProductQuantityControl
                          product={cartProduct}
                        />
                      )}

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
