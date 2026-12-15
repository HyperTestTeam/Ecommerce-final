import { useEffect, useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";

import Navbar from "./Navbar.jsx";
import { getProductId, getProductName } from "../utils/productHelpers.js";

const CART_STORAGE_KEY = "zaylo_cart";
const WISHLIST_STORAGE_KEY = "zaylo_wishlist";

function readStoredList(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function CustomerLayout({ user, onLogout }) {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [wishlist, setWishlist] = useState(() =>
    readStoredList(WISHLIST_STORAGE_KEY)
  );
  const [cart, setCart] = useState(() => readStoredList(CART_STORAGE_KEY));
  const [cartToast, setCartToast] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    } catch {
      // Ignore storage quota errors
    }
  }, [wishlist]);

  useEffect(() => {
    if (!cartToast) return undefined;
    const timer = setTimeout(() => setCartToast(""), 4500);
    return () => clearTimeout(timer);
  }, [cartToast]);

  const cartCount = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);

  const addToCart = (product) => {
    const id = getProductId(product);
    if (!id) return;

    setCart((prev) => {
      const existing = prev.find((item) => getProductId(item) === id);
      if (existing) {
        return prev.map((item) =>
          getProductId(item) === id
            ? { ...item, quantity: (item.quantity || 1) + 1 }
            : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });

    setCartToast(getProductName(product));
  };

  const updateCartQty = (productId, nextQty) => {
    const id = String(productId);
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((item) => getProductId(item) !== id));
      return;
    }

    setCart((prev) =>
      prev.map((item) =>
        getProductId(item) === id ? { ...item, quantity: nextQty } : item
      )
    );
  };

  const removeFromCart = (productId) => {
    const id = String(productId);
    setCart((prev) => prev.filter((item) => getProductId(item) !== id));
  };

  const clearCart = () => {
    setCart([]);
  };

  const isInWishlist = (productOrId) => {
    const id =
      typeof productOrId === "object"
        ? getProductId(productOrId)
        : String(productOrId);
    return wishlist.some((item) => getProductId(item) === id);
  };

  const toggleWishlist = (product) => {
    const id = getProductId(product);
    if (!id) return;

    setWishlist((prev) =>
      prev.some((item) => getProductId(item) === id)
        ? prev.filter((item) => getProductId(item) !== id)
        : [...prev, product]
    );
  };

  return (
    <div className="customer-layout">
      <Navbar
        user={user}
        search={search}
        setSearch={setSearch}
        wishlist={wishlist}
        cartCount={cartCount}
        onLogout={onLogout}
      />

      <Outlet
        context={{
          search,
          setSearch,
          wishlist,
          setWishlist,
          cart,
          setCart,
          cartCount,
          addToCart,
          updateCartQty,
          removeFromCart,
          clearCart,
          toggleWishlist,
          isInWishlist,
        }}
      />

      {cartToast && (
        <div
          style={{
            position: "fixed",
            bottom: "24px",
            left: "24px",
            zIndex: 1200,
            background: "#49330f",
            color: "#fffdf7",
            padding: "12px 16px",
            borderRadius: "14px",
            border: "1px solid #d8b45f",
            boxShadow: "0 12px 28px rgba(73, 51, 15, 0.28)",
            display: "flex",
            alignItems: "center",
            gap: "12px",
            maxWidth: "calc(100vw - 48px)",
          }}
        >
          <span style={{ fontSize: "0.9rem", fontWeight: 600 }}>
            Added <strong>{cartToast}</strong> to cart
          </span>
          <button
            type="button"
            onClick={() => {
              setCartToast("");
              navigate("/cart");
            }}
            style={{
              border: "none",
              background: "linear-gradient(110deg, #f5e1a0, #d8b45f)",
              color: "#49330f",
              padding: "7px 12px",
              borderRadius: "8px",
              fontWeight: 700,
              fontSize: "0.82rem",
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            View Cart & Coupon →
          </button>
        </div>
      )}
    </div>
  );
}

export default CustomerLayout;
