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

/**
 * Fetch wrapper with an AbortController timeout so pages and buttons never stay stuck loading.
 */
export async function fetchWithTimeout(url, options = {}, timeoutMs = 25000) {
  const controller = new AbortController();
  const externalSignal = options.signal;

  if (externalSignal?.aborted) {
    controller.abort();
  }

  const onExternalAbort = () => controller.abort();
  externalSignal?.addEventListener?.("abort", onExternalAbort, { once: true });

  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } catch (err) {
    if (timedOut) {
      const timeoutError = new Error(
        "Server is taking too long to respond (waking up). Please try again."
      );
      timeoutError.isTimeout = true;
      throw timeoutError;
    }
    throw err;
  } finally {
    clearTimeout(timer);
    externalSignal?.removeEventListener?.("abort", onExternalAbort);
  }
}

let lastWarmUpAt = 0;

/**
 * Silently ping the backend health endpoint on app mount so Render wakes up early.
 */
export function warmUpBackend() {
  if (typeof window === "undefined") return;
  const now = Date.now();
  if (now - lastWarmUpAt < 90000) return;
  lastWarmUpAt = now;

  fetchWithTimeout(`${BACKEND_URL}/`, { method: "GET" }, 15000).catch(() => {});
}
