
import React, { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";

import {
  ArrowLeft,
  ShieldCheck,
  Mail,
  LockKeyhole,
  ArrowRight,
  Eye,
  EyeOff,
  CheckCircle2,
  Globe,
} from "lucide-react";

import i18n from "../i18n";
import authEcommerceImage from "../assets/auth-ecommerce.png";
import {
  API_BASE_URL,
  fetchWithTimeout,
  warmUpBackend,
} from "../utils/api.js";
import "./LoginPage.css";

const API_URL = `${API_BASE_URL}/users/login/`;
const LANGUAGE_API_URL = `${API_BASE_URL}/users/language/`;
const FORGOT_PASSWORD_URL = `${API_BASE_URL}/users/forgot-password/`;
const RESET_PASSWORD_URL = `${API_BASE_URL}/users/reset-password/`;

const RETURN_PATH_KEY = "zaylo_return_after_login";

export default function LoginPage({ onSignin, onBack, notice }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();

  useEffect(() => {
    warmUpBackend();
  }, []);

  const signupEmail = location.state?.email || "";
  const signupNotice = location.state?.notice || "";

  const [formData, setFormData] = useState({
    email: signupEmail,
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [forgotMode, setForgotMode] = useState(false);
  const [forgotStep, setForgotStep] = useState(1);
  const [forgotEmail, setForgotEmail] = useState(signupEmail);
  const [resetOtp, setResetOtp] = useState("");
  const [resetPhone, setResetPhone] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);
  const [forgotNotice, setForgotNotice] = useState("");
  const [localSuccessNotice, setLocalSuccessNotice] = useState("");
  const [showLoginSuccess, setShowLoginSuccess] = useState(false);
  const [loginInProgress, setLoginInProgress] = useState(false);
  const [pendingAuthenticatedUser, setPendingAuthenticatedUser] = useState(null);

  const successNotice = localSuccessNotice || signupNotice || notice || "";

  // Prevent background scrolling while Forgot Password popup is open
  useEffect(() => {
    if (!forgotMode) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [forgotMode]);

  // LANGUAGE CHANGE
  const handleLanguageChange = async (e) => {
    const language = e.target.value;

    if (!["en", "te", "hi"].includes(language)) return;

    await i18n.changeLanguage(language);
    localStorage.setItem("zaylo_language", language);
  };

  // INPUT CHANGE
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setError("");
  };

  // LOGIN
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    setError("");

    const email = formData.email.trim().toLowerCase();
    const password = formData.password;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      window.alert("Please enter a valid email address.");
      return;
    }

    try {
      setLoading(true);
      setLoginInProgress(true);

      const response = await fetchWithTimeout(
        API_URL,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            email,
            password,
          }),
        },
        30000
      );

      const responseText = await response.text();

      let data;

      try {
        data = JSON.parse(responseText);
      } catch (parseError) {
        console.error("Backend returned non-JSON response:", responseText);

        throw new Error(
          `${t("loginInvalidServerResponse")} HTTP Status: ${response.status}.`
        );
      }

      console.log("Login API Status:", response.status);
      console.log("Login API Response:", data);

      if (!response.ok) {
        console.error("Backend Login Error:", data);

        throw new Error(
          data.debug_error ||
          data.error ||
          data.detail ||
          data.message ||
          t("loginFailed")
        );
      }

      // VALIDATE USER DETAILS
      if (
        !data.user ||
        !data.user.id ||
        !data.user.email ||
        !data.user.role
      ) {
        throw new Error(t("loginMissingUserDetails"));
      }

      // VALIDATE JWT TOKENS
      if (!data.access || !data.refresh) {
        throw new Error(t("loginMissingTokens"));
      }

      const role = data.user.role.toLowerCase();

      if (!["admin", "customer"].includes(role)) {
        throw new Error(t("loginInvalidRole"));
      }

      // CREATE AUTHENTICATED USER
      const authenticatedUser = {
        id: data.user.id,
        name: data.user.name || "",
        email: data.user.email,
        role,
        access: data.access,
        refresh: data.refresh,
      };

      // SAVE JWT TOKENS
      localStorage.setItem("access", data.access);
      localStorage.setItem("refresh", data.refresh);

      // APPLY SAVED LANGUAGE
      let savedLanguage = data.language;

      if (!["en", "te", "hi"].includes(savedLanguage)) {
        savedLanguage = localStorage.getItem("zaylo_language") || "en";
      }

      i18n.changeLanguage(savedLanguage).catch(() => {});
      localStorage.setItem("zaylo_language", savedLanguage);

      fetchWithTimeout(
        LANGUAGE_API_URL,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${data.access}`,
          },
          body: JSON.stringify({
            language: savedLanguage,
          }),
        },
        10000
      ).catch(() => {});

      // LOGIN SUCCESS
      if (typeof onSignin !== "function") {
        throw new Error(t("loginSessionHandlerError"));
      }

      setPendingAuthenticatedUser(authenticatedUser);
      setShowLoginSuccess(true);

    } catch (err) {
      console.error("Login error:", err);

      if (err?.isTimeout) {
        setError(err.message);
      } else if (err instanceof TypeError) {
        setError(t("loginServerConnectionError"));
      } else {
        setError(err.message || t("loginFailed"));
      }

    } finally {
      setLoading(false);
      setLoginInProgress(false);
    }
  };

  // FORGOT PASSWORD - STEP 1
  const handleForgotPasswordRequest = async (e) => {
    e.preventDefault();

    if (loading) return;

    setError("");
    setForgotNotice("");

    const email = forgotEmail.trim().toLowerCase();

    if (!email) {
      setError("Please enter your registered email address.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetchWithTimeout(
        FORGOT_PASSWORD_URL,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({ email }),
        },
        25000
      );

      if (
        response.status === 404 &&
        !(await response.clone().text()).includes("No active account")
      ) {
        throw new Error(
          "Password reset endpoint is not available on the current backend deployment yet."
        );
      }

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.error || data.detail || "Unable to process password reset."
        );
      }

      setForgotStep(2);

      setForgotNotice(
        data.dev_reset_code
          ? `${data.message} (Verification code: ${data.dev_reset_code})`
          : data.message ||
            "Enter your verification code or registered phone number to reset password."
      );

    } catch (err) {
      if (err?.isTimeout) {
        setError(err.message);
      } else if (err instanceof TypeError) {
        setError(t("loginServerConnectionError"));
      } else {
        setError(err.message || "Unable to send reset code.");
      }

    } finally {
      setLoading(false);
    }
  };

  // FORGOT PASSWORD - STEP 2
  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    setError("");

    const email = forgotEmail.trim().toLowerCase();

    if (!resetOtp.trim() && !/^\d{10}$/.test(resetPhone.trim())) {
      setError(
        "Enter the 6-digit verification code or your registered 10-digit phone number."
      );
      return;
    }

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setError("New passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetchWithTimeout(
        RESET_PASSWORD_URL,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            email,
            otp: resetOtp.trim(),
            phone: resetPhone.trim(),
            new_password: newPassword,
          }),
        },
        25000
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.error || data.detail || "Unable to reset password."
        );
      }

      setFormData({ email, password: "" });
      setForgotMode(false);
      setForgotStep(1);
      setResetOtp("");
      setResetPhone("");
      setNewPassword("");
      setConfirmNewPassword("");
      setForgotNotice("");

      setLocalSuccessNotice(
        data.message || "Password reset successfully! Please log in."
      );

    } catch (err) {
      if (err?.isTimeout) {
        setError(err.message);
      } else if (err instanceof TypeError) {
        setError(t("loginServerConnectionError"));
      } else {
        setError(err.message || "Unable to reset password.");
      }

    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // VISIT WEBSITE AFTER LOGIN
  // CUSTOMER -> HOME PAGE
  // ADMIN -> ADMIN DASHBOARD
  // ==========================================

  const handleVisitWebsite = () => {
    if (
      !pendingAuthenticatedUser ||
      typeof onSignin !== "function"
    ) {
      return;
    }

    const isAdmin =
      pendingAuthenticatedUser.role === "admin";

    try {
      // Establish authenticated session first
      onSignin(pendingAuthenticatedUser);

      // Remove any previously saved page
      sessionStorage.removeItem(RETURN_PATH_KEY);

      setShowLoginSuccess(false);

      // Customer always goes to Home.
      // Admin goes to Admin Dashboard.
      navigate(isAdmin ? "/admin" : "/home", {
        replace: true,
      });

    } catch (err) {
      console.error("Unable to complete login navigation:", err);
      setError(err.message || "Unable to open your account.");
      setShowLoginSuccess(false);
    }
  };

  return (
    <div className="auth-screen auth-existing">

      <div className="auth-top">
        <div className="brand zaylo-image-brand">
          <img src="/zaylo-logo.png" alt="ZAYLO" />
        </div>

        <div className="auth-top-actions">

          <div className="navbar-language-wrap auth-language-wrap">
            <Globe size={17} className="navbar-language-icon" />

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

        <div className="auth-story">

          <div className="story-chip">
            <span className="chip-dot"></span>
            {t("welcomeToZaylo")}
          </div>

          <h1>
            {t("yourStyle")}
            <br />
            {t("your")} <em>{t("journey")}</em>
          </h1>

          <p>{t("loginStoryDescription")}</p>

          <div className="story-points">
            <span>
              <CheckCircle2 size={16} />
              {t("exclusiveFashionCollections")}
            </span>

            <span>
              <CheckCircle2 size={16} />
              {t("easySecureShopping")}
            </span>

            <span>
              <CheckCircle2 size={16} />
              {t("favouriteProductsOnePlace")}
            </span>
          </div>

          <div className="auth-image-card">
            <img
              src={authEcommerceImage}
              alt="Elegant e-commerce fashion collection"
            />
            <div className="auth-image-caption">
              <span>THE ZAYLO EDIT</span>
              <strong>Discover your style. Shop your way.</strong>
            </div>
          </div>

        </div>

        <div className="auth-card">

          <div className="auth-card-head">
            <div className="auth-card-title">
              <div className="auth-title-row">
                <div className="auth-icon">
                  <ShieldCheck size={27} strokeWidth={2} />
                </div>

                <h2>{t("welcomeBack")}</h2>
              </div>
            </div>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>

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

            <label className="field-label">
              {t("Password")}
            </label>

            <div className="input-wrap password-input-wrap">
              <LockKeyhole size={17} />

              <input
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder={t("Enter Your Password")}
                value={formData.password}
                onChange={handleChange}
                autoComplete="current-password"
                required
              />

              <button
                type="button"
                className="reveal-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword ? t("hidePassword") : t("showPassword")
                }
              >
                {showPassword ? (
                  <EyeOff size={17} />
                ) : (
                  <Eye size={17} />
                )}
              </button>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                marginTop: "-4px",
                marginBottom: "10px",
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setForgotMode(true);
                  setForgotStep(1);
                  setForgotEmail(formData.email);
                  setError("");
                  setForgotNotice("");
                }}
                style={{
                  border: "none",
                  background: "transparent",
                  color: "#8f641b",
                  fontWeight: 700,
                  fontSize: "0.85rem",
                  cursor: "pointer",
                  padding: 0,
                }}
              >
                {t("forgotPassword", {
                  defaultValue: "Forgot Password?",
                })}
              </button>
            </div>

            {error && (
              <div className="inline-error">
                {error}
              </div>
            )}

            {successNotice && (
              <div className="inline-notice">
                {successNotice}
              </div>
            )}

            <button
              type="submit"
              className="auth-submit"
              disabled={loading}
            >
              <span>
                {loading ? t("loggingIn") : t("login")}
              </span>

              {loading ? (
                <span className="signup-loader">...</span>
              ) : (
                <ArrowRight size={19} />
              )}
            </button>

          </form>

          <div className="auth-foot">
            <span>{t("dontHaveAccount")}</span>

            <button
              type="button"
              onClick={() => navigate("/signup")}
            >
              {t("createAccount")}
            </button>
          </div>

        </div>

      </div>

      {/* FORGOT PASSWORD FULL SCREEN POPUP */}
      {forgotMode && (
        <div
          className="forgot-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="forgot-modal-title"
        >
          <div className="forgot-modal-card">

            <div className="forgot-modal-heading">
              <div>
                <span className="forgot-modal-eyebrow">ZAYLO SECURITY</span>
                <strong id="forgot-modal-title">
                  Reset Your Password
                </strong>
              </div>

              <button
                type="button"
                onClick={() => {
                  setForgotMode(false);
                  setError("");
                  setForgotNotice("");
                }}
              >
                Back to Login
              </button>
            </div>

            {forgotStep === 1 ? (

              <form
                className="auth-form"
                onSubmit={handleForgotPasswordRequest}
              >
                <label className="field-label">
                  Registered Email Address
                </label>

                <div className="input-wrap">
                  <Mail size={17} />

                  <input
                    type="email"
                    value={forgotEmail}
                    onChange={(e) => {
                      setForgotEmail(e.target.value);
                      setError("");
                    }}
                    placeholder="Enter your registered email"
                    required
                  />
                </div>

                {error && (
                  <div className="inline-error">{error}</div>
                )}

                <button
                  type="submit"
                  className="auth-submit"
                  disabled={loading}
                >
                  <span>
                    {loading ? "Sending..." : "Send Verification Code"}
                  </span>
                  <ArrowRight size={18} />
                </button>
              </form>

            ) : (

              <form
                className="auth-form forgot-reset-form"
                onSubmit={handleResetPasswordSubmit}
              >

                {forgotNotice && (
                  <div className="inline-notice forgot-full-width">
                    {forgotNotice}
                  </div>
                )}

                <div className="forgot-reset-grid">

                  <div className="forgot-field">
                    <label className="field-label">
                      Verification Code (OTP)
                    </label>

                    <div className="input-wrap">
                      <ShieldCheck size={17} />

                      <input
                        type="text"
                        maxLength={6}
                        value={resetOtp}
                        onChange={(e) => {
                          setResetOtp(e.target.value.replace(/\D/g, ""));
                          setError("");
                        }}
                        placeholder="6-digit verification code"
                      />
                    </div>
                  </div>

                  <div className="forgot-field">
                    <label className="field-label">
                      Registered Phone Number
                    </label>

                    <div className="input-wrap">
                      <LockKeyhole size={17} />

                      <input
                        type="tel"
                        maxLength={10}
                        value={resetPhone}
                        onChange={(e) =>
                          setResetPhone(
                            e.target.value.replace(/\D/g, "")
                          )
                        }
                        placeholder="10-digit registered phone"
                      />
                    </div>
                  </div>

                  <div className="forgot-field">
                    <label className="field-label">
                      New Password
                    </label>

                    <div className="input-wrap password-input-wrap">
                      <LockKeyhole size={17} />

                      <input
                        type={showNewPassword ? "text" : "password"}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Minimum 8 characters"
                        autoComplete="new-password"
                        required
                      />

                      <button
                        type="button"
                        className="reveal-btn"
                        onClick={() => setShowNewPassword((prev) => !prev)}
                        aria-label={
                          showNewPassword ? "Hide password" : "Show password"
                        }
                      >
                        {showNewPassword ? (
                          <EyeOff size={18} />
                        ) : (
                          <Eye size={18} />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="forgot-field">
                    <label className="field-label">
                      Confirm New Password
                    </label>

                    <div className="input-wrap password-input-wrap">
                      <LockKeyhole size={17} />

                      <input
                        type={showConfirmNewPassword ? "text" : "password"}
                        value={confirmNewPassword}
                        onChange={(e) =>
                          setConfirmNewPassword(e.target.value)
                        }
                        placeholder="Confirm new password"
                        autoComplete="new-password"
                        required
                      />

                      <button
                        type="button"
                        className="reveal-btn"
                        onClick={() =>
                          setShowConfirmNewPassword((prev) => !prev)
                        }
                        aria-label={
                          showConfirmNewPassword
                            ? "Hide password"
                            : "Show password"
                        }
                      >
                        {showConfirmNewPassword ? (
                          <EyeOff size={18} />
                        ) : (
                          <Eye size={18} />
                        )}
                      </button>
                    </div>
                  </div>

                </div>

                {error && (
                  <div className="inline-error forgot-full-width">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  className="auth-submit forgot-full-width"
                  disabled={loading}
                >
                  <span>
                    {loading ? "Resetting..." : "Reset Password"}
                  </span>
                  <ArrowRight size={18} />
                </button>

              </form>
            )}

          </div>
        </div>
      )}

      {/* LOGIN SUCCESS POPUP */}
      {(loginInProgress || showLoginSuccess) && (
        <div
          className="auth-success-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="login-success-title"
        >
          <div className="auth-success-card">

            {loginInProgress ? (
              <>
                <div
                  className="auth-login-spinner"
                  role="status"
                  aria-label="Logging in"
                />

                <p className="auth-success-eyebrow">ZAYLO</p>

                <h2 id="login-success-title">
                  Logging you in...
                </h2>

                <p>
                  Please wait while we securely verify your account.
                </p>
              </>
            ) : (
              <>
                <div className="auth-success-check">✓</div>

                <p className="auth-success-eyebrow">ZAYLO</p>

                <h2 id="login-success-title">
                  Thank You for Your Login!
                </h2>

                <p>
                  Visit My Website and enjoy your shopping experience.
                </p>

                <button
                  type="button"
                  className="auth-success-button"
                  onClick={handleVisitWebsite}
                >
                  Visit My Website <ArrowRight size={18} />
                </button>
              </>
            )}

          </div>
        </div>
      )}

    </div>
  );
}
