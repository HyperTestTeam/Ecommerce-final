const REFERRAL_STORAGE_KEY = "zaylo_affiliate_referrals";
const POST_LOGIN_REDIRECT_KEY = "zaylo_post_login_redirect";
const REFERRAL_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function readReferralStore() {
  try {
    const raw = localStorage.getItem(REFERRAL_STORAGE_KEY);
    if (!raw) return { byProduct: {}, latest: null };
    const parsed = JSON.parse(raw);
    return {
      byProduct: parsed?.byProduct && typeof parsed.byProduct === "object" ? parsed.byProduct : {},
      latest: parsed?.latest || null,
    };
  } catch {
    return { byProduct: {}, latest: null };
  }
}

function writeReferralStore(store) {
  try {
    localStorage.setItem(REFERRAL_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage errors
  }
}

function isFreshReferral(entry, now = Date.now()) {
  if (!entry || typeof entry !== "object") return false;
  const hasIds = Boolean(
    entry.affiliate_membership_id ||
      entry.affiliate_link_token ||
      entry.affiliate_ref
  );
  if (!hasIds) return false;
  const capturedAt = Number(entry.captured_at || 0);
  if (!capturedAt) return true;
  return now - capturedAt <= REFERRAL_TTL_MS;
}

function extractProductIdFromPath(pathname = "") {
  const match = String(pathname || "").match(/^\/products?\/([^/]+)/i);
  if (!match || !match[1]) return "";
  try {
    return decodeURIComponent(match[1]).trim();
  } catch {
    return match[1].trim();
  }
}

/**
 * Capture affiliate query parameters (?aff_member=..., ?aff_token=..., ?ref=...)
 * from the landing URL and persist them across login, browsing, and checkout.
 */
export function captureReferralFromUrl(pathname = "", search = "") {
  const params = new URLSearchParams(search || "");
  const affMember = (params.get("aff_member") || "").trim().toUpperCase();
  const affToken = (params.get("aff_token") || "").trim();
  const ref = (params.get("ref") || affToken || "").trim();

  if (!affMember && !affToken && !ref) {
    return null;
  }

  const productId = extractProductIdFromPath(pathname);
  const entry = {
    affiliate_membership_id: affMember,
    affiliate_link_token: affToken || ref,
    affiliate_ref: ref || affToken,
    product_id: productId,
    captured_at: Date.now(),
  };

  const store = readReferralStore();
  if (productId) {
    store.byProduct[productId] = entry;
  }
  store.latest = entry;
  writeReferralStore(store);
  return entry;
}

/**
 * Return matching affiliate attribution fields for an order being placed.
 */
export function getOrderReferralMetadata(cartItems = []) {
  const store = readReferralStore();
  const now = Date.now();

  if (Array.isArray(cartItems)) {
    for (const item of cartItems) {
      const candidates = [
        item?.product_id,
        item?.productId,
        item?.id,
      ]
        .filter((v) => v !== undefined && v !== null && String(v).trim() !== "")
        .map((v) => String(v).trim());

      for (const candidate of candidates) {
        const matched = store.byProduct[candidate];
        if (isFreshReferral(matched, now)) {
          return {
            affiliate_membership_id: matched.affiliate_membership_id || "",
            affiliate_link_token: matched.affiliate_link_token || "",
            affiliate_ref: matched.affiliate_ref || "",
          };
        }
      }
    }
  }

  if (isFreshReferral(store.latest, now)) {
    return {
      affiliate_membership_id: store.latest.affiliate_membership_id || "",
      affiliate_link_token: store.latest.affiliate_link_token || "",
      affiliate_ref: store.latest.affiliate_ref || "",
    };
  }

  return null;
}

/**
 * Clear used referral attribution after a referred order is placed.
 */
export function clearReferralAttribution() {
  try {
    localStorage.removeItem(REFERRAL_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function normalizeCustomerRedirect(rawPath, fallback = "/home") {
  const value = String(rawPath || "").trim();
  if (
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value === "/" ||
    value.startsWith("/login") ||
    value.startsWith("/signup") ||
    value.startsWith("/admin")
  ) {
    return fallback;
  }
  return value;
}

export function savePostLoginRedirect(pathname = "", search = "") {
  const combined = `${pathname || ""}${search || ""}`;
  const safe = normalizeCustomerRedirect(combined, "");
  if (!safe) return;
  try {
    sessionStorage.setItem(POST_LOGIN_REDIRECT_KEY, safe);
  } catch {
    // Ignore storage errors
  }
}

export function peekPostLoginRedirect(fallback = "/home") {
  try {
    const raw = sessionStorage.getItem(POST_LOGIN_REDIRECT_KEY);
    return normalizeCustomerRedirect(raw, fallback);
  } catch {
    return fallback;
  }
}

export function consumePostLoginRedirect(fallback = "/home") {
  const target = peekPostLoginRedirect(fallback);
  try {
    sessionStorage.removeItem(POST_LOGIN_REDIRECT_KEY);
  } catch {
    // Ignore storage errors
  }
  return target;
}
