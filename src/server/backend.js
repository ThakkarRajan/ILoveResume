const LOCAL_BACKEND =
  "http://127.0.0.1:5001/resumecreation-fbc67/us-central1/backend";
const PROD_BACKEND =
  "https://us-central1-resumecreation-fbc67.cloudfunctions.net/backend";

/** Retired hosts that lack /extract-from-url and other Gen2 routes. */
const STALE_BACKEND_HOSTS = new Set([
  "jobdraftai-backend-production.up.railway.app",
  "airesumepro-backend.onrender.com",
]);

function normalizeSecret(value) {
  let t = String(value ?? "").trim();
  if (
    (t.startsWith("'") && t.endsWith("'")) ||
    (t.startsWith('"') && t.endsWith('"'))
  ) {
    t = t.slice(1, -1);
  }
  return t;
}

function normalizeBaseUrl(value) {
  return String(value ?? "").trim().replace(/\/$/, "");
}

function isStaleBackendBase(base) {
  try {
    return STALE_BACKEND_HOSTS.has(new URL(base).hostname.toLowerCase());
  } catch {
    return false;
  }
}

function isLocalBackendBase(base) {
  try {
    const host = new URL(base).hostname.toLowerCase();
    return host === "localhost" || host === "127.0.0.1" || host === "::1";
  } catch {
    return false;
  }
}

/** App Hosting placeholder — not the Gen2 API. */
function isPlaceholderAppHostingBase(base) {
  try {
    const host = new URL(base).hostname.toLowerCase();
    return host.endsWith(".hosted.app") && host.includes("iloveresumes");
  } catch {
    return false;
  }
}

function pickBackendBase(candidate) {
  const base = normalizeBaseUrl(candidate);
  if (!base) return "";
  if (process.env.NODE_ENV === "production") {
    if (
      isStaleBackendBase(base) ||
      isLocalBackendBase(base) ||
      isPlaceholderAppHostingBase(base)
    ) {
      console.warn(
        `Ignoring BACKEND_API_BASE (${base}) in production; using Cloud Functions (${PROD_BACKEND})`
      );
      return PROD_BACKEND;
    }
  }
  return base;
}

/**
 * Server-only backend URL + shared secret headers.
 * Prefer BACKEND_API_BASE / BACKEND_API_SECRET (never NEXT_PUBLIC_*).
 * Development default → local Cloud Functions emulator; production → Cloud Functions.
 */
export function getBackendBase() {
  const explicit = pickBackendBase(
    process.env.BACKEND_API_BASE || process.env.API_BASE || ""
  );
  if (explicit) {
    return explicit;
  }

  if (process.env.NODE_ENV === "development") {
    const legacy = pickBackendBase(process.env.NEXT_PUBLIC_API_BASE || "");
    if (legacy) return legacy;
    return LOCAL_BACKEND;
  }

  // Production: only explicit server env (never NEXT_PUBLIC_* — often stale Railway URLs on Vercel)
  return PROD_BACKEND;
}

/**
 * Headers for Next → Cloud Functions. Secret stays server-side only.
 * @param {Record<string, string>} [extra]
 */
export function backendHeaders(extra = {}) {
  const secret = normalizeSecret(
    process.env.BACKEND_API_SECRET || process.env.BACKEND_API_KEY || ""
  );
  const headers = { ...extra };
  if (secret) {
    headers["X-Backend-Secret"] = secret;
  } else if (process.env.NODE_ENV === "development") {
    console.warn(
      "BACKEND_API_SECRET missing in .env.local — Cloud Functions will return 401"
    );
  } else {
    console.error(
      "BACKEND_API_SECRET missing in production — Cloud Functions will return 401"
    );
  }
  return headers;
}
