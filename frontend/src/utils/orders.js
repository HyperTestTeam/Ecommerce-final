
import { API_BASE_URL, getAuthToken } from "./api.js";

const LOCAL_ORDERS_KEY = "zaylo_orders";

export const AVAILABLE_COUPONS = [
  {
    code: "ZAYLO10",
    type: "percent",
    value: 10,
    minOrder: 0,
    label: "10% OFF on any order",
  },
  {
    code: "SAVE20",
    type: "percent",
    value: 20,
    minOrder: 999,
    label: "20% OFF on orders ₹999+",
  },
  {
    code: "FLAT150",
    type: "flat",
    value: 150,
    minOrder: 500,
    label: "₹150 OFF on orders ₹500+",
  },
  {
    code: "WELCOME50",
    type: "flat",
    value: 50,
    minOrder: 0,
    label: "₹50 OFF welcome discount",
  },
];

export const RAZORPAY_TEST_CREDENTIALS = {
  keyId:
    import.meta.env.VITE_RAZORPAY_KEY_ID || "rzp_test_U4J3AxNl1vLyC8",
  mode: "Razorpay",
  upi: "success@razorpay",
  cardNumber: "4111 1111 1111 1111",
  cardExpiry: "12/28",
  cardCvv: "123",
  cardOtp: "123456",
};

export const SHIPMENT_STATUSES = [
  "Order Placed",
  "Confirmed",
  "Packed",
  "Dispatched",
  "Shipped",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
];

/**
 * Validate and calculate coupon discount for a given subtotal.
 */
export function evaluateCoupon(code, subtotal, dynamicCoupon = null) {
  const normalized = String(code || "").trim().toUpperCase();

  if (!normalized) {
    return {
      valid: false,
      discount: 0,
      message: "Please enter a coupon code.",
    };
  }

  const staticCoupon = AVAILABLE_COUPONS.find(
    (item) => item.code === normalized
  );

  const coupon =
    staticCoupon ||
    (dynamicCoupon &&
    String(dynamicCoupon.code || "").trim().toUpperCase() === normalized
      ? dynamicCoupon
      : null);

  if (!coupon) {
    return {
      valid: false,
      discount: 0,
      message: "Invalid coupon code.",
    };
  }

  if (subtotal < Number(coupon.minOrder || 0)) {
    return {
      valid: false,
      discount: 0,
      message: `Minimum order of ₹${coupon.minOrder} required for ${coupon.code}.`,
    };
  }

  const discount =
    coupon.type === "percent"
      ? Math.round((subtotal * coupon.value) / 100)
      : Math.min(subtotal, coupon.value);

  return {
    valid: true,
    coupon,
    discount,
    message: `${coupon.code} applied! You saved ₹${discount.toLocaleString(
      "en-IN"
    )}.`,
  };
}

/**
 * Validate either a store coupon or a ZayloPe coupon via the Django backend.
 */
export async function validateCoupon(code, subtotal) {
  const normalized = String(code || "").trim().toUpperCase();

  if (!normalized) {
    return {
      valid: false,
      discount: 0,
      message: "Please enter a coupon code.",
    };
  }

  const localResult = evaluateCoupon(normalized, subtotal);

  if (localResult.valid) {
    return localResult;
  }

  try {
    const response = await fetch(
      `${API_BASE_URL}/users/coupons/validate/`,
      {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify({
          coupon_code: normalized,
          subtotal,
        }),
      }
    );

    const data = await response.json().catch(() => ({}));

    if (response.ok && data?.valid && data?.coupon) {
      return {
        valid: true,
        coupon: data.coupon,
        discount: Number(data.discount || 0),
        message:
          data.message ||
          `${data.coupon.code} applied! You saved ₹${Number(
            data.discount || 0
          ).toLocaleString("en-IN")}.`,
      };
    }

    if (response.status !== 404 || data?.message) {
      return {
        valid: false,
        discount: 0,
        message:
          data?.message ||
          data?.error ||
          "Invalid or expired coupon code.",
      };
    }
  } catch {
    return {
      valid: false,
      discount: 0,
      message: "Unable to validate coupon right now. Please try again.",
    };
  }

  return localResult;
}

function readLocalOrders() {
  try {
    const raw = localStorage.getItem(LOCAL_ORDERS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalOrders(orders) {
  try {
    localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(orders));
    window.dispatchEvent(new Event("zaylo-orders-updated"));
  } catch {
    // Ignore storage errors
  }
}

function getSavedLocationAddress() {
  try {
    const raw = localStorage.getItem("zaylo_user_location");

    if (!raw) return "";

    const loc = JSON.parse(raw);

    return (
      loc?.fullAddress ||
      [loc?.area, loc?.city, loc?.state, loc?.pincode]
        .filter(Boolean)
        .join(", ")
    );
  } catch {
    return "";
  }
}

function getSessionUser() {
  try {
    const raw = sessionStorage.getItem("zaylo_session");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function authHeaders(includeJson = true) {
  const token = getAuthToken();

  return {
    Accept: "application/json",
    ...(includeJson ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

/**
 * Fetch logged-in user's details for "Order for Myself".
 */
export async function fetchUserProfileForOrder() {
  const sessionUser = getSessionUser() || {};
  const savedAddress = getSavedLocationAddress();
  const savedPhone = localStorage.getItem("zaylo_user_phone") || "";
  const savedGender = localStorage.getItem("zaylo_user_gender") || "";

  try {
    const response = await fetch(`${API_BASE_URL}/users/profile/`, {
      headers: authHeaders(false),
    });

    if (response.ok) {
      const data = await response.json();

      return {
        id: data.id || sessionUser.id || "",
        name: data.name || sessionUser.name || "",
        email: data.email || sessionUser.email || "",
        phone: data.phone || savedPhone,
        gender: data.gender || savedGender,
        role: data.role || sessionUser.role || "customer",
        address: savedAddress,
        profile_image: data.profile_image || sessionUser.profile_image || "",
      };
    }
  } catch {
    // Fall back to local session details
  }

  return {
    id: sessionUser.id || "",
    name: sessionUser.name || "",
    email: sessionUser.email || "",
    phone: sessionUser.phone || savedPhone,
    gender: sessionUser.gender || savedGender,
    role: sessionUser.role || "customer",
    address: savedAddress,
    profile_image: sessionUser.profile_image || "",
  };
}

/**
 * Dynamically update logged-in user's account details.
 */
export async function updateUserProfile(updates) {
  const sessionUser = getSessionUser() || {};

  let updatedUser = {
    ...sessionUser,
    name: String(updates.name || sessionUser.name || "").trim(),
    email: String(updates.email || sessionUser.email || "")
      .trim()
      .toLowerCase(),
    phone: String(updates.phone || "").trim(),
    gender: String(updates.gender || "").trim(),
  };

  try {
    const response = await fetch(`${API_BASE_URL}/users/profile/`, {
      method: "PATCH",
      headers: authHeaders(true),
      body: JSON.stringify({
        name: updatedUser.name,
        email: updatedUser.email,
        phone: updatedUser.phone,
        gender: updatedUser.gender,
      }),
    });

    if (response.status !== 404) {
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.error || data.detail || "Unable to update account details."
        );
      }

      if (data.user) {
        updatedUser = { ...updatedUser, ...data.user };
      }
    }
  } catch (error) {
    if (!(error instanceof TypeError)) {
      throw error;
    }
  }

  try {
    sessionStorage.setItem("zaylo_session", JSON.stringify(updatedUser));

    localStorage.setItem("zaylo_user_phone", updatedUser.phone || "");
    localStorage.setItem("zaylo_user_gender", updatedUser.gender || "");

    if (updates.address !== undefined) {
      const trimmedAddress = String(updates.address || "").trim();

      if (trimmedAddress) {
        localStorage.setItem(
          "zaylo_user_location",
          JSON.stringify({
            city: trimmedAddress,
            fullAddress: trimmedAddress,
            updatedAt: new Date().toISOString(),
          })
        );
      } else {
        localStorage.removeItem("zaylo_user_location");
      }
    }
  } catch {
    // Ignore storage errors
  }

  return {
    ...updatedUser,
    address: updates.address ?? getSavedLocationAddress(),
  };
}

/**
 * Upload logged-in user's profile image.
 * Uses multipart/form-data.
 */
export async function uploadUserProfileImage(image) {
  if (!image) {
    throw new Error("Please select an image.");
  }

  const token = getAuthToken();

  if (!token) {
    throw new Error("Your session has expired. Please login again.");
  }

  const formData = new FormData();
  formData.append("profile_image", image);

  const response = await fetch(`${API_BASE_URL}/users/profile/`, {
    method: "PATCH",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.error || data.detail || "Unable to upload profile image."
    );
  }

  const updatedUser = data.user || data;

  try {
    const sessionUser = getSessionUser() || {};

    const nextSession = {
      ...sessionUser,
      ...updatedUser,
    };

    sessionStorage.setItem(
      "zaylo_session",
      JSON.stringify(nextSession)
    );
  } catch {
    // Ignore session storage errors
  }

  return updatedUser;
}

/**
 * Request Razorpay test config / order ID from backend with sandbox fallback.
 */
export async function createRazorpayTestOrder(amount) {
  try {
    const response = await fetch(
      `${API_BASE_URL}/users/orders/razorpay-config/`,
      {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify({ amount }),
      }
    );

    if (response.status !== 404) {
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.error || data.detail || "Unable to initialize Razorpay order."
        );
      }

      return data;
    }
  } catch (error) {
    if (!(error instanceof TypeError)) {
      throw error;
    }
  }

  return {
    razorpay_key_id: RAZORPAY_TEST_CREDENTIALS.keyId,
    razorpay_order_id: "",
    real_razorpay_order: false,
    amount: Math.round(Number(amount || 0) * 100),
    currency: "INR",
  };
}

/**
 * Dynamically load Razorpay Checkout script.
 */
export function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve(false);
      return;
    }

    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);

    document.body.appendChild(script);
  });
}

/**
 * Create a new order via Django backend.
 */
export async function createOrder(payload) {
  try {
    const response = await fetch(`${API_BASE_URL}/users/orders/`, {
      method: "POST",
      headers: authHeaders(true),
      body: JSON.stringify(payload),
    });

    if (response.status !== 404) {
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.error || data.detail || "Unable to place order.");
      }

      return data.order;
    }
  } catch (error) {
    if (!(error instanceof TypeError)) {
      throw error;
    }
  }

  const sessionUser = getSessionUser() || {};
  const now = new Date().toISOString();

  const localOrder = {
    id: Date.now(),
    order_number: `ZYL-${now.slice(0, 10).replace(/-/g, "")}-${Math.random()
      .toString(36)
      .slice(2, 8)
      .toUpperCase()}`,
    user_id: sessionUser.id || null,
    customer_account_name: sessionUser.name || payload.recipient_name,
    customer_account_email: sessionUser.email || payload.recipient_email || "",
    ...payload,
    shipment_status: "Order Placed",
    courier_name: "",
    tracking_number: "",
    estimated_delivery: "",
    shipment_notes: "",
    created_at: now,
    updated_at: now,
  };

  const existing = readLocalOrders();

  writeLocalOrders([localOrder, ...existing]);

  return localOrder;
}

/**
 * Fetch orders belonging to the currently logged-in user.
 */
export async function fetchUserOrders() {
  const sessionUser = getSessionUser();

  try {
    const response = await fetch(`${API_BASE_URL}/users/orders/`, {
      headers: authHeaders(false),
    });

    if (response.status !== 404) {
      if (!response.ok) {
        throw new Error("Unable to load your orders.");
      }

      const data = await response.json();

      return Array.isArray(data) ? data : data.orders || [];
    }
  } catch (error) {
    if (!(error instanceof TypeError)) {
      throw error;
    }
  }

  const allLocal = readLocalOrders();

  if (!sessionUser?.email && !sessionUser?.id) return allLocal;

  return allLocal.filter(
    (order) =>
      (sessionUser.id && order.user_id === sessionUser.id) ||
      (sessionUser.email &&
        String(order.customer_account_email || "").toLowerCase() ===
          String(sessionUser.email).toLowerCase())
  );
}

/**
 * Fetch all orders for the Admin Panel.
 */
export async function fetchAdminOrders() {
  try {
    const response = await fetch(`${API_BASE_URL}/users/admin/orders/`, {
      headers: authHeaders(false),
    });

    if (response.status !== 404) {
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));

        throw new Error(
          data.error || data.detail || "Unable to load orders."
        );
      }

      const data = await response.json();

      return Array.isArray(data) ? data : data.orders || [];
    }
  } catch (error) {
    if (!(error instanceof TypeError)) {
      throw error;
    }
  }

  return readLocalOrders();
}

/**
 * Update shipment status & tracking details from Admin Panel.
 */
export async function updateOrderShipment(orderId, updates) {
  try {
    const response = await fetch(
      `${API_BASE_URL}/users/admin/orders/${orderId}/`,
      {
        method: "PATCH",
        headers: authHeaders(true),
        body: JSON.stringify(updates),
      }
    );

    if (response.status !== 404) {
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.error || data.detail || "Unable to update shipment details."
        );
      }

      return data.order;
    }
  } catch (error) {
    if (!(error instanceof TypeError)) {
      throw error;
    }
  }

  const orders = readLocalOrders();
  let updatedOrder = null;

  const nextOrders = orders.map((order) => {
    if (String(order.id) === String(orderId)) {
      updatedOrder = {
        ...order,
        ...updates,
        updated_at: new Date().toISOString(),
      };

      return updatedOrder;
    }

    return order;
  });

  writeLocalOrders(nextOrders);

  return updatedOrder;
}
