
import React, { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Trophy,
  ShoppingBag,
  ArrowRight,
  Star,
  Award,
  TrendingUp,
} from "lucide-react";
import { resolveMediaUrl } from "../utils/api.js";
import { fetchProducts } from "../utils/store.js";
import "./BestSellers.css";

const getImage = (product) => {
  const image =
    product.product_images?.[0]?.image ||
    product.images?.[0] ||
    product.image ||
    "";

  return resolveMediaUrl(image);
};

function BestSellers() {
  const { t } = useTranslation();
  const outletContext = useOutletContext() || {};
  const { addToCart } = outletContext;

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadBestSellers = async () => {
      try {
        const response = await fetchProducts();

        const data = Array.isArray(response)
          ? response
          : response?.results || response?.data || [];

        const bestSellers = data.filter((product) => {
          const status = product.status;

          const published =
            status === undefined ||
            status === null ||
            status === true ||
            status === 1 ||
            status === "Published" ||
            status === "published";

          return (
            published &&
            (
              product.is_best_seller === true ||
              product.is_best_seller === 1 ||
              product.is_best_seller === "true"
            )
          );
        });

        if (active) setProducts(bestSellers);
      } catch (err) {
        console.error("Best sellers error:", err);

        if (active) {
          setError(err.message || t("unableToLoadBestSellers"));
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadBestSellers();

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
    <main className="bestsellers-page">
      <section className="bestsellers-hero">
        <div className="bestsellers-hero-content">
          <span className="bestsellers-eyebrow">
            <Trophy size={16} />
            {t("customerFavourites")}
          </span>

          <h1>
            {t("bestSellersHeroTitle")} <span>{t("bestSellersHeroHighlight")}</span>
            <br />
            {t("lovedByEveryone")}
          </h1>

          <p>
            {t("bestSellersHeroDescription")}
          </p>

          <Link to="/shop" className="bestsellers-shop-btn">
            {t("discoverCollection")}
            <ArrowRight size={18} />
          </Link>

          <div className="bestsellers-stats">
            <div>
              <Award size={20} />
              <span>{t("topPicks")}</span>
            </div>

            <div>
              <Star size={20} />
              <span>{t("customerFavourites")}</span>
            </div>

            <div>
              <TrendingUp size={20} />
              <span>{t("mostPopular")}</span>
            </div>
          </div>
        </div>

        <div className="bestsellers-hero-visual">
          <div className="bestsellers-orbit orbit-one"></div>
          <div className="bestsellers-orbit orbit-two"></div>

          <div className="bestsellers-trophy">
            <Trophy size={110} strokeWidth={1.2} />
          </div>

          <span className="bestsellers-floating floating-one">
            #1
          </span>

          <span className="bestsellers-floating floating-two">
            {t("topRated")}
          </span>
        </div>
      </section>

      <section className="bestsellers-products">
        <div className="bestsellers-section-header">
          <div>
            <span className="bestsellers-section-label">
              {t("peoplesChoice")}
            </span>

            <h2>{t("bestSellers")}</h2>

            <p>
              {t("bestSellersSectionDescription")}
            </p>
          </div>

          <Link to="/shop" className="bestsellers-view-all">
            {t("viewAllProducts")}
            <ArrowRight size={17} />
          </Link>
        </div>

        {loading && (
          <div className="bestsellers-message">
            {t("loadingBestSellers")}
          </div>
        )}

        {!loading && error && (
          <div className="bestsellers-message">
            {error}
          </div>
        )}

        {!loading && !error && products.length === 0 && (
          <div className="bestsellers-empty">
            <Trophy size={48} />

            <h3>{t("bestSellersComingSoon")}</h3>

            <p>
              {t("mostLovedProducts")}
            </p>

            <Link to="/shop">
              {t("shopAll")}
            </Link>
          </div>
        )}

        {!loading && !error && products.length > 0 && (
          <div className="bestsellers-grid">
            {products.map((product, index) => {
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
                  className="bestsellers-card"
                  key={product.product_id || product.id}
                >
                  <Link
                    to={`/product/${product.product_id}`}
                    className="bestsellers-image-wrap"
                  >
                    {getImage(product) ? (
                      <img
                        src={getImage(product)}
                        alt={name}
                        loading="lazy"
                      />
                    ) : (
                      <div className="bestsellers-no-image">
                        <ShoppingBag size={38} />
                      </div>
                    )}

                    <span className="bestsellers-rank">
                      #{String(index + 1).padStart(2, "0")}
                    </span>

                    {discount > 0 && (
                      <span className="bestsellers-discount">
                        {discount}% {t("off")}
                      </span>
                    )}

                    {soldOut && (
                      <span className="bestsellers-sold">
                        {t("soldOut")}
                      </span>
                    )}
                  </Link>

                  <div className="bestsellers-card-content">
                    <div className="bestsellers-brand">
                      {product.brand || "ZAYLO"}
                    </div>

                    <Link
                      to={`/product/${product.product_id}`}
                      className="bestsellers-name"
                    >
                      {name}
                    </Link>

                    <div className="bestsellers-price-row">
                      <div className="bestsellers-prices">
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
                        onClick={() => handleAddToCart(product)}
                        aria-label={t("addProductToCart", { name })}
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

export default BestSellers;
