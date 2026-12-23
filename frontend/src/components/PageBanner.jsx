import React from "react";
import { Link } from "react-router-dom";
import "./PageBanner.css";

/**
 * Full-width dark campaign banner. Sits directly under the navbar
 * (no gap) on Trending Now, Flash Deals, Best Sellers and Today's Top Deals.
 */
export default function PageBanner({ image, title, alt, to, anchor, tone = "green" }) {
  const picture = (
    <img className="zaylo-dark-banner-img" src={image} alt={alt || title} />
  );

  let body = picture;
  if (to) {
    body = <Link to={to} className="zaylo-dark-banner-link" aria-label={title}>{picture}</Link>;
  } else if (anchor) {
    body = <a href={anchor} className="zaylo-dark-banner-link" aria-label={title}>{picture}</a>;
  }

  return (
    <section className={`zaylo-dark-banner zaylo-dark-banner-${tone}`}>
      <h1 className="zaylo-sr-only">{title}</h1>
      <div className="zaylo-dark-banner-inner">{body}</div>
    </section>
  );
}
