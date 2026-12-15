import { useEffect, useMemo, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, ShoppingBag, Sparkles } from "lucide-react";

import { fetchProducts } from "../utils/store.js";
import {
  calculateDiscount,
  getActualPrice,
  getProductId,
  getProductImages,
  getProductName,
  getProductPrice,
  getProductStock,
} from "../utils/productHelpers.js";
import "./CategoryPage.css";

const CATEGORY_META = {
  Fashion: {
    eyebrow: "ZAYLO ATELIER",
    title: "Fashion Collection",
    subtitle:
      "Curated silhouettes, everyday layers, and elevated festive styles crafted for your wardrobe.",
    accent: "gold-crimson",
  },
  Footwear: {
    eyebrow: "ZAYLO STEP STUDIO",
    title: "Footwear Edit",
    subtitle:
      "Everyday sneakers, refined loafers, and statement pairs built for comfort and poise.",
    accent: "gold-emerald",
  },
  Electronics: {
    eyebrow: "ZAYLO TECH",
    title: "Electronics & Audio",
    subtitle:
      "Smart essentials, crisp audio gear, and modern devices designed for daily life.",
    accent: "gold-indigo",
  },
  "Home & Living": {
    eyebrow: "ZAYLO LIVING",
    title: "Home & Living",
    subtitle:
      "Warm textures, timeless accents, and thoughtful essentials for every corner of home.",
    accent: "gold-amber",
  },
  Beauty: {
    eyebrow: "ZAYLO GLOW",
    title: "Beauty & Care",
    subtitle:
      "Nourishing skincare, signature fragrances, and clean beauty rituals.",
    accent: "gold-rose",
  },
  Accessories: {
    eyebrow: "ZAYLO SIGNATURES",
    title: "Accessories",
    subtitle:
      "Sunglasses, watches, bags, and finishing touches that complete every look.",
    accent: "gold-plum",
  },
};

function CategoryPage({ category }) {
  const { t } = useTranslation();
  const outletContext = useOutletContext() || {};
  const { addToCart } = outletContext;

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedSubcategory, setSelectedSubcategory] = useState("All");
  const [sortOrder, setSortOrder] = useState("featured");

  useEffect(() => {
    let active = true;

    const loadProducts = async () => {
      try {
        setLoading(true);
        setError("");
        const response = await fetchProducts();
        const list = Array.isArray(response)
          ? response
          : response?.results || response?.products || [];

        const categoryProducts = list.filter(
          (item) =>
            item &&
            item.status !== false &&
            String(item.category || "").trim().toLowerCase() ===
              category.toLowerCase()
        );

        if (active) {
          setProducts(categoryProducts);
          setSelectedSubcategory("All");
        }
      } catch (err) {
        if (active) {
          setError(err?.message || "Unable to load products.");
          setProducts([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadProducts();
    window.addEventListener("zaylo-products-updated", loadProducts);

    return () => {
      active = false;
      window.removeEventListener("zaylo-products-updated", loadProducts);
    };
  }, [category]);

  const subcategories = useMemo(() => {
    const subs = products
      .map((item) => String(item.subcategory || "").trim())
      .filter(Boolean);
    return ["All", ...new Set(subs)];
  }, [products]);

  const visibleProducts = useMemo(() => {
    let list = [...products];

    if (selectedSubcategory !== "All") {
      list = list.filter(
        (item) =>
          String(item.subcategory || "").trim().toLowerCase() ===
          selectedSubcategory.toLowerCase()
      );
    }

    if (sortOrder === "low-high") {
      list.sort((a, b) => getProductPrice(a) - getProductPrice(b));
    } else if (sortOrder === "high-low") {
      list.sort((a, b) => getProductPrice(b) - getProductPrice(a));
    } else if (sortOrder === "newest") {
      list.sort(
        (a, b) =>
          new Date(b.created_at || 0).getTime() -
          new Date(a.created_at || 0).getTime()
      );
    }

    return list;
  }, [products, selectedSubcategory, sortOrder]);

  const meta = CATEGORY_META[category] || {
    eyebrow: "ZAYLO COLLECTION",
    title: category,
    subtitle: `Explore curated ${category} products from ZAYLO.`,
    accent: "gold-emerald",
  };

  return (
    <main className={`category-page ${meta.accent}`}>
      <section className="category-hero">
        <div className="category-hero-copy">
          <span className="category-hero-eyebrow">
            <Sparkles size={15} />
            {meta.eyebrow}
          </span>
          <h1>{meta.title}</h1>
          <p>{meta.subtitle}</p>
        </div>

        <div className="category-hero-actions">
          <div className="category-count-pill">
            <strong>{products.length}</strong>
            <span>{category} Finds</span>
          </div>
          <Link to="/shop" className="category-shop-all-link">
            {t("shopAll", { defaultValue: "Shop All" })}
            <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      <section className="category-toolbar">
        <div className="category-sub-pills">
          {subcategories.map((sub) => (
            <button
              key={sub}
              type="button"
              className={`category-sub-pill ${
                selectedSubcategory === sub ? "active" : ""
              }`}
              onClick={() => setSelectedSubcategory(sub)}
            >
              {sub}
            </button>
          ))}
        </div>

        <select
          className="category-sort-select"
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}
        >
          <option value="featured">
            {t("sortFeatured", { defaultValue: "Featured" })}
          </option>
          <option value="low-high">
            {t("priceLowHigh", { defaultValue: "Price: Low to High" })}
          </option>
          <option value="high-low">
            {t("priceHighLow", { defaultValue: "Price: High to Low" })}
          </option>
          <option value="newest">
            {t("newestFirst", { defaultValue: "Newest First" })}
          </option>
        </select>
      </section>

      {loading ? (
        <div className="category-empty-state">
          <h3>{t("loadingProducts", { defaultValue: "Loading products..." })}</h3>
        </div>
      ) : error ? (
        <div className="category-empty-state">
          <h3>{t("unableToLoadProducts", { defaultValue: "Unable to load products" })}</h3>
          <p>{error}</p>
        </div>
      ) : visibleProducts.length === 0 ? (
        <div className="category-empty-state">
          <ShoppingBag size={38} />
          <h3>No {category} products available yet</h3>
          <p>Check back soon or explore our full catalog.</p>
          <Link to="/shop" className="category-empty-btn">
            {t("shopAll", { defaultValue: "Explore Shop All" })}
          </Link>
        </div>
      ) : (
        <section className="category-products-grid">
          {visibleProducts.map((product, index) => {
            const id = getProductId(product);
            const name = getProductName(product);
            const images = getProductImages(product);
            const price = getProductPrice(product);
            const mrp = getActualPrice(product);
            const discount = calculateDiscount(price, mrp);
            const soldOut = getProductStock(product) <= 0;

            return (
              <article className="category-product-card" key={id || `${name}-${index}`}>
                <Link
                  to={id ? `/product/${encodeURIComponent(id)}` : "/shop"}
                  className="category-product-img"
                >
                  {images[0] ? (
                    <img src={images[0]} alt={name} loading="lazy" />
                  ) : (
                    <div className="category-no-img">
                      <ShoppingBag size={30} />
                      <span>No Image</span>
                    </div>
                  )}

                  {product.subcategory && (
                    <span className="category-sub-tag">{product.subcategory}</span>
                  )}

                  {discount > 0 && (
                    <span className="category-discount-tag">
                      {discount}% {t("off", { defaultValue: "OFF" })}
                    </span>
                  )}

                  {soldOut && (
                    <span className="category-soldout-tag">
                      {t("soldOut", { defaultValue: "Sold Out" })}
                    </span>
                  )}
                </Link>

                <div className="category-product-body">
                  <span className="category-brand-label">
                    {product.brand || "ZAYLO"}
                  </span>

                  <Link to={id ? `/product/${encodeURIComponent(id)}` : "/shop"}>
                    <h3>{name}</h3>
                  </Link>

                  {product.description && (
                    <p className="category-product-desc">{product.description}</p>
                  )}

                  <div className="category-product-footer">
                    <div className="category-price-group">
                      <strong>₹{price.toLocaleString("en-IN")}</strong>
                      {mrp > price && <del>₹{mrp.toLocaleString("en-IN")}</del>}
                    </div>

                    <button
                      type="button"
                      className="category-add-btn"
                      disabled={soldOut}
                      onClick={() => addToCart?.(product)}
                      aria-label={`Add ${name} to cart`}
                    >
                      {soldOut ? "Sold Out" : "+ Add"}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}

export default CategoryPage;
