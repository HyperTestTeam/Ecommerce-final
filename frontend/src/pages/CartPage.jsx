import { useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  ShoppingBag,
  ShoppingCart,
  Tag,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";

import {
  getProductId,
  getProductImages,
  getProductName,
  getProductPrice,
} from "../utils/productHelpers.js";
import {
  AVAILABLE_COUPONS,
  RAZORPAY_TEST_CREDENTIALS,
  createOrder,
  createRazorpayTestOrder,
  evaluateCoupon,
  fetchUserProfileForOrder,
  loadRazorpayScript,
  validateCoupon,
} from "../utils/orders.js";
import {
  clearReferralAttribution,
  getOrderReferralMetadata,
} from "../utils/referral.js";
import "./StorePages.css";

function CartPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const outletContext = useOutletContext() || {};
  const {
    cart = [],
    updateCartQty,
    removeFromCart,
    clearCart,
  } = outletContext;

  const [step, setStep] = useState("cart"); // 'cart' | 'details' | 'confirmed'
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponMessage, setCouponMessage] = useState("");
  const [couponError, setCouponError] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);

  const [orderFor, setOrderFor] = useState("myself");
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [recipientForm, setRecipientForm] = useState({
    name: "",
    email: "",
    phone: "",
    alternatePhone: "",
    address: "",
  });

  const [formError, setFormError] = useState("");
  const [paying, setPaying] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);

  const subtotal = cart.reduce(
    (sum, item) => sum + getProductPrice(item) * (item.quantity || 1),
    0
  );

  const discountAmount = appliedCoupon
    ? evaluateCoupon(appliedCoupon.code, subtotal, appliedCoupon).discount
    : 0;
  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const shippingFee = discountedSubtotal > 999 || subtotal === 0 ? 0 : 79;
  const totalAmount = discountedSubtotal + shippingFee;

  useEffect(() => {
    if (step !== "details" || orderFor !== "myself") return;

    let active = true;
    const loadMyDetails = async () => {
      setLoadingProfile(true);
      const profile = await fetchUserProfileForOrder();
      if (active) {
        setRecipientForm((prev) => ({
          ...prev,
          name: profile.name || prev.name,
          email: profile.email || prev.email,
          phone: profile.phone || prev.phone,
          alternatePhone: "",
          address: profile.address || prev.address,
        }));
        setLoadingProfile(false);
      }
    };

    loadMyDetails();
    return () => {
      active = false;
    };
  }, [step, orderFor]);

  const handleSelectOrderFor = (mode) => {
    setOrderFor(mode);
    setFormError("");
    if (mode === "someone_else") {
      setRecipientForm({
        name: "",
        email: "",
        phone: "",
        alternatePhone: "",
        address: "",
      });
    }
  };

  const handleApplyCoupon = async (codeOverride) => {
    const codeToTest =
      typeof codeOverride === "string" ? codeOverride : couponInput;
    setCouponError("");
    setCouponMessage("");
    setCouponLoading(true);

    try {
      const result = await validateCoupon(codeToTest, subtotal);
      if (!result.valid) {
        setAppliedCoupon(null);
        setCouponError(result.message);
        return;
      }

      setAppliedCoupon(result.coupon);
      setCouponInput(result.coupon.code);
      setCouponMessage(result.message);
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponMessage("");
    setCouponError("");
  };

  const finalizeOrder = async (paymentId, rpOrderId, rpSignature = "") => {
    setPaying(true);
    setFormError("");

    try {
      const orderItems = cart.map((item) => ({
        product_id: getProductId(item),
        product_name: getProductName(item),
        price: getProductPrice(item),
        quantity: item.quantity || 1,
        image: getProductImages(item)[0] || "",
      }));
      const referralMeta = getOrderReferralMetadata(orderItems);

      const orderPayload = {
        order_for: orderFor,
        recipient_name: recipientForm.name.trim(),
        recipient_email: recipientForm.email.trim(),
        recipient_phone: recipientForm.phone.trim(),
        alternate_phone: recipientForm.alternatePhone.trim(),
        delivery_address: recipientForm.address.trim(),
        items: orderItems,
        subtotal,
        coupon_code: appliedCoupon?.code || "",
        coupon_source: appliedCoupon?.source || "",
        discount_amount: discountAmount,
        shipping_fee: shippingFee,
        total_amount: totalAmount,
        payment_method: "Razorpay",
        razorpay_order_id: rpOrderId || "",
        razorpay_payment_id: paymentId,
        razorpay_signature: rpSignature,
        payment_status: "Paid",
        ...(referralMeta || {}),
      };

      const created = await createOrder(orderPayload);
      if (referralMeta) {
        clearReferralAttribution();
      }
      setPlacedOrder(created);
      clearCart?.();
      setStep("confirmed");
    } catch (error) {
      setFormError(
        error?.message || "Unable to place order. Please try again."
      );
    } finally {
      setPaying(false);
    }
  };

  const handleProceedToPayment = async (event) => {
    event.preventDefault();
    setFormError("");

    const name = recipientForm.name.trim();
    const phone = recipientForm.phone.trim();
    const altPhone = recipientForm.alternatePhone.trim();
    const address = recipientForm.address.trim();

    if (!name) {
      setFormError("Please enter the recipient name.");
      return;
    }

    if (!/^\d{10}$/.test(phone)) {
      setFormError("Please enter a valid 10-digit phone number.");
      return;
    }

    if (orderFor === "someone_else" && altPhone && !/^\d{10}$/.test(altPhone)) {
      setFormError("Alternate contact must be a valid 10-digit number.");
      return;
    }

    if (!address) {
      setFormError("Please enter the full delivery address.");
      return;
    }

    if (orderFor === "myself") {
      try {
        localStorage.setItem("zaylo_user_phone", phone);
      } catch {
        // Ignore storage errors
      }
    }

    setPaying(true);
    try {
      const rpOrder = await createRazorpayTestOrder(totalAmount);
      const loaded = await loadRazorpayScript();

      if (!loaded || !window.Razorpay) {
        setFormError(
          "Unable to load Razorpay Checkout (https://checkout.razorpay.com/v1/checkout.js). Check your internet connection."
        );
        setPaying(false);
        return;
      }

      const keyId =
        rpOrder?.razorpay_key_id || RAZORPAY_TEST_CREDENTIALS.keyId;

      const options = {
        key: keyId,
        amount: Math.max(100, Math.round(totalAmount * 100)),
        currency: "INR",
        name: "ZAYLO",
        description: `ZAYLO Order (${cart.length} item${cart.length > 1 ? "s" : ""})`,
        ...(rpOrder?.razorpay_order_id
          ? { order_id: rpOrder.razorpay_order_id }
          : {}),
        prefill: {
          name,
          email: recipientForm.email.trim() || "customer@zaylo.com",
          contact: phone,
        },
        theme: {
          color: "#10b981",
        },
        handler: (response) => {
          finalizeOrder(
            response.razorpay_payment_id,
            response.razorpay_order_id || rpOrder?.razorpay_order_id || "",
            response.razorpay_signature || ""
          );
        },
        modal: {
          ondismiss: () => {
            setPaying(false);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", (response) => {
        setFormError(
          response?.error?.description ||
            "Razorpay payment failed. Please check your Razorpay credentials or retry."
        );
        setPaying(false);
      });
      rzp.open();
    } catch (error) {
      setFormError(
        error?.message || "Unable to initialize Razorpay payment."
      );
      setPaying(false);
    }
  };

  if (step === "confirmed" && placedOrder) {
    return (
      <main className="zaylo-subpage">
        <div className="zaylo-subpage-inner">
          <div className="zaylo-empty-card">
            <CheckCircle2 size={52} />
            <h2>Order Placed Successfully!</h2>
            <p>
              Order <strong>{placedOrder.order_number}</strong> for{" "}
              <strong>{placedOrder.recipient_name}</strong> (₹
              {Number(placedOrder.total_amount).toLocaleString("en-IN")}) has
              been received and sent to the Admin Panel for shipment processing.
            </p>
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                gap: "12px",
                flexWrap: "wrap",
              }}
            >
              <button
                type="button"
                className="zaylo-primary-cta"
                onClick={() => navigate("/orders")}
              >
                Track Shipment in My Orders →
              </button>
              <Link to="/shop" className="zaylo-secondary-cta">
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="zaylo-subpage">
      <div className="zaylo-subpage-inner">
        <button
          type="button"
          className="zaylo-breadcrumb-btn"
          onClick={() => {
            if (step === "details") setStep("cart");
            else navigate("/shop");
          }}
        >
          <ArrowLeft size={16} />
          {step === "cart"
            ? t("continueShopping", { defaultValue: "Continue Shopping" })
            : t("back", { defaultValue: "Back" })}
        </button>

        <div className="zaylo-subpage-header">
          <div>
            <h1>
              {t("shoppingCart", { defaultValue: "Shopping Cart & Checkout" })}
            </h1>
            <p>
              {cart.length} {t("products", { defaultValue: "Products" })}
            </p>
          </div>
        </div>

        {cart.length > 0 && (
          <div className="checkout-steps-bar">
            <span
              className={`checkout-step-pill ${
                step === "cart" ? "active" : "done"
              }`}
            >
              1. Cart & Coupon
            </span>
            <span
              className={`checkout-step-pill ${
                step === "details" ? "active" : ""
              }`}
            >
              2. Order For (Myself / Someone Else)
            </span>
          </div>
        )}

        {cart.length === 0 ? (
          <div className="zaylo-empty-card">
            <ShoppingCart size={44} />
            <h2>{t("emptyCart", { defaultValue: "Your cart is empty" })}</h2>
            <p>
              {t("explorePopular", {
                defaultValue: "Discover products curated for you on ZAYLO.",
              })}
            </p>
            <Link to="/shop" className="zaylo-primary-cta">
              {t("shopAll", { defaultValue: "Shop All" })}
            </Link>
          </div>
        ) : (
          <div className="cart-layout">
            {/* LEFT COLUMN */}
            <div>
              {step === "cart" && (
                <div className="cart-items-list">
                  {cart.map((item) => {
                    const id = getProductId(item);
                    const name = getProductName(item);
                    const price = getProductPrice(item);
                    const images = getProductImages(item);

                    return (
                      <article className="cart-item-card" key={id}>
                        <Link
                          to={`/product/${encodeURIComponent(id)}`}
                          className="cart-item-thumb"
                        >
                          {images[0] ? (
                            <img src={images[0]} alt={name} />
                          ) : (
                            <ShoppingBag size={28} color="#788f86" />
                          )}
                        </Link>

                        <div className="cart-item-details">
                          <Link to={`/product/${encodeURIComponent(id)}`}>
                            <h3>{name}</h3>
                          </Link>
                          <p>₹{price.toLocaleString("en-IN")}</p>

                          <div className="cart-qty-controls">
                            <button
                              type="button"
                              onClick={() =>
                                updateCartQty?.(id, (item.quantity || 1) - 1)
                              }
                              aria-label="Decrease quantity"
                            >
                              −
                            </button>
                            <span>{item.quantity || 1}</span>
                            <button
                              type="button"
                              onClick={() =>
                                updateCartQty?.(id, (item.quantity || 1) + 1)
                              }
                              aria-label="Increase quantity"
                            >
                              +
                            </button>
                          </div>
                        </div>

                        <button
                          type="button"
                          className="cart-remove-btn"
                          onClick={() => removeFromCart?.(id)}
                        >
                          <Trash2 size={16} />
                          {t("remove", { defaultValue: "Remove" })}
                        </button>
                      </article>
                    );
                  })}
                </div>
              )}

              {step === "details" && (
                <form
                  className="checkout-panel-card"
                  onSubmit={handleProceedToPayment}
                >
                  <h2>Who is this order for?</h2>

                  <div className="order-for-grid">
                    <button
                      type="button"
                      className={`order-for-option ${
                        orderFor === "myself" ? "selected" : ""
                      }`}
                      onClick={() => handleSelectOrderFor("myself")}
                    >
                      <strong>
                        <UserCheck size={18} />
                        Order for Myself
                      </strong>
                      <span>
                        Auto-fill your registered name, email, phone & saved
                        location.
                      </span>
                    </button>

                    <button
                      type="button"
                      className={`order-for-option ${
                        orderFor === "someone_else" ? "selected" : ""
                      }`}
                      onClick={() => handleSelectOrderFor("someone_else")}
                    >
                      <strong>
                        <Users size={18} />
                        Order for Someone Else
                      </strong>
                      <span>
                        Enter recipient name, phone number, alternate contact &
                        address.
                      </span>
                    </button>
                  </div>

                  {loadingProfile && orderFor === "myself" && (
                    <div className="zaylo-feedback-banner">
                      Fetching your account details...
                    </div>
                  )}

                  {formError && (
                    <div className="zaylo-error-banner">{formError}</div>
                  )}

                  <div className="checkout-form-grid">
                    <div className="checkout-field">
                      <label>
                        {orderFor === "myself"
                          ? "Your Name *"
                          : "Recipient Name *"}
                      </label>
                      <input
                        type="text"
                        value={recipientForm.name}
                        onChange={(e) =>
                          setRecipientForm((prev) => ({
                            ...prev,
                            name: e.target.value,
                          }))
                        }
                        placeholder="Enter full name"
                        required
                      />
                    </div>

                    <div className="checkout-field">
                      <label>Phone Number (10 digits) *</label>
                      <input
                        type="tel"
                        maxLength={10}
                        value={recipientForm.phone}
                        onChange={(e) =>
                          setRecipientForm((prev) => ({
                            ...prev,
                            phone: e.target.value.replace(/\D/g, ""),
                          }))
                        }
                        placeholder="Enter 10-digit phone number"
                        required
                      />
                    </div>

                    {orderFor === "myself" ? (
                      <div className="checkout-field full">
                        <label>Account Email</label>
                        <input
                          type="email"
                          value={recipientForm.email}
                          onChange={(e) =>
                            setRecipientForm((prev) => ({
                              ...prev,
                              email: e.target.value,
                            }))
                          }
                          placeholder="Enter email"
                        />
                      </div>
                    ) : (
                      <div className="checkout-field full">
                        <label>Alternate Contact Number (10 digits)</label>
                        <input
                          type="tel"
                          maxLength={10}
                          value={recipientForm.alternatePhone}
                          onChange={(e) =>
                            setRecipientForm((prev) => ({
                              ...prev,
                              alternatePhone: e.target.value.replace(/\D/g, ""),
                            }))
                          }
                          placeholder="Enter alternate contact number"
                        />
                      </div>
                    )}

                    <div className="checkout-field full">
                      <label>Delivery Address *</label>
                      <textarea
                        rows={3}
                        value={recipientForm.address}
                        onChange={(e) =>
                          setRecipientForm((prev) => ({
                            ...prev,
                            address: e.target.value,
                          }))
                        }
                        placeholder="House / Flat No., Street, Area, City, State, Pincode"
                        required
                      />
                    </div>
                  </div>

                  <div
                    style={{
                      marginTop: "20px",
                      display: "flex",
                      justifyContent: "flex-end",
                    }}
                  >
                    <button
                      type="submit"
                      className="zaylo-primary-cta"
                      disabled={paying}
                    >
                      <CreditCard size={18} />
                      {paying
                        ? "Opening Razorpay..."
                        : "Proceed to Payment →"}
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* RIGHT SUMMARY & COUPON */}
            <aside className="cart-summary-card">
              <h2>{t("billingDetails", { defaultValue: "Order Summary" })}</h2>

              <div className="coupon-box">
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    fontWeight: 700,
                    fontSize: "0.9rem",
                  }}
                >
                  <Tag size={15} />
                  Apply Coupon Code
                </div>

                <div className="coupon-input-row">
                  <input
                    type="text"
                    placeholder="Enter coupon (e.g. ZAYLO10 or ZP-...)"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                  />
                  {appliedCoupon ? (
                    <button
                      type="button"
                      className="zaylo-secondary-cta"
                      style={{ padding: "8px 12px" }}
                      onClick={handleRemoveCoupon}
                    >
                      Remove
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="zaylo-primary-cta"
                      style={{ padding: "8px 14px" }}
                      disabled={couponLoading}
                      onClick={() => handleApplyCoupon()}
                    >
                      {couponLoading ? "Checking..." : "Apply"}
                    </button>
                  )}
                </div>

                <div className="coupon-chips">
                  {AVAILABLE_COUPONS.map((c) => (
                    <button
                      key={c.code}
                      type="button"
                      className="coupon-chip"
                      title={c.label}
                      onClick={() => handleApplyCoupon(c.code)}
                    >
                      {c.code}
                    </button>
                  ))}
                </div>

                {couponMessage && (
                  <p
                    style={{
                      color: "#047857",
                      fontSize: "0.82rem",
                      fontWeight: 700,
                      marginTop: "8px",
                    }}
                  >
                    {couponMessage}
                  </p>
                )}

                {couponError && (
                  <p
                    style={{
                      color: "#be123c",
                      fontSize: "0.82rem",
                      fontWeight: 700,
                      marginTop: "8px",
                    }}
                  >
                    {couponError}
                  </p>
                )}
              </div>

              <div className="cart-summary-row">
                <span>{t("subtotal", { defaultValue: "Subtotal" })}</span>
                <span>₹{subtotal.toLocaleString("en-IN")}</span>
              </div>

              {discountAmount > 0 && (
                <div
                  className="cart-summary-row"
                  style={{ color: "#047857", fontWeight: 700 }}
                >
                  <span>Coupon ({appliedCoupon?.code})</span>
                  <span>−₹{discountAmount.toLocaleString("en-IN")}</span>
                </div>
              )}

              <div className="cart-summary-row">
                <span>{t("shipping", { defaultValue: "Shipping" })}</span>
                <span>{shippingFee === 0 ? "Free" : `₹${shippingFee}`}</span>
              </div>

              <div className="cart-summary-row cart-summary-total">
                <span>{t("total", { defaultValue: "Total" })}</span>
                <span>₹{totalAmount.toLocaleString("en-IN")}</span>
              </div>

              {step === "cart" && (
                <button
                  type="button"
                  className="zaylo-primary-cta"
                  style={{ width: "100%", marginTop: "16px" }}
                  onClick={() => setStep("details")}
                >
                  {t("proceedToCheckout", {
                    defaultValue: "Proceed to Checkout →",
                  })}
                </button>
              )}
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}

export default CartPage;
