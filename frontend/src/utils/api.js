const PROD_BACKEND_URL = "https://ecommerce-final-1-lemn.onrender.com";

const rawBackendUrl = (
  import.meta.env.VITE_API_BASE_URL || PROD_BACKEND_URL
)
  .trim()
  .replace(/\/+$/, "");

export const BACKEND_URL = rawBackendUrl.replace(/\/api$/i, "");

export const API_BASE_URL = `${BACKEND_URL}/api`;

/**
 * Retrieve the active JWT access token across sessionStorage and localStorage.
 */
export function getAuthToken() {
  if (typeof window === "undefined") return null;

  return (
    sessionStorage.getItem("zaylo_access_token") ||
    localStorage.getItem("access") ||
    localStorage.getItem("zaylo_access_token") ||
    null
  );
}

let refreshPromise = null;

function getRefreshToken() {
  if (typeof window === "undefined") return null;

  return (
    sessionStorage.getItem("zaylo_refresh_token") ||
    localStorage.getItem("refresh") ||
    null
  );
}

function saveAccessToken(token) {
  if (typeof window === "undefined") return;

  sessionStorage.setItem("zaylo_access_token", token);
  localStorage.setItem("access", token);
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
          Accept: "application/json",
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

/**
 * Resolve a relative or absolute media path against the configured backend URL.
 */
export function resolveMediaUrl(path) {
  if (!path || typeof path !== "string") return "";

  if (path.startsWith("http") || path.startsWith("data:")) {
    return path;
  }

  return `${BACKEND_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}

// ==========================================
// FETCH WITH TIMEOUT
// ==========================================

export async function fetchWithTimeout(
  url,
  options = {},
  timeout = 15000
) {
  const controller = new AbortController();
  const externalSignal = options.signal;

  const onExternalAbort = () => controller.abort();

  if (externalSignal?.aborted) {
    controller.abort();
  } else {
    externalSignal?.addEventListener(
      "abort",
      onExternalAbort,
      { once: true }
    );
  }

  let timedOut = false;

  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeout);

  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } catch (error) {
    if (timedOut) {
      const timeoutError = new Error(
        `Request timed out after ${timeout / 1000} seconds`
      );

      timeoutError.isTimeout = true;
      throw timeoutError;
    }

    throw error;
  } finally {
    clearTimeout(timeoutId);

    externalSignal?.removeEventListener(
      "abort",
      onExternalAbort
    );
  }
}

export async function signupUser(signupData) {
  const response = await fetchWithTimeout(
    `${API_BASE_URL}/users/register/`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(signupData),
    }
  );
  const data = await response.json().catch(() => ({}));

  return { response, data };
}

// ==========================================
// BACKEND WARM UP
// ==========================================

export async function warmUpBackend() {
  try {
    const response = await fetchWithTimeout(
      `${BACKEND_URL}/`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
        },
      },
      20000
    );

    return response.ok;
  } catch (error) {
    console.warn(
      "Backend warm-up failed:",
      error.message
    );

    return false;
  }
}
