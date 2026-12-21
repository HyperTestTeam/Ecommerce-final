
import { useEffect, useMemo, useState } from "react";
import {
  Link,
  useNavigate,
  useOutletContext,
  useSearchParams,
} from "react-router-dom";
import { useTranslation } from "react-i18next";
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
import {
  ChevronLeft,
  ChevronRight,
  ShoppingBag,
  RefreshCw,
} from "lucide-react";
import "./ShopAll.css";

const categories = [
  "Electronics",
  "Fashion",
  "Home & Living",
  "Beauty",
  "Footwear",
  "Accessories",
  "Mobiles",
  "Kitchen",
];

const PAGE_SIZE = 12;

const getProductBrand = (product) =>
  product?.brand ||
  product?.quality_fabric_type ||
  product?.fabric_type ||
  "ZAYLO";

const getProductTag = (product, t) => {
  if (product?.is_flash_deal) return t("flashDealTag");
  if (product?.is_today_top_deal) return t("dealOfDay");
  if (product?.is_trending) return t("trending");
  if (product?.is_new_arrival) return t("newArrival");
  return t("curatedPick");
};

const normalizeProducts = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.products)) return data.products;
  return [];
};

const ShopAll = ({ initialCategory = "All Categories" }) => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const outletContext = useOutletContext() || {};
  const { addToCart } = outletContext;

  const urlCategory = searchParams.get("category") || initialCategory;
  const urlSearch = searchParams.get("search") || searchParams.get("q") || "";
  const urlProduct = searchParams.get("product") || "";

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const selectedCategory = urlCategory || "All Categories";

  const [selectedBrand, setSelectedBrand] =
    useState("All brands");

  const [sortOrder, setSortOrder] = useState("featured");
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    if (urlProduct) {
      navigate(`/product/${encodeURIComponent(urlProduct)}`, { replace: true });
    }
  }, [urlProduct, navigate]);

  useEffect(() => {
    let isMounted = true;

    const loadProducts = async () => {
      try {
        setLoading(true);
        setLoadError("");

        const response = await fetchProducts();
        const backendProducts = normalizeProducts(response);

        const publishedProducts = backendProducts.filter(
          (product) => product && product.status !== false
        );

        if (isMounted) {
          setProducts(publishedProducts);
        }
      } catch (error) {
        console.error("Shop All products error:", error);

        if (isMounted) {
          setProducts([]);
          setLoadError(
            error?.message || t("storeConnectionError")
          );
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadProducts();

    window.addEventListener("zaylo-products-updated", loadProducts);

    return () => {
      isMounted = false;
      window.removeEventListener(
        "zaylo-products-updated",
        loadProducts
      );
    };
  }, [t]);

  const brands = useMemo(
    () => [
      ...new Set(
        products
          .map(getProductBrand)
          .filter((brand) => brand && brand !== "ZAYLO")
      ),
    ],
    [products]
  );

  const categoryCounts = useMemo(
    () =>
      categories.map((category) => ({
        name: category,
        count: products.filter(
          (product) =>
            product.category?.toLowerCase() === category.toLowerCase()
        ).length,
      })),
    [products]
  );

  const filteredProducts = useMemo(() => {
    let result = [...products];

    if (selectedCategory !== "All Categories") {
      result = result.filter(
        (product) =>
          product.category?.toLowerCase() ===
          selectedCategory.toLowerCase()
      );
    }

    if (selectedBrand !== "All brands") {
      result = result.filter(
        (product) => getProductBrand(product) === selectedBrand
      );
    }

    if (urlSearch.trim()) {
      const q = urlSearch.trim().toLowerCase();
      result = result.filter((product) => {
        const haystack = [
          getProductName(product),
          getProductBrand(product),
          product?.category,
          product?.subcategory,
          product?.description,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return haystack.includes(q);
      });
    }

    if (sortOrder === "low-high") {
      result.sort((a, b) => getProductPrice(a) - getProductPrice(b));
    } else if (sortOrder === "high-low") {
      result.sort((a, b) => getProductPrice(b) - getProductPrice(a));
    } else if (sortOrder === "newest") {
      result.sort(
        (a, b) =>
          new Date(b.created_at || 0).getTime() -
          new Date(a.created_at || 0).getTime()
      );
    }

    return result;
  }, [products, selectedCategory, selectedBrand, urlSearch, sortOrder]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProducts.length / PAGE_SIZE)
  );

  const validPage = Math.min(currentPage, totalPages);
  const startIndex = (validPage - 1) * PAGE_SIZE;

  const visibleProducts = filteredProducts.slice(
    startIndex,
    startIndex + PAGE_SIZE
  );

  const changePage = (page) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const resetPage = () => setCurrentPage(1);

  const handleCategoryChange = (category) => {
    const nextParams = new URLSearchParams(searchParams);
    if (category === "All Categories") {
      nextParams.delete("category");
      const query = nextParams.toString();
      navigate(query ? `/shop?${query}` : "/shop", { replace: true });
    } else {
      nextParams.set("category", category);
      setSearchParams(nextParams, { replace: true });
    }
    resetPage();
  };

  const handleBrandChange = (event) => {
    const value = event.target.value;

    if (value.startsWith("__page:")) {
      const route = value.replace("__page:", "");
      setSelectedBrand("All brands");
      navigate(route);
      return;
    }

    setSelectedBrand(value);
    resetPage();
  };

  const handleSortChange = (event) => {
    setSortOrder(event.target.value);
    resetPage();
  };

  const getPageNumbers = () => {
    const pages = [];
    const start = Math.max(1, validPage - 2);
    const end = Math.min(totalPages, validPage + 2);

    for (let page = start; page <= end; page++) {
      pages.push(page);
    }

    return pages;
  };

  const categoryTranslationKeys = {
    Electronics: "electronics",
    Fashion: "fashion",
    "Home & Living": "homeLiving",
    Beauty: "beauty",
    Footwear: "footwear",
    Accessories: "accessories",
    Mobiles: "mobiles",
    Kitchen: "kitchen",
  };

  return (
    <div className="shop-all-page">
      <div className="shop-all-header">
        <div className="header-text">
          <p className="eyebrow">
            {t("theZayloEdit")} / {filteredProducts.length} {t("products")}
          </p>

          <h1>
            {selectedCategory !== "All Categories"
              ? t(categoryTranslationKeys[selectedCategory] || selectedCategory, {
                  defaultValue: selectedCategory,
                })
              : t("shopAll")}
          </h1>
        </div>

        <div className="header-controls">
          <span className="showing-text">
            {filteredProducts.length > 0
              ? `${t("showing")} ${startIndex + 1}–${Math.min(
                  startIndex + PAGE_SIZE,
                  filteredProducts.length
                )} ${t("of")} ${filteredProducts.length} ${t("finds")}`
              : `${t("showing")} 0 ${t("finds")}`}
          </span>

          <select
            className="sort-dropdown"
            value={sortOrder}
            onChange={handleSortChange}
          >
            <option value="featured">{t("sortFeatured")}</option>
            <option value="low-high">{t("priceLowHigh")}</option>
            <option value="high-low">{t("priceHighLow")}</option>
            <option value="newest">{t("newestFirst")}</option>
          </select>
        </div>
      </div>

      <div className="shop-all-content">
        <aside className="filter-sidebar">
          <div className="filter-section">
            <h3>{t("Refine")}</h3>

            <ul className="category-list">
              <li
                className={
                  selectedCategory === "All Categories" ? "active" : ""
                }
                onClick={() => handleCategoryChange("All Categories")}
              >
                {t("All Categories")}
                <span className="count">{products.length}</span>
              </li>

              {categoryCounts.map((category) => (
                <li
                  key={category.name}
                  className={
                    selectedCategory === category.name ? "active" : ""
                  }
                  onClick={() => handleCategoryChange(category.name)}
                >
                  {t(categoryTranslationKeys[category.name])}
                  <span className="count">{category.count}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="filter-section border-top">
            <h3>{t("Brand Explore")}</h3>

            <select
              className="brand-dropdown"
              value={selectedBrand}
              onChange={handleBrandChange}
            >
              <option value="All brands">{t("All Brands")}</option>

              <optgroup label={t("Your Brands")}>
                {brands.map((brand) => (
                  <option key={brand} value={brand}>
                    {brand}
                  </option>
                ))}
              </optgroup>

              <optgroup label={t("Explore Pages")}>
                <option value="__page:/shop">{t("allProducts")}</option>
                <option value="__page:/trending">{t("trendingNow")}</option>
                <option value="__page:/flash-deals">{t("flashDeals")}</option>
                <option value="__page:/best-sellers">{t("bestSellers")}</option>
                <option value="__page:/top-deals">{t("todaysTopDeals")}</option>
              </optgroup>
            </select>
          </div>

          <button
            className="clear-filters-btn"
            onClick={() => {
              setSelectedBrand("All brands");
              setSortOrder("featured");
              navigate("/shop", { replace: true });
              resetPage();
            }}
          >
            <RefreshCw size={14} />
            {t("clearFilters")}
          </button>
        </aside>

        <main className="product-grid">
          {loading ? (
            <div className="shop-all-empty">
              <h3>{t("loadingProducts")}</h3>
              <p>{t("fetchingProducts")}</p>
            </div>
          ) : loadError ? (
            <div className="shop-all-empty">
              <h3>{t("unableToLoadProducts")}</h3>
              <p>{loadError}</p>

              <button
                type="button"
                onClick={() => window.location.reload()}
              >
                {t("tryAgain")}
              </button>
            </div>
          ) : visibleProducts.length > 0 ? (
            visibleProducts.map((product, index) => {
              const images = getProductImages(product);
              const price = getProductPrice(product);
              const oldPrice = getActualPrice(product);
              const discount = calculateDiscount(price, oldPrice);
              const name = getProductName(product);
              const image = images[0];
              const soldOut = getProductStock(product) <= 0;
              const tag = getProductTag(product, t);
              const productId = getProductId(product);

              return (
                <article
                  className="product-card"
                  key={productId || `${name}-${index}`}
                >
                  <Link
                    to={productId ? `/product/${encodeURIComponent(productId)}` : "/shop"}
                    className="product-image-wrapper"
                  >
                    {image ? (
                      <img
                        src={image}
                        alt={name}
                        loading="lazy"
                        onError={(event) => {
                          event.currentTarget.style.display = "none";
                        }}
                      />
                    ) : (
                      <div className="shop-product-no-image">
                        <ShoppingBag size={28} />
                        <span>{t("noImageAvailable")}</span>
                      </div>
                    )}

                    <span className="card-tag">{tag}</span>

                    {discount > 0 && (
                      <span className="discount-badge">
                        {discount}% {t("off")}
                      </span>
                    )}

                    {soldOut && (
                      <span className="sold-out-badge">
                        {t("soldOut")}
                      </span>
                    )}
                  </Link>

                  <div className="product-info">
                    <div className="brand-rating">
                      <span className="brand">
                        {getProductBrand(product)}
                      </span>

                      {product.rating && (
                        <span className="rating">
                          ★ {product.rating}
                        </span>
                      )}
                    </div>

                    <Link
                      to={productId ? `/product/${encodeURIComponent(productId)}` : "/shop"}
                    >
                      <h3 className="product-name">{name}</h3>
                    </Link>

                    {product.description && (
                      <p className="shop-product-description">
                        {product.description}
                      </p>
                    )}

                    <div className="price-action">
                      <div className="price-wrap">
                        <span className="current-price">
                          ₹{price.toLocaleString("en-IN")}
                        </span>

                        {oldPrice > price && (
                          <span className="old-price">
                            ₹{oldPrice.toLocaleString("en-IN")}
                          </span>
                        )}
                      </div>

                      <button
                        className="add-to-cart-btn"
                        type="button"
                        disabled={soldOut}
                        onClick={() => addToCart?.(product)}
                        aria-label={`${t("addToCart")} ${name}`}
                        title={
                          soldOut
                            ? t("outOfStock")
                            : t("addToCart")
                        }
                      >
                        +
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          ) : (
            <div className="shop-all-empty">
              <ShoppingBag size={35} />
              <h3>{t("noProducts")}</h3>

              <p>{t("noPublishedProducts")}</p>

              <button
                type="button"
                onClick={() => {
                  setSelectedBrand("All brands");
                  setSortOrder("featured");
                  navigate("/shop", { replace: true });
                  resetPage();
                }}
              >
                {t("viewAllProducts")}
              </button>
            </div>
          )}
        </main>
      </div>

      {!loading && !loadError && totalPages > 1 && (
        <div className="pagination-container">
          <button
            className="pagination-arrow"
            onClick={() => changePage(validPage - 1)}
            disabled={validPage === 1}
            aria-label={t("previousPage")}
          >
            <ChevronLeft size={18} />
            {t("previous")}
          </button>

          <div className="pagination-numbers">
            {getPageNumbers().map((page) => (
              <button
                key={page}
                className={`pagination-number ${
                  validPage === page ? "active" : ""
                }`}
                onClick={() => changePage(page)}
              >
                {page}
              </button>
            ))}
          </div>

          <button
            className="pagination-arrow"
            onClick={() => changePage(validPage + 1)}
            disabled={validPage === totalPages}
            aria-label={t("nextPage")}
          >
            {t("next")}
            <ChevronRight size={18} />
          </button>
        </div>
      )}

      {!loading && !loadError && filteredProducts.length > 0 && (
        <p className="pagination-info">
          {t("page")} {validPage} {t("of")} {totalPages}
        </p>
      )}
    </div>
  );
};

export default ShopAll;
