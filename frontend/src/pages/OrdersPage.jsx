import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  Package,
  RefreshCw,
  ShoppingBag,
  Truck,
} from "lucide-react";

import { SHIPMENT_STATUSES, fetchUserOrders } from "../utils/orders.js";
import "./StorePages.css";
import { getProductImages } from "../utils/productHelpers.js";
import { fetchProduct } from "../utils/store.js";

const PROGRESS_STEPS = SHIPMENT_STATUSES.filter((s) => s !== "Cancelled");

function OrderThumbnail({ item }) {
  const [src, setSrc] = useState(() => getProductImages(item)[0] || "");
  useEffect(() => {
    let active = true;
    const existing = getProductImages(item)[0];
    setSrc(existing || "");
    if (!existing && item.product_id) {
      fetchProduct(item.product_id).then(product => {
        if (active) setSrc(getProductImages(product)[0] || "");
      }).catch(() => {});
    }
    return () => { active = false; };
  }, [item]);
  return src ? <img className="zaylo-order-thumb" src={src} alt={item.product_name || "Ordered product"}/> : <ShoppingBag size={20}/>;
}

function OrdersPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOrders = useCallback(async (showSpinner = true) => {
    if (showSpinner) {
      setLoading(true);
      setError("");
    }
    try {
      const list = await fetchUserOrders();
      setOrders(list);
    } catch (err) {
      setError(err?.message || "Unable to load your orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchUserOrders()
      .then((list) => {
        if (active) setOrders(list);
      })
      .catch((err) => {
        if (active) setError(err?.message || "Unable to load your orders.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const handleRefresh = () => loadOrders(false);
    window.addEventListener("zaylo-orders-updated", handleRefresh);
    return () => {
      active = false;
      window.removeEventListener("zaylo-orders-updated", handleRefresh);
    };
  }, [loadOrders]);

  return (
    <main className="zaylo-subpage orders-page">
      <div className="zaylo-subpage-inner">
        <button
          type="button"
          className="zaylo-breadcrumb-btn"
          onClick={() => navigate("/home")}
        >
          <ArrowLeft size={16} />
          {t("home", { defaultValue: "Home" })}
        </button>

        <div className="zaylo-subpage-header">
          <div>
            <h1>{t("myOrders", { defaultValue: "My Orders & Shipment Tracking" })}</h1>
            <p>Track live order confirmation, courier partner, and delivery status.</p>
          </div>

          <button
            type="button"
            className="zaylo-secondary-cta"
            onClick={loadOrders}
            disabled={loading}
          >
            <RefreshCw size={16} />
            {t("refresh", { defaultValue: "Refresh" })}
          </button>
        </div>

        {error && <div className="zaylo-error-banner">{error}</div>}

        {loading ? (
          <div className="zaylo-empty-card">
            <h2>{t("loading", { defaultValue: "Loading orders..." })}</h2>
          </div>
        ) : orders.length === 0 ? (
          <div className="zaylo-empty-card">
            <Package size={44} />
            <h2>No orders placed yet</h2>
            <p>Explore our collections and place your first order.</p>
            <Link to="/shop" className="zaylo-primary-cta">
              {t("shopAll", { defaultValue: "Shop All" })}
            </Link>
          </div>
        ) : (
          <div className="orders-list-stack">
            {orders.map((order) => {
              const status = order.shipment_status || "Order Placed";
              const isCancelled = status === "Cancelled";
              const currentIndex = PROGRESS_STEPS.indexOf(status);

              return (
                <article className="order-track-card" key={order.id || order.order_number}>
                  <div className="order-track-top">
                    <div>
                      <span
                        style={{
                          fontSize: "0.8rem",
                          fontWeight: 700,
                          color: "#047857",
                        }}
                      >
                        {order.order_for === "someone_else"
                          ? "Ordered for Someone Else"
                          : "Ordered for Myself"}
                      </span>
                      <h2 style={{ fontSize: "1.2rem", marginTop: "4px" }}>
                        Order #{order.order_number}
                      </h2>
                      <small style={{ color: "#52647a" }}>
                        Placed on{" "}
                        {order.created_at
                          ? new Date(order.created_at).toLocaleString()
                          : "Just now"}
                      </small>
                    </div>

                    <div style={{ textAlign: "right" }}>
                      <span
                        className={`order-status-badge ${
                          isCancelled ? "cancelled" : ""
                        }`}
                      >
                        <Truck size={15} />
                        {status}
                      </span>
                      <div
                        style={{
                          marginTop: "8px",
                          fontWeight: 800,
                          fontSize: "1.1rem",
                        }}
                      >
                        ₹{Number(order.total_amount || 0).toLocaleString("en-IN")}
                      </div>
                    </div>
                  </div>

                  {isCancelled ? (
                    <p className="shipment-cancelled-note">
                      This order has been cancelled.
                    </p>
                  ) : (
                    <div className="shipment-keychain">
                      {PROGRESS_STEPS.map((stepName, index) => {
                        const reached = index <= Math.max(0, currentIndex);
                        const active = index === currentIndex;
                        return (
                          <div
                            key={stepName}
                            className={`shipment-keychain-step ${reached ? "reached" : ""} ${active ? "current" : ""}`}
                          >
                            <span className="shipment-keychain-node">
                              {reached ? "✓" : index + 1}
                            </span>
                            <span className="shipment-keychain-label">{stepName}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="order-details-grid">
                    <div className="order-detail-box">
                      <h4>Delivery Recipient</h4>
                      <p>
                        <strong>{order.recipient_name}</strong>
                      </p>
                      <p>Phone: {order.recipient_phone}</p>
                      {order.alternate_phone && (
                        <p>Alt Contact: {order.alternate_phone}</p>
                      )}
                      <p style={{ marginTop: "4px", color: "#52647a" }}>
                        {order.delivery_address}
                      </p>
                    </div>

                    <div className="order-detail-box">
                      <h4>Shipment Details</h4>
                      <p>
                        Status: <strong>{status}</strong>
                      </p>
                      <p>
                        Courier:{" "}
                        <strong>{order.courier_name || "Assigning soon"}</strong>
                      </p>
                      <p>
                        Tracking ID:{" "}
                        <strong>{order.tracking_number || "Pending"}</strong>
                      </p>
                      {order.estimated_delivery && (
                        <p>Est. Delivery: {order.estimated_delivery}</p>
                      )}
                      {order.shipment_notes && (
                        <p style={{ marginTop: "4px", color: "#52647a" }}>
                          Note: {order.shipment_notes}
                        </p>
                      )}
                    </div>

                    <div className="order-detail-box">
                      <h4>Items & Payment</h4>
                      {(order.items || []).map((item, idx) => (
                        <p
                          key={`${item.product_id || idx}-${idx}`}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "6px",
                            marginBottom: "4px",
                          }}
                        >
                          <OrderThumbnail item={item}/>
                          <span>
                            {item.product_name} × {item.quantity || 1}
                          </span>
                        </p>
                      ))}
                      {order.coupon_code && (
                        <p style={{ color: "#047857", fontWeight: 700 }}>
                          Coupon: {order.coupon_code} (−₹
                          {Number(order.discount_amount || 0).toLocaleString("en-IN")}
                          )
                        </p>
                      )}
                      <p style={{ marginTop: "4px", color: "#52647a" }}>
                        Payment: {order.payment_status || "Paid"} (
                        {order.razorpay_payment_id || "Razorpay Test"})
                      </p>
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

export default OrdersPage;