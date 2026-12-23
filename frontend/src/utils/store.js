
import { API_BASE_URL, fetchWithTimeout, getAuthToken } from "./api.js";

const PRODUCT_STORAGE_KEY = "zaylo_products";
const USER_STORAGE_KEY = "zaylo_users";
const CACHE_TTL_MS = 45000;

const getResponseCache = new Map();
const inFlightRequests = new Map();

export function invalidateProductsCache() {
  getResponseCache.clear();
}

if (typeof window !== "undefined") {
  window.addEventListener("zaylo-products-updated", invalidateProductsCache);
}

// ==========================================
// AUTHENTICATION
// ==========================================

function getAccessToken() {
  return getAuthToken();
}

// ==========================================
// API ERROR HANDLER
// ==========================================

function getErrorMessage(data) {
  if (!data) return "Something went wrong.";

  if (typeof data === "string") {
    return data;
  }

  if (data.detail) {
    return data.detail;
  }

  if (data.error) {
    return data.error;
  }

  return Object.entries(data)
    .map(([key, value]) => {
      const message = Array.isArray(value)
        ? value.join(", ")
        : typeof value === "object"
          ? JSON.stringify(value)
          : String(value);

      return `${key}: ${message}`;
    })
    .join("\n");
}

// ==========================================
// COMMON API REQUEST
// ==========================================

async function performApiRequest(endpoint, options = {}) {
  const token = getAccessToken();

  const headers = {
    Accept: "application/json",
    ...(options.headers || {}),
  };

  const isFormData = options.body instanceof FormData;

  if (!isFormData && options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;

  try {
    response = await fetchWithTimeout(
      `${API_BASE_URL}${endpoint}`,
      {
        ...options,
        headers,
      },
      25000
    );
  } catch (error) {
    console.error("Backend connection error:", error);
    if (error?.isTimeout) {
      throw error;
    }
    throw new Error(
      "Unable to connect to the Zaylo server. Please check your connection and try again.",
      { cause: error }
    );
  }

  if (response.status === 204) {
    if (!response.ok) {
      throw new Error("Request failed.");
    }

    return null;
  }

  const contentType = response.headers.get("content-type") || "";

  let data;

  try {
    data = contentType.includes("application/json")
      ? await response.json()
      : await response.text();
  } catch {
    data = null;
  }

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error(
        "Login session expired or invalid. Please login again."
      );
    }

    if (response.status === 403) {
      throw new Error(
        "Permission denied. Admin account access is required."
      );
    }

    if (response.status === 404) {
      throw new Error("Requested product or API endpoint not found.");
    }

    throw new Error(getErrorMessage(data) || "Something went wrong.");
  }

  return data;
}

async function apiRequest(endpoint, options = {}) {
  const method = (options.method || "GET").toUpperCase();

  if (method !== "GET") {
    return performApiRequest(endpoint, options);
  }

  const cached = getResponseCache.get(endpoint);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.data;
  }

  if (inFlightRequests.has(endpoint)) {
    return inFlightRequests.get(endpoint);
  }

  const requestPromise = performApiRequest(endpoint, options)
    .then((data) => {
      getResponseCache.set(endpoint, { data, ts: Date.now() });
      return data;
    })
    .finally(() => {
      inFlightRequests.delete(endpoint);
    });

  inFlightRequests.set(endpoint, requestPromise);
  return requestPromise;
}

// ==========================================
// PRODUCT RESPONSE NORMALIZER
// Supports normal list and paginated DRF response
// ==========================================

function getProductArray(data) {
  if (Array.isArray(data)) {
    return data;
  }

  if (Array.isArray(data?.results)) {
    return data.results;
  }

  if (Array.isArray(data?.data)) {
    return data.data;
  }

  return [];
}

// ==========================================
// PRODUCT API
// ==========================================

// Fetch products
export async function fetchProducts() {
  const data = await apiRequest("/products/");

  return getProductArray(data);
}

// Fetch one product
export async function fetchProduct(productId) {
  return apiRequest(
    `/products/${encodeURIComponent(productId)}/`
  );
}

// Create product
export async function createProduct(formData) {
  if (!(formData instanceof FormData)) {
    throw new Error("Product data must be sent using FormData.");
  }

  const result = await apiRequest("/products/", {
    method: "POST",
    body: formData,
  });
  invalidateProductsCache();
  return result;
}

// Update product
export async function updateProduct(productId, formData) {
  if (!(formData instanceof FormData)) {
    throw new Error("Product data must be sent using FormData.");
  }

  const result = await apiRequest(
    `/products/${encodeURIComponent(productId)}/`,
    {
      method: "PATCH",
      body: formData,
    }
  );
  invalidateProductsCache();
  return result;
}

// Delete product
export async function deleteProduct(productId) {
  const result = await apiRequest(
    `/products/${encodeURIComponent(productId)}/`,
    {
      method: "DELETE",
    }
  );
  invalidateProductsCache();
  return result;
}

// ==========================================
// SPECIAL PRODUCT SECTIONS
// ==========================================

export async function fetchTrendingProducts() {
  const data = await apiRequest("/products/trending/");
  return getProductArray(data);
}

export async function fetchFlashDeals() {
  const data = await apiRequest("/products/flash-deals/");
  return getProductArray(data);
}

export async function fetchMostSharedDeals() {
  const data = await apiRequest("/products/most-shared/");
  return getProductArray(data);
}

export async function fetchTodayTopDeals() {
  const data = await apiRequest("/products/today-top-deals/");
  return getProductArray(data);
}

// ==========================================
// PRODUCT IMAGE API
// ==========================================

export async function fetchProductImages(productId) {
  return apiRequest(
    `/products/${encodeURIComponent(productId)}/images/`
  );
}

// ==========================================
// LEGACY LOCAL STORAGE HELPERS
// Kept only for components still using them.
// Product CRUD above uses Django backend.
// ==========================================

function readArray(keys, searchWord) {
  try {
    if (typeof window === "undefined") return [];

    for (const key of keys) {
      const value = localStorage.getItem(key);

      if (value) {
        const parsed = JSON.parse(value);

        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    }

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);

      if (!key || !key.toLowerCase().includes(searchWord)) {
        continue;
      }

      try {
        const parsed = JSON.parse(localStorage.getItem(key));

        if (Array.isArray(parsed)) {
          return parsed;
        }
      } catch {
        // Ignore invalid storage values.
      }
    }

    return [];
  } catch (error) {
    console.error("Storage read error:", error);
    return [];
  }
}

export function readProducts() {
  return readArray(
    [PRODUCT_STORAGE_KEY, "products"],
    "product"
  );
}

export function readUsers() {
  return readArray(
    [USER_STORAGE_KEY, "users"],
    "user"
  );
}

export function writeProducts(products) {
  if (!Array.isArray(products)) {
    throw new Error("Products must be an array.");
  }

  localStorage.setItem(
    PRODUCT_STORAGE_KEY,
    JSON.stringify(products)
  );

  window.dispatchEvent(new Event("zaylo-products-updated"));
}

export function writeUsers(users) {
  if (!Array.isArray(users)) {
    throw new Error("Users must be an array.");
  }

  localStorage.setItem(
    USER_STORAGE_KEY,
    JSON.stringify(users)
  );
}
