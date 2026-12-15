
import React, { useState } from "react";
import { useTranslation } from "react-i18next";

import {
  Headphones,
  Search,
  ShoppingCart,
  RefreshCw,
  Package,
  CreditCard,
  UserRound,
  Gift,
  ArrowRight,
  ChevronRight,
  Mail,
  Phone,
  MessageCircle,
  Megaphone,
  Sparkles,
  X,
} from "lucide-react";

import "./HelpCenter.css";

function HelpCenter() {
  const { t } = useTranslation();

  const [search, setSearch] = useState("");
  const [activeFaq, setActiveFaq] = useState(null);

  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const [showContactForm, setShowContactForm] = useState(false);

  const [enquirySubject, setEnquirySubject] = useState("");
  const [enquiryType, setEnquiryType] = useState("General Enquiry");
  const [enquiryMessage, setEnquiryMessage] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState("");
  const [submitError, setSubmitError] = useState(false);

  const [currentUser] = useState(() => {
    try {
      return (
        JSON.parse(sessionStorage.getItem("zaylo_session")) || {}
      );
    } catch {
      return {};
    }
  });

  // ==========================================
  // HELP TOPICS
  // ==========================================

  const helpTopics = [
    {
      title: t("trackYourOrder"),
      desc: t("knowOrderLocation"),
      icon: ShoppingCart,
      color: "green",
    },
    {
      title: t("returnsRefunds"),
      desc: t("learnReturnPolicy"),
      icon: RefreshCw,
      color: "purple",
    },
    {
      title: t("shippingInfo"),
      desc: t("deliveryTimelines"),
      icon: Package,
      color: "green",
    },
    {
      title: t("paymentHelp"),
      desc: t("paymentMethodsMore"),
      icon: CreditCard,
      color: "purple",
    },
    {
      title: t("accountIssues"),
      desc: t("loginAccountHelp"),
      icon: UserRound,
      color: "green",
    },
    {
      title: t("offersDeals"),
      desc: t("getBestDeals"),
      icon: Gift,
      color: "purple",
    },
  ];

  // ==========================================
  // FAQ DATA
  // ==========================================

  const faqs = [
    {
      question: t("faqTrackQuestion"),
      answer: t("faqTrackAnswer"),
    },
    {
      question: t("faqReturnQuestion"),
      answer: t("faqReturnAnswer"),
    },
    {
      question: t("faqCouponQuestion"),
      answer: t("faqCouponAnswer"),
    },
    {
      question: t("faqChangeOrderQuestion"),
      answer: t("faqChangeOrderAnswer"),
    },
    {
      question: t("faqPaymentQuestion"),
      answer: t("faqPaymentAnswer"),
    },
    {
      question: t("faqContactQuestion"),
      answer: t("faqContactAnswer"),
    },
  ];

  // ==========================================
  // ENQUIRY OPTIONS
  // ==========================================

  const enquiryOptions = [
    { value: "General Enquiry", label: t("generalEnquiry") },
    { value: "Order Related", label: t("orderRelated") },
    { value: "Payment Issue", label: t("paymentIssue") },
    { value: "Return / Refund", label: t("returnRefund") },
    { value: "Product Related", label: t("productRelated") },
    { value: "Delivery Issue", label: t("deliveryIssue") },
    { value: "Account Issue", label: t("accountIssue") },
    { value: "Other", label: t("other") },
  ];

  // ==========================================
  // FILTER FAQ
  // ==========================================

  const filteredFaqs = faqs.filter((faq) =>
    `${faq.question} ${faq.answer}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  // ==========================================
  // NEWSLETTER
  // ==========================================

  const handleSubscribe = (e) => {
    e.preventDefault();

    if (!email.trim()) return;

    setSubscribed(true);
    setEmail("");
  };

  // ==========================================
  // OPEN CONTACT FORM
  // ==========================================

  const openContactForm = () => {
    setSubmitMessage("");
    setSubmitError(false);
    setShowContactForm(true);
  };

  // ==========================================
  // CLOSE CONTACT FORM
  // ==========================================

  const closeContactForm = () => {
    if (submitting) return;

    setShowContactForm(false);
    setSubmitMessage("");
    setSubmitError(false);
  };

  // ==========================================
  // SUBMIT ENQUIRY TO DJANGO BACKEND
  // ==========================================

  const handleEnquirySubmit = async (e) => {
    e.preventDefault();

    if (!enquirySubject.trim() || !enquiryMessage.trim()) {
      setSubmitError(true);
      setSubmitMessage(t("fillAllEnquiryDetails"));
      return;
    }

    if (!currentUser.id || !currentUser.email) {
      setSubmitError(true);
      setSubmitMessage(t("loginToSubmitEnquiry"));
      return;
    }

    const token = sessionStorage.getItem("zaylo_access_token");

    if (!token) {
      setSubmitError(true);
      setSubmitMessage("Please login again to submit your enquiry.");
      return;
    }

    try {
      setSubmitting(true);
      setSubmitMessage("");
      setSubmitError(false);

      const response = await fetch(
        "http://127.0.0.1:8000/api/users/enquiries/",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            enquiry_type: enquiryType,
            subject: enquirySubject.trim(),
            message: enquiryMessage.trim(),
          }),
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          throw new Error(
            "Your login session is invalid. Please login again."
          );
        }

        const errorText =
          result.detail ||
          result.message ||
          (typeof result === "object"
            ? Object.values(result).flat().join(" ")
            : "");

        throw new Error(
          errorText || "Unable to submit enquiry. Please try again."
        );
      }

      setSubmitError(false);
      setSubmitMessage(
        "Your enquiry has been submitted successfully! Our support team will contact you soon."
      );

      setEnquirySubject("");
      setEnquiryType("General Enquiry");
      setEnquiryMessage("");

    } catch (error) {
      console.error("Enquiry submission error:", error);

      setSubmitError(true);
      setSubmitMessage(
        error.message || "Something went wrong. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // ==========================================
  // COMPONENT UI
  // ==========================================

  return (
    <div className="help-page">

      {/* ======================================
          CONTACT FORM POPUP
      ====================================== */}

      {showContactForm && (
        <div
          className="contact-modal-overlay"
          onClick={closeContactForm}
        >
          <div
            className="contact-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="contact-modal-header">
              <div>
                <span>{t("zayloCustomerSupport")}</span>

                <h2>{t("chatWithUs")}</h2>

                <p>{t("sendYourEnquiry")}</p>
              </div>

              <button
                type="button"
                onClick={closeContactForm}
                aria-label={t("closeContactForm")}
                disabled={submitting}
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleEnquirySubmit}>

              {/* USER NAME */}

              <label>{t("yourName")}</label>

              <input
                type="text"
                value={currentUser.name || ""}
                placeholder={t("loginToViewName")}
                readOnly
              />

              {/* USER EMAIL */}

              <label>{t("emailAddress")}</label>

              <input
                type="email"
                value={currentUser.email || ""}
                placeholder={t("loginToViewEmail")}
                readOnly
              />

              {/* ENQUIRY TYPE */}

              <label>{t("enquiryType")}</label>

              <select
                value={enquiryType}
                onChange={(e) => setEnquiryType(e.target.value)}
                disabled={submitting}
              >
                {enquiryOptions.map((option) => (
                  <option
                    key={option.value}
                    value={option.value}
                  >
                    {option.label}
                  </option>
                ))}
              </select>

              {/* SUBJECT */}

              <label>{t("subject")}</label>

              <input
                type="text"
                placeholder={t("enterEnquirySubject")}
                value={enquirySubject}
                onChange={(e) => setEnquirySubject(e.target.value)}
                required
                maxLength={200}
                disabled={submitting}
              />

              {/* MESSAGE */}

              <label>{t("yourMessage")}</label>

              <textarea
                placeholder={t("describeYourEnquiry")}
                value={enquiryMessage}
                onChange={(e) => setEnquiryMessage(e.target.value)}
                rows={5}
                required
                maxLength={5000}
                disabled={submitting}
              />

              {/* SUCCESS / ERROR MESSAGE */}

              {submitMessage && (
                <div
                  style={{
                    padding: "12px 15px",
                    marginTop: "12px",
                    marginBottom: "12px",
                    borderRadius: "10px",
                    fontSize: "14px",
                    lineHeight: "1.5",
                    background: submitError ? "#fff0f0" : "#e9fff4",
                    color: submitError ? "#dc2626" : "#047857",
                    border: submitError
                      ? "1px solid #fecaca"
                      : "1px solid #a7f3d0",
                  }}
                  role="status"
                >
                  {submitMessage}
                </div>
              )}

              {/* SUBMIT BUTTON */}

              <button
                type="submit"
                className="contact-submit-btn"
                disabled={submitting}
              >
                {submitting
                  ? "Submitting..."
                  : t("submitRequest")}

                {!submitting && <ArrowRight size={18} />}
              </button>

            </form>
          </div>
        </div>
      )}

      {/* ======================================
          HERO SECTION
      ====================================== */}

      <section className="help-hero">
        <div className="help-hero-content">

          <span className="help-label">
            <Headphones size={19} />
            {t("helpCenter")}
          </span>

          <h1>
            {t("howCanWe")} <span>{t("help")}</span>{" "}
            {t("youQuestion")}
          </h1>

          <p>{t("helpHeroDescription")}</p>

          <form
            className="help-search"
            onSubmit={(e) => e.preventDefault()}
          >
            <Search size={22} />

            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setActiveFaq(null);
              }}
              placeholder={t("searchHelpPlaceholder")}
            />

            <button type="submit">
              {t("search")}
            </button>
          </form>

        </div>

        <div className="help-hero-art">

          <div className="help-chat-bubble">
            {t("wereHere")}
            <br />
            {t("toHelp")}
          </div>

          <div className="help-agent-circle">
            <Headphones size={92} strokeWidth={1.4} />
            <span>Z</span>
          </div>

          <div className="help-floating-chat">
            <MessageCircle size={34} />
            <span>•••</span>
          </div>

          <Sparkles className="help-sparkle sparkle-one" />
          <Sparkles className="help-sparkle sparkle-two" />

        </div>
      </section>

      {/* ======================================
          QUICK HELP
      ====================================== */}

      <section className="help-section">

        <div className="help-section-heading">
          <h2>
            <i />
            {t("quickHelp")}
          </h2>

          <a href="#help-faq">
            {t("viewAll")}
            <ArrowRight size={16} />
          </a>
        </div>

        <div className="quick-help-grid">

          {helpTopics.map((item) => {
            const Icon = item.icon;

            return (
              <button
                type="button"
                className={`quick-help-card ${item.color}`}
                key={item.title}
                onClick={() => {
                  setSearch(item.title);
                  setActiveFaq(null);

                  document
                    .getElementById("help-faq")
                    ?.scrollIntoView({
                      behavior: "smooth",
                    });
                }}
              >
                <Icon
                  className="quick-help-icon"
                  size={39}
                />

                <b>{item.title}</b>

                <small>{item.desc}</small>

                <span className="quick-help-arrow">
                  <ArrowRight size={17} />
                </span>
              </button>
            );
          })}

        </div>
      </section>

      {/* ======================================
          FAQ + CONTACT
      ====================================== */}

      <section
        className="help-main-grid"
        id="help-faq"
      >

        {/* FAQ SECTION */}

        <div className="help-faq-section">

          <div className="help-section-heading">
            <h2>
              <i />
              {t("frequentlyAskedQuestions")}
            </h2>

            <span className="help-faq-count">
              {filteredFaqs.length} {t("questions")}
            </span>
          </div>

          <div className="help-faq-list">

            {filteredFaqs.length ? (
              filteredFaqs.map((faq, index) => (
                <div
                  className={`help-faq-item ${
                    activeFaq === index ? "open" : ""
                  }`}
                  key={faq.question}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setActiveFaq(
                        activeFaq === index ? null : index
                      )
                    }
                  >
                    <span>{faq.question}</span>
                    <ChevronRight size={19} />
                  </button>

                  {activeFaq === index && (
                    <p>{faq.answer}</p>
                  )}
                </div>
              ))
            ) : (
              <div className="help-no-results">
                <Search size={25} />

                <b>{t("noMatchingQuestions")}</b>

                <span>{t("tryAnotherKeyword")}</span>
              </div>
            )}

          </div>
        </div>

        {/* CONTACT SECTION */}

        <aside className="help-contact-card">

          <div className="help-contact-content">

            <span className="help-contact-label">
              {t("stillNeedHelp")}
            </span>

            <h2>{t("contactSupportTeam")}</h2>

            <p>{t("supportAvailability")}</p>

            <a
              href="mailto:support@zaylope.com"
              className="help-contact-link"
            >
              <span className="contact-link-icon">
                <Mail size={21} />
              </span>

              <span>
                <b>{t("emailUs")}</b>
                <small>support@zaylope.com</small>
              </span>

              <ChevronRight size={19} />
            </a>

            <a
              href="tel:+919876543210"
              className="help-contact-link"
            >
              <span className="contact-link-icon">
                <Phone size={21} />
              </span>

              <span>
                <b>{t("callUs")}</b>
                <small>+91 98765 43210</small>
              </span>

              <ChevronRight size={19} />
            </a>

            <button
              type="button"
              className="help-contact-link"
              onClick={openContactForm}
            >
              <span className="contact-link-icon">
                <MessageCircle size={21} />
              </span>

              <span>
                <b>{t("chatWithUs")}</b>
                <small>{t("sendUsEnquiry")}</small>
              </span>

              <ChevronRight size={19} />
            </button>

          </div>

          {/* CONTACT ART */}

          <div className="help-contact-art">

            <div className="support-headset">
              <Headphones size={54} />
            </div>

            <div className="support-bag">
              Z
            </div>

            <Gift
              className="support-gift"
              size={48}
            />

            <Sparkles className="support-star" />

          </div>
        </aside>

      </section>

      {/* ======================================
          NEWSLETTER
      ====================================== */}

      <section className="help-newsletter">

        <div className="newsletter-intro">

          <span className="newsletter-megaphone">
            <Megaphone size={39} />
          </span>

          <div>
            <h2>{t("joinZayloFamily")}</h2>
            <p>{t("newsletterDescription")}</p>
          </div>

        </div>

        <form
          className="newsletter-form"
          onSubmit={handleSubscribe}
        >
          <Mail size={19} />

          <input
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setSubscribed(false);
            }}
            placeholder={t("enterEmailAddress")}
            required
          />

          <button type="submit">
            {subscribed ? t("subscribed") : t("subscribe")}
          </button>
        </form>

        <div className="newsletter-social">
          <b>{t("followUs")}</b>

          <span>f</span>
          <span>◎</span>
          <span>▶</span>
          <span>𝕏</span>
        </div>

      </section>

      {/* ======================================
          FOOTER
      ====================================== */}

      <footer className="help-footer">

        <span>
          © {new Date().getFullYear()} ZayloPe.
          {` ${t("allRightsReserved")}`}
        </span>

        <span>
          {t("madeWithCare")}
          <span className="footer-heart"> ♥</span>
        </span>

      </footer>

    </div>
  );
}

export default HelpCenter;
