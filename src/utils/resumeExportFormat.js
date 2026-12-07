import {
  displayContactLinkValue,
  toGithubUrl,
  toLinkedInUrl,
  toWebsiteUrl,
} from "./resumeContactUrls.js";

export const norm = (v) => (typeof v === "string" ? v.trim() : "");

export const getEduProgram = (edu) =>
  (edu?.program || edu?.degree || edu?.area || edu?.studyType || "").trim() || "";
export const getEduSchool = (edu) =>
  (edu?.school || edu?.institution || edu?.university || edu?.college || "").trim() || "";
export const getEduLocation = (edu) => (edu?.location || edu?.city || "").trim() || "";
export const getEduStart = (edu) => (edu?.start || edu?.startDate || "").trim() || "";
export const getEduEnd = (edu) => (edu?.end || edu?.endDate || "").trim() || "";

export const EXPORT_SECTION = {
  SUMMARY: "SUMMARY",
  SKILLS: "TECHNICAL SKILLS",
  EXPERIENCE: "EXPERIENCE",
  PROJECTS: "PROJECTS",
  EDUCATION: "EDUCATION",
  CERTIFICATES: "CERTIFICATIONS",
};

export const hasSummary = (data) => norm(data?.tailored_summary).length > 0;

export const getNonEmptyExperiences = (data) => {
  const list = Array.isArray(data?.tailored_experience) ? data.tailored_experience : [];
  return list.filter((exp) => {
    if (!exp || typeof exp !== "object") return false;
    const hl = (exp.highlights || []).filter((h) => norm(h));
    return (
      norm(exp.company) ||
      norm(exp.title) ||
      norm(exp.location) ||
      norm(exp.start) ||
      norm(exp.end) ||
      hl.length > 0
    );
  });
};

export const hasExperience = (data) => getNonEmptyExperiences(data).length > 0;

export const getSkillsEntries = (data) => {
  const skills = data?.tailored_skills;
  if (!skills || typeof skills !== "object" || Array.isArray(skills)) return [];
  return Object.entries(skills).filter(([cat, arr]) => {
    if (!norm(cat)) return false;
    const list = Array.isArray(arr) ? arr : [];
    return list.some((s) => norm(s));
  });
};

export const hasSkills = (data) => getSkillsEntries(data).length > 0;

export const getNonEmptyProjects = (data) => {
  const list = Array.isArray(data?.projects) ? data.projects : [];
  return list.filter((proj) => {
    if (!proj || typeof proj !== "object") return false;
    const techArr = Array.isArray(proj.tech)
      ? proj.tech.filter((t) => norm(t))
      : norm(proj.tech)
        ? [String(proj.tech).trim()]
        : [];
    const hl = (proj.highlights || []).filter((h) => norm(h));
    return norm(proj.title) || techArr.length > 0 || hl.length > 0;
  });
};

export const hasProjects = (data) => getNonEmptyProjects(data).length > 0;

export const getNonEmptyEducation = (data) => {
  const eduArray = Array.isArray(data?.education)
    ? data.education
    : Object.values(data?.education || {});
  return eduArray.filter((edu) => {
    const program = getEduProgram(edu);
    const school = getEduSchool(edu);
    const location = getEduLocation(edu);
    const start = getEduStart(edu);
    const end = getEduEnd(edu);
    const highlights = Array.isArray(edu?.highlights) ? edu.highlights.filter((h) => norm(h)) : [];
    return !!(program || school || location || start || end || highlights.length);
  });
};

export const hasEducation = (data) => getNonEmptyEducation(data).length > 0;

export const getNonEmptyCertificates = (data) => {
  const list = Array.isArray(data?.tailored_certificates) ? data.tailored_certificates : [];
  return list.filter((c) => norm(typeof c === "string" ? c : String(c ?? "")));
};

export const hasCertificates = (data) => getNonEmptyCertificates(data).length > 0;

/** Second header line under name (reference PDF pattern). */
export const getResumeHeadline = (data) => {
  const explicit =
    norm(data?.headline) || norm(data?.tagline) || norm(data?.label) || norm(data?.contact?.headline);
  if (explicit) return explicit;
  const exps = getNonEmptyExperiences(data);
  return exps[0]?.title ? norm(exps[0].title) : "";
};

export const isUrlLikeHighlight = (text) => {
  const t = norm(text);
  if (!t) return false;
  return (
    /^https?:\/\//i.test(t) ||
    /^(App Store|Google Play|Website|Live demo|Demo):/i.test(t) ||
    /^www\./i.test(t)
  );
};

/** Split project highlights into link lines vs bullet body (reference PDF). */
export const partitionProjectHighlights = (highlights) => {
  const urlLines = [];
  const bullets = [];
  (highlights || []).forEach((hl) => {
    const t = norm(hl);
    if (!t) return;
    if (isUrlLikeHighlight(t)) urlLines.push(t);
    else bullets.push(t);
  });
  return { urlLines, bullets };
};

export const formatProjectTechSuffix = (proj) => {
  const raw = Array.isArray(proj?.tech)
    ? proj.tech.filter((t) => norm(t)).join(", ")
    : norm(proj?.tech)
      ? String(proj.tech).trim()
      : "";
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw)) return raw;
  return raw.replace(/^Tech:\s*/i, "");
};

export const formatProjectHeading = (proj) => {
  const title = norm(proj?.title);
  const suffix = formatProjectTechSuffix(proj);
  if (!title) return suffix;
  if (!suffix) return title;
  if (/^https?:\/\//i.test(suffix)) return `${title} | ${suffix}`;
  return `${title} | ${suffix}`;
};

export const formatExperienceRoleLine = (exp) => {
  const parts = [exp?.title, exp?.company, exp?.location].map((p) => norm(p)).filter(Boolean);
  return parts.join(" | ");
};

export const formatExperienceDates = (exp) => {
  const start = norm(exp?.start);
  const end = norm(exp?.end);
  if (!start && !end) return "";
  return `${start} – ${end}`;
};

export const formatEducationProgramLine = (edu) => norm(getEduProgram(edu));

export const formatEducationDates = (edu) => {
  const start = getEduStart(edu);
  const end = getEduEnd(edu);
  if (!start && !end) return "";
  return `${start} – ${end}`;
};

export const formatEducationSchoolLine = (edu) => {
  const school = getEduSchool(edu);
  const location = getEduLocation(edu);
  if (!school) return location;
  if (!location) return school;
  return `${school}, ${location}`;
};

/**
 * Contact block: line 1 = location | email | phone | website;
 * line 2 = LinkedIn: user | GitHub: user (reference PDF).
 */
export const buildContactLines = (contact) => {
  const c = contact || {};
  const line1 = [];
  const push = (arr, item) => {
    if (item?.text) arr.push(item);
  };

  if (norm(c.location)) push(line1, { text: c.location.trim(), url: null });
  if (norm(c.email)) push(line1, { text: c.email.trim(), url: null });
  if (norm(c.phone)) push(line1, { text: c.phone.trim(), url: null });
  if (norm(c.website)) {
    const t = c.website.trim();
    push(line1, { text: displayContactLinkValue("website", t) || t, url: toWebsiteUrl(t) });
  }

  const line2 = [];
  if (norm(c.linkedin)) {
    const user = displayContactLinkValue("linkedin", c.linkedin);
    push(line2, {
      text: `LinkedIn: ${user}`,
      url: toLinkedInUrl(c.linkedin),
    });
  }
  if (norm(c.github)) {
    const user = displayContactLinkValue("github", c.github);
    push(line2, {
      text: `GitHub: ${user}`,
      url: toGithubUrl(c.github),
    });
  }

  return { line1, line2 };
};

export const PDF_BULLET = "•";