import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildResumeUploadCache,
  getReusableResumeUpload,
  pdfFileCacheKey,
} from "./resumeUploadCache.js";

const fileA = { name: "resume.pdf", size: 1024, lastModified: 100 };
const fileB = { name: "resume.pdf", size: 1024, lastModified: 200 };

describe("resumeUploadCache", () => {
  it("builds cache keyed by name+size+lastModified", () => {
    const cache = buildResumeUploadCache(fileA, {
      fileURL: "https://example.com/a.pdf",
      fileName: "abc-resume.pdf",
      path: "users/uid-1/resumes/sub-1.pdf",
      submissionId: "sub-1",
    });
    assert.equal(cache.key, pdfFileCacheKey(fileA));
    assert.equal(cache.fileURL, "https://example.com/a.pdf");
  });

  it("reuses upload for same File identity", () => {
    const cache = buildResumeUploadCache(fileA, {
      fileURL: "https://example.com/a.pdf",
      fileName: "abc-resume.pdf",
      path: "users/uid-1/resumes/sub-1.pdf",
      submissionId: "sub-1",
    });
    const reused = getReusableResumeUpload(cache, fileA);
    assert.deepEqual(reused, {
      fileURL: "https://example.com/a.pdf",
      fileName: "abc-resume.pdf",
      path: "users/uid-1/resumes/sub-1.pdf",
      submissionId: "sub-1",
    });
  });

  it("does not reuse when File identity changes", () => {
    const cache = buildResumeUploadCache(fileA, {
      fileURL: "https://example.com/a.pdf",
      fileName: "abc-resume.pdf",
      path: "users/uid-1/resumes/sub-1.pdf",
      submissionId: "sub-1",
    });
    assert.equal(getReusableResumeUpload(cache, fileB), null);
    assert.equal(getReusableResumeUpload(null, fileA), null);
    assert.equal(getReusableResumeUpload(cache, null), null);
  });
});
