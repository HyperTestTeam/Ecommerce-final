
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

const getImage = (product) => {
  const image =
    product.product_images?.[0]?.image ||
    product.images?.[0] ||
    product.image ||
    "";

  return resolveMediaUrl(image);
};

function FlashDeals() {
  const { t } = useTranslation();
  const outletContext = useOutletContext() || {};
  const { addToCart } = outletContext;

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadDeals = async () => {
      try {
        const response = await fetchFlashDeals();

        const data = Array.isArray(response)
          ? response
          : response?.results || response?.data || [];

        if (active) setProducts(data);
      } catch (err) {
        console.error(err);
        if (active) {
          setError(err.message || t("unableToLoadDeals"));
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDeals();

    return () => {
      active = false;
    };
  }, [t]);

  const formatPrice = (price) =>
    Number(price || 0).toLocaleString("en-IN");

  const handleAddToCart = (product) => {
    if (Number(product.stock_quantity || 0) <= 0) {
      alert(t("soldOutAlert"));
      return;
    }

    if (addToCart) {
      addToCart(product);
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

          <p>
            {t("flashHeroDescription")}
          </p>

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

        {!loading && !error && products.length === 0 && (
          <div className="flash-empty">
            <Zap size={45} />

            <h3>{t("noFlashDeals")}</h3>

            <p>{t("newOffersComingSoon")}</p>

            <Link to="/shop">{t("exploreShopAll")}</Link>
          </div>
        )}

        {!loading && !error && products.length > 0 && (
          <div className="flash-grid">
            {products.map((product) => {
              const name =
                product.product_name ||
                product.name ||
                "ZAYLO Product";

              const price = Number(product.selling_price || 0);
              const mrp = Number(product.mrp || 0);

              const discount =
                mrp > price && mrp > 0
                  ? Math.round(((mrp - price) / mrp) * 100)
                  : 0;

              const soldOut =
                Number(product.stock_quantity || 0) <= 0;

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
