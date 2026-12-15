const PROD_BACKEND_URL = "https://ecommerce-final-1-lemn.onrender.com";
const LOCAL_BACKEND_URL = "http://127.0.0.1:8000";

const isLocalHost =
  typeof window !== "undefined" &&
  ["localhost", "127.0.0.1"].includes(window.location.hostname);

const DEFAULT_BACKEND_URL = isLocalHost
  ? LOCAL_BACKEND_URL
  : PROD_BACKEND_URL;

const rawBackendUrl = (
  import.meta.env.VITE_API_BASE_URL || DEFAULT_BACKEND_URL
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
