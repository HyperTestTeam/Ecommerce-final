import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  CheckCircle2,
  Heart,
  Mail,
  MapPin,
  Package,
  Pencil,
  Phone,
  Save,
  ShoppingCart,
  UserRound,
  X,
} from "lucide-react";

import {
  fetchUserProfileForOrder,
  updateUserProfile,
} from "../utils/orders.js";
import "./StorePages.css";

function AccountPage({ user, onUserUpdate }) {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [profile, setProfile] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: "",
    gender: "",
    role: user?.role || "customer",
    address: "",
  });

  const [draft, setDraft] = useState(profile);

  useEffect(() => {
    let active = true;

    fetchUserProfileForOrder()
      .then((data) => {
        if (!active) return;
        const next = {
          name: data.name || user?.name || "",
          email: data.email || user?.email || "",
          phone: data.phone || "",
          gender: data.gender || "",
          role: data.role || user?.role || "customer",
          address: data.address || "",
        };
        setProfile(next);
        setDraft(next);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user?.name, user?.email, user?.role]);

  const handleStartEdit = () => {
    setDraft(profile);
    setError("");
    setNotice("");
    setEditing(true);
  };

  const handleCancelEdit = () => {
    setDraft(profile);
    setError("");
    setEditing(false);
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");

    const name = draft.name.trim();
    const email = draft.email.trim().toLowerCase();
    const phone = draft.phone.trim();

    if (!name) {
      setError("Full name is required.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (phone && !/^\d{10}$/.test(phone)) {
      setError("Phone number must be 10 digits.");
      return;
    }

    setSaving(true);
    try {
      const updated = await updateUserProfile({
        name,
        email,
        phone,
        gender: draft.gender,
        address: draft.address,
      });

      const nextProfile = {
        name: updated.name || name,
        email: updated.email || email,
        phone: updated.phone || phone,
        gender: updated.gender ?? draft.gender,
        role: updated.role || profile.role,
        address: updated.address ?? draft.address,
      };

      setProfile(nextProfile);
      setDraft(nextProfile);
      setEditing(false);
      setNotice("Account details saved successfully.");

      onUserUpdate?.({
        ...user,
        name: nextProfile.name,
        email: nextProfile.email,
      });
    } catch (err) {
      setError(err?.message || "Unable to save account details.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="zaylo-subpage">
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
            <h1>{t("myAccount", { defaultValue: "My Account" })}</h1>
            <p>View and update your login details and saved delivery address.</p>
          </div>

          {!loading && !editing && (
            <button
              type="button"
              className="zaylo-primary-cta"
              onClick={handleStartEdit}
            >
              <Pencil size={16} />
              Edit Details
            </button>
          )}
        </div>

        {notice && (
          <div
            className="zaylo-feedback-banner"
            style={{ display: "flex", alignItems: "center", gap: "8px" }}
          >
            <CheckCircle2 size={18} />
            {notice}
          </div>
        )}

        {error && <div className="zaylo-error-banner">{error}</div>}

        {loading ? (
          <div className="zaylo-empty-card">
            <h2>{t("loading", { defaultValue: "Loading account details..." })}</h2>
          </div>
        ) : (
          <div className="cart-layout">
            <section className="checkout-panel-card">
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "14px",
                  marginBottom: "20px",
                  paddingBottom: "16px",
                  borderBottom: "1px solid #eadbb7",
                }}
              >
                <div
                  style={{
                    width: "56px",
                    height: "56px",
                    borderRadius: "50%",
                    background: "linear-gradient(110deg, #a87924, #c99d43)",
                    color: "#ffffff",
                    display: "grid",
                    placeItems: "center",
                    fontSize: "1.3rem",
                    fontWeight: 800,
                    flexShrink: 0,
                  }}
                >
                  {(profile.name || "Z").charAt(0).toUpperCase()}
                </div>
                <div>
                  <h2 style={{ marginBottom: "2px" }}>{profile.name || "ZAYLO User"}</h2>
                  <span className="product-detail-badge" style={{ textTransform: "capitalize" }}>
                    {profile.role || "customer"}
                  </span>
                </div>
              </div>

              {editing ? (
                <form onSubmit={handleSave}>
                  <div className="checkout-form-grid">
                    <div className="checkout-field">
                      <label>Full Name *</label>
                      <input
                        type="text"
                        value={draft.name}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, name: e.target.value }))
                        }
                        required
                      />
                    </div>

                    <div className="checkout-field">
                      <label>Email Address *</label>
                      <input
                        type="email"
                        value={draft.email}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, email: e.target.value }))
                        }
                        required
                      />
                    </div>

                    <div className="checkout-field">
                      <label>Phone Number (10 digits)</label>
                      <input
                        type="tel"
                        maxLength={10}
                        value={draft.phone}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            phone: e.target.value.replace(/\D/g, ""),
                          }))
                        }
                        placeholder="Enter 10-digit phone number"
                      />
                    </div>

                    <div className="checkout-field">
                      <label>Gender</label>
                      <select
                        value={draft.gender}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, gender: e.target.value }))
                        }
                        style={{
                          padding: "11px 13px",
                          borderRadius: "10px",
                          border: "1px solid #cfe4dc",
                          fontSize: "0.92rem",
                          color: "#49330f",
                        }}
                      >
                        <option value="">Select Gender</option>
                        <option value="Female">Female</option>
                        <option value="Male">Male</option>
                        <option value="Other">Other</option>
                        <option value="Prefer not to say">Prefer not to say</option>
                      </select>
                    </div>

                    <div className="checkout-field full">
                      <label>Saved Delivery Address</label>
                      <textarea
                        rows={3}
                        value={draft.address}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, address: e.target.value }))
                        }
                        placeholder="Enter your default delivery address"
                      />
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      gap: "12px",
                      marginTop: "20px",
                      flexWrap: "wrap",
                    }}
                  >
                    <button
                      type="submit"
                      className="zaylo-primary-cta"
                      disabled={saving}
                    >
                      <Save size={16} />
                      {saving ? "Saving..." : "Save Changes"}
                    </button>

                    <button
                      type="button"
                      className="zaylo-secondary-cta"
                      onClick={handleCancelEdit}
                      disabled={saving}
                    >
                      <X size={16} />
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="product-detail-specs" style={{ marginBottom: 0 }}>
                  <div>
                    <small>
                      <UserRound size={13} style={{ verticalAlign: "middle" }} /> Full Name
                    </small>
                    <span>{profile.name || "Not provided"}</span>
                  </div>

                  <div>
                    <small>
                      <Mail size={13} style={{ verticalAlign: "middle" }} /> Email Address
                    </small>
                    <span>{profile.email || "Not provided"}</span>
                  </div>

                  <div>
                    <small>
                      <Phone size={13} style={{ verticalAlign: "middle" }} /> Phone Number
                    </small>
                    <span>{profile.phone || "Not added yet"}</span>
                  </div>

                  <div>
                    <small>Gender</small>
                    <span>{profile.gender || "Not specified"}</span>
                  </div>

                  <div style={{ gridColumn: "1 / -1" }}>
                    <small>
                      <MapPin size={13} style={{ verticalAlign: "middle" }} /> Delivery Address
                    </small>
                    <span>{profile.address || "No delivery address saved yet"}</span>
                  </div>
                </div>
              )}
            </section>

            <aside className="cart-summary-card">
              <h2>Quick Shortcuts</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <Link to="/orders" className="zaylo-secondary-cta" style={{ justifyContent: "flex-start" }}>
                  <Package size={17} />
                  {t("myOrders", { defaultValue: "My Orders & Shipment Status" })}
                </Link>
                <Link to="/wishlist" className="zaylo-secondary-cta" style={{ justifyContent: "flex-start" }}>
                  <Heart size={17} />
                  {t("myWishlist", { defaultValue: "My Wishlist" })}
                </Link>
                <Link to="/cart" className="zaylo-secondary-cta" style={{ justifyContent: "flex-start" }}>
                  <ShoppingCart size={17} />
                  {t("shoppingCart", { defaultValue: "Shopping Cart" })}
                </Link>
              </div>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}

export default AccountPage;
