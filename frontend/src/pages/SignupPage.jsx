
import React, { useState } from "react";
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
import { signupUser } from "../utils/api.js";
import "./SignupPage.css";

// Extract readable errors from Django REST Framework responses.
const getApiErrorMessage = (data) => {
  if (!data || typeof data !== "object") {
    return "Registration failed. Please try again.";
  }

  const preferredKeys = [
    "error",
    "detail",
    "message",
    "non_field_errors",
    "email",
    "phone",
    "password",
    "name",
  ];

  for (const key of preferredKeys) {
    const value = data[key];

    if (typeof value === "string" && value.trim()) {
      return value;
    }

    if (Array.isArray(value) && value.length > 0) {
      return value
        .map((item) =>
          typeof item === "string" ? item : JSON.stringify(item)
        )
        .join(" ");
    }
  }

  const messages = Object.values(data)
    .flatMap((value) => (Array.isArray(value) ? value : [value]))
    .filter((value) => typeof value === "string");

  return messages.length
    ? messages.join(" ")
    : "Registration failed. Please try again.";
};

export default function SignupPage({ onSignup, onBack, notice }) {
  const navigate = useNavigate();
  const { t } = useTranslation();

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

  // LANGUAGE CHANGE
  const handleLanguageChange = async (e) => {
    const language = e.target.value;

    if (!["en", "te", "hi"].includes(language)) return;

    await i18n.changeLanguage(language);
    localStorage.setItem("zaylo_language", language);
  };

  // FORM INPUT CHANGE
  const handleChange = (e) => {
    const { name, value } = e.target;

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
    const password = formData.password;
    const confirmPassword = formData.confirmPassword;

    // FULL NAME VALIDATION
    if (!name) {
      setError(t("signupEnterFullName"));
      return;
    }

    // EMAIL VALIDATION
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError(t("signupValidEmail"));
      return;
    }

    // PHONE VALIDATION
    if (!/^[0-9]{10}$/.test(phone)) {
      setError(t("signupValidPhone"));
      return;
    }

    // PASSWORD LENGTH
    if (password.length < 8) {
      setError(t("signupPasswordLength"));
      return;
    }

    // PREVENT ENTIRELY NUMERIC PASSWORD
    if (/^[0-9]+$/.test(password)) {
      setError(
        "Password cannot contain only numbers. Please include letters and numbers."
      );
      return;
    }

    // CONFIRM PASSWORD
    if (password !== confirmPassword) {
      setError(t("signupPasswordMismatch"));
      return;
    }

    try {
      setLoading(true);

      const selectedLanguage = ["en", "te", "hi"].includes(
        i18n.resolvedLanguage
      )
        ? i18n.resolvedLanguage
        : "en";

      // CALL SIGNUP API FROM api.js
      const { response, data } = await signupUser({
        name,
        email,
        phone,
        gender: formData.gender,
        password,
        language: selectedLanguage,
      });

      // HANDLE API ERRORS
      if (!response.ok) {
        console.error("Registration API error:", {
          status: response.status,
          response: data,
        });

        if (response.status >= 500) {
          throw new Error(
            "Registration failed due to a backend server error. Check Django terminal for the actual error."
          );
        }

        throw new Error(getApiErrorMessage(data));
      }

      // SAVE LANGUAGE
      localStorage.setItem("zaylo_language", selectedLanguage);

      // SUCCESS CALLBACK, IF PROVIDED
      if (typeof onSignup === "function") {
        onSignup(data);
      }

      // NAVIGATE TO LOGIN
      navigate("/login", {
        replace: true,
        state: {
          notice: t("signupSuccessNotice"),
          email,
        },
      });

    } catch (err) {
      console.error("Signup error:", err);

      if (err instanceof TypeError) {
        setError(t("loginServerConnectionError"));
      } else {
        setError(
          err.message || t("signupFailed")
        );
      }

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-screen auth-existing">

      <div className="auth-top">

        <div className="brand">
          <div className="brand-symbol">
            <Sparkles size={19} />
          </div>
          ZAYLO
        </div>

        <div className="auth-top-actions">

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
            onClick={onBack || (() => navigate("/"))}
          >
            <ArrowLeft size={15} />
            {t("back")}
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

          <div className="auth-decoration">

            <div className="deco-big">Z</div>

            <div className="deco-small">
              {t("STYLE")}
              <br />
              <span>{t("YOUR WAY")}</span>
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

          <form
            className="auth-form"
            onSubmit={handleSubmit}
          >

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

            {/* PASSWORD */}
            <label className="field-label">
              {t("Password")}
            </label>

            <div className="input-wrap">
              <LockKeyhole size={17} />

              <input
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder={t("Create Password")}
                value={formData.password}
                onChange={handleChange}
                autoComplete="new-password"
                required
              />

              <button
                type="button"
                className="reveal-btn"
                onClick={() =>
                  setShowPassword((prev) => !prev)
                }
                aria-label={
                  showPassword
                    ? t("hidePassword")
                    : t("showPassword")
                }
              >
                {showPassword ? (
                  <EyeOff size={17} />
                ) : (
                  <Eye size={17} />
                )}
              </button>

            </div>

            {/* CONFIRM PASSWORD */}
            <label className="field-label">
              {t("Confirm Password")}
            </label>

            <div className="input-wrap">
              <LockKeyhole size={17} />

              <input
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                placeholder={t("Confirm Your Password")}
                value={formData.confirmPassword}
                onChange={handleChange}
                autoComplete="new-password"
                required
              />

              <button
                type="button"
                className="reveal-btn"
                onClick={() =>
                  setShowConfirmPassword((prev) => !prev)
                }
                aria-label={
                  showConfirmPassword
                    ? t("hidePassword")
                    : t("showPassword")
                }
              >
                {showConfirmPassword ? (
                  <EyeOff size={17} />
                ) : (
                  <Eye size={17} />
                )}
              </button>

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

    </div>
  );
}
