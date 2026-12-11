import { getAdditionalUserInfo } from "firebase/auth";

/** Push a GTM dataLayer event (configure GA4 tags in GTM container GTM-TCR8JMD4). */
export function pushDataLayer(payload) {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(payload);
}

/** After successful Google sign-in — fires GA4 `sign_up` or `login`. */
export function trackAuthSuccess(authResult) {
  let isNewUser = false;
  try {
    if (authResult) {
      isNewUser = Boolean(getAdditionalUserInfo(authResult)?.isNewUser);
    }
  } catch {
    /* optional metadata */
  }
  pushDataLayer({
    event: isNewUser ? "sign_up" : "login",
    method: "Google",
  });
}

/** Successful Word or PDF file download on /word-download. */
export function trackResumeExport(format) {
  pushDataLayer({
    event: "resume_export",
    export_format: format,
  });
}

/** AI tailoring finished and user is sent to the editor. */
export function trackResumeTailorComplete() {
  pushDataLayer({
    event: "resume_tailor_complete",
  });
}