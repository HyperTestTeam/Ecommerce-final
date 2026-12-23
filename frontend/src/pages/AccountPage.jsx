
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  Camera,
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
  uploadUserProfileImage,
} from "../utils/orders.js";

import "./StorePages.css";

function AccountPage({ user, onUserUpdate }) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const fileInputRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");

  const [profile, setProfile] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: "",
    gender: "",
    role: user?.role || "customer",
    address: "",
    profile_image: user?.profile_image || "",
  });

  const [draft, setDraft] = useState(profile);

  // =========================================
  // LOAD USER PROFILE
  // =========================================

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
          profile_image: data.profile_image || "",
        };

        setProfile(next);
        setDraft(next);
        setImagePreview(next.profile_image);
      })
      .catch((err) => {
        if (active) {
          setError(err?.message || "Unable to load account details.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user?.name, user?.email, user?.role]);

  // =========================================
  // CLEAN UP PREVIEW URL
  // =========================================

  useEffect(() => {
    return () => {
      if (imagePreview?.startsWith("blob:")) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  // =========================================
  // PROFILE AVATAR
  // =========================================

  const renderProfileAvatar = (image, name, size = 64) => (
    <div
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: "50%",
        overflow: "hidden",
        background: "linear-gradient(110deg, #a87924, #c99d43)",
        color: "#ffffff",
        display: "grid",
        placeItems: "center",
        fontSize: size > 70 ? "1.8rem" : "1.3rem",
        fontWeight: 800,
        flexShrink: 0,
        border: "2px solid #eadbb7",
      }}
    >
      {image ? (
        <img
          src={image}
          alt={`${name || "User"} profile`}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
          }}
        />
      ) : (
        (name || "Z").charAt(0).toUpperCase()
      )}
    </div>
  );

  // =========================================
  // START EDIT
  // =========================================

  const handleStartEdit = () => {
    setDraft(profile);
    setSelectedImage(null);
    setImagePreview(profile.profile_image || "");
    setError("");
    setNotice("");
    setEditing(true);
  };

  // =========================================
  // CANCEL EDIT
  // =========================================

  const handleCancelEdit = () => {
    setDraft(profile);
    setSelectedImage(null);
    setImagePreview(profile.profile_image || "");
    setError("");
    setEditing(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // =========================================
  // SELECT IMAGE
  // =========================================

  const handleImageSelect = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");
    setNotice("");

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be smaller than 5 MB.");
      event.target.value = "";
      return;
    }

    setSelectedImage(file);
    setImagePreview(URL.createObjectURL(file));
  };

  // =========================================
  // SAVE PROFILE
  // =========================================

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
      // Update normal account details
      const updated = await updateUserProfile({
        name,
        email,
        phone,
        gender: draft.gender,
        address: draft.address,
      });

      let nextProfile = {
        name: updated.name || name,
        email: updated.email || email,
        phone: updated.phone ?? phone,
        gender: updated.gender ?? draft.gender,
        role: updated.role || profile.role,
        address: updated.address ?? draft.address,
        profile_image:
          updated.profile_image || profile.profile_image || "",
      };

      // Upload profile image separately
      if (selectedImage) {
        const imageResult = await uploadUserProfileImage(selectedImage);

        nextProfile.profile_image =
          imageResult.profile_image || nextProfile.profile_image;
      }

      setProfile(nextProfile);
      setDraft(nextProfile);
      setSelectedImage(null);
      setImagePreview(nextProfile.profile_image || "");
      setEditing(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      setNotice("Account details saved successfully.");

      onUserUpdate?.({
        ...user,
        name: nextProfile.name,
        email: nextProfile.email,
        profile_image: nextProfile.profile_image,
      });
    } catch (err) {
      setError(err?.message || "Unable to save account details.");
    } finally {
      setSaving(false);
    }
  };

  // =========================================
  // UI
  // =========================================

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
            <p>
              View and update your login details and saved delivery address.
            </p>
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
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <CheckCircle2 size={18} />
            {notice}
          </div>
        )}

        {error && <div className="zaylo-error-banner">{error}</div>}

        {loading ? (
          <div className="zaylo-empty-card">
            <h2>
              {t("loading", {
                defaultValue: "Loading account details...",
              })}
            </h2>
          </div>
        ) : (
          <div className="cart-layout">
            <section className="checkout-panel-card">
              {/* PROFILE HEADER */}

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
                {renderProfileAvatar(
                  profile.profile_image,
                  profile.name,
                  64
                )}

                <div>
                  <h2 style={{ marginBottom: "2px" }}>
                    {profile.name || "ZAYLO User"}
                  </h2>

                  <span
                    className="product-detail-badge"
                    style={{ textTransform: "capitalize" }}
                  >
                    {profile.role || "customer"}
                  </span>
                </div>
              </div>

              {editing ? (
                <form onSubmit={handleSave}>
                  {/* PROFILE IMAGE UPLOAD */}

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "18px",
                      padding: "16px",
                      marginBottom: "22px",
                      border: "1px solid #eadbb7",
                      borderRadius: "12px",
                      background: "#fffdf8",
                      flexWrap: "wrap",
                    }}
                  >
                    {renderProfileAvatar(
                      imagePreview,
                      draft.name,
                      92
                    )}

                    <div style={{ flex: 1, minWidth: "180px" }}>
                      <h3
                        style={{
                          margin: "0 0 5px",
                          color: "#49330f",
                        }}
                      >
                        Profile Photo
                      </h3>

                      <p
                        style={{
                          margin: "0 0 12px",
                          fontSize: "0.85rem",
                          color: "#777",
                        }}
                      >
                        Upload your profile picture. Maximum size 5 MB.
                      </p>

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleImageSelect}
                        style={{ display: "none" }}
                      />

                      <button
                        type="button"
                        className="zaylo-secondary-cta"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={saving}
                      >
                        <Camera size={16} />
                        {selectedImage ? "Change Photo" : "Choose Photo"}
                      </button>

                      {selectedImage && (
                        <p
                          style={{
                            fontSize: "0.8rem",
                            color: "#387b55",
                            margin: "8px 0 0",
                            wordBreak: "break-word",
                          }}
                        >
                          Selected: {selectedImage.name}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* ACCOUNT DETAILS */}

                  <div className="checkout-form-grid">
                    <div className="checkout-field">
                      <label>Full Name *</label>
                      <input
                        type="text"
                        value={draft.name}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            name: e.target.value,
                          }))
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
                          setDraft((prev) => ({
                            ...prev,
                            email: e.target.value,
                          }))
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
                          setDraft((prev) => ({
                            ...prev,
                            gender: e.target.value,
                          }))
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
                        <option value="Prefer not to say">
                          Prefer not to say
                        </option>
                      </select>
                    </div>

                    <div className="checkout-field full">
                      <label>Saved Delivery Address</label>
                      <textarea
                        rows={3}
                        value={draft.address}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            address: e.target.value,
                          }))
                        }
                        placeholder="Enter your default delivery address"
                      />
                    </div>
                  </div>

                  {/* SAVE / CANCEL */}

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
                <div
                  className="product-detail-specs"
                  style={{ marginBottom: 0 }}
                >
                  <div>
                    <small>
                      <UserRound
                        size={13}
                        style={{ verticalAlign: "middle" }}
                      />{" "}
                      Full Name
                    </small>
                    <span>{profile.name || "Not provided"}</span>
                  </div>

                  <div>
                    <small>
                      <Mail
                        size={13}
                        style={{ verticalAlign: "middle" }}
                      />{" "}
                      Email Address
                    </small>
                    <span>{profile.email || "Not provided"}</span>
                  </div>

                  <div>
                    <small>
                      <Phone
                        size={13}
                        style={{ verticalAlign: "middle" }}
                      />{" "}
                      Phone Number
                    </small>
                    <span>{profile.phone || "Not added yet"}</span>
                  </div>

                  <div>
                    <small>Gender</small>
                    <span>{profile.gender || "Not specified"}</span>
                  </div>

                  <div style={{ gridColumn: "1 / -1" }}>
                    <small>
                      <MapPin
                        size={13}
                        style={{ verticalAlign: "middle" }}
                      />{" "}
                      Delivery Address
                    </small>
                    <span>
                      {profile.address || "No delivery address saved yet"}
                    </span>
                  </div>
                </div>
              )}
            </section>

            {/* QUICK SHORTCUTS */}

            <aside className="cart-summary-card">
              <h2>Quick Shortcuts</h2>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <Link
                  to="/orders"
                  className="zaylo-secondary-cta"
                  style={{ justifyContent: "flex-start" }}
                >
                  <Package size={17} />
                  {t("myOrders", {
                    defaultValue: "My Orders & Shipment Status",
                  })}
                </Link>

                <Link
                  to="/wishlist"
                  className="zaylo-secondary-cta"
                  style={{ justifyContent: "flex-start" }}
                >
                  <Heart size={17} />
                  {t("myWishlist", {
                    defaultValue: "My Wishlist",
                  })}
                </Link>

                <Link
                  to="/cart"
                  className="zaylo-secondary-cta"
                  style={{ justifyContent: "flex-start" }}
                >
                  <ShoppingCart size={17} />
                  {t("shoppingCart", {
                    defaultValue: "Shopping Cart",
                  })}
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
