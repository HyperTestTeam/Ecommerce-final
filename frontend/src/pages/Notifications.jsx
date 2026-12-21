
import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useLocation } from "react-router-dom";
import {
  Bell,
  RefreshCw,
  Trash2,
  Check,
  ImagePlus,
  Send,
  X,
  Inbox,
  CheckCheck,
  Clock,
  Truck,
  Package,
  Megaphone,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
} from "lucide-react";
import { API_BASE_URL, getAuthToken } from "../utils/api.js";
import "./Notifications.css";

const API = `${API_BASE_URL}/users/notifications/`;

const TEXT = {
  en: {
    title: "Notifications",
    description: "Stay informed about your orders, announcements and updates.",
    all: "All notifications",
    unread: "Unread",
    read: "Read",
    total: "Total",
    refresh: "Refresh",
    history: "Sent Announcement History",
    loading: "Loading notifications...",
    empty: "You're all caught up!",
    emptyMessage: "New announcements and updates will appear here.",
    from: "From",
    team: "ZAYLO Team",
    markRead: "Mark as read",
    markUnread: "Mark unread",
    delete: "Delete",
    viewDetails: "View details",
    hideDetails: "Hide details",
    sendTitle: "Create an announcement",
    announcementTitle: "Announcement title",
    announcementMessage: "Write your announcement here...",
    image: "Attach an image",
    send: "Send announcement",
    sending: "Sending...",
    sent: "Announcement sent successfully.",
    failed: "Something went wrong. Please try again.",
    required: "Please enter both title and message.",
    imageError: "Please select a valid image.",
    imageSize: "Image must be 5 MB or smaller.",
    confirmDelete: "Are you sure you want to delete this notification?",
    confirmClear: "Delete all read notifications?",
    markAll: "Mark all as read",
    clearRead: "Clear read notifications",
    noRead: "There are no read notifications to clear.",
    markedAll: "All notifications marked as read.",
    cleared: "Read notifications cleared.",
    order: "Order update",
    announcement: "Announcement",
    account: "Account update",
    system: "ZAYLO update",
    today: "Today",
  },
  te: {
    title: "నోటిఫికేషన్‌లు",
    description: "మీ ఆర్డర్‌లు, ప్రకటనలు మరియు అప్‌డేట్‌లను తెలుసుకోండి.",
    all: "అన్ని నోటిఫికేషన్‌లు",
    unread: "చదవనివి",
    read: "చదివినవి",
    total: "మొత్తం",
    refresh: "రిఫ్రెష్",
    history: "పంపిన ప్రకటనల చరిత్ర",
    loading: "నోటిఫికేషన్‌లు లోడ్ అవుతున్నాయి...",
    empty: "మీరు అన్ని అప్‌డేట్‌లను చూశారు!",
    emptyMessage: "కొత్త ప్రకటనలు మరియు అప్‌డేట్‌లు ఇక్కడ కనిపిస్తాయి.",
    from: "పంపినవారు",
    team: "ZAYLO బృందం",
    markRead: "చదివినట్లు గుర్తించండి",
    markUnread: "చదవనట్లు గుర్తించండి",
    delete: "తొలగించు",
    viewDetails: "వివరాలు చూడండి",
    hideDetails: "వివరాలు దాచండి",
    sendTitle: "ప్రకటనను సృష్టించండి",
    announcementTitle: "ప్రకటన శీర్షిక",
    announcementMessage: "మీ ప్రకటనను ఇక్కడ వ్రాయండి...",
    image: "చిత్రాన్ని జోడించండి",
    send: "ప్రకటన పంపండి",
    sending: "పంపుతోంది...",
    sent: "ప్రకటన విజయవంతంగా పంపబడింది.",
    failed: "ఏదో సమస్య వచ్చింది. మళ్లీ ప్రయత్నించండి.",
    required: "శీర్షిక మరియు సందేశం రెండింటినీ నమోదు చేయండి.",
    imageError: "దయచేసి సరైన చిత్రాన్ని ఎంచుకోండి.",
    imageSize: "చిత్రం పరిమాణం 5 MB లేదా అంతకంటే తక్కువగా ఉండాలి.",
    confirmDelete: "ఈ నోటిఫికేషన్‌ను తొలగించాలనుకుంటున్నారా?",
    confirmClear: "చదివిన అన్ని నోటిఫికేషన్‌లను తొలగించాలా?",
    markAll: "అన్నింటినీ చదివినట్లు గుర్తించండి",
    clearRead: "చదివిన నోటిఫికేషన్‌లను తొలగించండి",
    noRead: "తొలగించడానికి చదివిన నోటిఫికేషన్‌లు లేవు.",
    markedAll: "అన్ని నోటిఫికేషన్‌లు చదివినట్లు గుర్తించబడ్డాయి.",
    cleared: "చదివిన నోటిఫికేషన్‌లు తొలగించబడ్డాయి.",
    order: "ఆర్డర్ అప్‌డేట్",
    announcement: "ప్రకటన",
    account: "ఖాతా అప్‌డేట్",
    system: "ZAYLO అప్‌డేట్",
    today: "ఈరోజు",
  },
  hi: {
    title: "सूचनाएं",
    description: "अपने ऑर्डर, घोषणाओं और अपडेट के बारे में जानें।",
    all: "सभी सूचनाएं",
    unread: "अपठित",
    read: "पढ़े गए",
    total: "कुल",
    refresh: "रीफ़्रेश",
    history: "भेजी गई घोषणाओं का इतिहास",
    loading: "सूचनाएं लोड हो रही हैं...",
    empty: "आप सभी अपडेट देख चुके हैं!",
    emptyMessage: "नई घोषणाएं और अपडेट यहां दिखाई देंगे।",
    from: "भेजने वाला",
    team: "ZAYLO टीम",
    markRead: "पढ़ा हुआ चिह्नित करें",
    markUnread: "अपठित चिह्नित करें",
    delete: "हटाएं",
    viewDetails: "विवरण देखें",
    hideDetails: "विवरण छिपाएं",
    sendTitle: "घोषणा बनाएं",
    announcementTitle: "घोषणा का शीर्षक",
    announcementMessage: "अपनी घोषणा यहां लिखें...",
    image: "चित्र जोड़ें",
    send: "घोषणा भेजें",
    sending: "भेजा जा रहा है...",
    sent: "घोषणा सफलतापूर्वक भेजी गई।",
    failed: "कुछ गलत हुआ। कृपया पुनः प्रयास करें।",
    required: "कृपया शीर्षक और संदेश दोनों भरें।",
    imageError: "कृपया एक मान्य चित्र चुनें।",
    imageSize: "चित्र का आकार 5 MB या उससे कम होना चाहिए।",
    confirmDelete: "क्या आप वाकई इस सूचना को हटाना चाहते हैं?",
    confirmClear: "क्या आप सभी पढ़ी गई सूचनाएं हटाना चाहते हैं?",
    markAll: "सभी को पढ़ा हुआ चिह्नित करें",
    clearRead: "पढ़ी गई सूचनाएं हटाएं",
    noRead: "हटाने के लिए कोई पढ़ी गई सूचना नहीं है।",
    markedAll: "सभी सूचनाएं पढ़ी हुई चिह्नित की गईं।",
    cleared: "पढ़ी गई सूचनाएं हटा दी गईं।",
    order: "ऑर्डर अपडेट",
    announcement: "घोषणा",
    account: "अकाउंट अपडेट",
    system: "ZAYLO अपडेट",
    today: "आज",
  },
};

function getTranslatedContent(notification, language) {
  const translated =
    notification.translations?.[language] ||
    notification.translations?.en ||
    null;

  return {
    title: translated?.title || notification.title,
    message: translated?.message || notification.message,
  };
}

function getNotificationIcon(type) {
  switch (type) {
    case "order":
      return Truck;
    case "product":
      return Package;
    case "announcement":
      return Megaphone;
    case "account":
      return CheckCircle2;
    default:
      return Bell;
  }
}

function Notifications({ user }) {
  const { i18n } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();

  const language = (i18n.resolvedLanguage || i18n.language || "en").split("-")[0];
  const t = TEXT[language] || TEXT.en;

  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [expandedId, setExpandedId] = useState(null);

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [recipientType, setRecipientType] = useState("all");
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");

  const currentPath = location.pathname.replace(/\/+$/, "");

  const isAdmin =
    currentPath === "/admin/notifications" ||
    currentPath === "/admin/notifications/history" ||
    String(user?.role || "").toLowerCase() === "admin" ||
    user?.is_staff === true ||
    user?.is_superuser === true;

  
const getHeaders = (includeJson = true) => {
  const token = getAuthToken();

  return {
    ...(includeJson ? { "Content-Type": "application/json" } : {}),
    ...(token && {
      Authorization: `Bearer ${token}`,
    }),
  };
};


  const fetchNotifications = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API}?filter=all&language=${language}`,
        { headers: getHeaders() }
      );

      if (!response.ok) {
        const details = await response.text();
        throw new Error(
          response.status === 401
            ? "Your session has expired. Please log in again."
            : details || t.failed
        );
      }

      const data = await response.json();
      setNotifications(data.notifications || []);
    } catch (err) {
      console.error("Notifications error:", err);
      setError(err.message || t.failed);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, [language]);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const visibleNotifications = useMemo(() => {
    if (filter === "unread") {
      return notifications.filter((item) => !item.is_read);
    }

    if (filter === "read") {
      return notifications.filter((item) => item.is_read);
    }

    return notifications;
  }, [notifications, filter]);

  const unreadCount = notifications.filter((item) => !item.is_read).length;
  const readCount = notifications.filter((item) => item.is_read).length;

  const handleImageChange = (event) => {
    const selected = event.target.files?.[0];

    if (!selected) return;

    if (!selected.type.startsWith("image/")) {
      setError(t.imageError);
      event.target.value = "";
      return;
    }

    if (selected.size > 5 * 1024 * 1024) {
      setError(t.imageSize);
      event.target.value = "";
      return;
    }

    if (preview) URL.revokeObjectURL(preview);

    setError("");
    setImage(selected);
    setPreview(URL.createObjectURL(selected));
  };

  const handleSendAnnouncement = async (event) => {
    event.preventDefault();

    if (!title.trim() || !message.trim()) {
      setError(t.required);
      return;
    }

    setSending(true);
    setError("");
    setSuccess("");

    try {
      const formData = new FormData();
      formData.append("title", title.trim());
      formData.append("message", message.trim());
      formData.append("recipient_type", recipientType);
      formData.append("language", language);

      if (image) formData.append("image", image);

      const response = await fetch(`${API}send/`, {
        method: "POST",
        headers: getHeaders(false),
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || t.failed);
      }

      setTitle("");
      setMessage("");
      setRecipientType("all");
      setImage(null);
      setPreview("");
      setSuccess(t.sent);

      await fetchNotifications();
    } catch (err) {
      setError(err.message || t.failed);
    } finally {
      setSending(false);
    }
  };

  const handleReadStatus = async (notification) => {
    setError("");

    try {
      const response = await fetch(`${API}${notification.id}/`, {
        method: "PATCH",
        headers: {
          ...getHeaders(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          is_read: !notification.is_read,
        }),
      });

      if (!response.ok) throw new Error(t.failed);

      setNotifications((previous) =>
        previous.map((item) =>
          item.id === notification.id
            ? { ...item, is_read: !notification.is_read }
            : item
        )
      );
    } catch (err) {
      setError(t.failed);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(t.confirmDelete)) return;

    try {
      const response = await fetch(`${API}${id}/delete/`, {
        method: "DELETE",
        headers: getHeaders(),
      });

      if (!response.ok) throw new Error(t.failed);

      setNotifications((previous) =>
        previous.filter((item) => item.id !== id)
      );

      if (expandedId === id) setExpandedId(null);
    } catch (err) {
      setError(t.failed);
    }
  };

  const handleMarkAllRead = async () => {
    const unread = notifications.filter((item) => !item.is_read);

    if (!unread.length) return;

    setBulkLoading(true);
    setError("");
    setSuccess("");

    try {
      const results = await Promise.all(
        unread.map((item) =>
          fetch(`${API}${item.id}/`, {
            method: "PATCH",
            headers: {
              ...getHeaders(),
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ is_read: true }),
          })
        )
      );

      if (results.some((response) => !response.ok)) {
        throw new Error(t.failed);
      }

      setNotifications((previous) =>
        previous.map((item) => ({ ...item, is_read: true }))
      );

      setSuccess(t.markedAll);
    } catch (err) {
      setError(t.failed);
      await fetchNotifications();
    } finally {
      setBulkLoading(false);
    }
  };

  const handleClearRead = async () => {
    const readItems = notifications.filter((item) => item.is_read);

    if (!readItems.length) {
      setError(t.noRead);
      return;
    }

    if (!window.confirm(t.confirmClear)) return;

    setBulkLoading(true);
    setError("");
    setSuccess("");

    try {
      const results = await Promise.all(
        readItems.map((item) =>
          fetch(`${API}${item.id}/delete/`, {
            method: "DELETE",
            headers: getHeaders(),
          })
        )
      );

      if (results.some((response) => !response.ok)) {
        throw new Error(t.failed);
      }

      setNotifications((previous) =>
        previous.filter((item) => !item.is_read)
      );

      setSuccess(t.cleared);
    } catch (err) {
      setError(t.failed);
      await fetchNotifications();
    } finally {
      setBulkLoading(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleString(language, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  return (
    <main className="notifications-page">
      <div className="notifications-container">
        <header className="notifications-heading">
          <div>
            <span className="notifications-eyebrow">ZAYLO / UPDATES</span>
            <h1>{t.title}</h1>
            <p>{t.description}</p>
          </div>

          <div className="notifications-heading-actions">
            {isAdmin && (
              <button
                type="button"
                className="sent-history-navigation-btn"
                onClick={() => navigate("/admin/notifications/history")}
              >
                <Megaphone size={16} />
                {t.history}
              </button>
            )}

            <button
              type="button"
              className="notification-refresh-btn"
              onClick={fetchNotifications}
              disabled={loading}
            >
              <RefreshCw
                size={16}
                className={loading ? "refresh-spinning" : ""}
              />
              {t.refresh}
            </button>
          </div>
        </header>

        <section className="notification-stats">
          <div className="notification-stat-card">
            <div className="notification-stat-icon total-icon">
              <Inbox size={21} />
            </div>
            <div>
              <span>{t.total}</span>
              <strong>{notifications.length}</strong>
            </div>
          </div>

          <div className="notification-stat-card">
            <div className="notification-stat-icon unread-icon">
              <Bell size={21} />
            </div>
            <div>
              <span>{t.unread}</span>
              <strong>{unreadCount}</strong>
            </div>
          </div>

          <div className="notification-stat-card">
            <div className="notification-stat-icon read-icon">
              <CheckCheck size={21} />
            </div>
            <div>
              <span>{t.read}</span>
              <strong>{readCount}</strong>
            </div>
          </div>
        </section>

        {isAdmin && (
          <form
            className="announcement-form"
            onSubmit={handleSendAnnouncement}
          >
            <div className="announcement-form-heading">
              <div className="announcement-form-icon">
                <Megaphone size={21} />
              </div>
              <div>
                <h2>{t.sendTitle}</h2>
                <p>{t.description}</p>
              </div>
            </div>

            <input
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={t.announcementTitle}
              maxLength={200}
            />

            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder={t.announcementMessage}
              rows={4}
            />

            <select
              value={recipientType}
              onChange={(event) => setRecipientType(event.target.value)}
              aria-label="Send announcement to"
              style={{
                width: "100%",
                padding: "11px 14px",
                borderRadius: "10px",
                border: "1px solid #d9d0bd",
                marginBottom: "12px",
                fontSize: "0.95rem",
                backgroundColor: "#fff",
              }}
            >
              <option value="all">All (Customers &amp; ZP-Affiliates)</option>
              <option value="customer">Customers Only</option>
              <option value="zp-affiliate">ZP-Affiliates Only</option>
            </select>

            <div className="announcement-form-bottom">
              <label className="notification-image-upload">
                <ImagePlus size={18} />
                {t.image}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                />
              </label>

              <button
                type="submit"
                className="send-announcement-btn"
                disabled={sending}
              >
                <Send size={16} />
                {sending ? t.sending : t.send}
              </button>
            </div>

            {preview && (
              <div className="notification-image-preview">
                <img src={preview} alt="Announcement preview" />
                <button
                  type="button"
                  onClick={() => {
                    setImage(null);
                    setPreview("");
                  }}
                  aria-label="Remove image"
                >
                  <X size={17} />
                </button>
              </div>
            )}
          </form>
        )}

        {error && (
          <div className="notification-alert error-alert">{error}</div>
        )}

        {success && (
          <div className="notification-alert success-alert">{success}</div>
        )}

        <section className="notification-content-section">
          <div className="notification-section-heading">
            <div>
              <h2>Recent activity</h2>
              <p>
                {notifications.length} {t.total.toLowerCase()}
              </p>
            </div>

            <div className="notification-bulk-actions">
              <button
                type="button"
                onClick={handleMarkAllRead}
                disabled={bulkLoading || unreadCount === 0}
              >
                <CheckCheck size={16} />
                {t.markAll}
              </button>

              <button
                type="button"
                className="clear-read-btn"
                onClick={handleClearRead}
                disabled={bulkLoading || readCount === 0}
              >
                <Trash2 size={16} />
                {t.clearRead}
              </button>
            </div>
          </div>

          <div className="notification-toolbar">
            <div className="notification-filters">
              {["all", "unread", "read"].map((item) => (
                <button
                  type="button"
                  key={item}
                  className={filter === item ? "active" : ""}
                  onClick={() => setFilter(item)}
                >
                  {t[item]}
                  {item === "unread" && unreadCount > 0 && (
                    <span>{unreadCount}</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="notifications-empty">
              <RefreshCw className="refresh-spinning" size={27} />
              <p>{t.loading}</p>
            </div>
          ) : visibleNotifications.length === 0 ? (
            <div className="notifications-empty">
              <div className="empty-notification-icon">
                <Bell size={30} />
              </div>
              <h3>{t.empty}</h3>
              <p>{t.emptyMessage}</p>
              <button type="button" onClick={fetchNotifications}>
                <RefreshCw size={15} />
                {t.refresh}
              </button>
            </div>
          ) : (
            <div className="notifications-list">
              {visibleNotifications.map((notification) => {
                const content = getTranslatedContent(notification, language);
                const Icon = getNotificationIcon(
                  notification.notification_type
                );
                const expanded = expandedId === notification.id;

                return (
                  <article
                    className={`notification-card ${
                      notification.is_read ? "is-read" : "is-unread"
                    }`}
                    key={notification.id}
                  >
                    <div className="notification-card-main">
                      <div
                        className={`notification-card-icon ${
                          notification.is_read
                            ? "read-card-icon"
                            : "unread-card-icon"
                        }`}
                      >
                        <Icon size={21} />
                      </div>

                      <div className="notification-card-content">
                        <div className="notification-title-row">
                          <h3>{content.title}</h3>

                          {!notification.is_read && (
                            <span className="notification-unread-dot" />
                          )}

                          <span
                            className={`notification-status ${
                              notification.is_read
                                ? "status-read"
                                : "status-unread"
                            }`}
                          >
                            {notification.is_read ? t.read : t.unread}
                          </span>
                        </div>

                        <p className="notification-message">
                          {content.message}
                        </p>

                        {notification.image && (
                          <img
                            className="notification-attachment"
                            src={notification.image}
                            alt="Notification attachment"
                          />
                        )}

                        <div className="notification-meta">
                          <span>{notification.sender || t.team}</span>
                          <span className="notification-meta-dot">•</span>
                          <Clock size={13} />
                          <span>{formatDate(notification.created_at)}</span>
                        </div>

                        {expanded && (
                          <div className="notification-details">
                            <span>
                              {t.from}: {notification.sender || t.team}
                            </span>
                            <span>
                              {formatDate(notification.created_at)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="notification-card-actions">
                      <button
                        type="button"
                        className="notification-view-btn"
                        onClick={() =>
                          setExpandedId(
                            expanded ? null : notification.id
                          )
                        }
                      >
                        {expanded ? (
                          <ChevronUp size={15} />
                        ) : (
                          <ChevronDown size={15} />
                        )}
                        {expanded ? t.hideDetails : t.viewDetails}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleReadStatus(notification)}
                      >
                        <Check size={15} />
                        {notification.is_read
                          ? t.markUnread
                          : t.markRead}
                      </button>

                      <button
                        type="button"
                        className="notification-delete-btn"
                        onClick={() => handleDelete(notification.id)}
                      >
                        <Trash2 size={15} />
                        {t.delete}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

export default Notifications;
