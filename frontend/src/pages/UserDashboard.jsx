
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ArrowRight,
  Search,
  ShoppingBag,
  Heart,
  UserRound,
  Sparkles,
  Package,
  Bell,
  Headphones,
  LayoutDashboard,
  Tags,
  LogOut,
  CheckCircle2,
  ChevronRight,
  ShoppingCart,
  Gift,
  Tag,
  MapPin,
  Crosshair,
  ChevronDown,
  Check,
  Trash2,
  RefreshCw,
  Megaphone,
  MailOpen,
} from "lucide-react";

import { API_BASE_URL } from "../utils/api.js";
import {
  EditableProfile,
  CustomerProducts,
  EmptyState,
} from "./StoreComponents.jsx";

const NOTIFICATION_API = `${API_BASE_URL}/users/notifications/`;

function UserDashboard({ user, onLogout, onExploreHome }) {
  const { t } = useTranslation();

  const [active, setActive] = useState("Overview");
  const [profileOpen, setProfileOpen] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [searchText, setSearchText] = useState("");

  const [location, setLocation] = useState(user?.location || "");
  const [locationInput, setLocationInput] = useState(user?.location || "");

  const [locationMessage, setLocationMessage] = useState("");
  const [locating, setLocating] = useState(false);

  // =====================================
  // CUSTOMER NOTIFICATIONS
  // =====================================

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationFilter, setNotificationFilter] = useState("all");
  const [notificationLoading, setNotificationLoading] = useState(false);
  const [notificationError, setNotificationError] = useState("");
  const [notificationMessage, setNotificationMessage] = useState("");

  const [notificationActionId, setNotificationActionId] = useState(null);

  const notificationToken = sessionStorage.getItem("zaylo_access_token");

  const getNotificationHeaders = () => {
    const token = sessionStorage.getItem("zaylo_access_token");

    return {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };
  };

  const readResponse = async (response) => {
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        data.detail ||
        data.error ||
        data.message ||
        `Request failed (${response.status})`
      );
    }

    return data;
  };

  // LOAD NOTIFICATIONS FROM DJANGO DATABASE

  const loadNotifications = async (filter = notificationFilter) => {
    const token = sessionStorage.getItem("zaylo_access_token");

    if (!token) {
      setNotificationError("Please login again to view your notifications.");
      return;
    }

    setNotificationLoading(true);
    setNotificationError("");

    try {
      const response = await fetch(
        `${NOTIFICATION_API}?filter=${filter}`,
        {
          method: "GET",
          headers: getNotificationHeaders(),
        }
      );

      const data = await readResponse(response);

      setNotifications(
        Array.isArray(data.notifications) ? data.notifications : []
      );

      setUnreadCount(Number(data.unread_count || 0));
    } catch (error) {
      console.error("Customer Notifications Error:", error);
      setNotificationError(
        error.message || "Unable to load notifications."
      );
    } finally {
      setNotificationLoading(false);
    }
  };

  // MARK NOTIFICATION AS READ OR UNREAD

  const updateNotification = async (id, isRead) => {
    setNotificationActionId(id);
    setNotificationMessage("");
    setNotificationError("");

    try {
      const response = await fetch(
        `${NOTIFICATION_API}${id}/`,
        {
          method: "PATCH",
          headers: getNotificationHeaders(),
          body: JSON.stringify({
            is_read: isRead,
          }),
        }
      );

      await readResponse(response);

      setNotificationMessage(
        isRead
          ? "Notification marked as read."
          : "Notification marked as unread."
      );

      await loadNotifications(notificationFilter);
    } catch (error) {
      console.error("Update Notification Error:", error);
      setNotificationError(
        error.message || "Unable to update notification."
      );
    } finally {
      setNotificationActionId(null);
    }
  };

  // DELETE ONLY THIS CUSTOMER'S NOTIFICATION

  const deleteNotification = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this notification?"
    );

    if (!confirmed) return;

    setNotificationActionId(id);
    setNotificationMessage("");
    setNotificationError("");

    try {
      const response = await fetch(
        `${NOTIFICATION_API}${id}/delete/`,
        {
          method: "DELETE",
          headers: getNotificationHeaders(),
        }
      );

      await readResponse(response);

      setNotificationMessage("Notification deleted successfully.");

      await loadNotifications(notificationFilter);
    } catch (error) {
      console.error("Delete Notification Error:", error);
      setNotificationError(
        error.message || "Unable to delete notification."
      );
    } finally {
      setNotificationActionId(null);
    }
  };

  // LOAD NOTIFICATIONS WHEN CUSTOMER OPENS THE PAGE
  // AND WHEN THE NOTIFICATIONS SECTION IS OPENED

  useEffect(() => {
    if (notificationToken) {
      loadNotifications("all");
    }
  }, [user?.id, user?.email]);

  useEffect(() => {
    if (active === "Notifications") {
      loadNotifications(notificationFilter);
    }
  }, [active, notificationFilter]);

  const displayName =
    typeof user?.name === "string" && user.name.trim()
      ? user.name
      : t("customer");

  const pageLabels = {
    Overview: t("overview"),
    Categories: t("categories"),
    Wishlist: t("wishlist"),
    "My Orders": t("myOrders"),
    Notifications: t("notifications"),
    "My Cart": t("myCart"),
    Location: t("location"),
    Profile: t("profile"),
    Products: t("products"),
    "Help Center": t("helpCenter"),
    "Deals & Offers": t("dealsOffers"),
    "New Arrivals": t("newArrivals"),
  };

  const goTo = (page) => {
    setActive(page);
    setProfileOpen(false);
    setCategoryOpen(false);
  };

  const exploreHome = () => {
    if (onExploreHome) onExploreHome();
  };

  // =====================================
  // LOCATION
  // =====================================

  const saveLocation = () => {
    const value = locationInput.trim();

    if (!value) {
      setLocationMessage(t("enterLocationFirst"));
      return;
    }

    const updated = { ...user, location: value };

    const savedUsers = JSON.parse(
      localStorage.getItem("zaylo_users") || "[]"
    );

    localStorage.setItem(
      "zaylo_users",
      JSON.stringify(
        savedUsers.map((item) =>
          item.email === user?.email
            ? { ...item, location: value }
            : item
        )
      )
    );

    sessionStorage.setItem("zaylo_session", JSON.stringify(updated));

    setLocation(value);
    setLocationMessage(t("locationSaved"));

    window.dispatchEvent(new Event("zaylo-profile-updated"));
  };

  const getLiveLocation = () => {
    if (!navigator.geolocation) {
      setLocationMessage(t("liveLocationNotSupported"));
      return;
    }

    setLocating(true);
    setLocationMessage(t("gettingCurrentLocation"));

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;

          const response = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(
              latitude
            )}&longitude=${encodeURIComponent(
              longitude
            )}&localityLanguage=en`
          );

          if (!response.ok) {
            throw new Error("Location lookup failed");
          }

          const place = await response.json();

          const parts = [
            place.locality,
            place.city,
            place.principalSubdivision,
            place.countryName,
          ]
            .filter(Boolean)
            .filter(
              (part, index, list) =>
                list.findIndex(
                  (item) => item.toLowerCase() === part.toLowerCase()
                ) === index
            );

          const value = parts.join(", ");

          if (!value) {
            throw new Error("City name was not returned");
          }

          const updated = { ...user, location: value };

          const savedUsers = JSON.parse(
            localStorage.getItem("zaylo_users") || "[]"
          );

          localStorage.setItem(
            "zaylo_users",
            JSON.stringify(
              savedUsers.map((item) =>
                item.email === user?.email
                  ? { ...item, location: value }
                  : item
              )
            )
          );

          sessionStorage.setItem("zaylo_session", JSON.stringify(updated));

          setLocation(value);
          setLocationInput(value);
          setLocationMessage(t("cityStateSaved"));

          window.dispatchEvent(new Event("zaylo-profile-updated"));
        } catch (error) {
          setLocationMessage(t("couldNotIdentifyCity"));
        } finally {
          setLocating(false);
        }
      },
      (error) => {
        setLocationMessage(
          error.code === 1
            ? t("locationPermissionDenied")
            : t("unableToGetLiveLocation")
        );

        setLocating(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 60000,
      }
    );
  };

  // =====================================
  // CATEGORY CARDS
  // =====================================

  const categoryCards = (
    <>
      <button
        className="customer-category-card"
        onClick={() => {
          setSearchText("Fashion");
          goTo("Products");
        }}
      >
        <img
          src="https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=700&q=85"
          alt={t("fashionCollection")}
        />
        <span>{t("fashion")}</span>
        <small>{t("clothingStyles")}</small>
      </button>

      <button
        className="customer-category-card"
        onClick={() => {
          setSearchText("Footwear");
          goTo("Products");
        }}
      >
        <img
          src="https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=700&q=85"
          alt={t("footwearCollection")}
        />
        <span>{t("footwear")}</span>
        <small>{t("shoesSneakers")}</small>
      </button>

      <button
        className="customer-category-card"
        onClick={() => {
          setSearchText("Electronics");
          goTo("Products");
        }}
      >
        <img
          src="https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=700&q=85"
          alt={t("electronicsCollection")}
        />
        <span>{t("electronics")}</span>
        <small>{t("gadgetsDevices")}</small>
      </button>
    </>
  );

  // =====================================
  // NOTIFICATION DISPLAY
  // =====================================

  const notificationStyles = {
    page: {
      width: "100%",
      maxWidth: "1050px",
      margin: "0 auto",
    },
    header: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      gap: "15px",
      flexWrap: "wrap",
      marginBottom: "22px",
    },
    title: {
      fontSize: "23px",
      fontWeight: 800,
      color: "#263b32",
      margin: "0 0 7px",
    },
    description: {
      fontSize: "13px",
      color: "#84938a",
      margin: 0,
    },
    refresh: {
      display: "inline-flex",
      alignItems: "center",
      gap: "7px",
      border: "1px solid #dcebe2",
      borderRadius: "9px",
      padding: "10px 14px",
      background: "#ffffff",
      color: "#047857",
      cursor: "pointer",
      fontWeight: 700,
    },
    filters: {
      display: "flex",
      flexWrap: "wrap",
      gap: "9px",
      marginBottom: "20px",
    },
    filter: (selected) => ({
      padding: "9px 17px",
      borderRadius: "25px",
      border: selected ? "1px solid #10b981" : "1px solid #e2ebe5",
      background: selected ? "#e8fff7" : "#ffffff",
      color: selected ? "#047857" : "#718078",
      fontSize: "12px",
      fontWeight: 750,
      cursor: "pointer",
    }),
    card: (isRead) => ({
      background: isRead ? "#ffffff" : "#f0fff8",
      border: "1px solid #e3eee7",
      borderLeft: isRead ? "4px solid #dcebe2" : "4px solid #10b981",
      borderRadius: "13px",
      padding: "19px",
      marginBottom: "13px",
      boxShadow: "0 4px 15px rgba(20,70,45,0.04)",
    }),
    cardTop: {
      display: "flex",
      alignItems: "flex-start",
      justifyContent: "space-between",
      gap: "12px",
    },
    cardTitle: {
      color: "#263b32",
      fontSize: "15px",
      fontWeight: 800,
      margin: "0 0 8px",
      overflowWrap: "anywhere",
    },
    message: {
      color: "#68796e",
      fontSize: "13px",
      lineHeight: 1.7,
      margin: "0 0 13px",
      whiteSpace: "pre-wrap",
      overflowWrap: "anywhere",
    },
    meta: {
      color: "#91a097",
      fontSize: "11px",
      marginBottom: "14px",
    },
    badge: {
      display: "inline-block",
      padding: "5px 9px",
      borderRadius: "20px",
      background: "#e8fff7",
      color: "#047857",
      fontSize: "10px",
      fontWeight: 800,
      textTransform: "capitalize",
      whiteSpace: "nowrap",
    },
    actions: {
      display: "flex",
      flexWrap: "wrap",
      gap: "9px",
      borderTop: "1px solid #edf2ee",
      paddingTop: "12px",
    },
    action: {
      display: "inline-flex",
      alignItems: "center",
      gap: "6px",
      padding: "8px 11px",
      border: "1px solid #e4eee7",
      borderRadius: "8px",
      background: "#ffffff",
      color: "#047857",
      fontSize: "11px",
      fontWeight: 750,
      cursor: "pointer",
    },
    delete: {
      color: "#c24141",
    },
    empty: {
      textAlign: "center",
      padding: "55px 20px",
      background: "#ffffff",
      border: "1px solid #e5eee9",
      borderRadius: "15px",
      color: "#84938a",
    },
    messageBox: {
      padding: "12px 15px",
      borderRadius: "9px",
      marginBottom: "14px",
      fontSize: "12px",
    },
  };

  const notificationContent = (
    <section style={notificationStyles.page}>
      <div style={notificationStyles.header}>
        <div>
          <h2 style={notificationStyles.title}>
            Your Notifications
          </h2>
          <p style={notificationStyles.description}>
            Stay updated with announcements and important ZAYLO updates.
          </p>
        </div>

        <button
          type="button"
          style={notificationStyles.refresh}
          onClick={() => loadNotifications(notificationFilter)}
          disabled={notificationLoading}
        >
          <RefreshCw
            size={15}
            className={notificationLoading ? "refresh-spinning" : ""}
          />
          Refresh
        </button>
      </div>

      <div style={notificationStyles.filters}>
        {[
          { value: "all", label: "All" },
          { value: "unread", label: `Unread (${unreadCount})` },
          { value: "read", label: "Read" },
        ].map((filter) => (
          <button
            key={filter.value}
            type="button"
            style={notificationStyles.filter(
              notificationFilter === filter.value
            )}
            onClick={() => setNotificationFilter(filter.value)}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {notificationMessage && (
        <div
          role="status"
          style={{
            ...notificationStyles.messageBox,
            background: "#e8fff7",
            color: "#047857",
          }}
        >
          {notificationMessage}
        </div>
      )}

      {notificationError && (
        <div
          role="alert"
          style={{
            ...notificationStyles.messageBox,
            background: "#fff0f0",
            color: "#b42318",
          }}
        >
          {notificationError}
        </div>
      )}

      {notificationLoading ? (
        <div style={notificationStyles.empty}>
          <RefreshCw size={28} />
          <p>Loading your notifications...</p>
        </div>
      ) : notifications.length === 0 ? (
        <div style={notificationStyles.empty}>
          <Bell size={38} />
          <h3 style={{ color: "#344c3e", margin: "13px 0 7px" }}>
            {notificationFilter === "unread"
              ? "No unread notifications"
              : notificationFilter === "read"
              ? "No read notifications"
              : "No notifications yet"}
          </h3>
          <p style={{ fontSize: "12px", lineHeight: 1.7 }}>
            {notificationFilter === "all"
              ? "Announcements and updates from ZAYLO will appear here."
              : "There are no notifications in this category."}
          </p>
        </div>
      ) : (
        notifications.map((item) => (
          <article
            key={item.id}
            style={notificationStyles.card(item.is_read)}
          >
            <div style={notificationStyles.cardTop}>
              <div style={{ display: "flex", gap: "11px", minWidth: 0 }}>
                <span
                  style={{
                    width: "39px",
                    height: "39px",
                    minWidth: "39px",
                    borderRadius: "11px",
                    background: "#e8fff7",
                    color: "#047857",
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  {item.type === "announcement" ? (
                    <Megaphone size={19} />
                  ) : (
                    <Bell size={19} />
                  )}
                </span>

                <div style={{ minWidth: 0 }}>
                  <h3 style={notificationStyles.cardTitle}>
                    {item.title}
                  </h3>

                  <span style={notificationStyles.badge}>
                    {item.type || "system"}
                  </span>
                </div>
              </div>

              {!item.is_read && (
                <span
                  style={{
                    width: "9px",
                    height: "9px",
                    borderRadius: "50%",
                    background: "#10b981",
                    flexShrink: 0,
                    marginTop: "6px",
                  }}
                  title="Unread"
                />
              )}
            </div>

            <p style={notificationStyles.message}>
              {item.message}
            </p>

            <div style={notificationStyles.meta}>
              From: {item.sender || "ZAYLO"}{" "}
              {item.created_at
                ? `· ${new Date(item.created_at).toLocaleString("en-IN")}`
                : ""}
              {" · "}
              {item.is_read ? "Read" : "Unread"}
            </div>

            <div style={notificationStyles.actions}>
              <button
                type="button"
                style={notificationStyles.action}
                disabled={notificationActionId === item.id}
                onClick={() =>
                  updateNotification(item.id, !item.is_read)
                }
              >
                {item.is_read ? (
                  <>
                    <MailOpen size={14} />
                    Mark Unread
                  </>
                ) : (
                  <>
                    <Check size={14} />
                    Mark Read
                  </>
                )}
              </button>

              <button
                type="button"
                style={{
                  ...notificationStyles.action,
                  ...notificationStyles.delete,
                }}
                disabled={notificationActionId === item.id}
                onClick={() => deleteNotification(item.id)}
              >
                <Trash2 size={14} />
                Delete
              </button>
            </div>
          </article>
        ))
      )}
    </section>
  );

  // =====================================
  // PAGE CONTENT
  // =====================================

  const content = {
    Overview: (
      <>
        <div className="dash-welcome">
          <div>
            <span className="eyebrow">{t("yourPersonalSpace")}</span>
            <h1>
              {t("hello")}, {displayName.split(" ")[0]} <span>✦</span>
            </h1>
            <p>{t("readyToFindSomethingLovely")}</p>
          </div>
          <div className="welcome-orb">Z</div>
        </div>

        <div className="quick-grid">
          <div className="quick-card">
            <span><Package /></span>
            <b>{t("myOrders")}</b>
            <small>{t("trackPurchases")}</small>
            <button onClick={() => goTo("My Orders")}>
              {t("viewOrders")} <ArrowRight size={14} />
            </button>
          </div>

          <div className="quick-card">
            <span><Heart /></span>
            <b>{t("wishlist")}</b>
            <small>{t("savedFavourites")}</small>
            <button onClick={() => goTo("Wishlist")}>
              {t("viewWishlist")} <ArrowRight size={14} />
            </button>
          </div>

          <div className="quick-card">
            <span><Gift /></span>
            <b>{t("dealsOffers")}</b>
            <small>{t("specialTreatsNextOrder")}</small>
            <button onClick={() => goTo("Deals & Offers")}>
              {t("exploreOffers")} <ArrowRight size={14} />
            </button>
          </div>
        </div>

        <div className="promo-grid">
          <article className="promo-card promo-offer">
            <span className="promo-icon"><Gift size={22} /></span>
            <small>{t("limitedTimeTreats")}</small>
            <h3>{t("todaysOffers")}</h3>
            <p>{t("discoverSpecialPicks")}</p>
            <button onClick={() => goTo("Deals & Offers")}>
              {t("viewOffers")} <ArrowRight size={14} />
            </button>
            <b className="promo-watermark">%</b>
          </article>

          <article className="promo-card promo-discount">
            <span className="promo-icon"><Tag size={22} /></span>
            <small>{t("extraValueEveryDay")}</small>
            <h3>{t("discountEdit")}</h3>
            <p>{t("findSomethingLovelyLess")}</p>
            <button onClick={() => goTo("Deals & Offers")}>
              {t("exploreDiscounts")} <ArrowRight size={14} />
            </button>
            <b className="promo-watermark">✦</b>
          </article>

          <article className="promo-card promo-new">
            <span className="promo-icon"><Sparkles size={22} /></span>
            <small>{t("freshlyArrived")}</small>
            <h3>{t("newProducts")}</h3>
            <p>{t("newestAdditionsZaylo")}</p>
            <button onClick={exploreHome}>
              {t("exploreNewArrivals")} <ArrowRight size={14} />
            </button>
            <b className="promo-watermark">Z</b>
          </article>
        </div>

        <div className="dashboard-banner">
          <div>
            <span className="eyebrow">{t("latestEdit")}</span>
            <h2>{t("somethingNewWaiting")}</h2>
            <p>{t("takeLookJustArrived")}</p>
            <button className="primary-btn" onClick={exploreHome}>
              {t("exploreNewArrivals")} <ArrowRight size={15} />
            </button>
          </div>
          <div className="banner-spark">✳</div>
        </div>
      </>
    ),

    Categories: (
      <section className="customer-categories-page">
        <div className="customer-categories-intro">
          <span className="eyebrow">{t("shopYourWay")}</span>
          <h1>{t("exploreCategories")}</h1>
          <p>{t("findFavouriteCollections")}</p>
        </div>

        <div className="customer-category-grid customer-category-grid-page">
          {categoryCards}
        </div>
      </section>
    ),

    Wishlist: (
      <EmptyState
        icon={Heart}
        title={t("wishlistWaiting")}
        detail={t("wishlistEmptyDetail")}
      />
    ),

    "My Orders": (
      <EmptyState
        icon={Package}
        title={t("noOrdersYet")}
        detail={t("noOrdersDetail")}
      />
    ),

    Notifications: notificationContent,

    "My Cart": (
      <EmptyState
        icon={ShoppingCart}
        title={t("cartEmpty")}
        detail={t("cartEmptyDetail")}
      />
    ),

    Location: (
      <section className="profile-panel location-panel">
        <div className="profile-title-row">
          <div>
            <span className="eyebrow">{t("deliveryPreferences")}</span>
            <h2>{t("yourLocation")}</h2>
          </div>
          <MapPin size={25} />
        </div>

        <p className="location-description">
          {t("locationDescription")}
        </p>

        <label className="location-label" htmlFor="zaylo-location-input">
          {t("enterLocation")}
        </label>

        <div className="location-input-row">
          <MapPin size={18} />
          <input
            id="zaylo-location-input"
            value={locationInput}
            onChange={(e) => setLocationInput(e.target.value)}
            placeholder={t("locationPlaceholder")}
            maxLength={180}
          />
        </div>

        <div className="location-actions">
          <button
            className="auth-submit location-save"
            onClick={saveLocation}
          >
            {t("saveLocation")} <ArrowRight size={15} />
          </button>

          <button
            className="live-location-btn"
            disabled={locating}
            onClick={getLiveLocation}
          >
            <Crosshair size={16} />
            {locating ? t("findingYourCity") : t("selectLiveLocation")}
          </button>
        </div>

        {locationMessage && (
          <p className="location-message" role="status">
            {locationMessage}
          </p>
        )}

        <div className="saved-location">
          <small>{t("savedLocation")}</small>
          <b>{location || t("noLocationSaved")}</b>
        </div>
      </section>
    ),

    Profile: (
      <EditableProfile
        key={location}
        user={{ ...user, location }}
      />
    ),

    Products: (
      <CustomerProducts searchText={searchText} />
    ),

    "Help Center": (
      <EmptyState
        icon={Headphones}
        title={t("howCanWeHelp")}
        detail={t("supportTeamDescription")}
      />
    ),

    "Deals & Offers": (
      <EmptyState
        icon={Gift}
        title={t("goodThingsComing")}
        detail={t("personalisedDealsDescription")}
      />
    ),

    "New Arrivals": (
      <EmptyState
        icon={Sparkles}
        title={t("freshFindsComing")}
        detail={t("latestAdditionsDescription")}
      />
    ),
  };

  // =====================================
  // CUSTOMER DASHBOARD UI
  // =====================================

  return (
    <div className="dashboard-shell zaylo-customer-shell">

      <header className="customer-store-header">
        <div className="customer-header-main">

          <button
            className="customer-brand"
            onClick={() => goTo("Overview")}
            aria-label="ZAYLO home"
          >
            <span className="customer-brand-mark">Z</span>
            <span>ZAYLO</span>
          </button>

          <button
            className="customer-location-link"
            onClick={() => goTo("Location")}
          >
            <MapPin size={19} />
            <span>
              <small>{t("deliverTo")}</small>
              <b>
                {location
                  ? location.split(",")[0]
                  : t("updateLocation")}
              </b>
            </span>
          </button>

          <form
            className="customer-search"
            onSubmit={(e) => {
              e.preventDefault();
              goTo("Products");
            }}
          >
            <Search size={19} />
            <input
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder={t("searchProductsBrands")}
              aria-label={t("searchProducts")}
            />
            <button type="submit" aria-label={t("search")}>
              <ArrowRight size={19} />
            </button>
          </form>

          <button
            className="customer-icon-action"
            onClick={() => goTo("Wishlist")}
            aria-label={t("wishlist")}
            title={t("wishlist")}
          >
            <Heart size={22} />
          </button>

          <button
            className="customer-icon-action"
            onClick={() => {
              setNotificationMessage("");
              setNotificationError("");
              goTo("Notifications");
            }}
            aria-label={t("notifications")}
            title={t("notifications")}
            style={{ position: "relative" }}
          >
            <Bell size={21} />

            {unreadCount > 0 && (
              <span
                style={{
                  position: "absolute",
                  top: "-7px",
                  right: "-8px",
                  minWidth: "18px",
                  height: "18px",
                  padding: "0 4px",
                  borderRadius: "20px",
                  background: "#e53935",
                  color: "#ffffff",
                  fontSize: "10px",
                  fontWeight: 800,
                  display: "grid",
                  placeItems: "center",
                  border: "2px solid #ffffff",
                }}
              >
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          <button
            className="customer-cart-icon"
            onClick={() => goTo("My Cart")}
            aria-label={t("shoppingCart")}
            title={t("cart")}
          >
            <ShoppingCart size={25} />
          </button>
        </div>

        <nav
          className="customer-top-nav"
          aria-label={t("userDashboardNavigation")}
        >
          <button
            className={active === "Overview" ? "customer-nav-link active" : "customer-nav-link"}
            onClick={() => goTo("Overview")}
          >
            <LayoutDashboard size={16} />
            {t("home")}
          </button>

          <button
            className={active === "Products" ? "customer-nav-link active" : "customer-nav-link"}
            onClick={() => goTo("Products")}
          >
            <ShoppingBag size={16} />
            {t("shopAll")}
          </button>

          <div className="customer-nav-dropdown customer-category-dropdown">
            <button
              className={categoryOpen ? "customer-nav-link active" : "customer-nav-link"}
              onClick={() => {
                setCategoryOpen((value) => !value);
                setProfileOpen(false);
              }}
              aria-expanded={categoryOpen}
            >
              <Tags size={16} />
              {t("categories")}
              <ChevronDown size={13} />
            </button>

            {categoryOpen && (
              <div className="customer-category-mega">
                <div className="customer-category-heading">
                  <span>{t("exploreByCategory")}</span>
                  <button onClick={() => goTo("Categories")}>
                    {t("viewAll")} <ArrowRight size={13} />
                  </button>
                </div>

                <div className="customer-category-grid">
                  {categoryCards}
                </div>
              </div>
            )}
          </div>

          <button
            className={active === "New Arrivals" ? "customer-nav-link active" : "customer-nav-link"}
            onClick={() => goTo("New Arrivals")}
          >
            <Sparkles size={16} />
            {t("newArrivals")}
          </button>

          <button
            className={active === "Deals & Offers" ? "customer-nav-link active" : "customer-nav-link"}
            onClick={() => goTo("Deals & Offers")}
          >
            <Tag size={16} />
            {t("dealsOffers")}
          </button>

          <button
            className={active === "My Orders" ? "customer-nav-link active" : "customer-nav-link"}
            onClick={() => goTo("My Orders")}
          >
            <Package size={16} />
            {t("myOrders")}
          </button>

          <button
            className="customer-nav-link"
            onClick={() => goTo("Notifications")}
          >
            <Bell size={16} />
            {t("notifications")}
            {unreadCount > 0 && (
              <span
                style={{
                  marginLeft: "5px",
                  background: "#e53935",
                  color: "#ffffff",
                  borderRadius: "20px",
                  padding: "2px 6px",
                  fontSize: "9px",
                  fontWeight: 800,
                }}
              >
                {unreadCount}
              </span>
            )}
          </button>

          <button
            className={active === "Help Center" ? "customer-nav-link active" : "customer-nav-link"}
            onClick={() => goTo("Help Center")}
          >
            <Headphones size={16} />
            {t("helpCenter")}
          </button>

          <div className="customer-nav-dropdown customer-profile-menu">
            <button
              className={active === "Profile" ? "customer-nav-link active" : "customer-nav-link"}
              onClick={() => {
                setProfileOpen((value) => !value);
                setCategoryOpen(false);
              }}
              aria-expanded={profileOpen}
            >
              <UserRound size={16} />
              {t("profile")}
              <ChevronDown size={13} />
            </button>

            {profileOpen && (
              <div className="customer-dropdown-menu">
                <button onClick={() => goTo("Profile")}>
                  {t("myProfile")}
                </button>
                <button onClick={() => goTo("Location")}>
                  {t("deliveryLocation")}
                </button>
              </div>
            )}
          </div>

          <button
            className="customer-nav-link customer-logout-link"
            onClick={onLogout}
          >
            <LogOut size={16} />
            {t("logout")}
          </button>
        </nav>
      </header>

      <main className="dash-main customer-dashboard-main">
        <div className="dash-breadcrumb">
          {t("myAccount")}
          <ChevronRight size={13} />
          {pageLabels[active]}
        </div>

        {content[active] || content.Overview}
      </main>
    </div>
  );
}

export default UserDashboard;
