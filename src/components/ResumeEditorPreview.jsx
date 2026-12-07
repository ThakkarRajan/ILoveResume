"use client";

import { unescapeHtml } from "../utils/safeHtml";
import { Eye } from "lucide-react";
import {
  EXPORT_SECTION,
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
} from "../utils/resumeExportFormat.js";

function PdfSectionHeader({ title }) {
  return (
    <h5 className="mb-1 mt-3 border-b border-black pb-0.5 text-left text-[12pt] font-bold leading-tight text-black first:mt-0">
      {title}
    </h5>
  );
}

function PdfBullet({ children }) {
  return (
    <p className="flex gap-[0.35em] pl-[15px] text-left text-[10pt] leading-[12pt] text-black">
      <span className="shrink-0 select-none" aria-hidden>
        •
      </span>
      <span className="min-w-0 whitespace-pre-wrap">{children}</span>
    </p>
  );
}

function ContactLine({ segments }) {
  if (!segments.length) return null;
  return (
    <p className="mt-1 flex flex-wrap items-center justify-center gap-x-0 text-center text-[10pt] leading-snug text-black">
      {segments.map((seg, i) => (
        <span key={`${seg.text}-${i}`} className="inline-flex items-center">
          {i > 0 ? <span className="text-black"> | </span> : null}
          {seg.url ? (
            <a href={seg.url} className="text-black underline decoration-zinc-400 underline-offset-2">
              {unescapeHtml(seg.text)}
            </a>
          ) : (
            <span>{unescapeHtml(seg.text)}</span>
          )}
        </span>
      ))}
    </p>
  );
}

export default function ResumeEditorPreview({ data }) {
  if (!data) return null;

  const name = norm(data.name);
  const headline = getResumeHeadline(data);
  const { line1, line2 } = buildContactLines(data.contact);
  const experiences = getNonEmptyExperiences(data);
  const skillsPairs = getSkillsEntries(data);
  const projects = getNonEmptyProjects(data);
  const education = getNonEmptyEducation(data);
  const certificates = getNonEmptyCertificates(data);

  const hasBody =
    norm(data.tailored_summary) ||
    line1.length ||
    line2.length ||
    headline ||
    experiences.length ||
    skillsPairs.length ||
    projects.length ||
    education.length ||
    certificates.length;

  return (
    <div className="rounded-xl border border-zinc-200 bg-zinc-50/80 shadow-sm">
      <div className="flex items-center gap-2 border-b border-zinc-200 bg-white px-4 py-2.5">
        <Eye className="h-4 w-4 text-blue-700" strokeWidth={1.75} aria-hidden />
        <h3 className="text-sm font-semibold text-zinc-900">Preview</h3>
      </div>
      <div className="max-h-[min(65vh,680px)] overflow-y-auto px-3 py-4 sm:px-4 sm:py-5">
        <div
          className="mx-auto w-full max-w-[595px] bg-white px-[clamp(0.75rem,3vw,28px)] py-[clamp(1.25rem,3vw,28px)] font-serif text-black shadow-md ring-1 ring-zinc-200/80"
          style={{ fontFamily: 'Times, "Times New Roman", Georgia, serif' }}
        >
          {name ? (
            <h4 className="text-center text-[16pt] font-bold leading-tight tracking-tight">{unescapeHtml(name)}</h4>
          ) : (
            <h4 className="text-center text-[16pt] font-bold leading-tight text-zinc-400">Your name</h4>
          )}

          {headline ? (
            <p className="mt-1 text-center text-[11pt] leading-snug text-black">{unescapeHtml(headline)}</p>
          ) : null}

          <ContactLine segments={line1} />
          <ContactLine segments={line2} />

          {!name && !hasBody && (
            <p className="mt-6 text-center text-[10pt] text-zinc-500">Edit the resume—this page updates like the PDF export.</p>
          )}

          {hasSummary(data) && (
            <section>
              <PdfSectionHeader title={EXPORT_SECTION.SUMMARY} />
              <p className="mt-1 whitespace-pre-wrap text-left text-[11pt] leading-[14pt] text-black">
                {unescapeHtml(data.tailored_summary || "")}
              </p>
            </section>
          )}

          {hasSkills(data) && (
            <section>
              <PdfSectionHeader title={EXPORT_SECTION.SKILLS} />
              <div className="mt-1 space-y-1">
                {skillsPairs.map(([cat, arr]) => {
                  const list = (Array.isArray(arr) ? arr : []).filter((s) => norm(s));
                  return (
                    <p key={cat} className="text-left text-[11pt] leading-snug text-black">
                      <strong>{unescapeHtml(cat)}:</strong> {list.map((s) => unescapeHtml(s)).join(", ")}
                    </p>
                  );
                })}
              </div>
            </section>
          )}

          {hasExperience(data) && (
            <section>
              <PdfSectionHeader title={EXPORT_SECTION.EXPERIENCE} />
              <div className="mt-1 space-y-3">
                {experiences.map((exp, i) => (
                  <div key={i}>
                    <div className="flex items-baseline justify-between gap-3 text-left text-[11pt] font-bold leading-snug text-black">
                      <span className="min-w-0">{unescapeHtml(formatExperienceRoleLine(exp))}</span>
                      <span className="shrink-0 whitespace-nowrap">{unescapeHtml(formatExperienceDates(exp))}</span>
                    </div>
                    <div className="mt-1 space-y-0.5">
                      {(exp.highlights || [])
                        .filter((hl) => norm(hl))
                        .map((hl, j) => (
                          <PdfBullet key={j}>{unescapeHtml(hl)}</PdfBullet>
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {hasProjects(data) && (
            <section>
              <PdfSectionHeader title={EXPORT_SECTION.PROJECTS} />
              <div className="mt-1 space-y-3">
                {projects.map((proj, i) => {
                  const { urlLines, bullets } = partitionProjectHighlights(proj.highlights);
                  return (
                    <div key={i}>
                      <p className="text-left text-[11pt] font-bold leading-snug text-black">
                        {unescapeHtml(formatProjectHeading(proj))}
                      </p>
                      {urlLines.map((line, j) => (
                        <p key={j} className="text-left text-[11pt] leading-snug text-black">
                          {unescapeHtml(line)}
                        </p>
                      ))}
                      <div className="mt-1 space-y-0.5">
                        {bullets
                          .filter((hl) => norm(hl))
                          .map((hl, j) => (
                            <PdfBullet key={j}>{unescapeHtml(hl)}</PdfBullet>
                          ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {hasEducation(data) && (
            <section>
              <PdfSectionHeader title={EXPORT_SECTION.EDUCATION} />
              <div className="mt-1 space-y-2">
                {education.map((edu, i) => (
                  <div key={i}>
                    <div className="flex items-baseline justify-between gap-3 text-left text-[11pt] font-bold leading-snug text-black">
                      <span className="min-w-0">{unescapeHtml(formatEducationProgramLine(edu))}</span>
                      <span className="shrink-0 whitespace-nowrap">{unescapeHtml(formatEducationDates(edu))}</span>
                    </div>
                    <p className="text-left text-[11pt] leading-snug text-black">
                      {unescapeHtml(formatEducationSchoolLine(edu))}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {hasCertificates(data) && (
            <section>
              <PdfSectionHeader title={EXPORT_SECTION.CERTIFICATES} />
              <div className="mt-1 space-y-0.5">
                {certificates.map((c, i) => (
                  <PdfBullet key={i}>{unescapeHtml(typeof c === "string" ? c : String(c))}</PdfBullet>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}