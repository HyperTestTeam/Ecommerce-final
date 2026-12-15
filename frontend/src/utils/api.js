const DEFAULT_BACKEND_URL = "https://ecommerce-final-1-lemn.onrender.com";

export const BACKEND_URL = (
  import.meta.env.VITE_API_BASE_URL || DEFAULT_BACKEND_URL
).replace(/\/+$/, "");

export const API_BASE_URL = `${BACKEND_URL}/api`;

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
