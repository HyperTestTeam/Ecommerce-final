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

import Notifications from "./pages/Notifications.jsx";
import SentAnnouncementHistory from "./pages/SentAnnouncementHistory.jsx";
import {
  captureReferralFromUrl,
  consumePostLoginRedirect,
  peekPostLoginRedirect,
  savePostLoginRedirect,
} from "./utils/referral.js";

function AppContent() {
  const navigate = useNavigate();
  const location = useLocation();

  // Capture referral params eagerly so a <Navigate to="/login" /> guard never drops them.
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

    sessionStorage.setItem("zaylo_access_token", loggedInUser.access);
    sessionStorage.setItem("zaylo_refresh_token", loggedInUser.refresh);
    sessionStorage.setItem(
      "zaylo_session",
      JSON.stringify(authenticatedUser)
    );
    localStorage.setItem("access", loggedInUser.access);
    localStorage.setItem("refresh", loggedInUser.refresh);

    setUser(authenticatedUser);
  };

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

  const handleLogout = () => {
    setUser(null);

    sessionStorage.removeItem("zaylo_session");
    sessionStorage.removeItem("zaylo_access_token");
    sessionStorage.removeItem("zaylo_refresh_token");
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    localStorage.removeItem("zaylo_access_token");

    navigate("/", { replace: true });
  };

  const defaultAuthenticatedPath =
    user?.role === "admin" ? "/admin" : peekPostLoginRedirect("/home");

  useEffect(() => {
    captureReferralFromUrl(location.pathname, location.search);
    if (!user) {
      savePostLoginRedirect(location.pathname, location.search);
    } else if (user.role === "customer" && location.pathname !== "/login") {
      consumePostLoginRedirect("/home");
    }
  }, [location.pathname, location.search, user]);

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
                <CustomerLayout user={user} onLogout={handleLogout} />
                <Chatbot />
              </>
            ) : user?.role === "admin" ? (
              <Navigate to="/admin" replace />
            ) : (
              (() => {
                savePostLoginRedirect(location.pathname, location.search);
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
            element={<HomePage user={user} onLogout={handleLogout} />}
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
              <AccountPage user={user} onUserUpdate={handleUserUpdate} />
            }
          />
          <Route
            path="/profile"
            element={
              <AccountPage user={user} onUserUpdate={handleUserUpdate} />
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
              <AdminDashboard user={user} onLogout={handleLogout} />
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
            <Navigate to={user ? defaultAuthenticatedPath : "/"} replace />
          }
        />
      </Routes>
    </div>
  );
}

function App() {
  return <AppContent />;
}

export default App;
