
import React, { useEffect, useState } from "react";
import {
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";

import LandingPage from "./pages/landingpage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import SignupPage from "./pages/SignupPage.jsx";
import HomePage from "./pages/HomePage.jsx";
import ShopAll from "./pages/ShopAll.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import HelpCenter from "./pages/HelpCenter.jsx";
import ProductDetailPage from "./pages/ProductDetailPage.jsx";
import CartPage from "./pages/CartPage.jsx";
import WishlistPage from "./pages/WishlistPage.jsx";
import OrdersPage from "./pages/OrdersPage.jsx";
import CategoryPage from "./pages/CategoryPage.jsx";
import AccountPage from "./pages/AccountPage.jsx";

import TrendingNow from "./pages/TrendingNow.jsx";
import FlashDeals from "./pages/FlashDeals.jsx";
import BestSellers from "./pages/BestSellers.jsx";
import TodayTopDeals from "./pages/TodayTopDeals.jsx";

import CustomerLayout from "./Navbar/CustomerLayout.jsx";
import Chatbot from "./components/Chatbot.jsx";
import Footer from "./components/Footer.jsx";

import Notifications from "./pages/Notifications.jsx";
import SentAnnouncementHistory from "./pages/SentAnnouncementHistory.jsx";

import {
  captureReferralFromUrl,
} from "./utils/referral.js";

// ============================================
// ZAYLO CUSTOMER ONBOARDING SLIDES
// ============================================

const onboardingSlides = [
  {
    icon: "🔔",
    title: "Stay Updated with Notifications",
    description:
      "Never miss an important update! Get notifications about your orders, delivery status and latest updates from ZAYLO.",
    points: [
      "Get order confirmation updates",
      "Track your delivery status",
      "Stay updated with real-time notifications",
    ],
  },
  {
    icon: "❤️",
    title: "Save Your Favourite Products",
    description:
      "Found something you love? Add it to your Wishlist and access your favourite products whenever you want.",
    points: [
      "Save products you love",
      "View your saved products anytime",
      "Find your favourite products easily",
    ],
  },
  {
    icon: "📍",
    title: "Set Your Delivery Location",
    description:
      "Allow location access to detect your current location and get a more convenient shopping experience.",
    points: [
      "Detect your current location",
      "Set your preferred delivery location",
      "Get location-based shopping convenience",
    ],
  },
  {
    icon: "🌐",
    title: "Shop in Your Preferred Language",
    description:
      "Make shopping easier by choosing your preferred language. Explore ZAYLO in the language you understand.",
    points: [
      "English",
      "తెలుగు (Telugu)",
      "हिन्दी (Hindi)",
    ],
  },
];

// ============================================
// ONBOARDING POPUP COMPONENT
// ============================================

function OnboardingPopup({ onClose }) {
  const [activeSlide, setActiveSlide] = useState(0);

  const currentSlide = onboardingSlides[activeSlide];

  const nextSlide = () => {
    if (activeSlide < onboardingSlides.length - 1) {
      setActiveSlide((prev) => prev + 1);
    } else {
      onClose();
    }
  };

  const previousSlide = () => {
    if (activeSlide > 0) {
      setActiveSlide((prev) => prev - 1);
    }
  };

  // AUTO SLIDE EVERY 4 SECONDS
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveSlide((prev) => {
        if (prev >= onboardingSlides.length - 1) {
          return 0;
        }

        return prev + 1;
      });
    }, 4000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 99999,
        background: "rgba(3, 12, 25, 0.78)",
        backdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "18px",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "570px",
          background: "#ffffff",
          borderRadius: "22px",
          overflow: "hidden",
          boxShadow: "0 25px 80px rgba(0,0,0,0.30)",
          position: "relative",
          fontFamily: "inherit",
        }}
      >
        {/* HEADER */}
        <div
          style={{
            background: "#071b2e",
            padding: "24px 25px",
            textAlign: "center",
            color: "#ffffff",
          }}
        >
          <div
            style={{
              fontSize: "23px",
              fontWeight: "800",
            }}
          >
            Welcome to ZAYLO!
          </div>

          <p
            style={{
              margin: "8px 0 0",
              color: "#c4d2df",
              fontSize: "13px",
            }}
          >
            Let's make your shopping experience better.
          </p>
        </div>

        {/* CLOSE BUTTON */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close onboarding"
          style={{
            position: "absolute",
            top: "14px",
            right: "15px",
            width: "32px",
            height: "32px",
            border: "none",
            borderRadius: "50%",
            background: "rgba(255,255,255,0.15)",
            color: "#ffffff",
            fontSize: "21px",
            cursor: "pointer",
          }}
        >
          ×
        </button>

        {/* SLIDE CONTENT */}
        <div
          style={{
            padding: "34px 32px 25px",
            textAlign: "center",
            minHeight: "320px",
            boxSizing: "border-box",
          }}
        >
          <div
            key={activeSlide}
            style={{
              animation: "zayloOnboardingFade 0.4s ease",
            }}
          >
            <div
              style={{
                width: "95px",
                height: "95px",
                margin: "0 auto 20px",
                borderRadius: "25px",
                background: "#e9fff6",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "48px",
              }}
            >
              {currentSlide.icon}
            </div>

            <div
              style={{
                color: "#10243b",
                fontSize: "21px",
                fontWeight: "800",
                marginBottom: "12px",
              }}
            >
              {currentSlide.title}
            </div>

            <p
              style={{
                color: "#667487",
                fontSize: "14px",
                lineHeight: "1.7",
                margin: "0 auto 20px",
                maxWidth: "430px",
              }}
            >
              {currentSlide.description}
            </p>

            <div
              style={{
                textAlign: "left",
                maxWidth: "390px",
                margin: "0 auto",
              }}
            >
              {currentSlide.points.map((point, index) => (
                <div
                  key={index}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    marginBottom: "11px",
                    color: "#34465a",
                    fontSize: "13px",
                  }}
                >
                  <span
                    style={{
                      color: "#13ad78",
                      fontWeight: "900",
                      fontSize: "17px",
                    }}
                  >
                    ✓
                  </span>

                  {point}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* SLIDE INDICATORS */}
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: "9px",
            marginBottom: "22px",
          }}
        >
          {onboardingSlides.map((slide, index) => (
            <button
              type="button"
              key={index}
              onClick={() => setActiveSlide(index)}
              aria-label={`Go to slide ${index + 1}`}
              style={{
                width: activeSlide === index ? "27px" : "9px",
                height: "9px",
                borderRadius: "20px",
                border: "none",
                background:
                  activeSlide === index ? "#13b982" : "#d7e0e8",
                cursor: "pointer",
                transition: "all 0.3s ease",
                padding: 0,
              }}
            />
          ))}
        </div>

        {/* FOOTER BUTTONS */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            padding: "0 25px 25px",
          }}
        >
          <button
            type="button"
            onClick={previousSlide}
            disabled={activeSlide === 0}
            style={{
              padding: "12px 19px",
              border: "1px solid #dce4eb",
              borderRadius: "10px",
              background: "#ffffff",
              color: activeSlide === 0 ? "#b9c2cc" : "#24364b",
              cursor: activeSlide === 0 ? "not-allowed" : "pointer",
              fontWeight: "700",
            }}
          >
            Previous
          </button>

          <div
            style={{
              color: "#8995a3",
              fontSize: "12px",
              fontWeight: "700",
            }}
          >
            {activeSlide + 1} / {onboardingSlides.length}
          </div>

          <button
            type="button"
            onClick={nextSlide}
            style={{
              padding: "12px 22px",
              border: "none",
              borderRadius: "10px",
              background: "#13b982",
              color: "#ffffff",
              cursor: "pointer",
              fontWeight: "800",
              boxShadow: "0 5px 15px rgba(19,185,130,0.22)",
            }}
          >
            {activeSlide === onboardingSlides.length - 1
              ? "Get Started"
              : "Next →"}
          </button>
        </div>
      </div>

      <style>
        {`
          @keyframes zayloOnboardingFade {
            from {
              opacity: 0;
              transform: translateY(10px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }
        `}
      </style>
    </div>
  );
}

// ============================================
// MAIN APP CONTENT
// ============================================

function AppContent() {
  const navigate = useNavigate();
  const location = useLocation();

  captureReferralFromUrl(location.pathname, location.search);

  const [user, setUser] = useState(() => {
    try {
      const savedUser = sessionStorage.getItem("zaylo_session");

      if (!savedUser) return null;

      const parsedUser = JSON.parse(savedUser);

      if (
        !parsedUser ||
        !parsedUser.id ||
        !parsedUser.email ||
        !["admin", "customer"].includes(parsedUser.role)
      ) {
        sessionStorage.removeItem("zaylo_session");
        return null;
      }

      return parsedUser;
    } catch {
      sessionStorage.removeItem("zaylo_session");
      return null;
    }
  });

  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingPending, setOnboardingPending] = useState(false);

  // ==========================================
  // LOGIN HANDLER
  // ==========================================

  const handleSignin = (loggedInUser) => {
    if (
      !loggedInUser ||
      !loggedInUser.id ||
      !loggedInUser.email ||
      !["admin", "customer"].includes(loggedInUser.role) ||
      !loggedInUser.access ||
      !loggedInUser.refresh
    ) {
      throw new Error(
        "Login response is missing valid authentication details."
      );
    }

    const authenticatedUser = {
      id: loggedInUser.id,
      name: loggedInUser.name,
      email: loggedInUser.email,
      role: loggedInUser.role,
    };

    // SAVE TOKENS
    sessionStorage.setItem("zaylo_access_token", loggedInUser.access);
    sessionStorage.setItem("zaylo_refresh_token", loggedInUser.refresh);

    sessionStorage.setItem(
      "zaylo_session",
      JSON.stringify(authenticatedUser)
    );

    localStorage.setItem("access", loggedInUser.access);
    localStorage.setItem("refresh", loggedInUser.refresh);

    // CLEAR ANY OLD RETURN PAGE
    sessionStorage.removeItem("zaylo_return_after_login");

    setUser(authenticatedUser);

    // CUSTOMER ONBOARDING
    if (authenticatedUser.role === "customer") {
      setOnboardingPending(true);
    } else {
      setOnboardingPending(false);
      setShowOnboarding(false);
    }
  };

  // ==========================================
  // ONBOARDING POPUP
  // OPEN AFTER CUSTOMER LOGIN
  // ==========================================

  useEffect(() => {
    if (
      onboardingPending &&
      user?.role === "customer" &&
      location.pathname !== "/login" &&
      location.pathname !== "/signup" &&
      !location.pathname.startsWith("/admin")
    ) {
      setShowOnboarding(true);
      setOnboardingPending(false);
    }
  }, [onboardingPending, user, location.pathname]);

  // ==========================================
  // UPDATE USER
  // ==========================================

  const handleUserUpdate = (updatedUser) => {
    if (!updatedUser) return;

    const nextUser = {
      id: updatedUser.id || user?.id,
      name: updatedUser.name || user?.name || "",
      email: updatedUser.email || user?.email || "",
      role: updatedUser.role || user?.role || "customer",
    };

    sessionStorage.setItem("zaylo_session", JSON.stringify(nextUser));
    setUser(nextUser);
  };

  // ==========================================
  // LOGOUT HANDLER
  // CUSTOMER LOGOUT -> LOGIN PAGE
  // NEXT LOGIN -> HOME PAGE
  // ==========================================

  const handleLogout = () => {
    // REMOVE OLD RETURN PAGE
    sessionStorage.removeItem("zaylo_return_after_login");

    // CLEAR USER STATE
    setUser(null);
    setShowOnboarding(false);
    setOnboardingPending(false);

    // CLEAR SESSION STORAGE
    sessionStorage.removeItem("zaylo_session");
    sessionStorage.removeItem("zaylo_access_token");
    sessionStorage.removeItem("zaylo_refresh_token");

    // CLEAR LOCAL STORAGE TOKENS
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    localStorage.removeItem("zaylo_access_token");

    // GO TO LANDING PAGE
    navigate("/", { replace: true });
  };

  // ==========================================
  // DEFAULT AUTHENTICATED PATH
  // CUSTOMER -> HOME
  // ADMIN -> ADMIN DASHBOARD
  // ==========================================

  const defaultAuthenticatedPath =
    user?.role === "admin" ? "/admin" : "/home";

  const hideFooter =
    location.pathname === "/login" ||
    location.pathname === "/signup" ||
    location.pathname.startsWith("/admin");

  // ==========================================
  // ROUTES
  // ==========================================

  return (
    <div className="app-shell">
      <Routes>
        <Route path="/" element={<LandingPage />} />

        <Route
          path="/login"
          element={
            user ? (
              <Navigate to={defaultAuthenticatedPath} replace />
            ) : (
              <LoginPage
                onSignin={handleSignin}
                onBack={() => navigate("/")}
              />
            )
          }
        />

        <Route
          path="/signup"
          element={
            user ? (
              <Navigate to={defaultAuthenticatedPath} replace />
            ) : (
              <SignupPage onBack={() => navigate("/")} />
            )
          }
        />

        {/* CUSTOMER ROUTES */}
        <Route
          element={
            user?.role === "customer" ? (
              <>
                <CustomerLayout
                  user={user}
                  onLogout={handleLogout}
                />
                <Chatbot />
              </>
            ) : user?.role === "admin" ? (
              <Navigate to="/admin" replace />
            ) : (
              (() => {
                return <Navigate to="/login" replace />;
              })()
            )
          }
        >
          <Route
            path="/notifications"
            element={<Notifications user={user} />}
          />

          <Route
            path="/home"
            element={
              <HomePage
                user={user}
                onLogout={handleLogout}
              />
            }
          />

          <Route path="/shop" element={<ShopAll />} />
          <Route path="/shop-all" element={<ShopAll />} />
          <Route path="/products" element={<ShopAll />} />

          <Route
            path="/fashion"
            element={<CategoryPage category="Fashion" />}
          />

          <Route
            path="/electronics"
            element={<CategoryPage category="Electronics" />}
          />

          <Route
            path="/home-living"
            element={<CategoryPage category="Home & Living" />}
          />

          <Route
            path="/beauty"
            element={<CategoryPage category="Beauty" />}
          />

          <Route
            path="/footwear"
            element={<CategoryPage category="Footwear" />}
          />

          <Route
            path="/accessories"
            element={<CategoryPage category="Accessories" />}
          />

          <Route path="/deals" element={<TodayTopDeals />} />

          <Route
            path="/product/:productId"
            element={<ProductDetailPage />}
          />

          <Route path="/cart" element={<CartPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/orders" element={<OrdersPage />} />

          <Route
            path="/account"
            element={
              <AccountPage
                user={user}
                onUserUpdate={handleUserUpdate}
              />
            }
          />

          <Route
            path="/profile"
            element={
              <AccountPage
                user={user}
                onUserUpdate={handleUserUpdate}
              />
            }
          />

          <Route path="/trending" element={<TrendingNow />} />
          <Route path="/flash-deals" element={<FlashDeals />} />
          <Route path="/best-sellers" element={<BestSellers />} />
          <Route path="/top-deals" element={<TodayTopDeals />} />
          <Route path="/help-center" element={<HelpCenter />} />
        </Route>

        {/* ADMIN DASHBOARD */}
        <Route
          path="/admin"
          element={
            user?.role === "admin" ? (
              <AdminDashboard
                user={user}
                onLogout={handleLogout}
              />
            ) : user?.role === "customer" ? (
              <Navigate to="/home" replace />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        {/* ADMIN SENT ANNOUNCEMENT HISTORY */}
        <Route
          path="/admin/notifications/history"
          element={
            user?.role === "admin" ||
            user?.is_staff ||
            user?.is_superuser ? (
              <SentAnnouncementHistory user={user} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        {/* FALLBACK */}
        <Route
          path="*"
          element={
            <Navigate
              to={user ? defaultAuthenticatedPath : "/"}
              replace
            />
          }
        />
      </Routes>

      {/* FOOTER */}
      {!hideFooter && <Footer />}

      {/* CUSTOMER ONBOARDING POPUP */}
      {showOnboarding && user?.role === "customer" && (
        <OnboardingPopup
          onClose={() => setShowOnboarding(false)}
        />
      )}
    </div>
  );
}

function App() {
  return <AppContent />;
}

export default App;
