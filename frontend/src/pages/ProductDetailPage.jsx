import { useEffect, useState } from "react";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Heart, ShoppingBag, ShoppingCart } from "lucide-react";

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

function ProductDetailPage() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const outletContext = useOutletContext() || {};
  const { addToCart, toggleWishlist, isInWishlist } = outletContext;

  const [product, setProduct] = useState(null);
  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;

    const loadProduct = async () => {
      try {
        setLoading(true);
        setError("");
        setSelectedImage(0);
        setSelectedSize(""); // reset size when product changes

        let data = null;
        try {
          data = await fetchProduct(productId);
        } catch {
          const allProducts = await fetchProducts();
          data = allProducts.find(
            (item) => getProductId(item) === String(productId)
          );
          if (!data) {
            throw new Error(t("noProducts", { defaultValue: "Product not found." }));
          }
        }

        if (active) {
          setProduct(data);

          // Auto-select first size if available
          const sizes = data?.sizes;
          if (sizes) {
            const sizeList = Array.isArray(sizes) ? sizes : [sizes];
            if (sizeList.length > 0) {
              setSelectedSize(String(sizeList[0]));
            }
          }
        }
      } catch (err) {
        if (active) {
          setError(err?.message || "Unable to load product details.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadProduct();

    return () => {
      active = false;
    };
  }, [productId, t]);

  if (loading) {
    return (
      <main className="zaylo-subpage">
        <div className="zaylo-subpage-inner">
          <div className="zaylo-empty-card">
            <h2>{t("loading", { defaultValue: "Loading..." })}</h2>
          </div>
        </div>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="zaylo-subpage">
        <div className="zaylo-subpage-inner">
          <button
            type="button"
            className="zaylo-breadcrumb-btn"
            onClick={() => navigate("/shop")}
          >
            <ArrowLeft size={16} />
            {t("shopAll", { defaultValue: "Shop All" })}
          </button>

          <div className="zaylo-empty-card">
            <ShoppingBag size={42} />
            <h2>{t("noProducts", { defaultValue: "Product not found" })}</h2>
            <p>{error}</p>
            <button
              type="button"
              className="zaylo-primary-cta"
              onClick={() => navigate("/shop")}
            >
              {t("continueShopping", { defaultValue: "Continue Shopping" })}
            </button>
          </div>
        </div>
      </main>
    );
  }

  const images = getProductImages(product);
  const name = getProductName(product);
  const price = getProductPrice(product);
  const mrp = getActualPrice(product);
  const discount = calculateDiscount(price, mrp);
  const stock = getProductStock(product);
  const soldOut = stock <= 0;
  const wishlisted = isInWishlist ? isInWishlist(product) : false;

  // Normalize sizes to array
  const sizeOptions = product.sizes
    ? Array.isArray(product.sizes)
      ? product.sizes.map(String)
      : [String(product.sizes)]
    : [];

  const hasSizes = sizeOptions.length > 0;

  const handleAddToCart = () => {
    if (soldOut) return;

    if (hasSizes && !selectedSize) {
      setNotice(
        t("selectSize", { defaultValue: "Please select a size" })
      );
      return;
    }

    // Pass selected size with the product
    const productToAdd = hasSizes
      ? { ...product, selectedSize }
      : product;

    addToCart?.(productToAdd);
    setNotice(t("productAdded", { defaultValue: "Product added to cart" }));
  };

  return (
    <main className="zaylo-subpage">
      <div className="zaylo-subpage-inner">
        <button
          type="button"
          className="zaylo-breadcrumb-btn"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft size={16} />
          {t("back", { defaultValue: "Back" })}
        </button>

        {notice && <div className="zaylo-feedback-banner">{notice}</div>}

        <section className="product-detail-card">
          <div>
            <div className="product-detail-main-img">
              {images[selectedImage] ? (
                <img src={images[selectedImage]} alt={name} />
              ) : (
                <ShoppingBag size={54} color="#788f86" />
              )}
            </div>

            {images.length > 1 && (
              <div className="product-detail-thumbs">
                {images.map((src, index) => (
                  <button
                    key={src}
                    type="button"
                    className={`product-detail-thumb ${
                      selectedImage === index ? "active" : ""
                    }`}
                    onClick={() => setSelectedImage(index)}
                  >
                    <img src={src} alt={`${name} ${index + 1}`} />
                  </button>
                ))}
              </div>
            )}
          </div>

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
                  ? t("outOfStock", { defaultValue: "Out of Stock" })
                  : t("inStock", { defaultValue: "In Stock" })}
              </span>
            </div>

            <h1>{name}</h1>

            <div className="product-detail-prices">
              <strong>₹{price.toLocaleString("en-IN")}</strong>
              {mrp > price && <del>₹{mrp.toLocaleString("en-IN")}</del>}
              {discount > 0 && (
                <span className="product-detail-discount">
                  {discount}% {t("off", { defaultValue: "OFF" })}
                </span>
              )}
            </div>

            {product.description && (
              <p className="product-detail-desc">{product.description}</p>
            )}

            {/* Dynamic Size Selection */}
            {hasSizes && (
              <div className="product-detail-size-selector">
                <div className="product-detail-size-header">
                  <small>{t("size", { defaultValue: "Size" })}</small>
                  {selectedSize && (
                    <span className="selected-size-label">
                      {t("selected", { defaultValue: "Selected" })}:{" "}
                      <strong>{selectedSize}</strong>
                    </span>
                  )}
                </div>

                <div className="product-detail-size-options">
                  {sizeOptions.map((size) => (
                    <button
                      key={size}
                      type="button"
                      className={`product-detail-size-btn ${
                        selectedSize === size ? "active" : ""
                      }`}
                      onClick={() => {
                        setSelectedSize(size);
                        setNotice(""); // clear previous notice
                      }}
                      disabled={soldOut}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="product-detail-specs">
              <div>
                <small>Brand</small>
                <span>{product.brand || "ZAYLO"}</span>
              </div>
              <div>
                <small>{t("quantity", { defaultValue: "Stock" })}</small>
                <span>{stock}</span>
              </div>
              {product.quality_fabric_type && (
                <div>
                  <small>Material</small>
                  <span>{product.quality_fabric_type}</span>
                </div>
              )}
            </div>

            <div className="product-detail-actions">
              <button
                type="button"
                className="zaylo-primary-cta"
                disabled={soldOut || (hasSizes && !selectedSize)}
                onClick={handleAddToCart}
              >
                <ShoppingCart size={18} />
                {soldOut
                  ? t("outOfStock", { defaultValue: "Out of Stock" })
                  : t("addToCart", { defaultValue: "Add to Cart" })}
              </button>

              <button
                type="button"
                className="zaylo-secondary-cta"
                onClick={() => toggleWishlist?.(product)}
              >
                <Heart
                  size={18}
                  fill={wishlisted ? "#be123c" : "none"}
                  color={wishlisted ? "#be123c" : "currentColor"}
                />
                {wishlisted
                  ? t("removeFromWishlist", {
                      defaultValue: "Remove from Wishlist",
                    })
                  : t("addToWishlist", { defaultValue: "Add to Wishlist" })}
              </button>

              <button
                type="button"
                className="zaylo-secondary-cta"
                onClick={() => navigate("/cart")}
              >
                {t("yourCart", { defaultValue: "Go to Cart" })}
              </button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

export default ProductDetailPage;