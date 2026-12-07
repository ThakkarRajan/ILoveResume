import { describe, expect, it } from "vitest";
import { contactHref, contactUrlForField, normalizeResumeContact } from "./resumeContactUrls.js";

describe("contactHref", () => {
  it("builds LinkedIn from slug", () => {
    expect(contactHref("linkedin", "rajan-thakkar")).toBe(
      "https://www.linkedin.com/in/rajan-thakkar"
    );
  });

  it("builds GitHub from username", () => {
    expect(contactHref("github", "ThakkarRajan")).toBe("https://github.com/ThakkarRajan");
    expect(contactHref("github", "@ThakkarRajan")).toBe("https://github.com/ThakkarRajan");
  });

  it("builds website from host", () => {
    expect(contactHref("website", "rajan.codes")).toBe("https://rajan.codes");
  });

  it("passes through full https URL", () => {
    expect(contactHref("website", "https://iloveresumes.ca")).toBe("https://iloveresumes.ca");
  });

  it("normalizeResumeContact strips URLs to handles", () => {
    expect(
      normalizeResumeContact({
        linkedin: "https://www.linkedin.com/in/rajan-thakkar",
        github: "https://github.com/ThakkarRajan",
      })
    ).toEqual({
      linkedin: "rajan-thakkar",
      github: "ThakkarRajan",
    });
  });

  it("contactUrlForField returns null for email", () => {
    expect(contactUrlForField("email", "a@b.com")).toBeNull();
  });
});