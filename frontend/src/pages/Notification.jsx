
import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Bell,
  RefreshCw,
  Trash2,
  Check,
  Send,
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
import "./Notifications.css";
import { useNavigate } from "react-router-dom";

const API = "http://127.0.0.1:8000/api/users/notifications/";

const TEXT = {
  en: {
    title: "Notifications",
    description: "Stay informed about your orders, announcements and updates.",
    all: "All notifications",
    unread: "Unread",
    read: "Read",
    total: "Total",
    refresh: "Refresh",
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
    send: "Send announcement",
    sending: "Sending...",
    sent: "Announcement sent successfully.",
    failed: "Something went wrong. Please try again.",
    required: "Please enter both title and message.",
    confirmDelete: "Are you sure you want to delete this notification?",
    confirmClear: "Delete all read notifications?",
    markAll: "Mark all as read",
    clearRead: "Clear read notifications",
    noRead: "There are no read notifications to clear.",
    markedAll: "All notifications marked as read.",
    cleared: "Read notifications cleared.",
  },

  te: {
    title: "నోటిఫికేషన్‌లు",
    description: "మీ ఆర్డర్‌లు, ప్రకటనలు మరియు అప్‌డేట్‌లను తెలుసుకోండి.",
    all: "అన్ని నోటిఫికేషన్‌లు",
    unread: "చదవనివి",
    read: "చదివినవి",
    total: "మొత్తం",
    refresh: "రిఫ్రెష్",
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
    send: "ప్రకటన పంపండి",
    sending: "పంపుతోంది...",
    sent: "ప్రకటన విజయవంతంగా పంపబడింది.",
    failed: "ఏదో సమస్య వచ్చింది. మళ్లీ ప్రయత్నించండి.",
    required: "శీర్షిక మరియు సందేశం రెండింటినీ నమోదు చేయండి.",
    confirmDelete: "ఈ నోటిఫికేషన్‌ను తొలగించాలనుకుంటున్నారా?",
    confirmClear: "చదివిన అన్ని నోటిఫికేషన్‌లను తొలగించాలా?",
    markAll: "అన్నింటినీ చదివినట్లు గుర్తించండి",
    clearRead: "చదివిన నోటిఫికేషన్‌లను తొలగించండి",
    noRead: "తొలగించడానికి చదివిన నోటిఫికేషన్‌లు లేవు.",
    markedAll: "అన్ని నోటిఫికేషన్‌లు చదివినట్లు గుర్తించబడ్డాయి.",
    cleared: "చదివిన నోటిఫికేషన్‌లు తొలగించబడ్డాయి.",
  },

  hi: {
    title: "सूचनाएं",
    description: "अपने ऑर्डर, घोषणाओं और अपडेट के बारे में जानें।",
    all: "सभी सूचनाएं",
    unread: "अपठित",
    read: "पढ़े गए",
    total: "कुल",
    refresh: "रीफ़्रेश",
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
    send: "घोषणा भेजें",
    sending: "भेजा जा रहा है...",
    sent: "घोषणा सफलतापूर्वक भेजी गई।",
    failed: "कुछ गलत हुआ। कृपया पुनः प्रयास करें।",
    required: "कृपया शीर्षक और संदेश दोनों भरें।",
    confirmDelete: "क्या आप वाकई इस सूचना को हटाना चाहते हैं?",
    confirmClear: "क्या आप सभी पढ़ी गई सूचनाएं हटाना चाहते हैं?",
    markAll: "सभी को पढ़ा हुआ चिह्नित करें",
    clearRead: "पढ़ी गई सूचनाएं हटाएं",
    noRead: "हटाने के लिए कोई पढ़ी गई सूचना नहीं है।",
    markedAll: "सभी सूचनाएं पढ़ी हुई चिह्नित की गईं।",
    cleared: "पढ़ी गई सूचनाएं हटा दी गईं।",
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

  const language = (
    i18n.resolvedLanguage ||
    i18n.language ||
    "en"
  ).split("-")[0];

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

  const isAdmin =
    user?.role === "admin" ||
    user?.is_staff === true ||
    user?.is_superuser === true;

  const getHeaders = () => {
    const token =
      sessionStorage.getItem("zaylo_access_token") ||
      localStorage.getItem("zaylo_access_token");

    return token
      ? { Authorization: `Bearer ${token}` }
      : {};
  };

  // FETCH NOTIFICATIONS
  const fetchNotifications = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API}?filter=all&language=${language}`,
        {
          headers: getHeaders(),
        }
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

      setNotifications(
        Array.isArray(data.notifications)
          ? data.notifications
          : []
      );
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

  // FILTER NOTIFICATIONS
  const visibleNotifications = useMemo(() => {
    if (filter === "unread") {
      return notifications.filter(
        (item) => !item.is_read
      );
    }

    if (filter === "read") {
      return notifications.filter(
        (item) => item.is_read
      );
    }

    return notifications;
  }, [notifications, filter]);

  const unreadCount = notifications.filter(
    (item) => !item.is_read
  ).length;

  const readCount = notifications.filter(
    (item) => item.is_read
  ).length;

  // SEND ANNOUNCEMENT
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
      const response = await fetch(`${API}send/`, {
        method: "POST",
        headers: {
          ...getHeaders(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: title.trim(),
          message: message.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || t.failed);
      }

      setTitle("");
      setMessage("");

      setSuccess(
        `${t.sent} ${data.recipients_count || 0} customers notified.`
      );

      await fetchNotifications();
    } catch (err) {
      console.error("Announcement error:", err);
      setError(err.message || t.failed);
    } finally {
      setSending(false);
    }
  };

  // MARK READ / UNREAD
  const handleReadStatus = async (notification) => {
    setError("");

    try {
      const response = await fetch(
        `${API}${notification.id}/`,
        {
          method: "PATCH",
          headers: {
            ...getHeaders(),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            is_read: !notification.is_read,
          }),
        }
      );

      if (!response.ok) {
        throw new Error(t.failed);
      }

      setNotifications((previous) =>
        previous.map((item) =>
          item.id === notification.id
            ? {
                ...item,
                is_read: !notification.is_read,
              }
            : item
        )
      );
    } catch (err) {
      console.error("Notification update error:", err);
      setError(t.failed);
    }
  };

  // DELETE NOTIFICATION
  const handleDelete = async (id) => {
    if (!window.confirm(t.confirmDelete)) return;

    try {
      const response = await fetch(
        `${API}${id}/delete/`,
        {
          method: "DELETE",
          headers: getHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error(t.failed);
      }

      setNotifications((previous) =>
        previous.filter((item) => item.id !== id)
      );

      if (expandedId === id) {
        setExpandedId(null);
      }
    } catch (err) {
      console.error("Notification delete error:", err);
      setError(t.failed);
    }
  };

  // MARK ALL AS READ
  const handleMarkAllRead = async () => {
    const unread = notifications.filter(
      (item) => !item.is_read
    );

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
            body: JSON.stringify({
              is_read: true,
            }),
          })
        )
      );

      if (results.some((response) => !response.ok)) {
        throw new Error(t.failed);
      }

      setNotifications((previous) =>
        previous.map((item) => ({
          ...item,
          is_read: true,
        }))
      );

      setSuccess(t.markedAll);
    } catch (err) {
      setError(t.failed);
      await fetchNotifications();
    } finally {
      setBulkLoading(false);
    }
  };

  // DELETE ALL READ NOTIFICATIONS
  const handleClearRead = async () => {
    const readItems = notifications.filter(
      (item) => item.is_read
    );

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

  // DATE FORMAT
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

        {/* HEADER */}
        <header className="notifications-heading">
          <div>
            <span className="notifications-eyebrow">
              ZAYLO / UPDATES
            </span>

            <h1>{t.title}</h1>
            <p>{t.description}</p>

            {isAdmin && (
              <button
                type="button"
                className="sent-history-navigation-btn"
                onClick={() =>
                  navigate("/admin/notifications/history")
                }
              >
                <Megaphone size={16} />
                Sent Announcement History
              </button>
            )}
          </div>

          <button
            type="button"
            className="notification-refresh-btn"
            onClick={fetchNotifications}
            disabled={loading}
          >
            <RefreshCw
              size={16}
              className={
                loading ? "refresh-spinning" : ""
              }
            />
            {t.refresh}
          </button>
        </header>

        {/* STATISTICS */}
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

        {/* ADMIN ANNOUNCEMENT FORM */}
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
              onChange={(event) =>
                setTitle(event.target.value)
              }
              placeholder={t.announcementTitle}
              maxLength={200}
            />

            <textarea
              value={message}
              onChange={(event) =>
                setMessage(event.target.value)
              }
              placeholder={t.announcementMessage}
              rows={4}
            />

            <div className="announcement-form-bottom">
              <button
                type="submit"
                className="send-announcement-btn"
                disabled={sending}
              >
                <Send size={16} />
                {sending ? t.sending : t.send}
              </button>
            </div>
          </form>
        )}

        {/* ALERTS */}
        {error && (
          <div className="notification-alert error-alert">
            {error}
          </div>
        )}

        {success && (
          <div className="notification-alert success-alert">
            {success}
          </div>
        )}

        {/* NOTIFICATION LIST */}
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

          {/* FILTERS */}
          <div className="notification-toolbar">
            <div className="notification-filters">

              {["all", "unread", "read"].map((item) => (
                <button
                  type="button"
                  key={item}
                  className={
                    filter === item ? "active" : ""
                  }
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

          {/* LOADING */}
          {loading ? (
            <div className="notifications-empty">
              <RefreshCw
                className="refresh-spinning"
                size={27}
              />
              <p>{t.loading}</p>
            </div>

          ) : visibleNotifications.length === 0 ? (

            /* EMPTY STATE */
            <div className="notifications-empty">
              <div className="empty-notification-icon">
                <Bell size={30} />
              </div>

              <h3>{t.empty}</h3>
              <p>{t.emptyMessage}</p>

              <button
                type="button"
                onClick={fetchNotifications}
              >
                <RefreshCw size={15} />
                {t.refresh}
              </button>
            </div>

          ) : (

            /* NOTIFICATION CARDS */
            <div className="notifications-list">

              {visibleNotifications.map((notification) => {

                const content = getTranslatedContent(
                  notification,
                  language
                );

                // IMPORTANT:
                // Backend returns "type", not "notification_type".
                const notificationType =
                  notification.type ||
                  notification.notification_type ||
                  "system";

                const Icon = getNotificationIcon(
                  notificationType
                );

                const expanded =
                  expandedId === notification.id;

                return (
                  <article
                    className={`notification-card ${
                      notification.is_read
                        ? "is-read"
                        : "is-unread"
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
                            {notification.is_read
                              ? t.read
                              : t.unread}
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
                          <span>
                            {notification.sender || t.team}
                          </span>

                          <span className="notification-meta-dot">
                            •
                          </span>

                          <Clock size={13} />

                          <span>
                            {formatDate(notification.created_at)}
                          </span>
                        </div>

                        {expanded && (
                          <div className="notification-details">
                            <span>
                              {t.from}:{" "}
                              {notification.sender || t.team}
                            </span>

                            <span>
                              {formatDate(notification.created_at)}
                            </span>
                          </div>
                        )}

                      </div>
                    </div>

                    {/* CARD ACTIONS */}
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
                        {expanded
                          ? <ChevronUp size={15} />
                          : <ChevronDown size={15} />}

                        {expanded
                          ? t.hideDetails
                          : t.viewDetails}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleReadStatus(notification)
                        }
                      >
                        <Check size={15} />

                        {notification.is_read
                          ? t.markUnread
                          : t.markRead}
                      </button>

                      <button
                        type="button"
                        className="notification-delete-btn"
                        onClick={() =>
                          handleDelete(notification.id)
                        }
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
