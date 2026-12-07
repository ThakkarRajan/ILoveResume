const LOCAL_BACKEND =
  "http://127.0.0.1:5001/resumecreation-fbc67/us-central1/backend";
const PROD_BACKEND =
  "https://us-central1-resumecreation-fbc67.cloudfunctions.net/backend";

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

/** Vercel sets VERCEL=1 even when NODE_ENV was overridden in the dashboard. */
function isDeployedRuntime() {
  return (
    process.env.VERCEL === "1" || process.env.NODE_ENV === "production"
  );
}

function isLocalDevMachine() {
  return process.env.NODE_ENV === "development" && !isDeployedRuntime();
}

function isLocalBackendBase(base) {
  try {
    const host = new URL(base).hostname.toLowerCase();
    return host === "localhost" || host === "127.0.0.1" || host === "::1";
  } catch {
    return false;
  }
}

function isGen2BackendBase(base) {
  try {
    const u = new URL(base);
    const path = u.pathname.replace(/\/$/, "").toLowerCase();
    return (
      u.hostname.toLowerCase().endsWith(".cloudfunctions.net") &&
      (path === "/backend" || path.endsWith("/backend"))
    );
  } catch {
    return false;
  }
}

function useLocalEmulator() {
  return String(process.env.BACKEND_USE_EMULATOR ?? "")
    .trim()
    .toLowerCase() === "true";
}

function pickBackendBase(candidate) {
  const base = normalizeBaseUrl(candidate);
  if (!base) return "";

  if (isDeployedRuntime()) {
    if (isGen2BackendBase(base)) {
      return base;
    }
    console.warn(
      `Ignoring BACKEND_API_BASE (${base}) on deployed runtime; using Cloud Functions (${PROD_BACKEND})`
    );
    return PROD_BACKEND;
  }

  if (
    isLocalDevMachine() &&
    isLocalBackendBase(base) &&
    !useLocalEmulator()
  ) {
    console.warn(
      `Ignoring local BACKEND_API_BASE (${base}); set BACKEND_USE_EMULATOR=true and run Firebase emulators, or unset BACKEND_API_BASE to use Cloud Functions (${PROD_BACKEND})`
    );
    return PROD_BACKEND;
  }

  return base;
}

/**
 * Server-only backend URL + shared secret headers.
 * Prefer BACKEND_API_BASE / BACKEND_API_SECRET (never NEXT_PUBLIC_*).
 */
export function getBackendBase() {
  const explicit = pickBackendBase(
    process.env.BACKEND_URL ||
      process.env.BACKEND_API_BASE ||
      process.env.API_BASE ||
      ""
  );
  if (explicit) {
    return explicit;
  }

  if (isLocalDevMachine()) {
    const legacy = pickBackendBase(process.env.NEXT_PUBLIC_API_BASE || "");
    if (legacy) return legacy;
    return useLocalEmulator() ? LOCAL_BACKEND : PROD_BACKEND;
  }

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
  } else if (isLocalDevMachine()) {
    console.warn(
      "BACKEND_API_SECRET missing in .env.local — Cloud Functions will return 401"
    );
  } else {
    console.error(
      "BACKEND_API_SECRET missing on deployed runtime — Cloud Functions will return 401"
    );
  }
  return headers;
}