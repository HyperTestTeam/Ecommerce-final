
import { useEffect, useState } from "react";
import {
  Link,
  useNavigate,
  useOutletContext,
  useParams,
} from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  Heart,
  ShoppingBag,
  ShoppingCart,
  Share2,
  Plus,
  Minus,
  ZoomIn,
  ZoomOut,
  X,
  RotateCcw,
  Truck,
  PackageCheck,
  CreditCard,
  ShieldCheck,
} from "lucide-react";

import { fetchProduct, fetchProducts } from "../utils/store.js";
import {
  calculateDiscount,
  getActualPrice,
  getProductId,
  getProductImages,
  getProductName,
  getProductPrice,
  getProductStock,
} from "../utils/productHelpers.js";

import "./StorePages.css";
import "./ShopAll.css";

function ProductDetailPage() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const outletContext = useOutletContext() || {};

  const {
    addToCart,
    toggleWishlist,
    isInWishlist,
    cart = [],
    updateCartQty,
  } = outletContext;

  const [product, setProduct] = useState(null);
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [relatedProducts, setRelatedProducts] = useState([]);
  const [relatedLoading, setRelatedLoading] = useState(true);

  // IMAGE ZOOM STATES
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);

  // HOVER MAGNIFIER STATE
  const [hoverZoom, setHoverZoom] = useState(null);

  const handleMagnifierMove = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();

    const x = Math.max(
      0,
      Math.min(event.clientX - rect.left, rect.width)
    );

    const y = Math.max(
      0,
      Math.min(event.clientY - rect.top, rect.height)
    );

    const lensSize = 190;
    const zoom = 3;

    setHoverZoom({
      x,
      y,
      backgroundWidth: rect.width * zoom,
      backgroundHeight: rect.height * zoom,
      backgroundX: -(x * zoom - lensSize / 2),
      backgroundY: -(y * zoom - lensSize / 2),
    });
  };

  const openImageZoom = () => {
    setHoverZoom(null);
    setZoomLevel(1);
    setIsZoomOpen(true);
  };

  const closeImageZoom = () => {
    setIsZoomOpen(false);
    setZoomLevel(1);
  };

  const zoomIn = () => {
    setZoomLevel((previous) =>
      Math.min(previous + 0.25, 3)
    );
  };

  const zoomOut = () => {
    setZoomLevel((previous) =>
      Math.max(previous - 0.25, 1)
    );
  };

  const resetZoom = () => {
    setZoomLevel(1);
  };

  // CLOSE POPUP USING ESCAPE KEY
  useEffect(() => {
    if (!isZoomOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        closeImageZoom();
      }

      if (event.key === "+" || event.key === "=") {
        setZoomLevel((previous) =>
          Math.min(previous + 0.25, 3)
        );
      }

      if (event.key === "-") {
        setZoomLevel((previous) =>
          Math.max(previous - 0.25, 1)
        );
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [isZoomOpen]);

  // LOAD PRODUCT DETAILS
  useEffect(() => {
    let active = true;

    const loadProduct = async () => {
      try {
        setLoading(true);
        setError("");
        setSelectedImage(0);
        setSelectedSize("");
        setIsZoomOpen(false);
        setHoverZoom(null);

        let data = null;

        try {
          data = await fetchProduct(productId);
        } catch {
          const allProducts = await fetchProducts();

          data = allProducts.find(
            (item) =>
              getProductId(item) === String(productId)
          );

          if (!data) {
            throw new Error(
              t("noProducts", {
                defaultValue: "Product not found.",
              })
            );
          }
        }

        if (active) {
          setProduct(data);

          const sizes = data?.sizes;

          if (sizes) {
            const sizeList = Array.isArray(sizes)
              ? sizes
              : [sizes];

            if (sizeList.length > 0) {
              setSelectedSize(String(sizeList[0]));
            }
          }
        }
      } catch (err) {
        if (active) {
          setError(
            err?.message ||
              "Unable to load product details."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadProduct();

    return () => {
      active = false;
    };
  }, [productId, t]);

  // LOAD RECOMMENDED PRODUCTS
  useEffect(() => {
    let active = true;

    const loadRelatedProducts = async () => {
      try {
        setRelatedLoading(true);

        const response = await fetchProducts();

        const allProducts = Array.isArray(response)
          ? response
          : Array.isArray(response?.results)
          ? response.results
          : Array.isArray(response?.products)
          ? response.products
          : [];

        const candidates = allProducts.filter(
          (item) =>
            getProductId(item) !== String(productId) &&
            getProductImages(item).length > 0 &&
            item?.is_active !== false &&
            item?.status !== false
        );

        // RANDOM SHUFFLE
        for (let i = candidates.length - 1; i > 0; i--) {
          const j = Math.floor(
            Math.random() * (i + 1)
          );

          [candidates[i], candidates[j]] = [
            candidates[j],
            candidates[i],
          ];
        }

        if (active) {
          setRelatedProducts(candidates.slice(0, 4));
        }
      } catch (relatedError) {
        console.error(
          "Unable to load recommended products:",
          relatedError
        );

        if (active) {
          setRelatedProducts([]);
        }
      } finally {
        if (active) {
          setRelatedLoading(false);
        }
      }
    };

    loadRelatedProducts();

    return () => {
      active = false;
    };
  }, [productId]);

  // LOADING
  if (loading) {
    return (
      <main className="zaylo-subpage product-details-page">
        <div className="zaylo-subpage-inner">
          <div className="zaylo-empty-card">
            <h2>
              {t("loading", {
                defaultValue: "Loading...",
              })}
            </h2>
          </div>
        </div>
      </main>
    );
  }

  // ERROR
  if (error || !product) {
    return (
      <main className="zaylo-subpage product-details-page">
        <div className="zaylo-subpage-inner">
          <button
            type="button"
            className="zaylo-breadcrumb-btn"
            onClick={() => navigate("/shop")}
          >
            <ArrowLeft size={16} />
            {t("shopAll", {
              defaultValue: "Shop All",
            })}
          </button>

          <div className="zaylo-empty-card zaylo-coming-soon">
            <div className="coming-soon-icon"><ShoppingBag size={42} /></div>

            <h2>
              {t("comingSoon", { defaultValue: "Product coming soon" })}
            </h2>

            <p>This product is not available right now. Explore more products while you wait.</p>
            <div className="coming-soon-features" aria-label="Shopping options">
              <span><ShoppingBag size={18} /> New arrivals</span>
              <span><Heart size={18} /> Wishlist</span>
            </div>

            <button
              type="button"
              className="zaylo-primary-cta"
              onClick={() => navigate("/shop")}
            >
              {t("continueShopping", {
                defaultValue: "Continue Shopping",
              })}
            </button>
          </div>
        </div>
      </main>
    );
  }

  // PRODUCT DATA
  const images = getProductImages(product);
  const name = getProductName(product);
  const price = getProductPrice(product);
  const mrp = getActualPrice(product);
  const discount = calculateDiscount(price, mrp);
  const stock = getProductStock(product);

  const soldOut = stock <= 0;

  const wishlisted = isInWishlist
    ? isInWishlist(product)
    : false;

  const sizeOptions = product.sizes
    ? Array.isArray(product.sizes)
      ? product.sizes.map(String)
      : [String(product.sizes)]
    : [];

  const hasSizes = sizeOptions.length > 0;

  // ADD MAIN PRODUCT TO CART
  const handleAddToCart = () => {
    if (soldOut) return;

    if (hasSizes && !selectedSize) {
      setNotice(
        t("selectSize", {
          defaultValue: "Please select a size",
        })
      );
      return;
    }

    const productToAdd = hasSizes
      ? { ...product, selectedSize }
      : product;

    addToCart?.(productToAdd);

    setNotice(
      t("productAdded", {
        defaultValue: "Product added to cart",
      })
    );
  };

  return (
    <main className="zaylo-subpage product-details-page">
      <div className="zaylo-subpage-inner">

        {/* BACK BUTTON */}
        <button
          type="button"
          className="zaylo-breadcrumb-btn"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft size={16} />
          {t("back", { defaultValue: "Back" })}
        </button>

        {notice && (
          <div className="zaylo-feedback-banner">
            {notice}
          </div>
        )}

        {/* PRODUCT DETAILS */}
        <section className="product-detail-card">

          {/* PRODUCT IMAGES */}
          <div>
            <div
              className="product-detail-main-img"
              onClick={openImageZoom}
              onMouseMove={handleMagnifierMove}
              onMouseLeave={() => setHoverZoom(null)}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {
                if (
                  event.key === "Enter" ||
                  event.key === " "
                ) {
                  event.preventDefault();
                  openImageZoom();
                }
              }}
              title="Move cursor to magnify. Click to open full-screen zoom."
              style={{
                cursor: images[selectedImage]
                  ? "zoom-in"
                  : "default",
                position: "relative",
              }}
            >
              {images[selectedImage] ? (
                <>
                  <img
                    src={images[selectedImage]}
                    alt={name}
                    draggable="false"
                  />

                  {/* HOVER MAGNIFIER LENS */}
                  {hoverZoom && (
                    <div
                      className="product-hover-magnifier"
                      style={{
                        left: `${hoverZoom.x}px`,
                        top: `${hoverZoom.y}px`,
                        backgroundImage: `url("${images[selectedImage]}")`,
                        backgroundSize: `${hoverZoom.backgroundWidth}px ${hoverZoom.backgroundHeight}px`,
                        backgroundPosition: `${hoverZoom.backgroundX}px ${hoverZoom.backgroundY}px`,
                      }}
                    />
                  )}

                  <span className="product-zoom-hint">
                    <ZoomIn size={18} />
                  </span>
                </>
              ) : (
                <ShoppingBag
                  size={54}
                  color="#788f86"
                />
              )}
            </div>

            {images.length > 1 && (
              <div className="product-detail-thumbs">
                {images.map((src, index) => (
                  <button
                    key={src}
                    type="button"
                    className={`product-detail-thumb ${
                      selectedImage === index
                        ? "active"
                        : ""
                    }`}
                    onClick={() => {
                      setSelectedImage(index);
                      setHoverZoom(null);
                    }}
                  >
                    <img
                      src={src}
                      alt={`${name} ${index + 1}`}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* PRODUCT INFORMATION */}
          <div className="product-detail-info">

            <div className="product-detail-meta">
              <span className="product-detail-badge">
                {product.category || "ZAYLO"}
              </span>

              {product.subcategory && (
                <span className="product-detail-badge">
                  {product.subcategory}
                </span>
              )}

              <span className="product-detail-badge">
                {soldOut
                  ? t("outOfStock", {
                      defaultValue: "Out of Stock",
                    })
                  : t("inStock", {
                      defaultValue: "In Stock",
                    })}
              </span>
            </div>

            <h1>{name}</h1>

            {/* PRICE AND ACTIONS */}
            <div className="product-detail-purchase">
            <div className="product-detail-prices">
              <strong>
                ₹{price.toLocaleString("en-IN")}
              </strong>

              {mrp > price && (
                <del>
                  ₹{mrp.toLocaleString("en-IN")}
                </del>
              )}

              {discount > 0 && (
                <span className="product-detail-discount">
                  {discount}%{" "}
                  {t("off", { defaultValue: "OFF" })}
                </span>
              )}
            </div>

            {/* ICON ACTION BUTTONS */}
            <div className="product-detail-actions">

              <button
                type="button"
                className="zaylo-primary-cta icon-only-action"
                disabled={
                  soldOut ||
                  (hasSizes && !selectedSize)
                }
                onClick={handleAddToCart}
                aria-label="Add to Cart"
                title="Add to Cart"
              >
                <ShoppingCart size={20} />
              </button>

              <button
                type="button"
                className="zaylo-secondary-cta icon-only-action"
                onClick={() =>
                  toggleWishlist?.(product)
                }
                aria-label="Add to Wishlist"
                title="Add to Wishlist"
              >
                <Heart
                  size={20}
                  fill={wishlisted ? "#be123c" : "none"}
                  color={
                    wishlisted
                      ? "#be123c"
                      : "currentColor"
                  }
                />
              </button>

              <button
                type="button"
                className="zaylo-secondary-cta icon-only-action"
                onClick={async () => {
                  try {
                    if (navigator.share) {
                      await navigator.share({
                        title: name,
                        url: window.location.href,
                      });
                    } else {
                      await navigator.clipboard.writeText(
                        window.location.href
                      );
                      setNotice("Product link copied!");
                    }
                  } catch (shareError) {
                    if (
                      shareError?.name !== "AbortError"
                    ) {
                      console.error(shareError);
                    }
                  }
                }}
                aria-label="Share Product"
                title="Share Product"
              >
                <Share2 size={20} />
              </button>
            </div>
            </div>
            {product.description && (
              <p className="product-detail-desc">
                {product.description}
              </p>
            )}

            {/* SIZE SELECTION */}
            {hasSizes && (
              <div className="product-detail-size-selector">
                <div className="product-detail-size-header">
                  <small>
                    {t("size", { defaultValue: "Size" })}
                  </small>

                  {selectedSize && (
                    <span className="selected-size-label">
                      {t("selected", {
                        defaultValue: "Selected",
                      })}
                      : <strong>{selectedSize}</strong>
                    </span>
                  )}
                </div>

                <div className="product-detail-size-options">
                  {sizeOptions.map((size) => (
                    <button
                      key={size}
                      type="button"
                      className={`product-detail-size-btn ${
                        selectedSize === size
                          ? "active"
                          : ""
                      }`}
                      onClick={() => {
                        setSelectedSize(size);
                        setNotice("");
                      }}
                      disabled={soldOut}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* PRODUCT SPECIFICATIONS */}
            <div className="product-detail-specs">
              <div>
                <small>Brand</small>
                <span>
                  {product.brand || "ZAYLO"}
                </span>
              </div>

              <div>
                <small>
                  {t("quantity", {
                    defaultValue: "Stock",
                  })}
                </small>
                <span>{stock}</span>
              </div>

              {product.quality_fabric_type && (
                <div>
                  <small>Material</small>
                  <span>
                    {product.quality_fabric_type}
                  </span>
                </div>
              )}
            </div>

        <section className="zaylo-service-strip" aria-label="Shopping information">
          {[[Truck, "Delivery", "Check delivery at checkout"], [RotateCcw, "Replacement", "Check item policy"], [PackageCheck, "ZAYLO delivery", "Track in My Orders"], [CreditCard, "Payment", "See checkout options"], [ShieldCheck, "Secure shopping", "Order information"]].map(([Icon, label, detail]) => (
            <div className="zaylo-service-item" key={label}>
              <span className="zaylo-service-icon"><Icon size={21}/></span>
              <div><strong>{label}</strong><small>{detail}</small></div>
            </div>
          ))}
        </section>
          </div>
        </section>



        {/* IMAGE ZOOM POPUP */}
        {isZoomOpen && images[selectedImage] && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Product image zoom viewer"
            onClick={closeImageZoom}
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 99999,
              background: "rgba(0,0,0,0.88)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "20px",
              backdropFilter: "blur(5px)",
            }}
          >
            {/* CLOSE BUTTON */}
            <button
              type="button"
              onClick={closeImageZoom}
              aria-label="Close image zoom"
              title="Close"
              style={{
                position: "absolute",
                top: "20px",
                right: "22px",
                width: "44px",
                height: "44px",
                border: "none",
                borderRadius: "50%",
                background: "#fff",
                color: "#173e32",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 2,
              }}
            >
              <X size={25} />
            </button>

            {/* ZOOM IMAGE AREA */}
            <div
              onClick={(event) =>
                event.stopPropagation()
              }
              style={{
                width: "100%",
                height: "100%",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                overflow: "hidden",
                gap: "20px",
              }}
            >
              <div
                style={{
                  width: "100%",
                  height: "78%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  overflow: "auto",
                }}
              >
                <img
                  src={images[selectedImage]}
                  alt={name}
                  draggable="false"
                  style={{
                    maxWidth: "100%",
                    maxHeight: "100%",
                    objectFit: "contain",
                    transform: `scale(${zoomLevel})`,
                    transition: "transform 0.25s ease",
                    cursor: "default",
                    userSelect: "none",
                  }}
                />
              </div>

              {/* ZOOM CONTROLS */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "12px",
                  padding: "12px 18px",
                  background: "#fff",
                  borderRadius: "40px",
                  boxShadow: "0 5px 25px rgba(0,0,0,0.3)",
                }}
              >
                <button
                  type="button"
                  onClick={zoomOut}
                  disabled={zoomLevel <= 1}
                  title="Zoom Out"
                  aria-label="Zoom Out"
                  style={{
                    width: "42px",
                    height: "42px",
                    border: "none",
                    borderRadius: "50%",
                    background: "#173e32",
                    color: "#fff",
                    cursor:
                      zoomLevel <= 1
                        ? "not-allowed"
                        : "pointer",
                    opacity: zoomLevel <= 1 ? 0.4 : 1,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <ZoomOut size={21} />
                </button>

                <span
                  style={{
                    minWidth: "55px",
                    textAlign: "center",
                    fontWeight: "700",
                    color: "#173e32",
                  }}
                >
                  {Math.round(zoomLevel * 100)}%
                </span>

                <button
                  type="button"
                  onClick={zoomIn}
                  disabled={zoomLevel >= 3}
                  title="Zoom In"
                  aria-label="Zoom In"
                  style={{
                    width: "42px",
                    height: "42px",
                    border: "none",
                    borderRadius: "50%",
                    background: "#173e32",
                    color: "#fff",
                    cursor:
                      zoomLevel >= 3
                        ? "not-allowed"
                        : "pointer",
                    opacity: zoomLevel >= 3 ? 0.4 : 1,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <ZoomIn size={21} />
                </button>

                <button
                  type="button"
                  onClick={resetZoom}
                  title="Reset Zoom"
                  aria-label="Reset Zoom"
                  style={{
                    width: "42px",
                    height: "42px",
                    border: "none",
                    borderRadius: "50%",
                    background: "#ead9a7",
                    color: "#173e32",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <RotateCcw size={19} />
                </button>
              </div>

              <span
                style={{
                  color: "#fff",
                  fontSize: "12px",
                  opacity: 0.8,
                }}
              >
                Click + to Zoom In | − to Zoom Out | × to Close
              </span>
            </div>
          </div>
        )}

        {/* RECOMMENDED PRODUCTS */}
        <section className="related-products-section">

          <div className="related-products-heading">
            <div>
              <span className="related-products-eyebrow">
                ZAYLO COLLECTION
              </span>

              <h2>You May Also Like</h2>

              <p>
                Discover more products selected for you.
              </p>
            </div>

            <Link
              to="/shop"
              className="related-view-all"
            >
              View All
            </Link>
          </div>

          {relatedLoading ? (
            <div className="shop-all-empty">
              <p>Loading recommended products...</p>
            </div>
          ) : relatedProducts.length > 0 ? (
            <div className="related-products-grid">
              {relatedProducts.map((item, index) => {
                const itemId = getProductId(item);
                const itemName = getProductName(item);
                const itemImages = getProductImages(item);

                const itemPrice = getProductPrice(item);
                const itemMrp = getActualPrice(item);

                const itemDiscount = calculateDiscount(
                  itemPrice,
                  itemMrp
                );

                const itemSoldOut =
                  getProductStock(item) <= 0;

                const currentCartItem = cart.find(
                  (cartProduct) =>
                    getProductId(cartProduct) ===
                    String(itemId)
                );

                const quantity =
                  currentCartItem?.quantity || 0;

                const itemBrand =
                  item?.brand ||
                  item?.quality_fabric_type ||
                  item?.fabric_type ||
                  "ZAYLO";

                return (
                  <article
                    className="product-card related-product-card"
                    key={
                      itemId ||
                      `${itemName}-${index}`
                    }
                  >
                    {/* PRODUCT IMAGE */}
                    <Link
                      to={
                        itemId
                          ? `/product/${encodeURIComponent(itemId)}`
                          : "/shop"
                      }
                      className="product-image-wrapper"
                    >
                      {itemImages[0] ? (
                        <img
                          src={itemImages[0]}
                          alt={itemName}
                          loading="lazy"
                          onError={(event) => {
                            event.currentTarget.style.display =
                              "none";
                          }}
                        />
                      ) : (
                        <div className="shop-product-no-image">
                          <ShoppingBag size={28} />
                          <span>No image available</span>
                        </div>
                      )}

                      <span className="card-tag">
                        {item?.is_new_arrival
                          ? "New Arrival"
                          : item?.is_trending
                          ? "Trending"
                          : "Curated Pick"}
                      </span>

                      {itemDiscount > 0 && (
                        <span className="discount-badge">
                          {itemDiscount}% OFF
                        </span>
                      )}

                      {itemSoldOut && (
                        <span className="sold-out-badge">
                          SOLD OUT
                        </span>
                      )}
                    </Link>

                    {/* PRODUCT INFO */}
                    <div className="product-info">

                      <div className="brand-rating">
                        <span className="brand">
                          {itemBrand}
                        </span>

                        {item.rating && (
                          <span className="rating">
                            ★ {item.rating}
                          </span>
                        )}
                      </div>

                      <Link
                        to={
                          itemId
                            ? `/product/${encodeURIComponent(itemId)}`
                            : "/shop"
                        }
                      >
                        <h3 className="product-name">
                          {itemName}
                        </h3>
                      </Link>

                      {item.description && (
                        <p className="shop-product-description">
                          {item.description}
                        </p>
                      )}

                      {/* PRICE AND QUANTITY */}
                      <div className="price-action related-price-action">

                        <div className="price-wrap">
                          <span className="current-price">
                            ₹{itemPrice.toLocaleString("en-IN")}
                          </span>

                          {itemMrp > itemPrice && (
                            <span className="old-price">
                              ₹{itemMrp.toLocaleString("en-IN")}
                            </span>
                          )}
                        </div>

                        {/* PLUS MINUS CART CONTROL */}
                        <div
                          className="related-quantity-control"
                          aria-label={`Quantity ${quantity}`}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQty?.(
                                itemId,
                                quantity - 1
                              )
                            }
                            disabled={quantity <= 0}
                            aria-label="Decrease quantity"
                            title="Decrease quantity"
                          >
                            <Minus size={15} />
                          </button>

                          <span>{quantity}</span>

                          <button
                            type="button"
                            onClick={() =>
                              addToCart?.(item)
                            }
                            disabled={
                              itemSoldOut ||
                              quantity >=
                                getProductStock(item)
                            }
                            aria-label="Increase quantity"
                            title="Increase quantity"
                          >
                            {quantity === 0 ? (
                              <ShoppingCart size={16} />
                            ) : (
                              <Plus size={15} />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="shop-all-empty">
              <ShoppingBag size={32} />

              <h3>No recommended products</h3>

              <p>
                More products will appear here when
                they are available in the store.
              </p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

export default ProductDetailPage;
