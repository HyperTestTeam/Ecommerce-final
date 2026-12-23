
import React, { useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { resolveMediaUrl } from "../utils/api.js";
import { fetchTrendingProducts } from "../utils/store.js";
import {
  ShoppingBag,
  Star,
  ArrowRight,
  ArrowLeft,
  Sparkles, Zap, Trophy, Flame,
} from "lucide-react";
import "./TrendingNow.css";
import PageBanner from "../components/PageBanner.jsx";
import ProductQuantityControl from "../components/ProductQuantityControl.jsx";
import { calculateDiscount, getActualPrice, getProductId, getProductPrice, getProductStock } from "../utils/productHelpers.js";

const getProductName = (product) =>
  product.product_name || product.name || "ZAYLO Product";

const getProductImages = (product) => {
  let images = [];

  if (Array.isArray(product.product_images)) {
    images = product.product_images.map((item) =>
      typeof item === "string" ? item : item.image
    );
  } else if (Array.isArray(product.images)) {
    images = product.images;
  } else if (product.image) {
    images = [product.image];
  }

  return images
    .filter(Boolean)
    .map((image) => resolveMediaUrl(image))
    .filter(Boolean);
};

const isPublished = (product) => {
  const status = product.status;

  if (status === undefined || status === null) return true;

  return (
    status === true ||
    status === 1 ||
    status === "Published" ||
    status === "published"
  );
};

function TrendingNow() {
  const navigate = useNavigate();
  const location = useLocation();
  const isStandalonePage = location.pathname === "/trending";
  const { t } = useTranslation();
  const outletContext = useOutletContext() || {};
  const { addToCart } = outletContext;

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadTrendingProducts = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetchTrendingProducts();

        const allProducts = Array.isArray(response)
          ? response
          : response?.results || response?.data || [];

        const trendingProducts = allProducts.filter(
          (product) => isPublished(product)
        );

        if (active) {
          setProducts(trendingProducts);
        }
      } catch (err) {
        console.error("Trending products error:", err);

        if (active) {
          setError(err.message || t("unableToLoadTrendingProducts"));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadTrendingProducts();

    return () => {
      active = false;
    };
  }, []);

  const handleAddToCart = (product) => {
    const stock = Number(product.stock_quantity ?? 0);

    if (stock <= 0) {
      alert(t("productCurrentlySoldOut"));
      return;
    }

    if (addToCart) {
      addToCart(product);
      return;
    }

    navigate("/login");
  };

  const formatPrice = (price) =>
    Number(price || 0).toLocaleString("en-IN");

  const handleViewAll = () => {
    navigate("/shop");
  };

  return (
    <section className={`trending-section ${isStandalonePage ? "trending-standalone-page" : ""}`}>
      {isStandalonePage && (
        <PageBanner image="/banners/zaylo-dark-trending-now.jpg" title="Trending Now - Shop the Hottest Picks" to="/shop" />
      )}
      {isStandalonePage && (
        <section className="trending-quick-links" aria-label="Explore collections">
          <div className="trending-quick-links-heading">
            <span>EXPLORE MORE</span>
            <h2>Find Your Next Favourite</h2>
            <p>Shop the collections picked for you by ZAYLO.</p>
          </div>
          <div className="trending-quick-links-grid">
            <Link to="/trending" className="trending-quick-card trending-quick-card-purple">
              <span className="trending-quick-icon"><Sparkles size={25}/></span>
              <span className="trending-quick-kicker">FRESH PICKS</span>
              <strong>Trending Now</strong>
              <small>What everyone loves</small>
              <ArrowRight size={19} className="trending-quick-arrow"/>
            </Link>
            <Link to="/flash-deals" className="trending-quick-card trending-quick-card-orange">
              <span className="trending-quick-icon"><Zap size={25}/></span>
              <span className="trending-quick-kicker">LIMITED TIME</span>
              <strong>Flash Deals</strong>
              <small>Big savings, short time</small>
              <ArrowRight size={19} className="trending-quick-arrow"/>
            </Link>
            <Link to="/best-sellers" className="trending-quick-card trending-quick-card-blue">
              <span className="trending-quick-icon"><Trophy size={25}/></span>
              <span className="trending-quick-kicker">CUSTOMER FAVOURITES</span>
              <strong>Best Sellers</strong>
              <small>Most-loved products</small>
              <ArrowRight size={19} className="trending-quick-arrow"/>
            </Link>
            <Link to="/top-deals" className="trending-quick-card trending-quick-card-gold">
              <span className="trending-quick-icon"><Flame size={25}/></span>
              <span className="trending-quick-kicker">TODAY ONLY</span>
              <strong>Today's Top Deals</strong>
              <small>Handpicked daily offers</small>
              <ArrowRight size={19} className="trending-quick-arrow"/>
            </Link>
          </div>
        </section>
      )}
      <div className="trending-container">
        <div className="trending-header">
          <div className="trending-heading">
            <span className="trending-label">
              {t("mostLovedThisWeek")}
            </span>

            <h2>{t("trendingNow")}</h2>
          </div>

          <button
            type="button"
            className="trending-view-all"
            onClick={handleViewAll}
          >
            {isStandalonePage ? "View All Products" : t("viewAll")}
            <ArrowRight size={17} />
          </button>
        </div>

        {loading && (
          <div className="trending-message">
            {t("loadingTrendingProducts")}
          </div>
        )}

        {!loading && error && (
          <div className="trending-message">{error}</div>
        )}

        {!loading && !error && products.length === 0 && (
          <div className="trending-message">
            <ShoppingBag size={30} />

            <h3>{t("noTrendingProductsYet")}</h3>

            <p>{t("selectTrendingProductsInAdmin")}</p>
          </div>
        )}

        {!loading && !error && products.length > 0 && (
          <div className="trending-grid shop-product-grid">
            {products.slice(0, 4).map((product, index) => {
              const name = getProductName(product);
              const images = getProductImages(product);
              const price = getProductPrice(product);
              const oldPrice = getActualPrice(product);
              const discount = calculateDiscount(price, oldPrice);
              const soldOut = getProductStock(product) <= 0;
              const productId = getProductId(product);
              return (
                <article className="product-card trending-product-card" key={productId || `${name}-${index}`}>
                  <Link to={productId ? `/product/${encodeURIComponent(productId)}` : "/shop"} className="product-image-wrapper">
                    {images.length > 0 ? <img src={images[0]} alt={name} loading="lazy" onError={(event) => { event.currentTarget.style.display = "none"; }} /> :
                      <div className="shop-product-no-image"><ShoppingBag size={28} /><span>{t("noImage")}</span></div>}
                    <span className="card-tag">{product.category || "Trending"}</span>
                    {discount > 0 && <span className="discount-badge">{discount}% {t("off")}</span>}
                    {soldOut && <span className="sold-out-badge">{t("soldOut")}</span>}
                  </Link>
                  <div className="product-info">
                    <div className="brand-rating">
                      <span className="brand">{product.brand || "ZAYLO"}</span>
                      {product.rating && <span className="rating">★ {product.rating}</span>}
                    </div>
                    <Link to={productId ? `/product/${encodeURIComponent(productId)}` : "/shop"}><h3 className="product-name">{name}</h3></Link>
                    {product.description && <p className="shop-product-description">{product.description}</p>}
                    <div className="price-action">
                      <div className="price-wrap">
                        <span className="current-price">₹{price.toLocaleString("en-IN")}</span>
                        {oldPrice > price && <span className="old-price">₹{oldPrice.toLocaleString("en-IN")}</span>}
                      </div>
                      <ProductQuantityControl product={product} />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

      </div>
    </section>
  );
}

export default TrendingNow;
