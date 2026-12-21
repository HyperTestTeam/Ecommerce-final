
const PROD_BACKEND_URL = "https://ecommerce-final-1-lemn.onrender.com";

const rawBackendUrl = (
  import.meta.env.VITE_API_BASE_URL || PROD_BACKEND_URL
)
  .trim()
  .replace(/\/+$/, "");

export const BACKEND_URL = rawBackendUrl.replace(/\/api$/i, "");

export const API_BASE_URL = `${BACKEND_URL}/api`;

// ==========================================
// SIGNUP API
// ==========================================

export const SIGNUP_API_URL = `${API_BASE_URL}/users/register/`;

/**
 * Register new user
 */
export async function signupUser(signupData) {
  const response = await fetch(SIGNUP_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(signupData),
  });

  const responseText = await response.text();

  let data = {};

  try {
    data = responseText ? JSON.parse(responseText) : {};
  } catch {
    console.error("Signup API returned non-JSON response:", responseText);

    throw new Error(
      `Invalid server response. HTTP Status: ${response.status}`
    );
  }

  return {
    response,
    data,
  };
}

// ==========================================
// TOKEN STORAGE KEYS
// ==========================================

const ACCESS_KEYS = [
  "zaylo_access_token",
  "access",
];

const REFRESH_KEYS = [
  "zaylo_refresh_token",
  "refresh",
];

// Prevent multiple refresh requests at the same time
let refreshPromise = null;

// ==========================================
// GET ACCESS TOKEN
// ==========================================

export function getAuthToken() {
  if (typeof window === "undefined") return null;

  for (const key of ACCESS_KEYS) {
    const token =
      sessionStorage.getItem(key) ||
      localStorage.getItem(key);

    if (token) return token;
  }

  return null;
}

// ==========================================
// GET REFRESH TOKEN
// ==========================================

export function getRefreshToken() {
  if (typeof window === "undefined") return null;

  for (const key of REFRESH_KEYS) {
    const token =
      localStorage.getItem(key) ||
      sessionStorage.getItem(key);

    if (token) return token;
  }

  return null;
}

// ==========================================
// SAVE REFRESHED ACCESS TOKEN
// ==========================================

function saveAccessToken(token) {
  if (!token) return;

  const useSessionStorage =
    sessionStorage.getItem("zaylo_access_token") !== null;

  const storage = useSessionStorage
    ? sessionStorage
    : localStorage;

  storage.setItem(
    useSessionStorage ? "zaylo_access_token" : "access",
    token
  );
}

// ==========================================
// REFRESH EXPIRED ACCESS TOKEN
// ==========================================

export async function refreshAccessToken() {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    const refresh = getRefreshToken();

    if (!refresh) {
      throw new Error("Refresh token not found");
    }

    const response = await fetch(
      `${API_BASE_URL}/token/refresh/`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ refresh }),
      }
    );

    const data = await response.json().catch(() => ({}));

    if (!response.ok || !data.access) {
      throw new Error(
        data.detail || "Unable to refresh session"
      );
    }

    saveAccessToken(data.access);

    return data.access;
  })();

  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
}

// ==========================================
// AUTH FETCH
// Automatically refresh JWT after 401
// ==========================================

export async function authFetch(url, options = {}) {
  const makeRequest = (token) => {
    const headers = new Headers(options.headers || {});

    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    return fetch(url, {
      ...options,
      headers,
    });
  };

  let response = await makeRequest(getAuthToken());

  if (response.status !== 401) {
    return response;
  }

  try {
    const newAccessToken = await refreshAccessToken();

    response = await makeRequest(newAccessToken);

    return response;
  } catch (error) {
    console.error("JWT refresh failed:", error);
    return response;
  }
}

// ==========================================
// RESOLVE MEDIA URL
// ==========================================

export function resolveMediaUrl(path) {
  if (!path || typeof path !== "string") return "";

  if (
    path.startsWith("http") ||
    path.startsWith("data:")
  ) {
    return path;
  }

  return `${BACKEND_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}
