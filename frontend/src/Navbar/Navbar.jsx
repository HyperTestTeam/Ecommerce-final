
import React, { useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";

import {
  MapPin,
  Map,
  LocateFixed,
  Loader2,
  Check,
  Bell,
  Heart,
  ShoppingCart,
  UserRound,
  User,
  Package,
  Settings,
  LogOut,
  Globe,
} from "lucide-react";

import { API_BASE_URL, getAuthToken } from "../utils/api.js";
import LocationMap from "../components/LocationMap.jsx";
import "./Navbar.css";

const LOCATION_STORAGE_KEY = "zaylo_user_location";
const API = `${API_BASE_URL}/users`;
const LOCATION_API = `${API_BASE_URL}/locations/`;
const NOTIFICATION_API = `${API_BASE_URL}/users/notifications/`;

const Navbar = ({
  user,
  cartCount = 0,
  wishlistCount = 0,
  notificationCount = 0,
  wishlist = [],
  notifications: propNotifications = [],
  onLogout,
  onLocationChange,
}) => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();

  const [locationOpen, setLocationOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);

  const [notifications, setNotifications] = useState([]);
  const [notificationLoading, setNotificationLoading] = useState(false);
  const [notificationError, setNotificationError] = useState("");

  const [userLocation, setUserLocation] = useState(() => {
    if (user?.location) return user.location;

    try {
      const saved = localStorage.getItem(LOCATION_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [locationLoading, setLocationLoading] = useState(false);
  const [locationError, setLocationError] = useState("");

  const language = i18n.resolvedLanguage || i18n.language || "en";

  const displayLocation = userLocation
    ? `${userLocation.area ? `${userLocation.area}, ` : ""}${
        userLocation.city || ""
      }${userLocation.pincode ? ` ${userLocation.pincode}` : ""}`
    : t("selectLocation", { defaultValue: "Select location" });

  const totalWishlistCount = wishlist.length || wishlistCount;

  const navLinks = [
    [t("shopAll", { defaultValue: "Shop All" }), "/shop"],
    [t("products", { defaultValue: "Products" }), "/products"],
    [t("fashion", { defaultValue: "Fashion" }), "/fashion"],
    [t("electronics", { defaultValue: "Electronics" }), "/electronics"],
    [t("homeLiving", { defaultValue: "Home & Living" }), "/home-living"],
    [t("beauty", { defaultValue: "Beauty" }), "/beauty"],
    [t("footwear", { defaultValue: "Footwear" }), "/footwear"],
    [t("accessories", { defaultValue: "Accessories" }), "/accessories"],
    [t("deals", { defaultValue: "Deals ✦" }), "/deals"],
  ];

  const closeMenus = () => {
    setLocationOpen(false);
    setProfileOpen(false);
    setNotificationOpen(false);
  };

  useEffect(() => {
    if (user?.location) {
      setUserLocation(user.location);
    }
  }, [user?.location]);

  useEffect(() => {
    closeMenus();
  }, [location.pathname, location.search]);

  // AUTH HEADERS
  const getAuthHeaders = () => {
    const token = getAuthToken();

    return {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  // READ LOCAL LOCATION
  const getLocalLocation = () => {
    try {
      const saved = localStorage.getItem(LOCATION_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  };

  // SAVE LOCATION LOCALLY
  const saveLocationLocally = (newLocation) => {
    setUserLocation(newLocation);

    try {
      localStorage.setItem(
        LOCATION_STORAGE_KEY,
        JSON.stringify(newLocation)
      );
    } catch (error) {
      console.error("Location localStorage save failed:", error);
    }

    onLocationChange?.(newLocation);
  };

  // PREPARE BACKEND PAYLOAD
  const getBackendLocationPayload = (newLocation) => {
    const pincode = String(newLocation.pincode || "").replace(/\D/g, "");

    return {
      city: String(newLocation.city || "").trim(),
      state: String(newLocation.state || "").trim(),
      pincode,
      country: String(newLocation.country || "India").trim(),
      latitude:
        newLocation.latitude !== null &&
        newLocation.latitude !== undefined &&
        newLocation.latitude !== ""
          ? Number(newLocation.latitude)
          : null,
      longitude:
        newLocation.longitude !== null &&
        newLocation.longitude !== undefined &&
        newLocation.longitude !== ""
          ? Number(newLocation.longitude)
          : null,
    };
  };

  // SAVE LOCATION TO BACKEND + LOCALSTORAGE
  const saveLocationToProfile = async (newLocation) => {
    setLocationError("");

    // Save immediately on this device.
    saveLocationLocally(newLocation);

    const token = getAuthToken();

    // Guest users continue using localStorage.
    if (!token) {
      return true;
    }

    const payload = getBackendLocationPayload(newLocation);

    // Backend requires city, state and 6-digit pincode.
    if (
      !payload.city ||
      !payload.state ||
      !/^\d{6}$/.test(payload.pincode)
    ) {
      setLocationError(
        "Please select a complete location with a valid 6-digit pincode to save it to your account."
      );
      return false;
    }

    setLocationLoading(true);

    try {
      const response = await fetch(LOCATION_API, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success === false) {
        console.error("Location save API error:", data);

        console.error("LOCATION API STATUS:", response.status);
        console.error("LOCATION API RESPONSE:", data);

        const errorMessage =
          data?.errors
            ? JSON.stringify(data.errors)
            : data?.message || JSON.stringify(data);

        throw new Error(
          `Location API failed (${response.status}): ${errorMessage}`
        );
      }

      const savedBackendLocation = data.location || payload;

      // Keep frontend-only fields such as area and fullAddress.
      const finalLocation = {
        ...newLocation,
        ...savedBackendLocation,
        area: newLocation.area || "",
        fullAddress:
          newLocation.fullAddress ||
          [
            newLocation.area,
            savedBackendLocation.city,
            savedBackendLocation.state,
            savedBackendLocation.pincode,
            savedBackendLocation.country,
          ]
            .filter(Boolean)
            .join(", "),
      };

      saveLocationLocally(finalLocation);

      console.log("Location saved successfully:", finalLocation);

      return true;
    } catch (error) {
      console.error("Location backend save failed:", error);

      setLocationError(
        `${error.message} Your location is saved on this device, but account sync failed.`
      );

      return false;
    } finally {
      setLocationLoading(false);
    }
  };

  // FETCH SAVED LOCATION FROM DJANGO
  const fetchSavedLocation = async () => {
    const token = getAuthToken();

    if (!token) return;

    try {
      const response = await fetch(LOCATION_API, {
        method: "GET",
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        const errorDetails = await response.text();
        console.error(
          "Location GET API error:",
          response.status,
          errorDetails
        );
        return;
      }

      const data = await response.json();

      if (data.location) {
        const backendLocation = data.location;
        const localLocation = getLocalLocation();

        const sameLocation =
          localLocation?.city === backendLocation.city &&
          localLocation?.pincode === backendLocation.pincode;

        const finalLocation = {
          ...(sameLocation ? localLocation : {}),
          ...backendLocation,
          latitude:
            backendLocation.latitude != null
              ? Number(backendLocation.latitude)
              : null,
          longitude:
            backendLocation.longitude != null
              ? Number(backendLocation.longitude)
              : null,
          area: sameLocation ? localLocation?.area || "" : "",
          fullAddress: sameLocation
            ? localLocation?.fullAddress ||
              [
                backendLocation.city,
                backendLocation.state,
                backendLocation.pincode,
                backendLocation.country,
              ]
                .filter(Boolean)
                .join(", ")
            : [
                backendLocation.city,
                backendLocation.state,
                backendLocation.pincode,
                backendLocation.country,
              ]
                .filter(Boolean)
                .join(", "),
        };

        saveLocationLocally(finalLocation);

        console.log("Location retrieved from Django:", finalLocation);
        return;
      }

      // If backend has no location, migrate a valid previous local location.
      const localLocation = getLocalLocation();

      if (localLocation) {
        const payload = getBackendLocationPayload(localLocation);

        if (
          payload.city &&
          payload.state &&
          /^\d{6}$/.test(payload.pincode)
        ) {
          const saveResponse = await fetch(LOCATION_API, {
            method: "POST",
            headers: getAuthHeaders(),
            body: JSON.stringify(payload),
          });

          const saveData = await saveResponse.json().catch(() => ({}));

          if (saveResponse.ok && saveData.location) {
            const migratedLocation = {
              ...localLocation,
              ...saveData.location,
              area: localLocation.area || "",
              fullAddress:
                localLocation.fullAddress ||
                [
                  localLocation.city,
                  localLocation.state,
                  localLocation.pincode,
                  localLocation.country,
                ]
                  .filter(Boolean)
                  .join(", "),
            };

            saveLocationLocally(migratedLocation);

            console.log("Previous location migrated to Django.");
          }
        }
      }
    } catch (error) {
      console.error("Location fetch failed:", error);
    }
  };

  // FETCH LOCATION WHEN CUSTOMER LOGS IN
  useEffect(() => {
    if (getAuthToken()) {
      fetchSavedLocation();
    }
  }, [user?.id, user?.email]);

  // FETCH NOTIFICATIONS
  const fetchNotifications = async () => {
    const token = getAuthToken();

    if (!token) {
      setNotifications([]);
      return;
    }

    setNotificationLoading(true);
    setNotificationError("");

    try {
      const response = await fetch(
        `${NOTIFICATION_API}?filter=all`,
        {
          headers: getAuthHeaders(),
        }
      );

      if (!response.ok) {
        const errorDetails = await response.text();

        console.error(
          "Notification API Error:",
          response.status,
          errorDetails
        );

        throw new Error("Unable to load notifications");
      }

      const data = await response.json();

      const notificationList = Array.isArray(data)
        ? data
        : data.notifications || [];

      setNotifications(notificationList);
    } catch (error) {
      console.error("Notification fetch failed:", error);
      setNotificationError("Unable to load notifications.");
    } finally {
      setNotificationLoading(false);
    }
  };

  // UNREAD COUNT
  const unreadCount = notifications.filter(
    (item) => !item.is_read
  ).length;

  // FETCH ON PAGE LOAD
  useEffect(() => {
    fetchNotifications();
  }, []);

  // FETCH WHEN DROPDOWN OPENS
  useEffect(() => {
    if (notificationOpen) {
      fetchNotifications();
    }
  }, [notificationOpen]);

  // MARK ONE NOTIFICATION AS READ
  const markNotificationRead = async (notificationId) => {
    try {
      const response = await fetch(
        `${NOTIFICATION_API}${notificationId}/`,
        {
          method: "PATCH",
          headers: getAuthHeaders(),
          body: JSON.stringify({ is_read: true }),
        }
      );

      if (!response.ok) {
        throw new Error("Unable to mark notification as read");
      }

      setNotifications((previous) =>
        previous.map((item) =>
          item.id === notificationId
            ? { ...item, is_read: true }
            : item
        )
      );
    } catch (error) {
      console.error("Mark notification read failed:", error);
    }
  };

  // MARK ALL NOTIFICATIONS AS READ
  const markAllNotificationsRead = async () => {
    const unread = notifications.filter((item) => !item.is_read);

    if (!unread.length) return;

    try {
      const results = await Promise.all(
        unread.map((item) =>
          fetch(`${NOTIFICATION_API}${item.id}/`, {
            method: "PATCH",
            headers: getAuthHeaders(),
            body: JSON.stringify({ is_read: true }),
          })
        )
      );

      if (results.some((response) => !response.ok)) {
        throw new Error("Unable to mark all notifications as read");
      }

      setNotifications((previous) =>
        previous.map((item) => ({
          ...item,
          is_read: true,
        }))
      );
    } catch (error) {
      console.error("Mark all notifications read failed:", error);
    }
  };

  // CHANGE LANGUAGE
  const handleLanguageChange = async (event) => {
    const selectedLanguage = event.target.value;

    try {
      await i18n.changeLanguage(selectedLanguage);
      localStorage.setItem("zaylo_language", selectedLanguage);

      const token = getAuthToken();

      if (token) {
        const response = await fetch(`${API}/language/`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            language: selectedLanguage,
          }),
        });

        if (!response.ok) {
          console.error("Language preference could not be saved.");
        }
      }
    } catch (error) {
      console.error("Language update failed:", error);
    }
  };

  // LIVE LOCATION
  const handleUseLiveLocation = () => {
    if (!navigator.geolocation) {
      setLocationError(
        t("browserNoLocation", {
          defaultValue: "Your browser does not support live location.",
        })
      );
      return;
    }

    setLocationLoading(true);
    setLocationError("");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;

        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&addressdetails=1`
          );

          if (!response.ok) {
            throw new Error("Address lookup failed");
          }

          const data = await response.json();
          const address = data?.address || {};

          const city =
            address.city ||
            address.town ||
            address.village ||
            address.municipality ||
            address.state_district ||
            address.county ||
            "";

          const area =
            address.suburb ||
            address.neighbourhood ||
            address.residential ||
            address.road ||
            "";

          const newLocation = {
            city,
            area,
            state: address.state || address.region || "",
            pincode: address.postcode
              ? address.postcode.replace(/\D/g, "").slice(0, 6)
              : "",
            country: address.country || "India",
            latitude,
            longitude,
            fullAddress: data?.display_name || city,
            isLive: true,
            updatedAt: new Date().toISOString(),
          };

          if (!newLocation.city || !newLocation.state) {
            throw new Error(
              "Unable to identify city and state. Please select your location on the map."
            );
          }

          const saved = await saveLocationToProfile(newLocation);

          if (saved) {
            setLocationOpen(false);
          }
        } catch (error) {
          console.error("Live location failed:", error);

          setLocationError(
            error.message ||
              t("addressLookupFailed", {
                defaultValue:
                  "Could not fetch address details. Please try again.",
              })
          );
        } finally {
          setLocationLoading(false);
        }
      },
      (error) => {
        setLocationLoading(false);

        setLocationError(
          error.code === error.PERMISSION_DENIED
            ? t("locationPermissionDenied", {
                defaultValue:
                  "Location permission denied. Please allow access.",
              })
            : t("locationDetectionFailed", {
                defaultValue:
                  "Unable to detect your location. Try again.",
              })
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    );
  };

  // MAP CONFIRM
  const handleMapConfirm = async (newLocation) => {
    const saved = await saveLocationToProfile(newLocation);

    setMapOpen(false);

    if (!saved) {
      setLocationOpen(true);
    } else {
      setLocationOpen(false);
    }
  };

  const handleWishlistClick = () => {
    closeMenus();
    navigate("/wishlist");
  };

  const handleLogout = () => {
    closeMenus();
    onLogout?.();
  };

  return (
    <header className="zaylo-navbar">
      <div className="navbar-main">

        {/* LOGO IMAGE */}
        <Link to="/home" className="navbar-logo">
          <img
            src="/logoecommerce1.png"
            alt="ZAYLO"
            className="navbar-logo-image"
          />
        </Link>

        {/* SEARCH */}
        <form
          className="navbar-search"
          onSubmit={(event) => {
            event.preventDefault();
            const value =
              event.currentTarget.elements.search.value.trim();

            closeMenus();

            navigate(
              value
                ? `/shop?search=${encodeURIComponent(value)}`
                : "/shop"
            );
          }}
        >
          <input
            name="search"
            type="search"
            placeholder={t("search", {
              defaultValue: "Search products, brands and more...",
            })}
          />

          <button type="submit">⌕</button>
        </form>

        {/* LANGUAGE */}
        <div className="navbar-language-wrap">
          <Globe size={17} />

          <select
            className="navbar-language-select"
            value={language}
            onChange={handleLanguageChange}
            aria-label="Select language"
            title="Select language"
          >
            <option value="en">English</option>
            <option value="te">తెలుగు</option>
            <option value="hi">हिन्दी</option>
          </select>
        </div>

        <div className="navbar-actions">

          {/* LOCATION */}
          <div className="navbar-location-wrap">
            <button
              type="button"
              className="nav-action"
              onClick={() => {
                setLocationOpen(!locationOpen);
                setProfileOpen(false);
                setNotificationOpen(false);
              }}
              aria-expanded={locationOpen}
              title={
                userLocation?.fullAddress ||
                t("chooseLocation", {
                  defaultValue: "Choose your location",
                })
              }
            >
              <MapPin size={20} />

              <small>{displayLocation}</small>
            </button>

            {locationOpen && (
              <div className="navbar-location-dropdown">

                <div className="location-dropdown-header">
                  <h3>
                    {t("chooseLocation", {
                      defaultValue: "Choose your location",
                    })}
                  </h3>

                  <p>
                    {t("deliveryInfo", {
                      defaultValue:
                        "Delivery options and speeds may vary by location",
                    })}
                  </p>
                </div>

                {userLocation && (
                  <div className="current-saved-location">
                    <Check size={15} />

                    <span>
                      <strong>
                        {t("saved", { defaultValue: "Saved" })}:{" "}
                      </strong>

                      {userLocation.area
                        ? `${userLocation.area}, `
                        : ""}

                      {userLocation.city}

                      {userLocation.state
                        ? `, ${userLocation.state}`
                        : ""}

                      {userLocation.pincode
                        ? ` - ${userLocation.pincode}`
                        : ""}
                    </span>
                  </div>
                )}

                {/* SELECT LOCATION ON MAP */}
                <button
                  type="button"
                  className="use-live-location-btn"
                  onClick={() => {
                    setLocationError("");
                    setMapOpen(true);
                    setLocationOpen(false);
                    setNotificationOpen(false);
                    setProfileOpen(false);
                  }}
                >
                  <Map size={17} />
                  Select location on map
                </button>

                {/* LIVE LOCATION */}
                <button
                  type="button"
                  className="use-live-location-btn"
                  onClick={handleUseLiveLocation}
                  disabled={locationLoading}
                >
                  {locationLoading ? (
                    <>
                      <Loader2
                        size={16}
                        className="spin-icon"
                      />
                      {t("detectingLocation", {
                        defaultValue: "Detecting live location...",
                      })}
                    </>
                  ) : (
                    <>
                      <LocateFixed size={16} />
                      {t("useLiveLocation", {
                        defaultValue: "Use Live Location",
                      })}
                    </>
                  )}
                </button>

                {locationError && (
                  <p className="location-error-msg">
                    {locationError}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* NOTIFICATIONS */}
          <button
            type="button"
            className="nav-action navbar-notification-btn"
            title="Notifications"
            onClick={() => {
              closeMenus();
              navigate("/notifications");
            }}
          >
            <Bell size={21} />

            <small>Notifications</small>

            {unreadCount > 0 && (
              <b className="nav-count">{unreadCount}</b>
            )}
          </button>

          {/* WISHLIST */}
          <button
            type="button"
            className="nav-action"
            title={t("wishlist", {
              defaultValue: "Wishlist",
            })}
            onClick={handleWishlistClick}
          >
            <Heart size={21} />

            <small>
              {t("wishlist", {
                defaultValue: "Wishlist",
              })}
            </small>

            {totalWishlistCount > 0 && (
              <b className="nav-count">
                {totalWishlistCount}
              </b>
            )}
          </button>

          {/* CART */}
          <button
            type="button"
            className="nav-action"
            title={t("cart", {
              defaultValue: "Cart",
            })}
            onClick={() => {
              closeMenus();
              navigate("/cart");
            }}
          >
            <ShoppingCart size={21} />

            <small>
              {t("cart", {
                defaultValue: "Cart",
              })}
            </small>

            {cartCount > 0 && (
              <b className="nav-count">{cartCount}</b>
            )}
          </button>

          {/* PROFILE */}
          <div className="customer-profile-wrap">
            <button
              type="button"
              className="customer-profile-trigger nav-action"
              onClick={() => {
                setProfileOpen(!profileOpen);
                setLocationOpen(false);
                setNotificationOpen(false);
              }}
              aria-expanded={profileOpen}
              title={t("profile", {
                defaultValue: "Profile",
              })}
            >
              <UserRound size={21} />

              <small>
                {t("profile", {
                  defaultValue: "Profile",
                })}
              </small>
            </button>

            {profileOpen && (
              <div className="customer-profile-dropdown">
                <div className="profile-dropdown-heading">
                  <span className="customer-avatar">
                    <UserRound size={19} />
                  </span>

                  <span>
                    <strong>
                      {user?.name || "Customer"}
                    </strong>

                    <small>
                      {user?.email || "Welcome to ZAYLO"}
                    </small>

                    {userLocation && (
                      <small className="profile-saved-location">
                        <MapPin size={11} />
                        {displayLocation}
                      </small>
                    )}
                  </span>
                </div>

                <Link to="/account" onClick={closeMenus}>
                  <User size={17} />
                  {t("myAccount", {
                    defaultValue: "My Account",
                  })}
                </Link>

                <Link to="/orders" onClick={closeMenus}>
                  <Package size={17} />
                  {t("myOrders", {
                    defaultValue: "My Orders",
                  })}
                </Link>

                <Link to="/help-center" onClick={closeMenus}>
                  <Settings size={17} />
                  {t("Help", {
                    defaultValue: "Help",
                  })}
                </Link>

                <button
                  className="profile-logout"
                  type="button"
                  onClick={handleLogout}
                >
                  <LogOut size={17} />
                  {t("logout", {
                    defaultValue: "Logout",
                  })}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* SECONDARY NAVIGATION */}
      <nav className="navbar-links">
        {navLinks.map(([label, path]) => {
          const currentFull =
            `${location.pathname}${location.search}`;

          const isActive =
            path === "/shop"
              ? location.pathname === "/shop" &&
                !location.search
              : currentFull === path;

          return (
            <Link
              to={path}
              key={path}
              className={isActive ? "active" : ""}
              onClick={closeMenus}
            >
              {label}
            </Link>
          );
        })}
      </nav>

      {/* LOCATION MAP MODAL */}
      {mapOpen && (
        <LocationMap
          initialLocation={userLocation}
          onConfirm={handleMapConfirm}
          onClose={() => setMapOpen(false)}
        />
      )}
    </header>
  );
};

export default Navbar;
