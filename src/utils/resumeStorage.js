import { Timestamp, doc, setDoc } from "firebase/firestore";
import { db } from "./firebase.js";

/** Stable id per tailor run / stored PDF */
export function createSubmissionId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `sub_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function resumeStorageObjectPath(uid, submissionId) {
  return `users/${uid}/resumes/${submissionId}.pdf`;
}

export function legacyResumeFolderPrefix(email) {
  return `resumes/${email.toLowerCase()}/`;
}

export function legacyResumeObjectPath(email, fileName) {
  return `${legacyResumeFolderPrefix(email)}${fileName}`;
}

export function resumeUploadMetadata({ uid, submissionId, displayFileName }) {
  return {
    userId: uid,
    submissionId,
    originalFileName: displayFileName,
    uploadedAt: new Date().toISOString(),
    source: "iloveresumes-tailor",
  };
}

/**
 * Top-level doc for Firebase Console filters (userId, sourceType, createdAt, status).
 * Also mirrored under submissions/{email}/entries for legacy UI paths.
 */
export async function recordResumeSubmission({
  submissionId,
  uid,
  email,
  jobText,
  sourceType,
  displayFileName,
  storagePath = "",
  resumeUrl = "",
  resumeText = "",
  status = "completed",
}) {
  const normalizedEmail = email?.toLowerCase?.() || "";
  if (!submissionId || !uid || !normalizedEmail) return;

  const createdAt = Timestamp.now();
  const payload = {
    submissionId,
    userId: uid,
    email: normalizedEmail,
    sourceType,
    status,
    displayFileName: displayFileName || "",
    fileName: displayFileName || "",
    storagePath: storagePath || "",
    resumeUrl: resumeUrl || "",
    jobText: typeof jobText === "string" ? jobText : "",
    jobTextPreview:
      typeof jobText === "string" ? jobText.trim().slice(0, 240) : "",
    uploadedAt: createdAt,
    createdAt,
  };
  if (sourceType === "text" && resumeText) {
    payload.resumeText = resumeText;
  }

  await setDoc(doc(db, "resumeSubmissions", submissionId), payload, {
    merge: false,
  });

  await setDoc(
    doc(db, "submissions", normalizedEmail, "entries", submissionId),
    payload,
    { merge: false },
  );
}