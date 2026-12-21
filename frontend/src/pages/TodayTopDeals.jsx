
import React, { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Flame,
  Clock3,
  ShoppingBag,
  ArrowRight,
  Zap,
  Tag,
  Sparkles,
} from "lucide-react";
import { resolveMediaUrl } from "../utils/api.js";
import { fetchTodayTopDeals } from "../utils/store.js";
import "./TodayTopDeals.css";

const getProductImage = (product) => {
  const image =
    product.product_images?.[0]?.image ||
    product.images?.[0] ||
    product.image ||
    "";

  return resolveMediaUrl(image);
};

function TodayTopDeals() {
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
          setError(err.message || t("unableToLoadTodayDeals"));
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDeals();

    return () => {
      active = false;
    };
  }, []);

  const formatPrice = (price) =>
    Number(price || 0).toLocaleString("en-IN");

  const getDiscount = (product) => {
    const mrp = Number(product.mrp || 0);
    const sellingPrice = Number(product.selling_price || 0);

    if (mrp <= sellingPrice || mrp <= 0) return 0;

    return Math.round(((mrp - sellingPrice) / mrp) * 100);
  };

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
        name: product.product_name || product.name,
      })
    );
  };

  return (
    <main className="today-deals-page">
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

          <a href="#today-deals-products" className="today-deals-cta">
            {t("exploreTodaysDeals")}
            <ArrowRight size={18} />
          </a>

          <div className="today-deals-highlight">
            <Zap size={19} />
            <span>{t("exclusiveOffersLimitedStock")}</span>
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

            <p>{t("todayDealsSectionDescription")}</p>
          </div>

          <Link to="/shop" className="today-deals-view-all">
            {t("shopAll")}
            <ArrowRight size={17} />
          </Link>
        </div>

        {loading && (
          <div className="today-deals-message">
            {t("loadingTodaysDeals")}
          </div>
        )}

        {!loading && error && (
          <div className="today-deals-message">{error}</div>
        )}

        {!loading && !error && products.length === 0 && (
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

        {!loading && !error && products.length > 0 && (
          <div className="today-deals-grid">
            {products.map((product, index) => {
              const name =
                product.product_name ||
                product.name ||
                "ZAYLO Product";

              const price = Number(product.selling_price || 0);
              const mrp = Number(product.mrp || 0);
              const discount = getDiscount(product);

              const soldOut =
                Number(product.stock_quantity || 0) <= 0;

              return (
                <article
                  className="today-deals-card"
                  key={product.product_id || product.id}
                >
                  <Link
                    to={`/product/${product.product_id}`}
                    className="today-deals-image"
                  >
                    {getProductImage(product) ? (
                      <img
                        src={getProductImage(product)}
                        alt={name}
                        loading="lazy"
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

                  <div className="today-deals-card-content">
                    <span className="today-deals-brand">
                      {product.brand || "ZAYLO"}
                    </span>

                    <Link
                      to={`/product/${product.product_id}`}
                      className="today-deals-name"
                    >
                      {name}
                    </Link>

                    <div className="today-deals-price-row">
                      <div className="today-deals-prices">
                        <strong>₹{formatPrice(price)}</strong>

                        {mrp > price && (
                          <del>₹{formatPrice(mrp)}</del>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={soldOut}
                        onClick={() => handleAddToCart(product)}
                        aria-label={t("addProductToCart", { name })}
                      >
                        <ShoppingBag size={17} />
                      </button>
                    </div>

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
