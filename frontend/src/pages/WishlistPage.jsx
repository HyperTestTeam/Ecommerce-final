import { Link, useNavigate, useOutletContext } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Heart, ShoppingBag, ShoppingCart, Trash2 } from "lucide-react";

import {
  getProductId,
  getProductImages,
  getProductName,
  getProductPrice,
  getProductStock,
} from "../utils/productHelpers.js";
import "./StorePages.css";

function WishlistPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const outletContext = useOutletContext() || {};
  const { wishlist = [], toggleWishlist, addToCart } = outletContext;

  return (
    <main className="zaylo-subpage">
      <div className="zaylo-subpage-inner">
        <button
          type="button"
          className="zaylo-breadcrumb-btn"
          onClick={() => navigate("/shop")}
        >
          <ArrowLeft size={16} />
          {t("continueShopping", { defaultValue: "Continue Shopping" })}
        </button>

        <div className="zaylo-subpage-header">
          <div>
            <h1>{t("myWishlist", { defaultValue: "My Wishlist" })}</h1>
            <p>
              {wishlist.length} {t("products", { defaultValue: "Products" })}
            </p>
          </div>
        </div>

        {wishlist.length === 0 ? (
          <div className="zaylo-empty-card">
            <Heart size={44} />
            <h2>
              {t("wishlist", { defaultValue: "Your wishlist is empty" })}
            </h2>
            <p>
              {t("saveFavouriteProducts", {
                defaultValue: "Save your favourite products to view them here.",
              })}
            </p>
            <Link to="/shop" className="zaylo-primary-cta">
              {t("shopAll", { defaultValue: "Shop All" })}
            </Link>
          </div>
        ) : (
          <div className="wishlist-grid">
            {wishlist.map((product) => {
              const id = getProductId(product);
              const name = getProductName(product);
              const price = getProductPrice(product);
              const images = getProductImages(product);
              const soldOut = getProductStock(product) <= 0;

              return (
                <article className="wishlist-card" key={id}>
                  <Link to={`/product/${id}`} className="wishlist-card-img">
                    {images[0] ? (
                      <img src={images[0]} alt={name} />
                    ) : (
                      <ShoppingBag size={36} color="#788f86" />
                    )}
                  </Link>

                  <div className="wishlist-card-body">
                    <Link to={`/product/${id}`}>
                      <h3>{name}</h3>
                    </Link>
                    <strong>₹{price.toLocaleString("en-IN")}</strong>

                    <div className="wishlist-card-actions">
                      <button
                        type="button"
                        className="zaylo-primary-cta"
                        style={{ flex: 1, padding: "10px 12px" }}
                        disabled={soldOut}
                        onClick={() => addToCart?.(product)}
                      >
                        <ShoppingCart size={15} />
                        {t("addToCart", { defaultValue: "Add to Cart" })}
                      </button>

                      <button
                        type="button"
                        className="cart-remove-btn"
                        onClick={() => toggleWishlist?.(product)}
                        aria-label={t("removeFromWishlist", {
                          defaultValue: "Remove from Wishlist",
                        })}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}

export default WishlistPage;
