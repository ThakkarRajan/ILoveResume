"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { saveAs } from "file-saver";
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  ExternalHyperlink,
  AlignmentType,
  BorderStyle,
  TabStopType,
  TabStopPosition,
} from "docx";
import { motion, AnimatePresence } from "framer-motion";
import {
  Download,
  FileText,
  FileImage,
  CheckCircle,
  AlertCircle,
  ArrowLeft,
  Eye,
} from "lucide-react";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import SiteLegalLinks from "../../components/legal/SiteLegalLinks";
import AppPageLayout from "../../components/ui/AppPageLayout";
import AppPageHeader from "../../components/ui/AppPageHeader";
import ExportAccessGate, { canExportResume } from "../../components/legal/ExportAccessGate";
import "../../utils/firebase.js";
import { buildResumePdfBytes } from "../../utils/resumePdfExport.js";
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
} from "../../utils/resumeExportFormat.js";

export default function WordDownloadPage() {
  const [user, setUser] = useState(null);
  const [resumeData, setResumeData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [pdfUrl, setPdfUrl] = useState("");
  const [downloadType, setDownloadType] = useState("");
  const router = useRouter();

  useEffect(() => {
    const auth = getAuth();
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("tailoredResume");
      if (!stored) throw new Error("No resume data found.");
      const parsed = JSON.parse(stored);
      setResumeData(parsed);
      generateAndSetPdf(parsed).catch(() => {
        setError("Failed to prepare PDF preview. You can still try Download PDF.");
      });
    } catch (err) {
      setError("Failed to load resume. Redirecting...");
      setTimeout(() => router.push("/result"), 1500);
    }
  }, [router]);

  useEffect(() => {
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    };
  }, [pdfUrl]);

  const generateDocx = () => {
    const sectionHeader = (text) => [
      new Paragraph({
        spacing: { before: 200, after: 0 },
        border: {
          bottom: {
            style: BorderStyle.SINGLE,
            size: 8,
            color: "000000",
          },
        },
        children: [new TextRun({ text, bold: true, size: 24 })],
      }),
    ];

    const sections = [];

    if (norm(resumeData.name)) {
      sections.push(
        new Paragraph({
          children: [new TextRun({ text: resumeData.name, bold: true, size: 40 })],
          alignment: AlignmentType.CENTER,
          spacing: { after: 100 },
        })
      );
    }

    const headline = getResumeHeadline(resumeData);
    if (headline) {
      sections.push(
        new Paragraph({
          children: [new TextRun({ text: headline, size: 22 })],
          alignment: AlignmentType.CENTER,
          spacing: { after: 100 },
        })
      );
    }

    const buildContactParagraph = (segments) => {
      const sep = () => new TextRun({ text: " | ", size: 20 });
      const contactChildren = [];
      const addPart = (child) => {
        if (contactChildren.length) contactChildren.push(sep());
        contactChildren.push(child);
      };
      segments.forEach((seg) => {
        if (seg.url) {
          addPart(
            new ExternalHyperlink({
              children: [new TextRun({ text: seg.text, size: 20, style: "Hyperlink" })],
              link: seg.url,
            })
          );
        } else {
          addPart(new TextRun({ text: seg.text, size: 20 }));
        }
      });
      if (!contactChildren.length) return null;
      return new Paragraph({
        children: contactChildren,
        alignment: AlignmentType.CENTER,
        spacing: { after: 80 },
      });
    };

    const { line1, line2 } = buildContactLines(resumeData.contact);
    const contactPara1 = buildContactParagraph(line1);
    const contactPara2 = buildContactParagraph(line2);
    if (contactPara1) sections.push(contactPara1);
    if (contactPara2) sections.push(contactPara2);
    if (contactPara1 || contactPara2) {
      sections.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
    }

    if (hasSummary(resumeData)) {
      sections.push(...sectionHeader(EXPORT_SECTION.SUMMARY));
      sections.push(
        new Paragraph({
          children: [new TextRun({ text: resumeData.tailored_summary || "", size: 20 })],
        })
      );
    }

    if (hasSkills(resumeData)) {
      sections.push(...sectionHeader(EXPORT_SECTION.SKILLS));
      getSkillsEntries(resumeData).forEach(([cat, skills]) => {
        const list = (Array.isArray(skills) ? skills : []).filter((s) => norm(s));
        sections.push(
          new Paragraph({
            children: [
              new TextRun({ text: `${cat}: `, bold: true, size: 20 }),
              new TextRun({ text: list.join(", "), size: 20 }),
            ],
          })
        );
      });
    }

    if (hasExperience(resumeData)) {
      sections.push(...sectionHeader(EXPORT_SECTION.EXPERIENCE));
      getNonEmptyExperiences(resumeData).forEach((exp) => {
        sections.push(
          new Paragraph({
            tabStops: [{ type: TabStopType.RIGHT, position: TabStopPosition.MAX }],
            children: [
              new TextRun({ text: formatExperienceRoleLine(exp), bold: true, size: 20 }),
              new TextRun({
                text: `\t${formatExperienceDates(exp)}`,
                bold: true,
                size: 20,
              }),
            ],
          })
        );
        (exp.highlights || [])
          .filter((hl) => norm(hl))
          .forEach((hl) =>
            sections.push(
              new Paragraph({
                bullet: { level: 0 },
                children: [new TextRun({ text: hl, size: 20 })],
              })
            )
          );
      });
    }

    if (hasProjects(resumeData)) {
      sections.push(...sectionHeader(EXPORT_SECTION.PROJECTS));
      getNonEmptyProjects(resumeData).forEach((proj) => {
        sections.push(
          new Paragraph({
            children: [new TextRun({ text: formatProjectHeading(proj), bold: true, size: 20 })],
          })
        );
        const { urlLines, bullets } = partitionProjectHighlights(proj.highlights);
        urlLines.forEach((line) =>
          sections.push(
            new Paragraph({
              children: [new TextRun({ text: line, size: 20 })],
            })
          )
        );
        bullets
          .filter((hl) => norm(hl))
          .forEach((hl) =>
            sections.push(
              new Paragraph({
                bullet: { level: 0 },
                children: [new TextRun({ text: hl, size: 20 })],
              })
            )
          );
      });
    }

    if (hasEducation(resumeData)) {
      sections.push(...sectionHeader(EXPORT_SECTION.EDUCATION));
      getNonEmptyEducation(resumeData).forEach((edu) => {
        sections.push(
          new Paragraph({
            tabStops: [{ type: TabStopType.RIGHT, position: TabStopPosition.MAX }],
            children: [
              new TextRun({ text: formatEducationProgramLine(edu), bold: true, size: 20 }),
              new TextRun({
                text: `\t${formatEducationDates(edu)}`,
                bold: true,
                size: 20,
              }),
            ],
          })
        );
        sections.push(
          new Paragraph({
            children: [new TextRun({ text: formatEducationSchoolLine(edu), size: 20 })],
          })
        );
      });
    }

    if (hasCertificates(resumeData)) {
      sections.push(...sectionHeader(EXPORT_SECTION.CERTIFICATES));
      getNonEmptyCertificates(resumeData).forEach((cert) => {
        sections.push(
          new Paragraph({
            bullet: { level: 0 },
            children: [new TextRun({ text: cert, size: 20 })],
          })
        );
      });
    }

    const doc = new Document({
      sections: [
        {
          properties: {
            page: {
              margin: {
                top: 567,
                bottom: 567,
                left: 1078,
                right: 1078,
                gutter: 0,
              },
            },
          },
          children: sections,
        },
      ],
    });
    return doc;
  };

  const generateAndSetPdf = async (data) => {
    const pdfBytes = await buildResumePdfBytes(data);
    const blob = new Blob([pdfBytes], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    setPdfUrl(url);
  };

  const handleDownloadWord = async () => {
    if (!resumeData || !canExportResume(user)) return;
    setLoading(true);
    setDownloadType("word");
    
    try {
      const doc = generateDocx();
      const blob = await Packer.toBlob(doc);
      const firstName = resumeData.name?.split(' ')[0] || 'resume';
      const fileName = `${firstName}_resume.docx`;
      saveAs(blob, fileName);
      const { trackResumeExport } = await import("../../utils/analytics");
      trackResumeExport("word");
    } catch (error) {
      setError("Failed to generate Word document. Please try again.");
    } finally {
      setLoading(false);
      setDownloadType("");
    }
  };

  const handleDownloadPDF = async () => {
    if (!resumeData || !canExportResume(user)) return;
    setLoading(true);
    setDownloadType("pdf");

    try {
      const pdfBytes = await buildResumePdfBytes(resumeData);
      const blob = new Blob([pdfBytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      setPdfUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
      const firstName = resumeData.name?.split(" ")[0] || "resume";
      saveAs(blob, `${firstName}_resume.pdf`);
      const { trackResumeExport } = await import("../../utils/analytics");
      trackResumeExport("pdf");
    } catch (error) {
      setError("Failed to generate PDF document. Please try again.");
    } finally {
      setLoading(false);
      setDownloadType("");
    }
  };

  if (!resumeData && !error) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--background)] px-4">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-2 border-[var(--border)] border-t-[var(--accent)]" />
          <p className="text-sm font-medium text-[var(--foreground)]">Preparing download…</p>
        </motion.div>
      </div>
    );
  }

  const exportUnlocked = canExportResume(user);
  const resumeName = (resumeData?.name || "").trim() || "Your resume";

  return (
    <AppPageLayout className="page-canvas-grid">
      <div className="mx-auto max-w-5xl">
        <AppPageHeader
          eyebrow="Export"
          title="Download your resume"
          description="Pick a format. Word for edits; PDF when they want a fixed file."
          actions={
            <button type="button" onClick={() => router.push("/result")} className="btn btn-secondary">
              <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
              Back to editor
            </button>
          }
        />

        {error ? (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3"
            role="alert"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" strokeWidth={1.75} />
            <p className="text-sm font-medium text-red-800">{error}</p>
          </motion.div>
        ) : null}

        {!exportUnlocked ? (
          <div className="mb-4">
            <ExportAccessGate
              idPrefix="word-download"
              user={user}
              onUserChange={setUser}
              title="Before you download"
              description="Accept terms and sign in to unlock Word and PDF."
            />
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
          {/* Stage — context */}
          <motion.aside
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="panel min-w-0 lg:col-span-5"
          >
            <div className="panel-body flex h-full flex-col gap-4">
              <div>
                <p className="eyebrow mb-1">Ready to export</p>
                <h2 className="text-xl font-semibold tracking-tight text-[var(--foreground)] sm:text-2xl">
                  {resumeName}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                  File uses the latest edits from the editor. Prefer Word for ATS tweaks; use PDF when the posting asks for it.
                </p>
              </div>

              <ul className="mt-auto space-y-2.5 border-t border-[var(--border)] pt-4 text-sm text-[var(--text-secondary)]">
                <li className="flex items-start gap-2.5">
                  <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={2} />
                  <span>Layout stays clean and recruiter-readable</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={2} />
                  <span>Usually ready in a few seconds</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" strokeWidth={2} />
                  <span>Standard .docx and PDF</span>
                </li>
              </ul>
            </div>
          </motion.aside>

          {/* Actions */}
          <motion.section
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: 0.05 }}
            className="panel min-w-0 lg:col-span-7"
          >
            <div className="panel-body space-y-3">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-sm font-semibold text-[var(--foreground)]">Choose format</h3>
                {!exportUnlocked ? (
                  <span className="badge badge-info">Locked</span>
                ) : (
                  <span className="badge badge-success">Unlocked</span>
                )}
              </div>

              {!exportUnlocked ? (
                <p className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2.5 text-sm text-[var(--text-secondary)]">
                  Complete terms + sign-in above to enable downloads.
                </p>
              ) : null}

              <div className={`space-y-3 ${exportUnlocked ? "" : "pointer-events-none opacity-50"}`}>
                {/* Word — primary */}
                <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 sm:p-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-muted)] ring-1 ring-[var(--accent-subtle)]">
                        <FileText className="h-5 w-5 text-[var(--accent-hover)]" strokeWidth={1.75} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-base font-semibold text-[var(--foreground)]">Word (.docx)</h4>
                          <span className="rounded-md bg-[var(--accent-muted)] px-1.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide text-[var(--accent-hover)]">
                            Recommended
                          </span>
                        </div>
                        <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
                          Editable · ATS-friendly · best for most applications
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleDownloadWord}
                      disabled={loading || !exportUnlocked}
                      className="btn btn-primary w-full shrink-0 sm:w-auto"
                    >
                      {loading && downloadType === "word" ? (
                        <>
                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/25 border-t-white" />
                          Generating…
                        </>
                      ) : (
                        <>
                          <Download className="h-4 w-4" strokeWidth={1.75} />
                          Download Word
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* PDF — secondary */}
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-4 sm:p-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white ring-1 ring-[var(--border)]">
                        <FileImage className="h-5 w-5 text-[var(--foreground)]" strokeWidth={1.75} />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-base font-semibold text-[var(--foreground)]">PDF</h4>
                        <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
                          Print-ready · fixed layout · when the employer asks
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleDownloadPDF}
                      disabled={loading || !exportUnlocked}
                      className="btn btn-secondary w-full shrink-0 sm:w-auto"
                    >
                      {loading && downloadType === "pdf" ? (
                        <>
                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-700" />
                          Generating…
                        </>
                      ) : (
                        <>
                          <Download className="h-4 w-4" strokeWidth={1.75} />
                          Download PDF
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <AnimatePresence>
                {pdfUrl ? (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    className="border-t border-[var(--border)] pt-4"
                  >
                    <div className="mb-3 flex items-center gap-2">
                      <Eye className="h-4 w-4 text-[var(--muted)]" strokeWidth={1.75} />
                      <h4 className="text-sm font-semibold text-[var(--foreground)]">PDF preview</h4>
                    </div>
                    <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-inset)]">
                      <iframe src={pdfUrl} title="PDF Preview" className="h-80 w-full border-0 sm:h-96" />
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          </motion.section>
        </div>

        <div className="mt-5 border-t border-[var(--border)] pt-3 pb-2">
          <SiteLegalLinks />
        </div>
      </div>
    </AppPageLayout>
  );
}
