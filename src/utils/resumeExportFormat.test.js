import { describe, expect, it } from "vitest";
import {
  buildContactLines,
  formatExperienceRoleLine,
  formatProjectHeading,
  partitionProjectHighlights,
} from "./resumeExportFormat.js";

describe("resumeExportFormat", () => {
  it("builds two-line contact like reference PDF", () => {
    const { line1, line2 } = buildContactLines({
      location: "Toronto, ON",
      email: "a@b.com",
      phone: "555",
      linkedin: "jane-doe",
      github: "janedoe",
    });
    expect(line1.map((s) => s.text).join(" | ")).toBe("Toronto, ON | a@b.com | 555");
    expect(line2[0].text).toBe("LinkedIn: jane-doe");
    expect(line2[1].text).toBe("GitHub: janedoe");
  });

  it("formats experience role line with pipes", () => {
    expect(
      formatExperienceRoleLine({
        title: "Dev",
        company: "Acme",
        location: "Remote",
      })
    ).toBe("Dev | Acme | Remote");
  });

  it("formats project heading without Tech prefix", () => {
    expect(
      formatProjectHeading({
        title: "Circuit App",
        tech: "SnapCycle (React Native, Firebase)",
      })
    ).toBe("Circuit App | SnapCycle (React Native, Firebase)");
  });

  it("splits store links from bullets", () => {
    const { urlLines, bullets } = partitionProjectHighlights([
      "App Store: https://example.com",
      "Shipped feature X",
    ]);
    expect(urlLines).toHaveLength(1);
    expect(bullets).toEqual(["Shipped feature X"]);
  });
});