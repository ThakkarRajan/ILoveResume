/** Backend stores handles; frontend builds full URLs for links + PDF. */

export const CONTACT_LINK_FIELDS = {
  github: {
    prefix: "https://github.com/",
    placeholder: "write your username",
  },
  linkedin: {
    prefix: "https://www.linkedin.com/in/",
    placeholder: "write your username",
  },
  website: {
    prefix: "https://",
    placeholder: "write your website link",
  },
};

/** @param {"linkedin" | "github" | "website"} kind */
export function contactHref(kind, raw) {
  const v = String(raw ?? "").trim();
  if (!v) return null;
  if (/^https?:\/\//i.test(v)) return v;
  if (kind === "linkedin") {
    const slug = v.replace(/^\/+/, "");
    return slug ? `https://www.linkedin.com/in/${slug}` : null;
  }
  if (kind === "github") {
    const user = v.replace(/^@/, "").replace(/^\/+/, "");
    return user ? `https://github.com/${user}` : null;
  }
  const host = v.replace(/^\/+/, "");
  return host ? `https://${host}` : null;
}

export const stripGithubUsername = (val) => {
  if (!val || typeof val !== "string") return "";
  return val
    .trim()
    .replace(/^https?:\/\/(www\.)?github\.com\/?/i, "")
    .replace(/^github\.com\/?/i, "")
    .replace(/^@/, "")
    .replace(/\/+$/, "");
};

export const stripLinkedInUsername = (val) => {
  if (!val || typeof val !== "string") return "";
  return val
    .trim()
    .replace(/^https?:\/\/(www\.)?linkedin\.com\/in\/?/i, "")
    .replace(/^(www\.)?linkedin\.com\/in\/?/i, "")
    .replace(/^\/+/, "")
    .replace(/\/+$/, "");
};

export const stripWebsiteHost = (val) => {
  if (!val || typeof val !== "string") return "";
  return val
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "");
};

export const displayContactLinkValue = (key, val) => {
  if (key === "github") return stripGithubUsername(val);
  if (key === "linkedin") return stripLinkedInUsername(val);
  if (key === "website") return stripWebsiteHost(val);
  return typeof val === "string" ? val.trim() : "";
};

/** Full URL for a contact field key, or null when empty / non-link field. */
export function contactUrlForField(key, raw) {
  if (key === "linkedin" || key === "github" || key === "website") {
    return contactHref(key, raw);
  }
  return null;
}

/** Keep stored contact as handles (API may still send full URLs). */
export function normalizeResumeContact(contact) {
  if (!contact || typeof contact !== "object" || Array.isArray(contact)) {
    return {};
  }
  const out = { ...contact };
  for (const key of Object.keys(CONTACT_LINK_FIELDS)) {
    if (typeof out[key] === "string" && out[key].trim()) {
      out[key] = displayContactLinkValue(key, out[key]);
    }
  }
  return out;
}

export const toGithubUrl = (val) => contactHref("github", val ?? "");

export const toLinkedInUrl = (val) => contactHref("linkedin", val ?? "");

export const toWebsiteUrl = (val) => contactHref("website", val ?? "");