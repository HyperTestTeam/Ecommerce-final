
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Megaphone,
  RefreshCw,
  Trash2,
  Clock,
  Users,
  Image as ImageIcon,
  Inbox,
  ShoppingBag,
} from "lucide-react";

import { API_BASE_URL, getAuthToken } from "../utils/api.js";
import "./SentAnnouncementHistory.css";

const API = `${API_BASE_URL}/users/notifications/`;

const TEXT = {
  en: {
    title: "Sent Announcement History",
    description: "View all announcements sent to your users.",
    back: "Back to Notifications",
    refresh: "Refresh",
    loading: "Loading announcement history...",
    empty: "No announcements sent yet.",
    emptyMessage: "Your sent announcements will appear here.",
    total: "Total announcements",
    recipient: "Recipients",
    all: "All affiliates",
    delete: "Delete",
    confirm: "Delete this announcement?",
    failed: "Unable to load announcement history.",
    date: "Sent on",
    message: "Announcement",
    image: "Attached image",
  },
  te: {
    title: "పంపిన ప్రకటనల చరిత్ర",
    description: "వినియోగదారులకు పంపిన అన్ని ప్రకటనలను చూడండి.",
    back: "నోటిఫికేషన్‌లకు తిరిగి వెళ్లండి",
    refresh: "రిఫ్రెష్",
    loading: "ప్రకటనల చరిత్ర లోడ్ అవుతోంది...",
    empty: "ఇంకా ప్రకటనలు పంపలేదు.",
    emptyMessage: "మీరు పంపిన ప్రకటనలు ఇక్కడ కనిపిస్తాయి.",
    total: "మొత్తం ప్రకటనలు",
    recipient: "స్వీకర్తలు",
    all: "అన్ని అఫిలియేట్లు",
    delete: "తొలగించు",
    confirm: "ఈ ప్రకటనను తొలగించాలా?",
    failed: "ప్రకటనల చరిత్రను లోడ్ చేయలేకపోయాము.",
    date: "పంపిన తేదీ",
    message: "ప్రకటన",
    image: "జోడించిన చిత్రం",
  },
  hi: {
    title: "भेजी गई घोषणाओं का इतिहास",
    description: "उपयोगकर्ताओं को भेजी गई सभी घोषणाएं देखें।",
    back: "सूचनाओं पर वापस जाएं",
    refresh: "रीफ़्रेश",
    loading: "घोषणाओं का इतिहास लोड हो रहा है...",
    empty: "अभी तक कोई घोषणा नहीं भेजी गई।",
    emptyMessage: "आपकी भेजी गई घोषणाएं यहां दिखाई देंगी।",
    total: "कुल घोषणाएं",
    recipient: "प्राप्तकर्ता",
    all: "सभी एफिलिएट्स",
    delete: "हटाएं",
    confirm: "क्या आप यह घोषणा हटाना चाहते हैं?",
    failed: "घोषणाओं का इतिहास लोड नहीं हो सका।",
    date: "भेजने की तारीख",
    message: "घोषणा",
    image: "संलग्न चित्र",
  },
};

function SentAnnouncementHistory({ user }) {
  const navigate = useNavigate();
  const { i18n } = useTranslation();

  const language = (
    i18n.resolvedLanguage || i18n.language || "en"
  ).split("-")[0];

  const t = TEXT[language] || TEXT.en;

  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 6;

  const totalPages = Math.ceil(announcements.length / ITEMS_PER_PAGE);

  const currentAnnouncements = announcements.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const getHeaders = () => {
    const token = getAuthToken();

    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  const isAdmin =
    String(user?.role || "").toLowerCase() === "admin" ||
    user?.is_staff === true ||
    user?.is_superuser === true;

  const handleBack = () => {
    navigate("/admin", {
      state: { activeSection: "Notifications" },
    });
  };

  const fetchHistory = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API}sent/?language=${language}`, {
        headers: getHeaders(),
      });

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          throw new Error("Your session has expired. Please log in again.");
        }
        throw new Error(t.failed);
      }

      const data = await response.json();

      setAnnouncements(
        Array.isArray(data)
          ? data
          : data.announcements || data.notifications || []
      );
    } catch (err) {
      console.error("Announcement history error:", err);
      setError(err.message || t.failed);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      fetchHistory();
    }
  }, [language, isAdmin]);

  const handleDelete = async (id) => {
    if (!window.confirm(t.confirm)) {
      return;
    }

    try {
      const response = await fetch(`${API}sent/${id}/delete/`, {
        method: "DELETE",
        headers: getHeaders(),
      });

      if (!response.ok) {
        throw new Error("Failed to delete announcement.");
      }

      const updatedAnnouncements = announcements.filter(
        (item) => item.id !== id
      );

      setAnnouncements(updatedAnnouncements);

      const lastPage = Math.max(
        1,
        Math.ceil(updatedAnnouncements.length / ITEMS_PER_PAGE)
      );

      setCurrentPage((page) => Math.min(page, lastPage));
    } catch (err) {
      console.error("Failed to delete announcement:", err);
      setError(err.message);
    }
  };

  const formatDate = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleString(language, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  if (!isAdmin) return null;

  return (
    <main className="sent-history-page">
      <div className="sent-history-container">
        <header className="sent-history-header">
          <div>
            <span className="sent-history-eyebrow">
              ZAYLO / ANNOUNCEMENTS
            </span>
            <h1>{t.title}</h1>
            <p>{t.description}</p>
          </div>
        </header>

        <div className="sent-history-summary-row">
          {/* TOTAL ANNOUNCEMENTS */}
          <section className="sent-history-summary">
            <div className="sent-history-summary-icon">
              <Megaphone size={23} />
            </div>

            <div>
              <span>{t.total}</span>
              <strong>{announcements.length}</strong>
            </div>
          </section>

          {/* REFRESH BUTTON */}
          <button
            type="button"
            className="sent-history-refresh"
            onClick={fetchHistory}
            disabled={loading}
            title="Refresh"
            aria-label="Refresh"
          >
            <RefreshCw
              size={15}
              className={loading ? "refresh-spinning" : ""}
            />
          </button>

          {/* ANIMATED BAG - BACK TO NOTIFICATIONS */}
          <button
            type="button"
            className="sent-history-bag-btn"
            onClick={handleBack}
            title="Back to Notifications"
            aria-label="Back to Notifications"
          >
            <ShoppingBag size={21} />
          </button>
        </div>

        {error && <div className="sent-history-error">{error}</div>}

        {loading ? (
          <div className="sent-history-empty">
            <RefreshCw className="refresh-spinning" size={28} />
            <p>{t.loading}</p>
          </div>
        ) : announcements.length === 0 ? (
          <div className="sent-history-empty">
            <div className="sent-history-empty-icon">
              <Inbox size={32} />
            </div>
            <h3>{t.empty}</h3>
            <p>{t.emptyMessage}</p>
          </div>
        ) : (
          <>
          <section className="sent-history-list">
            {currentAnnouncements.map((item) => (
              <article className="sent-history-card" key={item.id}>
                <div className="sent-history-card-heading">
                  <div className="sent-history-card-icon">
                    <Megaphone size={21} />
                  </div>

                  <div className="sent-history-card-title">
                    <h2>{item.title}</h2>
                    <span>
                      <Clock size={13} />
                      {t.date}: {formatDate(item.created_at)}
                    </span>
                  </div>

                  <button
                    type="button"
                    className="sent-history-delete"
                    onClick={() => handleDelete(item.id)}
                    title={t.delete}
                    aria-label={t.delete}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>

                <div className="sent-history-message">
                  <p>{item.message}</p>
                </div>

                {item.image && (
                  <div className="sent-history-image">
                    <span>
                      <ImageIcon size={15} />
                      {t.image}
                    </span>
                    <img
                      src={item.image}
                      alt={item.title || "Announcement"}
                    />
                  </div>
                )}

                <div className="sent-history-recipient">
                  <Users size={15} />
                  <span>{t.recipient}: </span>
                  <strong>
                    {item.recipient_name || item.recipient || t.all}
                  </strong>
                  {item.recipient_role && (
                    <span style={{ marginLeft: "8px", opacity: 0.8 }}>
                      (
                      {item.recipient_role === "zp-affiliate"
                        ? "ZP-Affiliate"
                        : item.recipient_role === "all"
                          ? "All"
                          : "Customer"}
                      )
                    </span>
                  )}
                </div>
              </article>
            ))}
          </section>
          {totalPages > 1 && (
            <div className="sent-history-pagination">
              <button
                type="button"
                onClick={() => setCurrentPage((page) => page - 1)}
                disabled={currentPage === 1}
              >
                Previous
              </button>

              <span>
                Page {currentPage} of {totalPages}
              </span>

              <button
                type="button"
                onClick={() => setCurrentPage((page) => page + 1)}
                disabled={currentPage === totalPages}
              >
                Next
              </button>
            </div>
          )}
          </>
        )}
      </div>
    </main>
  ); 
}

export default SentAnnouncementHistory;
