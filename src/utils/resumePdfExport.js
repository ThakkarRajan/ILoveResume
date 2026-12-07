import { PDFDocument, rgb, StandardFonts, PDFName, PDFString } from "pdf-lib";
import {
  EXPORT_SECTION,
  PDF_BULLET,
  buildContactLines,
  formatEducationDates,
  formatEducationProgramLine,
  formatEducationSchoolLine,
  formatExperienceDates,
  formatExperienceRoleLine,
  formatProjectHeading,
  getNonEmptyCertificates,
  getNonEmptyEducation,
  getNonEmptyExperiences,
  getNonEmptyProjects,
  getResumeHeadline,
  getSkillsEntries,
  hasCertificates,
  hasEducation,
  hasExperience,
  hasProjects,
  hasSkills,
  hasSummary,
  norm,
  partitionProjectHighlights,
} from "./resumeExportFormat.js";

const toPdfSafeText = (raw) =>
  String(raw ?? "")
    .replace(/\r\n|\r|\n|\t/g, " ")
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201E]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[\u2022\u25CF\u25E6\u00B7]/g, "-")
    .replace(/\u00A0/g, " ")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "")
    .replace(/ {2,}/g, " ")
    .trim();

/**
 * Build a resume PDF matching the reference layout (Times, section rules, pipe-separated roles).
 */
export async function buildResumePdfBytes(data) {
  const CM_TO_PT = 28.35;
  const MARGIN_TOP = CM_TO_PT * 1;
  const MARGIN_BOTTOM = CM_TO_PT * 1;
  const MARGIN_LEFT = CM_TO_PT * 1.0;
  const MARGIN_RIGHT = CM_TO_PT * 1.0;
  const PAGE_WIDTH = 595.28;
  const PAGE_HEIGHT = 841.89;
  const usableWidth = PAGE_WIDTH - MARGIN_LEFT - MARGIN_RIGHT;
  const LINE_SPACING = 12;

  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const boldFont = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const italicFont = await pdfDoc.embedFont(StandardFonts.TimesRomanItalic);

  let page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let y = PAGE_HEIGHT - MARGIN_TOP;

  const newPage = () => {
    page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    y = PAGE_HEIGHT - MARGIN_TOP;
  };

  const drawText = (text, opts = {}) => {
    const {
      size = 11,
      bold = false,
      italics = false,
      indent = 0,
      maxWidth = usableWidth,
      align = "left",
    } = opts;
    const safe = toPdfSafeText(text);
    if (!safe) return;
    const textFont = italics ? italicFont : bold ? boldFont : font;
    const words = safe.split(" ");
    let line = "";

    words.forEach((word, i) => {
      const testLine = line ? `${line} ${word}` : word;
      const testWidth = textFont.widthOfTextAtSize(testLine, size);

      if (testWidth > maxWidth && line) {
        if (y < MARGIN_BOTTOM + LINE_SPACING) newPage();
        const lineWidth = textFont.widthOfTextAtSize(line, size);
        const x0 =
          align === "center"
            ? MARGIN_LEFT + (usableWidth - lineWidth) / 2
            : MARGIN_LEFT + indent;
        page.drawText(line, {
          x: x0,
          y,
          size,
          font: textFont,
          color: rgb(0, 0, 0),
        });
        y -= LINE_SPACING;
        line = word;
      } else {
        line = testLine;
      }

      if (i === words.length - 1 && line) {
        if (y < MARGIN_BOTTOM + LINE_SPACING) newPage();
        const lineWidth = textFont.widthOfTextAtSize(line, size);
        const x0 =
          align === "center"
            ? MARGIN_LEFT + (usableWidth - lineWidth) / 2
            : MARGIN_LEFT + indent;
        page.drawText(line, {
          x: x0,
          y,
          size,
          font: textFont,
          color: rgb(0, 0, 0),
        });
        y -= LINE_SPACING;
      }
    });
  };

  const drawCenteredSegments = (segments, size = 10) => {
    const sep = " | ";
    const sepWidth = font.widthOfTextAtSize(sep, size);
    const safeSegments = segments
      .map((s) => ({ ...s, text: toPdfSafeText(s.text) }))
      .filter((s) => s.text);
    if (!safeSegments.length) return;

    let totalWidth = Math.max(0, safeSegments.length - 1) * sepWidth;
    safeSegments.forEach((s) => {
      totalWidth += font.widthOfTextAtSize(s.text, size);
    });
    let x = MARGIN_LEFT + (usableWidth - totalWidth) / 2;
    if (y < MARGIN_BOTTOM + LINE_SPACING) newPage();
    const linkRefs = [];
    safeSegments.forEach((seg, i) => {
      if (i) x += sepWidth;
      const w = font.widthOfTextAtSize(seg.text, size);
      page.drawText(seg.text, { x, y, size, font, color: rgb(0, 0, 0) });
      if (seg.url) {
        const linkAnnot = pdfDoc.context.obj({
          Type: PDFName.of("Annot"),
          Subtype: PDFName.of("Link"),
          Rect: [x, y - 2, x + w, y + size + 2],
          Border: [0, 0, 0],
          A: {
            Type: PDFName.of("Action"),
            S: PDFName.of("URI"),
            URI: PDFString.of(seg.url),
          },
        });
        linkRefs.push(pdfDoc.context.register(linkAnnot));
      }
      x += w;
    });
    if (linkRefs.length) {
      page.node.set(PDFName.of("Annots"), pdfDoc.context.obj(linkRefs));
    }
    y -= LINE_SPACING;
  };

  const drawRowWithRightTab = (leftText, rightText, opts = {}) => {
    const { size = 11, bold = false } = opts;
    const left = toPdfSafeText(leftText);
    const right = toPdfSafeText(rightText);
    if (!left && !right) return;
    const textFont = bold ? boldFont : font;
    if (y < MARGIN_BOTTOM + LINE_SPACING) newPage();
    const rightWidth = right ? textFont.widthOfTextAtSize(right, size) : 0;
    const gap = 8;
    const leftMax = usableWidth - rightWidth - gap;
    if (left) {
      const leftWidth = textFont.widthOfTextAtSize(left, size);
      if (leftWidth <= leftMax) {
        page.drawText(left, {
          x: MARGIN_LEFT,
          y,
          size,
          font: textFont,
          color: rgb(0, 0, 0),
        });
      } else {
        drawText(left, { size, bold, maxWidth: leftMax });
        return;
      }
    }
    if (right) {
      page.drawText(right, {
        x: MARGIN_LEFT + usableWidth - rightWidth,
        y,
        size,
        font: textFont,
        color: rgb(0, 0, 0),
      });
    }
    y -= LINE_SPACING;
  };

  const sectionHeader = (title) => {
    y -= 4;
    if (y < MARGIN_BOTTOM + LINE_SPACING * 3) newPage();
    drawText(title, { size: 12, bold: true });
    page.drawLine({
      start: { x: MARGIN_LEFT, y: y + 4 },
      end: { x: PAGE_WIDTH - MARGIN_RIGHT, y: y + 4 },
      thickness: 1,
      color: rgb(0, 0, 0),
    });
    y -= 8;
  };

  const drawBullet = (text, opts = {}) => {
    const { size = 10, indent = 15 } = opts;
    const safe = toPdfSafeText(text);
    if (!safe) return;
    const bulletIndent = indent;
    const textIndent = indent + 12;
    const maxWidth = usableWidth - (textIndent - MARGIN_LEFT);
    if (y < MARGIN_BOTTOM + LINE_SPACING) newPage();
    page.drawText(PDF_BULLET, {
      x: MARGIN_LEFT + bulletIndent,
      y,
      size,
      font,
      color: rgb(0, 0, 0),
    });
    const words = safe.split(" ");
    let line = "";
    let isFirst = true;
    words.forEach((word, i) => {
      const testLine = line ? `${line} ${word}` : word;
      const testWidth = font.widthOfTextAtSize(testLine, size);
      if (testWidth > maxWidth && line) {
        page.drawText(line, {
          x: MARGIN_LEFT + textIndent,
          y,
          size,
          font,
          color: rgb(0, 0, 0),
        });
        y -= LINE_SPACING;
        if (y < MARGIN_BOTTOM + LINE_SPACING) newPage();
        line = word;
        isFirst = false;
      } else {
        line = testLine;
      }
      if (i === words.length - 1 && line) {
        page.drawText(line, {
          x: MARGIN_LEFT + (isFirst ? textIndent : textIndent),
          y,
          size,
          font,
          color: rgb(0, 0, 0),
        });
        y -= LINE_SPACING;
      }
    });
  };

  if (norm(data.name)) {
    drawText(data.name, { size: 16, bold: true, align: "center" });
  }

  const headline = getResumeHeadline(data);
  if (headline) {
    drawText(headline, { size: 11, align: "center" });
  }

  const { line1, line2 } = buildContactLines(data.contact);
  if (line1.length) drawCenteredSegments(line1);
  if (line2.length) drawCenteredSegments(line2);

  if (hasSummary(data)) {
    sectionHeader(EXPORT_SECTION.SUMMARY);
    drawText(data.tailored_summary || "", { size: 11 });
  }

  if (hasSkills(data)) {
    sectionHeader(EXPORT_SECTION.SKILLS);
    getSkillsEntries(data).forEach(([cat, skills]) => {
      const list = (Array.isArray(skills) ? skills : []).filter((s) => norm(s));
      const label = toPdfSafeText(`${cat}:`);
      const rest = toPdfSafeText(list.join(", "));
      if (!label && !rest) return;
      if (y < MARGIN_BOTTOM + LINE_SPACING) newPage();
      const size = 11;
      if (label) {
        page.drawText(label, {
          x: MARGIN_LEFT,
          y,
          size,
          font: boldFont,
          color: rgb(0, 0, 0),
        });
      }
      if (rest) {
        const labelWidth = label ? boldFont.widthOfTextAtSize(`${label} `, size) : 0;
        const words = rest.split(" ");
        let line = "";
        let xPad = labelWidth;
        words.forEach((word, i) => {
          const testLine = line ? `${line} ${word}` : word;
          const testWidth = font.widthOfTextAtSize(testLine, size);
          if (testWidth > usableWidth - xPad && line) {
            page.drawText(line, {
              x: MARGIN_LEFT + xPad,
              y,
              size,
              font,
              color: rgb(0, 0, 0),
            });
            y -= LINE_SPACING;
            if (y < MARGIN_BOTTOM + LINE_SPACING) newPage();
            xPad = 0;
            line = word;
          } else {
            line = testLine;
          }
          if (i === words.length - 1 && line) {
            page.drawText(line, {
              x: MARGIN_LEFT + xPad,
              y,
              size,
              font,
              color: rgb(0, 0, 0),
            });
            y -= LINE_SPACING;
          }
        });
      } else {
        y -= LINE_SPACING;
      }
    });
  }

  if (hasExperience(data)) {
    sectionHeader(EXPORT_SECTION.EXPERIENCE);
    getNonEmptyExperiences(data).forEach((exp) => {
      drawRowWithRightTab(formatExperienceRoleLine(exp), formatExperienceDates(exp), { bold: true });
      (exp.highlights || [])
        .filter((hl) => norm(hl))
        .forEach((hl) => drawBullet(hl));
      y -= 4;
    });
  }

  if (hasProjects(data)) {
    sectionHeader(EXPORT_SECTION.PROJECTS);
    getNonEmptyProjects(data).forEach((proj) => {
      drawText(formatProjectHeading(proj), { size: 11, bold: true });
      const { urlLines, bullets } = partitionProjectHighlights(proj.highlights);
      urlLines.forEach((line) => drawText(line, { size: 11 }));
      bullets.forEach((hl) => drawBullet(hl));
      y -= 4;
    });
  }

  if (hasEducation(data)) {
    sectionHeader(EXPORT_SECTION.EDUCATION);
    getNonEmptyEducation(data).forEach((edu) => {
      drawRowWithRightTab(formatEducationProgramLine(edu), formatEducationDates(edu), { bold: true });
      drawText(formatEducationSchoolLine(edu), { size: 11 });
      (edu.highlights || [])
        .filter((hl) => norm(hl))
        .forEach((hl) => drawBullet(hl));
    });
  }

  if (hasCertificates(data)) {
    sectionHeader(EXPORT_SECTION.CERTIFICATES);
    getNonEmptyCertificates(data).forEach((cert) => drawBullet(cert));
  }

  return pdfDoc.save();
}