import { Timestamp, doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "./firebase.js";

const LOCAL_KEY_PREFIX = "exportReviewSubmitted_";

function localSubmittedFlag(uid) {
  if (typeof window === "undefined" || !uid) return false;
  return localStorage.getItem(`${LOCAL_KEY_PREFIX}${uid}`) === "1";
}

function setLocalSubmittedFlag(uid) {
  if (typeof window === "undefined" || !uid) return;
  localStorage.setItem(`${LOCAL_KEY_PREFIX}${uid}`, "1");
}

/**
 * True if user already left an export review in Firestore (or local cache after success).
 */
export async function hasSubmittedExportReview(uid) {
  if (!uid) return false;
  if (localSubmittedFlag(uid)) return true;

  try {
    const snap = await getDoc(doc(db, "exportReviews", uid));
    if (snap.exists()) {
      setLocalSubmittedFlag(uid);
      return true;
    }
    return false;
  } catch (error) {
    throw new Error(
      error?.message || "Could not load your review status. Try again.",
    );
  }
}

/**
 * Saves one export review per user. Idempotent if doc already exists.
 */
export async function submitExportReview({ uid, email, rating, comment }) {
  if (!uid) {
    throw new Error("Sign in to submit feedback.");
  }
  const normalizedRating = Number(rating);
  if (!Number.isInteger(normalizedRating) || normalizedRating < 1 || normalizedRating > 5) {
    throw new Error("Pick a rating from 1 to 5.");
  }

  const payload = {
    userId: uid,
    email: typeof email === "string" ? email.toLowerCase() : "",
    rating: normalizedRating,
    comment: typeof comment === "string" ? comment.trim().slice(0, 500) : "",
    createdAt: Timestamp.now(),
    source: "export",
  };

  try {
    const ref = doc(db, "exportReviews", uid);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      setLocalSubmittedFlag(uid);
      return;
    }
    await setDoc(ref, payload);
    setLocalSubmittedFlag(uid);
  } catch (error) {
    const code = error?.code;
    if (code === "permission-denied") {
      throw new Error("Could not save feedback. Check your connection and try again.");
    }
    if (code === "already-exists") {
      setLocalSubmittedFlag(uid);
      return;
    }
    throw new Error(error?.message || "Could not save feedback. Try again.");
  }
}