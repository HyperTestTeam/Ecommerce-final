
import React, { useState } from "react";
import { Outlet } from "react-router-dom";

import Navbar from "./Navbar.jsx";

function CustomerLayout({ user, onLogout }) {
  const [search, setSearch] = useState("");
  const [wishlist, setWishlist] = useState([]);
  const [cartCount, setCartCount] = useState(0);

  return (
    <div className="customer-layout">

      <Navbar
        user={user}
        search={search}
        setSearch={setSearch}
        wishlist={wishlist}
        cartCount={cartCount}
        onLogout={onLogout}
      />

      <Outlet
        context={{
          search,
          setSearch,
          wishlist,
          setWishlist,
          cartCount,
          setCartCount,
        }}
      />

    </div>
  );
}

export default CustomerLayout;
