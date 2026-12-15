
import React, { useState } from "react";

import {
  Routes,
  Route,
  Navigate,
  useNavigate,
} from "react-router-dom";

// EXISTING PAGES
import LandingPage from "./pages/landingpage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import SignupPage from "./pages/SignupPage.jsx";
import HomePage from "./pages/HomePage.jsx";
import ShopAll from "./pages/ShopAll.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import HelpCenter from "./pages/HelpCenter.jsx";

// PRODUCT SECTION PAGES
import TrendingNow from "./pages/TrendingNow.jsx";
import FlashDeals from "./pages/FlashDeals.jsx";
import BestSellers from "./pages/BestSellers.jsx";
import TodayTopDeals from "./pages/TodayTopDeals.jsx";

// CUSTOMER NAVBAR LAYOUT
import CustomerLayout from "./Navbar/CustomerLayout.jsx";

// ZAYLO CHATBOT
import Chatbot from "./components/Chatbot.jsx";


function AppContent() {
  const navigate = useNavigate();

  // RESTORE USER SESSION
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

  // BACKEND LOGIN SUCCESS HANDLER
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

    // SAVE FRESH JWT TOKENS
    sessionStorage.setItem(
      "zaylo_access_token",
      loggedInUser.access
    );

    sessionStorage.setItem(
      "zaylo_refresh_token",
      loggedInUser.refresh
    );

    // SAVE USER SESSION
    sessionStorage.setItem(
      "zaylo_session",
      JSON.stringify(authenticatedUser)
    );

    setUser(authenticatedUser);
  };

  // LOGOUT HANDLER
  const handleLogout = () => {
    setUser(null);

    sessionStorage.removeItem("zaylo_session");
    sessionStorage.removeItem("zaylo_access_token");
    sessionStorage.removeItem("zaylo_refresh_token");

    navigate("/", { replace: true });
  };

  // APPLICATION ROUTES
  return (
    <div className="app-shell">
      <Routes>

        {/* LANDING PAGE */}
        <Route
          path="/"
          element={<LandingPage />}
        />

        {/* LOGIN PAGE */}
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

        {/* SIGNUP PAGE */}
        <Route
          path="/signup"
          element={
            user ? (
              <Navigate
                to={user.role === "admin" ? "/admin" : "/home"}
                replace
              />
            ) : (
              <SignupPage
                onBack={() => navigate("/")}
              />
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
              <Navigate to="/login" replace />
            )
          }
        >

          {/* CUSTOMER HOME */}
          <Route
            path="/home"
            element={
              <HomePage
                user={user}
                onLogout={handleLogout}
              />
            }
          />

          {/* SHOP ALL */}
          <Route
            path="/shop"
            element={<ShopAll />}
          />

          {/* TRENDING NOW */}
          <Route
            path="/trending"
            element={<TrendingNow />}
          />

          {/* FLASH DEALS */}
          <Route
            path="/flash-deals"
            element={<FlashDeals />}
          />

          {/* BEST SELLERS */}
          <Route
            path="/best-sellers"
            element={<BestSellers />}
          />

          {/* TODAY'S TOP DEALS */}
          <Route
            path="/top-deals"
            element={<TodayTopDeals />}
          />

          {/* HELP CENTER */}
          <Route
            path="/help-center"
            element={<HelpCenter />}
          />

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

        {/* INVALID ROUTE */}
        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>
    </div>
  );
}

// MAIN APP
function App() {
  return <AppContent />;
}

export default App;
