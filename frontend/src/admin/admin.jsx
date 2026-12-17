
import React from "react";
import { Link } from "react-router-dom";
import { Users, ArrowRight } from "lucide-react";
import "../../styles/admin.css";

const cards = [
  {
    label: "Products",
    path: "/admin/products",
  },
  {
    label: "Categories",
    path: "/admin/categories",
  },
  {
    label: "Notifications",
    path: "/admin/notifications",
  },
  {
    label: "Total Users",
    path: "/admin/users",
  },
  {
    label: "Affiliaters",
    path: "/admin/affiliaters",
  },
  {
    label: "Total Orders",
    path: "/admin/orders",
  },
  {
    label: "Admin Profile",
    path: "/admin/profile",
  },
];

function AdminDashboard() {
  return (
    <main className="page dashboard">
      <p className="eyebrow">ZAYLO CONTROL PANEL</p>

      <h1>Admin Dashboard</h1>

      {/* Affiliaters Quick Action Button */}
      <div className="dashboard-actions">
        <Link
          to="/admin/affiliaters"
          className="dashboard-affiliaters-button"
        >
          <Users size={20} />
          <span>Manage Affiliaters</span>
          <ArrowRight size={18} />
        </Link>
      </div>

      <div className="dashboard-grid">
        {cards.map((card) => (
          <Link
            to={card.path}
            className="dashboard-card"
            key={card.label}
          >
            <h2>{card.label}</h2>

            <span>
              Manage {card.label.toLowerCase()} →
            </span>
          </Link>
        ))}
      </div>
    </main>
  );
}

export default AdminDashboard;
