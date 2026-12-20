import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, Save, ShoppingBag, Truck } from "lucide-react";

import {
  SHIPMENT_STATUSES,
  fetchAdminOrders,
  updateOrderShipment,
} from "../utils/orders.js";

function AdminOrdersPanel() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [drafts, setDrafts] = useState({});
  const [savingId, setSavingId] = useState(null);

  const loadOrders = useCallback(async (showSpinner = true) => {
    if (showSpinner) {
      setLoading(true);
      setError("");
    }
    try {
      const list = await fetchAdminOrders();
      setOrders(list);

      const nextDrafts = {};
      list.forEach((order) => {
        nextDrafts[order.id] = {
          shipment_status: order.shipment_status || "Order Placed",
          courier_name: order.courier_name || "",
          tracking_number: order.tracking_number || "",
          estimated_delivery: order.estimated_delivery || "",
          shipment_notes: order.shipment_notes || "",
        };
      });
      setDrafts(nextDrafts);
    } catch (err) {
      setError(err?.message || "Unable to load orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchAdminOrders()
      .then((list) => {
        if (!active) return;
        setOrders(list);
        const nextDrafts = {};
        list.forEach((order) => {
          nextDrafts[order.id] = {
            shipment_status: order.shipment_status || "Order Placed",
            courier_name: order.courier_name || "",
            tracking_number: order.tracking_number || "",
            estimated_delivery: order.estimated_delivery || "",
            shipment_notes: order.shipment_notes || "",
          };
        });
        setDrafts(nextDrafts);
      })
      .catch((err) => {
        if (active) setError(err?.message || "Unable to load orders.");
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

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (statusFilter !== "all" && order.shipment_status !== statusFilter) {
        return false;
      }

      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = [
          order.order_number,
          order.recipient_name,
          order.recipient_phone,
          order.alternate_phone,
          order.delivery_address,
          order.tracking_number,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [orders, statusFilter, search]);

  const handleDraftChange = (orderId, field, value) => {
    setDrafts((prev) => ({
      ...prev,
      [orderId]: {
        ...(prev[orderId] || {}),
        [field]: value,
      },
    }));
  };

  const handleSaveShipment = async (orderId) => {
    const draft = drafts[orderId];
    if (!draft) return;

    setSavingId(orderId);
    setError("");
    setNotice("");

    try {
      const updated = await updateOrderShipment(orderId, draft);
      setOrders((prev) =>
        prev.map((item) => (item.id === orderId ? updated || item : item))
      );
      setNotice(
        `Shipment updated for order ${updated?.order_number || orderId} (${draft.shipment_status}).`
      );
    } catch (err) {
      setError(err?.message || "Failed to update shipment.");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <section className="admin-panel full-panel">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "12px",
          flexWrap: "wrap",
          marginBottom: "18px",
        }}
      >
        <div>
          <h2 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Truck size={22} />
            Orders & Shipment Processing ({orders.length})
          </h2>
          <p style={{ color: "#64748b", fontSize: "0.9rem", marginTop: "4px" }}>
            View customer checkout details and update shipment status, courier,
            and tracking IDs.
          </p>
        </div>

        <button
          type="button"
          className="refresh-btn"
          onClick={loadOrders}
          disabled={loading}
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      <div
        style={{
          display: "flex",
          gap: "10px",
          flexWrap: "wrap",
          marginBottom: "18px",
        }}
      >
        <input
          type="search"
          placeholder="Search order #, recipient, phone, tracking..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            flex: "1 1 240px",
            padding: "10px 12px",
            borderRadius: "10px",
            border: "1px solid #cbd5e1",
          }}
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{
            padding: "10px 12px",
            borderRadius: "10px",
            border: "1px solid #cbd5e1",
          }}
        >
          <option value="all">All Statuses</option>
          {SHIPMENT_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {notice && (
        <div
          style={{
            background: "#e8fff7",
            border: "1px solid #a7f3d0",
            color: "#047857",
            padding: "10px 14px",
            borderRadius: "10px",
            marginBottom: "14px",
            fontWeight: 600,
          }}
        >
          {notice}
        </div>
      )}

      {error && (
        <div
          style={{
            background: "#fff1f2",
            border: "1px solid #fecdd3",
            color: "#be123c",
            padding: "10px 14px",
            borderRadius: "10px",
            marginBottom: "14px",
            fontWeight: 600,
          }}
        >
          {error}
        </div>
      )}

      {loading ? (
        <p>Loading orders...</p>
      ) : filteredOrders.length === 0 ? (
        <div style={{ padding: "32px", textAlign: "center", color: "#64748b" }}>
          No orders found.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          {filteredOrders.map((order) => {
            const draft = drafts[order.id] || {};
            return (
              <article
                key={order.id || order.order_number}
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: "16px",
                  padding: "18px",
                  background: "#f8fafc",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: "12px",
                    flexWrap: "wrap",
                    marginBottom: "14px",
                  }}
                >
                  <div>
                    <strong style={{ fontSize: "1.05rem" }}>
                      #{order.order_number}
                    </strong>{" "}
                    <span
                      style={{
                        display: "inline-block",
                        padding: "3px 10px",
                        borderRadius: "999px",
                        background: "#e0f2fe",
                        color: "#0369a1",
                        fontSize: "0.78rem",
                        fontWeight: 700,
                        marginLeft: "6px",
                      }}
                    >
                      {order.order_for === "someone_else"
                        ? "For Someone Else"
                        : "For Myself"}
                    </span>
                    <div style={{ fontSize: "0.82rem", color: "#64748b", marginTop: "4px" }}>
                      {order.created_at
                        ? new Date(order.created_at).toLocaleString()
                        : ""}
                    </div>
                  </div>

                  <div style={{ textAlign: "right" }}>
                    <strong style={{ fontSize: "1.1rem", color: "#047857" }}>
                      ₹{Number(order.total_amount || 0).toLocaleString("en-IN")}
                    </strong>
                    <div style={{ fontSize: "0.8rem", color: "#475569" }}>
                      Payment: {order.payment_status || "Paid"} (
                      {order.razorpay_payment_id || "Razorpay Test"})
                    </div>
                    {order.coupon_code && (
                      <div style={{ fontSize: "0.8rem", color: "#6d28d9", fontWeight: 700 }}>
                        Coupon: {order.coupon_code} (−₹
                        {Number(order.discount_amount || 0).toLocaleString("en-IN")}
                        )
                      </div>
                    )}
                    {(order.affiliate_membership_id ||
                      order.affiliate_link_token ||
                      Number(order.affiliate_commission_amount || 0) > 0) && (
                      <div
                        style={{
                          fontSize: "0.78rem",
                          marginTop: "4px",
                          color: order.affiliate_commission_credited
                            ? "#047857"
                            : "#92400e",
                          fontWeight: 700,
                        }}
                      >
                        Affiliate{" "}
                        {order.affiliate_membership_id ||
                          order.affiliate_link_token}
                        {" · "}₹
                        {Number(
                          order.affiliate_commission_amount || 0
                        ).toLocaleString("en-IN")}{" "}
                        (
                        {order.affiliate_commission_credited
                          ? "Credited to ZayloPe"
                          : "Credits on Dispatch"}
                        )
                      </div>
                    )}
                  </div>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                    gap: "12px",
                    marginBottom: "14px",
                  }}
                >
                  <div
                    style={{
                      background: "#ffffff",
                      border: "1px solid #e2e8f0",
                      borderRadius: "12px",
                      padding: "12px",
                      fontSize: "0.86rem",
                    }}
                  >
                    <strong>Recipient Details</strong>
                    <p style={{ marginTop: "6px" }}>{order.recipient_name}</p>
                    <p>Phone: {order.recipient_phone}</p>
                    {order.alternate_phone && (
                      <p>Alt Contact: {order.alternate_phone}</p>
                    )}
                    <p style={{ color: "#475569", marginTop: "4px" }}>
                      {order.delivery_address}
                    </p>
                  </div>

                  <div
                    style={{
                      background: "#ffffff",
                      border: "1px solid #e2e8f0",
                      borderRadius: "12px",
                      padding: "12px",
                      fontSize: "0.86rem",
                    }}
                  >
                    <strong>Items Ordered</strong>
                    <div style={{ marginTop: "6px" }}>
                      {(order.items || []).map((item, i) => (
                        <p
                          key={`${item.product_id || i}-${i}`}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "6px",
                            marginBottom: "4px",
                          }}
                        >
                          <ShoppingBag size={13} />
                          {item.product_name} × {item.quantity || 1} (₹
                          {Number(item.price || 0).toLocaleString("en-IN")})
                        </p>
                      ))}
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    background: "#ffffff",
                    border: "1px solid #cbd5e1",
                    borderRadius: "12px",
                    padding: "14px",
                  }}
                >
                  <strong style={{ display: "block", marginBottom: "10px", fontSize: "0.9rem" }}>
                    Process Shipment Details
                  </strong>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                      gap: "10px",
                    }}
                  >
                    <div>
                      <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 700, marginBottom: "4px" }}>
                        Shipment Status
                      </label>
                      <select
                        value={draft.shipment_status || "Order Placed"}
                        onChange={(e) =>
                          handleDraftChange(
                            order.id,
                            "shipment_status",
                            e.target.value
                          )
                        }
                        style={{
                          width: "100%",
                          padding: "8px 10px",
                          borderRadius: "8px",
                          border: "1px solid #cbd5e1",
                        }}
                      >
                        {SHIPMENT_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 700, marginBottom: "4px" }}>
                        Courier Partner
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Delhivery / BlueDart"
                        value={draft.courier_name || ""}
                        onChange={(e) =>
                          handleDraftChange(
                            order.id,
                            "courier_name",
                            e.target.value
                          )
                        }
                        style={{
                          width: "100%",
                          padding: "8px 10px",
                          borderRadius: "8px",
                          border: "1px solid #cbd5e1",
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 700, marginBottom: "4px" }}>
                        Tracking Number
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. ZYLTRK123456"
                        value={draft.tracking_number || ""}
                        onChange={(e) =>
                          handleDraftChange(
                            order.id,
                            "tracking_number",
                            e.target.value
                          )
                        }
                        style={{
                          width: "100%",
                          padding: "8px 10px",
                          borderRadius: "8px",
                          border: "1px solid #cbd5e1",
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 700, marginBottom: "4px" }}>
                        Estimated Delivery
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 18 Dec 2026"
                        value={draft.estimated_delivery || ""}
                        onChange={(e) =>
                          handleDraftChange(
                            order.id,
                            "estimated_delivery",
                            e.target.value
                          )
                        }
                        style={{
                          width: "100%",
                          padding: "8px 10px",
                          borderRadius: "8px",
                          border: "1px solid #cbd5e1",
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: "0.78rem", fontWeight: 700, marginBottom: "4px" }}>
                        Shipment Notes
                      </label>
                      <input
                        type="text"
                        placeholder="Dispatch note for customer"
                        value={draft.shipment_notes || ""}
                        onChange={(e) =>
                          handleDraftChange(
                            order.id,
                            "shipment_notes",
                            e.target.value
                          )
                        }
                        style={{
                          width: "100%",
                          padding: "8px 10px",
                          borderRadius: "8px",
                          border: "1px solid #cbd5e1",
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ marginTop: "12px", display: "flex", justifyContent: "flex-end" }}>
                    <button
                      type="button"
                      disabled={savingId === order.id}
                      onClick={() => handleSaveShipment(order.id)}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        padding: "9px 16px",
                        borderRadius: "10px",
                        border: "none",
                        background: "#047857",
                        color: "#ffffff",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      <Save size={15} />
                      {savingId === order.id
                        ? "Updating..."
                        : "Update Shipment"}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default AdminOrdersPanel;
