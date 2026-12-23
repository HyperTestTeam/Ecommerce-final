
import ProductQuantityControl from "../components/ProductQuantityControl.jsx";

import React, { useState, useEffect, useMemo } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { useTranslation } from "react-i18next";

import {
  fetchProducts,
  fetchTrendingProducts,
  fetchFlashDeals,
  fetchTodayTopDeals,
  fetchProductImages,
} from "../utils/store.js";

import { BACKEND_URL } from "../utils/api.js";
import "./HomePage.css";

// ==========================================
// CONSTANTS
// ==========================================

const FALLBACK_IMAGE =
  "https://placehold.co/600x600?text=Image+Not+Available";

const DEAL_DURATION = 24 * 60 * 60 * 1000;
const DEAL_EXPIRY_KEY = "zaylo_today_top_deal_expiry";

// ==========================================
// DEAL EXPIRY HELPERS
// ==========================================

const getSavedDealExpiries = () => {
  try {
    return JSON.parse(
      localStorage.getItem(DEAL_EXPIRY_KEY) || "{}"
    );
  } catch {
    return {};
  }
};

const formatDealCountdown = (expiry, now) => {
  const remaining = Math.max(
    0,
    Math.floor((expiry - now) / 1000)
  );

  const hours = Math.floor(remaining / 3600);
  const minutes = Math.floor((remaining % 3600) / 60);
  const seconds = remaining % 60;

  return `${String(hours).padStart(2, "0")}:${String(
    minutes
  ).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
};

// ==========================================
// IMAGE RESPONSE NORMALIZER
// ==========================================

const extractProductImages = (data) => {
  if (Array.isArray(data)) {
    return data;
  }

  if (Array.isArray(data?.product_images)) {
    return data.product_images;
  }

  if (Array.isArray(data?.results)) {
    return data.results;
  }

  if (Array.isArray(data?.data)) {
    return data.data;
  }

  return [];
};

// ==========================================
// PRODUCT IMAGE HELPER
// ONLY product_images RELATIONSHIP
// ==========================================

const getProductImage = (product) => {
  const images = extractProductImages(
    product?.product_images
  );

  if (!images.length) {
    return FALLBACK_IMAGE;
  }

  const validImage = images.find((item) => {
    const value =
      typeof item === "string"
        ? item
        : item?.image ||
          item?.image_url ||
          item?.url;

    return (
      typeof value === "string" &&
      value.trim().length > 0
    );
  });

  if (!validImage) {
    return FALLBACK_IMAGE;
  }

  const imageValue =
    typeof validImage === "string"
      ? validImage
      : validImage.image ||
        validImage.image_url ||
        validImage.url;

  const imageUrl = imageValue.trim();

  if (
    imageUrl.startsWith("http://") ||
    imageUrl.startsWith("https://") ||
    imageUrl.startsWith("data:") ||
    imageUrl.startsWith("blob:")
  ) {
    return imageUrl;
  }

  try {
    const backendBase = BACKEND_URL.replace(/\/+$/, "");

    return new URL(
      imageUrl.replace(/^\/+/, ""),
      `${backendBase}/`
    ).href;
  } catch (error) {
    console.error("Invalid image URL:", imageUrl, error);
    return FALLBACK_IMAGE;
  }
};

// ==========================================
// PRICE HELPERS
// ==========================================

const getPrice = (value) => {
  if (value === null || value === undefined || value === "") {
    return 0;
  }

  const price = Number(value);

  return Number.isFinite(price) ? price : 0;
};

// ==========================================
// PRODUCT NAME
// ==========================================

const getProductName = (product) => {
  const possibleNames = [
    product?.name,
    product?.product_name,
    product?.title,
    product?.product_title,
  ];

  const actualName = possibleNames.find(
    (value) =>
      typeof value === "string" &&
      value.trim().length > 0
  );

  return actualName
    ? actualName.trim()
    : "Product Name Not Available";
};

// ==========================================
// PRODUCT CATEGORY
// ==========================================

const getProductCategory = (product) => {
  const category =
    product?.category?.name ||
    product?.category_name ||
    product?.category;

  if (typeof category === "string" && category.trim()) {
    return category.trim();
  }

  return "Category";
};

// ==========================================
// NORMALIZE PRODUCT
// ==========================================

const normalizeProduct = (product) => {
  const mrp = getPrice(product.mrp);
  const sellingPrice = getPrice(product.selling_price);
  const flashPrice = getPrice(product.flash_deal_price);

  const isFlashActive =
    Boolean(product.is_flash_deal) &&
    flashPrice > 0;

  const price = isFlashActive
    ? flashPrice
    : sellingPrice;

  const discount =
    getPrice(product.discount_percentage) ||
    (mrp > price && mrp > 0
      ? Math.round(((mrp - price) / mrp) * 100)
      : 0);

  return {
    ...product,
    id: product.product_id || product.id,
    name: getProductName(product),
    category: getProductCategory(product),
    image: getProductImage(product),
    price,
    oldPrice: mrp,
    discountPercentage: discount,
  };
};

// ==========================================
// PRODUCT STATUS
// ==========================================

const isPublished = (product) => {
  return (
    product.status !== false &&
    product.status !== "Draft" &&
    product.status !== "draft"
  );
};

// ==========================================
// FLASH DEAL STATUS
// ==========================================

const isDealActive = (product, now) => {
  if (!product.flash_deal_end) {
    return true;
  }

  const endTime = new Date(
    product.flash_deal_end
  ).getTime();

  if (Number.isNaN(endTime)) {
    return true;
  }

  return endTime > now;
};

// ==========================================
// HOME PAGE
// ==========================================

function HomePage() {
  const { t } = useTranslation();

  const outletContext = useOutletContext() || {};

  const {
    addToCart,
    toggleWishlist: contextToggleWishlist,
    isInWishlist,
  } = outletContext;

  const [current, setCurrent] = useState(0);

  const [localWishlist, setLocalWishlist] = useState([]);

  const [products, setProducts] = useState([]);
  const [trendingProducts, setTrendingProducts] = useState([]);
  const [topDeals, setTopDeals] = useState([]);
  const [flashDeals, setFlashDeals] = useState([]);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [now, setNow] = useState(Date.now());

  const [dealExpiries, setDealExpiries] = useState({});

  // ==========================================
  // HERO SLIDES
  // ==========================================

  const slides = [
    {
      title: t("discoverStyle"),
      description: t("heroDescription1"),
      image:
        "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1200",
    },
    {
      title: t("newSeason"),
      description: t("heroDescription2"),
      image:
        "https://images.unsplash.com/photo-1445205170230-053b83016050?w=1200",
    },
    {
      title: t("styleSpeaks"),
      description: t("heroDescription3"),
      image:
        "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=1200",
    },
  ];

  // ==========================================
  // FETCH IMAGES FOR PRODUCTS
  // ==========================================

  const loadProductImages = async (items) => {
    return Promise.all(
      items.map(async (product) => {
        const existingImages = extractProductImages(
          product.product_images
        );

        if (existingImages.length > 0) {
          return {
            ...product,
            product_images: existingImages,
          };
        }

        const productId =
          product.product_id || product.id;

        if (!productId) {
          return {
            ...product,
            product_images: [],
          };
        }

        try {
          const imageResponse =
            await fetchProductImages(productId);

          const fetchedImages =
            extractProductImages(imageResponse);

          return {
            ...product,
            product_images: fetchedImages,
          };
        } catch (error) {
          console.error(
            "Product image fetch failed:",
            productId,
            error
          );

          return {
            ...product,
            product_images: [],
          };
        }
      })
    );
  };

  // ==========================================
  // FETCH PRODUCTS FROM BACKEND
  // ==========================================

  useEffect(() => {
    let isMounted = true;

    const loadHomeProducts = async () => {
      setLoading(true);
      setLoadError("");

      try {
        const results = await Promise.allSettled([
          fetchProducts(),
          fetchTrendingProducts(),
          fetchTodayTopDeals(),
          fetchFlashDeals(),
        ]);

        if (!isMounted) return;

        const [
          allProductsResult,
          trendingResult,
          topDealsResult,
          flashDealsResult,
        ] = results;

        const allProducts =
          allProductsResult.status === "fulfilled"
            ? allProductsResult.value
            : [];

        const trending =
          trendingResult.status === "fulfilled"
            ? trendingResult.value
            : [];

        const todayDeals =
          topDealsResult.status === "fulfilled"
            ? topDealsResult.value
            : [];

        const flash =
          flashDealsResult.status === "fulfilled"
            ? flashDealsResult.value
            : [];

        const [
          productsWithImages,
          trendingWithImages,
          dealsWithImages,
          flashWithImages,
        ] = await Promise.all([
          loadProductImages(allProducts),
          loadProductImages(trending),
          loadProductImages(todayDeals),
          loadProductImages(flash),
        ]);

        if (!isMounted) return;

        console.log(
          "HOME PRODUCTS:",
          productsWithImages
        );

        const normalizedProducts =
          productsWithImages
            .filter(isPublished)
            .map(normalizeProduct);

        const normalizedTrending = (
          trendingWithImages.length > 0
            ? trendingWithImages
            : productsWithImages.filter(
                (product) => product.is_trending
              )
        )
          .filter(isPublished)
          .map(normalizeProduct);

        const normalizedTopDeals = (
          dealsWithImages.length > 0
            ? dealsWithImages
            : productsWithImages.filter(
                (product) => product.is_today_top_deal
              )
        )
          .filter(isPublished)
          .map(normalizeProduct);

        const normalizedFlashDeals = (
          flashWithImages.length > 0
            ? flashWithImages
            : productsWithImages.filter(
                (product) => product.is_flash_deal
              )
        )
          .filter(isPublished)
          .map(normalizeProduct);

        setProducts(normalizedProducts);
        setTrendingProducts(normalizedTrending);
        setTopDeals(normalizedTopDeals);
        setFlashDeals(normalizedFlashDeals);

        if (
          allProductsResult.status === "rejected" &&
          trendingResult.status === "rejected" &&
          topDealsResult.status === "rejected" &&
          flashDealsResult.status === "rejected"
        ) {
          setLoadError(
            "Unable to connect to the product server. Please try again."
          );
        }
      } catch (error) {
        console.error(
          "Home page loading error:",
          error
        );

        if (isMounted) {
          setLoadError(
            error.message || "Unable to load products."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadHomeProducts();

    return () => {
      isMounted = false;
    };
  }, []);

  // ==========================================
  // HERO AUTO SLIDER
  // ==========================================

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent(
        (prev) => (prev + 1) % slides.length
      );
    }, 4000);

    return () => clearInterval(timer);
  }, [slides.length]);

  // ==========================================
  // FLASH DEAL + TOP DEAL TIMER CLOCK
  // ==========================================

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // ==========================================
  // INITIALIZE TODAY'S TOP DEAL EXPIRIES
  // ==========================================

  useEffect(() => {
    if (!topDeals.length) return;

    const savedExpiries = getSavedDealExpiries();
    const updatedExpiries = { ...savedExpiries };

    topDeals.forEach((product) => {
      const productId = product.product_id || product.id;

      if (!productId) return;

      const existingExpiry = Number(
        updatedExpiries[productId]
      );

      if (
        !Number.isFinite(existingExpiry) ||
        existingExpiry <= 0
      ) {
        updatedExpiries[productId] =
          Date.now() + DEAL_DURATION;
      }
    });

    try {
      localStorage.setItem(
        DEAL_EXPIRY_KEY,
        JSON.stringify(updatedExpiries)
      );
    } catch (error) {
      console.error("Unable to save deal expiry:", error);
    }

    setDealExpiries(updatedExpiries);
  }, [topDeals]);

  // ==========================================
  // ACTIVE TODAY'S TOP DEALS
  // ==========================================

  const activeTopDeals = useMemo(() => {
    return topDeals.filter((product) => {
      const productId = product.product_id || product.id;
      const expiry = Number(dealExpiries[productId]);

      return !expiry || expiry > now;
    });
  }, [topDeals, dealExpiries, now]);

  // ==========================================
  // ACTIVE FLASH DEALS
  // ==========================================

  const activeFlashDeals = useMemo(() => {
    return flashDeals.filter((product) =>
      isDealActive(product, now)
    );
  }, [flashDeals, now]);

  const nearestFlashExpiry = useMemo(() => {
    const expiryTimes = activeFlashDeals
      .map((product) =>
        product.flash_deal_end
          ? new Date(
              product.flash_deal_end
            ).getTime()
          : null
      )
      .filter(
        (time) =>
          time !== null &&
          Number.isFinite(time) &&
          time > now
      );

    return expiryTimes.length > 0
      ? Math.min(...expiryTimes)
      : null;
  }, [activeFlashDeals, now]);

  const formatTime = () => {
    if (!nearestFlashExpiry) {
      return "--:--:--";
    }

    const remaining = Math.max(
      0,
      Math.floor(
        (nearestFlashExpiry - now) / 1000
      )
    );

    const hours = Math.floor(remaining / 3600);

    const minutes = Math.floor(
      (remaining % 3600) / 60
    );

    const seconds = remaining % 60;

    return `${String(hours).padStart(2, "0")}:${String(
      minutes
    ).padStart(2, "0")}:${String(
      seconds
    ).padStart(2, "0")}`;
  };

  // ==========================================
  // REGULAR PRODUCTS
  // ==========================================

  const regularProducts = useMemo(() => {
    return products;
  }, [products]);

  // ==========================================
  // SHOW FOUR PRODUCTS
  // ==========================================

  const getPreviewProducts = (items) => {
    return items.slice(0, 4);
  };

  // ==========================================
  // WISHLIST
  // ==========================================

  const toggleWishlist = (product) => {
    if (contextToggleWishlist) {
      contextToggleWishlist(product);
      return;
    }

    setLocalWishlist((prev) =>
      prev.includes(product.id)
        ? prev.filter(
            (item) => item !== product.id
          )
        : [...prev, product.id]
    );
  };

  // ==========================================
  // PRODUCT CARDS
  // ==========================================

  const renderProductCards = (
    items,
    showDiscount = false,
    showTopDealCountdown = false
  ) => {
    if (loading) {
      return (
        <p className="no-products">
          Loading products...
        </p>
      );
    }

    if (loadError && !items.length) {
      return (
        <p className="no-products">
          {loadError}
        </p>
      );
    }

    if (!items.length) {
      return (
        <p className="no-products">
          {t("noMatchingProducts")}
        </p>
      );
    }

    return items.map((product) => {
      const wishlisted = isInWishlist
        ? isInWishlist(product)
        : localWishlist.includes(product.id);

      return (
        <div
          className="product-card"
          key={`${product.id}-${
            product.is_flash_deal ? "flash" : "regular"
          }`}
        >
          <div className="product-image">
            <Link
              to={`/product/${encodeURIComponent(
                product.id
              )}`}
            >
              <img
                src={product.image || FALLBACK_IMAGE}
                alt={product.name}
                loading="lazy"
                onError={(event) => {
                  console.error(
                    "Product image failed:",
                    product.name,
                    product.image
                  );

                  event.currentTarget.onerror = null;
                  event.currentTarget.src =
                    FALLBACK_IMAGE;
                }}
              />
            </Link>

            {product.discountPercentage > 0 && (
              <span className="deal-badge">
                {`${product.discountPercentage}% OFF`}
              </span>
            )}

            <button
              className="wishlist-btn"
              onClick={() =>
                toggleWishlist(product)
              }
              aria-label={t("addToWishlist")}
            >
              {wishlisted ? "♥" : "♡"}
            </button>
          </div>

          <div className="product-info">
            <span>
              {t(
                String(product.category).toLowerCase()
              )}
            </span>

            <h3>{product.name}</h3>

            {showTopDealCountdown && (
              <div className="home-top-deal-countdown">
                <span>⏰ Deal ends in</span>

                <strong>
                  {dealExpiries[product.id]
                    ? formatDealCountdown(
                        Number(dealExpiries[product.id]),
                        now
                      )
                    : "24:00:00"}
                </strong>
              </div>
            )}

            <div className="home-price-quantity">
              <p>
                ₹{product.price.toLocaleString("en-IN")}

                {product.oldPrice > product.price && (
                  <del>
                    {" "}₹
                    {product.oldPrice.toLocaleString(
                      "en-IN"
                    )}
                  </del>
                )}
              </p>

              <ProductQuantityControl product={product} />
            </div>
          </div>
        </div>
      );
    });
  };

  // ==========================================
  // UI
  // ==========================================

  return (
    <div className="dashboard">

      <div className="promo-bar">
        {t("freeDeliveryPromo")}
      </div>

      {/* HERO SECTION */}

      <section className="welcome-section">
        <div className="welcome-text">
          <span className="small-heading">
            {t("welcomeToZaylo")}
          </span>

          <h1>
            {t("moreStyle")}
            <br />
            {t("more")} <span>{t("possibilities")}</span>
          </h1>

          <p>{t("homeDescription")}</p>

          <Link to="/shop" className="primary-btn">
            {t("shopNow")} →
          </Link>
        </div>

        <div className="hero-carousel">
          <img
            src={slides[current].image}
            alt={slides[current].title}
          />

          <div className="slide-content">
            <h2>{slides[current].title}</h2>
            <p>{slides[current].description}</p>
          </div>

          <button
            className="slide-arrow previous"
            onClick={() =>
              setCurrent(
                (current - 1 + slides.length) %
                  slides.length
              )
            }
          >
            ❮
          </button>

          <button
            className="slide-arrow next"
            onClick={() =>
              setCurrent(
                (current + 1) % slides.length
              )
            }
          >
            ❯
          </button>
        </div>
      </section>

      {/* CATEGORY SECTION */}

      <section className="category-section">
        <h2>{t("shopByCategory")}</h2>

        <div className="category-grid">
          <Link to="/fashion" className="category-card fashion">
            <h3>{t("fashion")}</h3>
          </Link>

          <Link to="/footwear" className="category-card footwear">
            <h3>{t("footwear")}</h3>
          </Link>

          <Link to="/accessories" className="category-card accessories">
            <h3>{t("accessories")}</h3>
          </Link>

          <Link to="/accessories" className="category-card bags">
            <h3>{t("bags")}</h3>
          </Link>
        </div>
      </section>

      {/* TRENDING PRODUCTS */}

      <section className="trending-section">
        <div className="section-heading">
          <div>
            <span className="small-heading">
              {t("explorePopular")}
            </span>

            <h2>{t("trendingCollections")}</h2>
          </div>

          <Link to="/trending">
            {t("exploreAll")} →
          </Link>
        </div>

        <div className="product-grid">
          {renderProductCards(
            getPreviewProducts(trendingProducts)
          )}
        </div>
      </section>

      {/* TODAY'S TOP DEALS */}

      <section className="deals-section">
        <div className="section-heading">
          <div>
            <span className="small-heading">
              {t("specialSavings")}
            </span>

            <h2>{t("todaysTopDeals")}</h2>
          </div>

          <Link to="/top-deals">
            {t("viewAll")} →
          </Link>
        </div>

        <div className="product-grid">
          {renderProductCards(
            getPreviewProducts(activeTopDeals),
            true,
            true
          )}
        </div>
      </section>

      {/* FLASH DEALS */}

      <section className="flash-section">
        <div className="flash-heading">
          <div>
            <span className="small-heading">
              {t("offersEndSoon")}
            </span>

            <h2>⚡ {t("flashDeals")}</h2>

            <p>{t("flashDescription")}</p>
          </div>

          <div className="countdown">
            <span>{t("endsIn")}</span>
            <strong>{formatTime()}</strong>
          </div>

          <Link
            to="/flash-deals"
            className="primary-btn"
          >
            {t("viewAll")} →
          </Link>
        </div>

        <div className="product-grid">
          {renderProductCards(
            getPreviewProducts(activeFlashDeals),
            true
          )}
        </div>
      </section>

      {/* REGULAR PRODUCTS */}

      <section className="featured-section">
        <div className="section-heading">
          <div>
            <span className="small-heading">
              {t("handpickedForYou")}
            </span>

            <h2>{t("regularProducts")}</h2>
          </div>

          <Link to="/shop">
            {t("shopAll")} →
          </Link>
        </div>

        <div className="product-grid">
          {renderProductCards(
            getPreviewProducts(regularProducts)
          )}
        </div>
      </section>

      {/* NEW ARRIVALS BANNER */}

      <section className="arrival-banner">
        <div className="arrival-content">
          <span>{t("justArrived")}</span>

          <h2>
            {t("newSeasonHeading")}
            <br />
            {t("newPossibilities")}
          </h2>

          <p>{t("arrivalDescription")}</p>

          <Link to="/shop" className="arrival-btn">
            {t("discoverNewArrivals")} →
          </Link>
        </div>

        <div className="arrival-side">
          <span>{t("the")}</span>
          <h2>{t("new")}</h2>
          <h3>{t("collection")}</h3>
          <span>{t("isHere")} ✦</span>
        </div>
      </section>

      {/* BENEFITS */}

      <section className="benefits-section">
        <div>
          <span>🚚</span>
          <h3>{t("easyDelivery")}</h3>
          <p>{t("deliveryDescription")}</p>
        </div>

        <div>
          <span>↩</span>
          <h3>{t("easyReturns")}</h3>
          <p>{t("returnsDescription")}</p>
        </div>

        <div>
          <span>♡</span>
          <h3>{t("qualityProducts")}</h3>
          <p>{t("qualityDescription")}</p>
        </div>
      </section>

      {/* DISCOUNT BANNER */}

      <section className="discount-banner">
        <div className="discount-content">
          <span className="discount-label">
            {t("limitedTimeOffer")}
          </span>

          <h2>{t("littleMoreStyle")}</h2>

          <h1 className="savings-heading">
            {t("moreSavings")}
          </h1>

          <p>{t("discountDescription")}</p>

          <Link to="/top-deals" className="discount-btn">
            {t("exploreOffers")} →
          </Link>
        </div>

        <div className="discount-highlight">
          <h2>
            {t("upTo")} 30% {t("off")}
          </h2>
        </div>
      </section>

      {/* FOOTER */}

      <footer className="dashboard-footer">
        <div className="footer-image">
          <div className="footer-image-text">
            <h2>{t("styleDefinesYou")}</h2>

            <p>{t("footerDescription")}</p>

            <Link to="/shop">
              {t("exploreNow")} →
            </Link>
          </div>

          <div className="footer-bottom">
            <h2>ZAYLO</h2>

            <p>{t("footerTagline")}</p>

            <p>{t("copyright")}</p>
          </div>
        </div>
      </footer>

    </div>
  );
}

export default HomePage;
