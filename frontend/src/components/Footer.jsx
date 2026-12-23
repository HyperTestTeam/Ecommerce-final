
import React from "react";
import { Link } from "react-router-dom";
import {
  MapPin,
  Phone,
  Mail,
  ChevronRight,
} from "lucide-react";
import "./Footer.css";

const quickLinks = [
  { label: "Home", path: "/" },
  { label: "All Products", path: "/products" },
  { label: "Trending Products", path: "/trending" },
  { label: "Flash Deals", path: "/flash-deals" },
  { label: "Today's Top Deals", path: "/top-deals" },
];

const customerLinks = [
  { label: "My Account", path: "/account" },
  { label: "My Orders", path: "/orders" },
  { label: "Shopping Cart", path: "/cart" },
  { label: "My Wishlist", path: "/wishlist" },
  { label: "Contact Us", path: "/help-center" },
];

const socialLinks = [
  { label: "f", name: "Facebook", url: "https://facebook.com" },
  { label: "◎", name: "Instagram", url: "https://instagram.com" },
  { label: "▶", name: "YouTube", url: "https://youtube.com" },
];

function Footer() {
  return (
    <footer className="zaylo-footer">
      <div className="zaylo-footer-gold-line" />

      <div className="zaylo-footer-main">

        {/* BRAND SECTION */}
        <div className="zaylo-footer-brand">
          <Link to="/" className="zaylo-footer-logo-link">
            <img
              src="/Zaylo-logo.jpeg"
              alt="ZAYLO - Shop smarter"
              className="zaylo-footer-logo"
            />
          </Link>

          <p className="zaylo-footer-tagline">
            Discover more. Shop smarter. Live better.
          </p>

          <p className="zaylo-footer-description">
            Explore amazing products and exciting deals
            with a shopping experience made for you.
          </p>

          <div className="zaylo-footer-socials">
            {socialLinks.map((social) => (
              <a
                key={social.name}
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={social.name}
                title={social.name}
              >
                {social.label}
              </a>
            ))}
          </div>
        </div>

        {/* QUICK LINKS */}
        <div className="zaylo-footer-column">
          <h3>Quick Links</h3>
          <span className="zaylo-footer-heading-line" />

          <ul>
            {quickLinks.map((item) => (
              <li key={item.label}>
                <Link to={item.path}>
                  <ChevronRight />
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* CUSTOMER CARE */}
        <div className="zaylo-footer-column">
          <h3>Customer Care</h3>
          <span className="zaylo-footer-heading-line" />

          <ul>
            {customerLinks.map((item) => (
              <li key={item.label}>
                <Link to={item.path}>
                  <ChevronRight />
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* CONTACT */}
        <div className="zaylo-footer-contact">
          <h3>Get In Touch</h3>
          <span className="zaylo-footer-heading-line" />

          <div className="zaylo-contact-item">
            <MapPin />
            <p>Vijayawada, Andhra Pradesh, India</p>
          </div>

          <div className="zaylo-contact-item">
            <Phone />
            <p>Customer Support</p>
          </div>

          <div className="zaylo-contact-item">
            <Mail />
            <p>support@zaylo.com</p>
          </div>

          <div className="zaylo-footer-follow">
            <h4>Follow Us</h4>
            <p>Stay connected with ZAYLO.</p>
          </div>
        </div>

      </div>

      {/* BOTTOM BAR */}
      <div className="zaylo-footer-bottom">
        <p>
          © {new Date().getFullYear()}{" "}
          <strong>ZAYLO.</strong> All rights reserved.
        </p>

        <div className="zaylo-footer-policies">
          <Link to="/privacy-policy">Privacy Policy</Link>
          <span />
          <Link to="/terms-and-conditions">
            Terms &amp; Conditions
          </Link>
          <span />
          <Link to="/refund-policy">Refund Policy</Link>
        </div>

        <p className="zaylo-footer-made">
          Made for smarter shopping. <span>♥</span>
        </p>
      </div>
    </footer>
  );
}

export default Footer;
