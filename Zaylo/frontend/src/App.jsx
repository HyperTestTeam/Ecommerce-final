
import React, { useState } from "react";
import {
  Routes,
  Route,
  Navigate,
  useNavigate,
} from "react-router-dom";

import LandingPage from "./pages/landingpage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import SignupPage from "./pages/SignupPage.jsx";
import HomePage from "./pages/HomePage.jsx";
import ShopAll from "./pages/ShopAll.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import HelpCenter from "./pages/HelpCenter.jsx";

import TrendingNow from "./pages/TrendingNow.jsx";
import FlashDeals from "./pages/FlashDeals.jsx";
import BestSellers from "./pages/BestSellers.jsx";
import TodayTopDeals from "./pages/TodayTopDeals.jsx";

import CustomerLayout from "./Navbar/CustomerLayout.jsx";
import Chatbot from "./components/Chatbot.jsx";

import Notifications from "./pages/Notifications.jsx";
import SentAnnouncementHistory from "./pages/SentAnnouncementHistory.jsx";

function AppContent() {
  const navigate = useNavigate();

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

    setUser(authenticatedUser);
  };

  const handleLogout = () => {
    setUser(null);

    sessionStorage.removeItem("zaylo_session");
    sessionStorage.removeItem("zaylo_access_token");
    sessionStorage.removeItem("zaylo_refresh_token");

    navigate("/", { replace: true });
  };

  return (
    <div className="app-shell">
      <Routes>
        <Route path="/" element={<LandingPage />} />

        <Route
          path="/login"
          element={
            user ? (
              <Navigate
                to={user.role === "admin" ? "/admin" : "/home"}
                replace
              />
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
              <Navigate
                to={user.role === "admin" ? "/admin" : "/home"}
                replace
              />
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
              <Navigate to="/login" replace />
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
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

function App() {
  return <AppContent />;
}

export default App;
