
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import {
  ArrowLeft,
  UserRound,
  Mail,
  Phone,
  LockKeyhole,
  ArrowRight,
  Eye,
  EyeOff,
  Sparkles,
  CheckCircle2,
  UserPlus,
  Globe,
} from "lucide-react";

import i18n from "../i18n";
import authEcommerceImage from "../assets/auth-ecommerce.png";
import {
  API_BASE_URL,
  fetchWithTimeout,
  warmUpBackend,
} from "../utils/api.js";
import "./SignupPage.css";

const API_URL = `${API_BASE_URL}/users/register/`;

export default function SignupPage({ onSignup, onBack, notice }) {
  const navigate = useNavigate();
  const { t } = useTranslation();

  useEffect(() => {
    warmUpBackend();
  }, []);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    gender: "",
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showSignupSuccess, setShowSignupSuccess] = useState(false);
  const [createdEmail, setCreatedEmail] = useState("");

  // LANGUAGE CHANGE
  const handleLanguageChange = async (e) => {
    const language = e.target.value;

    if (!["en", "te", "hi"].includes(language)) return;

    await i18n.changeLanguage(language);

    localStorage.setItem("zaylo_language", language);
  };

  // FORM INPUT CHANGE
  const handleChange = (e) => {
    const { name } = e.target;
    const value = name === "phone" ? e.target.value.replace(/\\D/g, "").slice(0, 10) : e.target.value;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setError("");
  };

  // SIGNUP API
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    setError("");

    const name = formData.name.trim();
    const email = formData.email.trim().toLowerCase();
    const phone = formData.phone.trim();

    if (!name || !/^[\p{L}\p{M} ]+$/u.test(name)) {
      const message = "Name must contain letters and spaces only.";
      setError(message);
      window.alert(message);
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      const message = "Please enter a valid email address.";
      setError(message);
      window.alert(message);
      return;
    }

    if (!/^[0-9]{10}$/.test(phone)) {
      const message = "Phone number must contain exactly 10 digits.";
      setError(message);
      window.alert(message);
      return;
    }

    const passwordIsValid =
      formData.password.length >= 8 &&
      /[A-Z]/.test(formData.password) &&
      /[a-z]/.test(formData.password) &&
      /[^A-Za-z0-9]/.test(formData.password);

    if (!passwordIsValid) {
      const message = "Password must contain at least 8 characters, including uppercase, lowercase and a special character.";
      setError(message);
      window.alert(message);
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      const message = "Passwords do not match. Please re-enter your password.";
      setError(message);
      window.alert(message);
      return;
    }

    try {
      setLoading(true);

      const selectedLanguage = ["en", "te", "hi"].includes(
        i18n.resolvedLanguage
      )
        ? i18n.resolvedLanguage
        : "en";

      const response = await fetchWithTimeout(
        API_URL,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            name,
            email,
            phone,
            gender: formData.gender,
            password: formData.password,
            language: selectedLanguage,
          }),
        },
        30000
      );

      const responseText = await response.text();
      let data = {};

      try {
        data = responseText ? JSON.parse(responseText) : {};
      } catch {
        console.error("Backend returned non-JSON response:", responseText);
        throw new Error(
          `${t("loginInvalidServerResponse")} HTTP Status: ${response.status}.`
        );
      }

      if (!response.ok) {
        const errorMessage = data.error || data.detail || data.message;

        if (Array.isArray(errorMessage)) {
          throw new Error(errorMessage.join(" "));
        }

        if (typeof errorMessage === "string") {
          throw new Error(errorMessage);
        }

        throw new Error(t("signupFailedDetails"));
      }

      // SAVE SELECTED LANGUAGE LOCALLY
      localStorage.setItem("zaylo_language", selectedLanguage);

      // Display the signup success card before moving to login.
      setCreatedEmail(email);
      setShowSignupSuccess(true);

    } catch (err) {
      console.error("Signup error:", err);

      if (err?.isTimeout) {
        setError(err.message);
      } else if (err instanceof TypeError) {
        setError(t("loginServerConnectionError"));
      } else {
        setError(err.message || t("signupFailed"));
      }

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-screen auth-existing auth-signup">

      <div className="auth-top">

        <div className="brand zaylo-image-brand">
          <img src="/zaylo-logo.png" alt="ZAYLO" />
        </div>

        <div className="auth-top-actions">

          {/* LANGUAGE SELECTOR */}
          <div className="navbar-language-wrap auth-language-wrap">

            <Globe
              size={17}
              className="navbar-language-icon"
            />

            <select
              className="navbar-language-select"
              value={i18n.resolvedLanguage || "en"}
              onChange={handleLanguageChange}
              aria-label={t("language", {
                defaultValue: "Language",
              })}
              title={t("language", {
                defaultValue: "Language",
              })}
            >
              <option value="en">English</option>
              <option value="te">తెలుగు</option>
              <option value="hi">हिन्दी</option>
            </select>

          </div>

          <button
            type="button"
            className="back-button"
            aria-label={t("back")}
            title={t("back")}
            onClick={onBack || (() => navigate("/"))}
          >
            <ArrowLeft size={19} aria-hidden="true" />
          </button>

        </div>

      </div>

      <div className="auth-layout">

        {/* LEFT SIDE */}
        <div className="auth-story">

          <div className="story-chip">
            <span className="chip-dot"></span>
            {t("joinZayloCommunity")}
          </div>

          <h1>
            {t("discoverYour")}
            <br />
            <em>{t("ownStyle")}</em>
          </h1>

          <p>{t("signupStoryDescription")}</p>

          <div className="story-points">

            <span>
              <CheckCircle2 size={16} />
              {t("exploreExclusiveCollections")}
            </span>

            <span>
              <CheckCircle2 size={16} />
              {t("saveFavouriteProducts")}
            </span>

            <span>
              <CheckCircle2 size={16} />
              {t("seamlessShoppingJourney")}
            </span>

          </div>

          <div className="auth-image-card">
            <img src={authEcommerceImage} alt="Elegant e-commerce fashion collection" />
            <div className="auth-image-caption">
              <span>THE ZAYLO EDIT</span>
              <strong>Discover your style. Shop your way.</strong>
            </div>
          </div>

        </div>

        {/* SIGNUP FORM */}
        <div className="auth-card">

          <div className="auth-card-head">

            <div className="auth-card-title">

              <div className="auth-title-row">

                <div className="auth-icon">
                  <UserPlus size={27} strokeWidth={2} />
                </div>

                <h2>{t("Create Account")}</h2>

              </div>

            </div>

          </div>


          <form className="auth-form" onSubmit={handleSubmit}>

            <div className="auth-signup-field">
{/* FULL NAME */}
            <label className="field-label">
              {t("Full Name")}
            </label>

            <div className="input-wrap">
              <UserRound size={17} />

              <input
                type="text"
                name="name"
                placeholder={t("Enter FullName")}
                value={formData.name}
                onChange={handleChange}
                autoComplete="name"
                required
              />
            </div>

            
</div>

            <div className="auth-signup-field">
{/* EMAIL */}
            <label className="field-label">
              {t("Email Address")}
            </label>

            <div className="input-wrap">
              <Mail size={17} />

              <input
                type="email"
                name="email"
                placeholder={t("Enter Your Email")}
                value={formData.email}
                onChange={handleChange}
                autoComplete="email"
                required
              />
            </div>

            
</div>

            <div className="auth-signup-field">
{/* PHONE */}
            <label className="field-label">
              {t("Phone Number")}
            </label>

            <div className="input-wrap">
              <Phone size={17} />

              <input
                type="tel"
                name="phone"
                placeholder={t("Enter 10 Digit Phone")}
                value={formData.phone}
                onChange={handleChange}
                maxLength={10}
                autoComplete="tel"
                required
              />
            </div>

            
</div>

            <div className="auth-signup-field">
{/* GENDER */}
            <label className="field-label">
              {t("Gender")} <span>({t("Optional")})</span>
            </label>

            <div className="input-wrap">
              <UserRound size={17} />

              <select
                name="gender"
                value={formData.gender}
                onChange={handleChange}
              >
                <option value="">
                  {t("Select Gender")}
                </option>

                <option value="Female">
                  {t("Female")}
                </option>

                <option value="Male">
                  {t("Male")}
                </option>

                <option value="Other">
                  {t("Other")}
                </option>

                <option value="Prefer not to say">
                  {t("Prefer not to say")}
                </option>

              </select>
            </div>

            
</div>

            <div className="auth-password-row">
              <div className="auth-signup-field">
                {/* PASSWORD */}
                <label className="field-label">{t("Password")}</label>
                <div className="input-wrap">
                  <LockKeyhole size={17} />
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    placeholder="(8+ characters)"
                    value={formData.password}
                    onChange={handleChange}
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    className="reveal-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? t("hidePassword") : t("showPassword")}
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
                <small className="password-rules-hint">
                  8+ characters · Uppercase · Lowercase · Special character
                </small>
              </div>

              <div className="auth-signup-field">
                {/* CONFIRM PASSWORD */}
                <label className="field-label">{t("Confirm Password")}</label>
                <div className="input-wrap">
                  <LockKeyhole size={17} />
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    name="confirmPassword"
                    placeholder="Re-enter password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    className="reveal-btn"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={showConfirmPassword ? t("hidePassword") : t("showPassword")}
                  >
                    {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>
            </div>

            {/* ERROR MESSAGE */}
            {error && (
              <div className="inline-error">
                {error}
              </div>
            )}

            {/* NOTICE */}
            {notice && (
              <div className="inline-notice">
                {notice}
              </div>
            )}

            {/* SUBMIT */}
            <button
              type="submit"
              className="auth-submit"
              disabled={loading}
            >
              <span>
                {loading
                  ? t("creatingAccount")
                  : t("createAccount")}
              </span>

              {loading ? (
                <span className="signup-loader">...</span>
              ) : (
                <ArrowRight size={19} />
              )}
            </button>

          </form>

          {/* LOGIN LINK */}
          <div className="auth-foot">

            <span>{t("alreadyHaveAccount")}</span>

            <button
              type="button"
              onClick={() => navigate("/login")}
            >
              {t("login")}
            </button>

          </div>

        </div>

      </div>

      {showSignupSuccess && (
        <div className="auth-success-overlay" role="dialog" aria-modal="true" aria-labelledby="signup-success-title">
          <div className="auth-success-card">
            <div className="auth-success-check">✓</div>
            <p className="auth-success-eyebrow">ZAYLO</p>
            <h2 id="signup-success-title">Thank You for Creating Your Account!</h2>
            <p>Your account has been created successfully. Visit My Website to continue.</p>
            <button
              type="button"
              className="auth-success-button"
              onClick={() => navigate("/login", {
                replace: true,
                state: { notice: "Your account was created successfully. Please log in.", email: createdEmail },
              })}
            >
              Visit My Website <ArrowRight size={18} />
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
