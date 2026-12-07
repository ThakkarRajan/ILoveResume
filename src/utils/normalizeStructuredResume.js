import { normalizeResumeContact } from "./resumeContactUrls.js";

const toArray = (v) => (!v ? [] : Array.isArray(v) ? v : Object.values(v));

const normEdu = (edu) => {
  if (!edu || typeof edu !== "object") {
    return { program: "", school: "", location: "", start: "", end: "", highlights: ["", ""] };
  }
  return {
    program: (edu.program || edu.degree || edu.area || edu.studyType || "").trim(),
    school: (edu.school || edu.institution || edu.university || edu.college || "").trim(),
    location: (edu.location || edu.city || "").trim(),
    start: (edu.start || edu.startDate || "").trim(),
    end: (edu.end || edu.endDate || "").trim(),
    highlights: Array.isArray(edu.highlights)
      ? edu.highlights
      : edu.courses
        ? [].concat(edu.courses)
        : ["", ""],
  };
};

/**
 * Map /process-text `structured` to editor/export shape (tailored_* field names).
 * Preserves extras: keyword_analysis, fit_assessment, suggested_additions.
 */
export function normalizeStructuredResume(structured) {
  if (!structured || typeof structured !== "object") return null;

  const s = { ...structured };

  if (s.summary != null && s.tailored_summary == null) s.tailored_summary = s.summary;
  if (s.skills != null && s.tailored_skills == null) s.tailored_skills = s.skills;
  if (s.experience != null && s.tailored_experience == null) s.tailored_experience = s.experience;
  if (s.certificates != null && s.tailored_certificates == null) {
    s.tailored_certificates = s.certificates;
  }

  s.education = toArray(s.education).map(normEdu);
  s.tailored_experience = toArray(s.tailored_experience);
  s.projects = toArray(s.projects);
  s.contact = normalizeResumeContact(s.contact);

  return s;
}