import { requireFirebaseUser } from "../../../server/auth";
import { backendHeaders, getBackendBase } from "../../../server/backend";
import { clientKey, rateLimit } from "../../../server/rateLimit";
import { PDF_MAX_BYTES, PDF_MAX_LABEL } from "../../../utils/pdfLimits.js";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request) {
  const auth = await requireFirebaseUser(request);
  if (auth.error) return auth.error;

  const rl = rateLimit(`extract:${clientKey(request, auth.user.uid)}`, {
    limit: 20,
    windowMs: 60_000,
  });
  if (!rl.ok) {
    return Response.json(
      { error: "Too many requests. Try again shortly." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  let formData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json({ error: "Invalid multipart body" }, { status: 400 });
  }

  const file = formData.get("file");
  if (!file || typeof file === "string") {
    return Response.json({ error: "file is required" }, { status: 400 });
  }

  const type = file.type || "";
  const name = typeof file.name === "string" ? file.name.toLowerCase() : "";
  if (type !== "application/pdf" && !name.endsWith(".pdf")) {
    return Response.json({ error: "Only PDF files are allowed" }, { status: 415 });
  }

  if (typeof file.size === "number" && file.size > PDF_MAX_BYTES) {
    return Response.json(
      { error: `File too large (max ${PDF_MAX_LABEL})` },
      { status: 413 }
    );
  }

  const bytes = await file.arrayBuffer();
  const forward = new FormData();
  forward.append(
    "file",
    new Blob([bytes], { type: type || "application/pdf" }),
    file.name || "resume.pdf"
  );

  const base = getBackendBase();
  let upstream;
  try {
    upstream = await fetch(`${base}/extract`, {
      method: "POST",
      headers: backendHeaders(),
      body: forward,
    });
  } catch (err) {
    console.error(`extract upstream fetch failed (base=${base})`, err);
    return Response.json(
      {
        error:
          "Could not reach the resume backend. Check BACKEND_API_BASE (unset in prod = Cloud Functions) and that functions:backend is deployed.",
      },
      { status: 503 }
    );
  }

  const text = await upstream.text();
  if (upstream.status === 401) {
    console.error(`extract upstream 401 (base=${base}) — BACKEND_API_SECRET mismatch or missing on host`);
    return Response.json(
      {
        error:
          "Resume service auth failed. On Vercel set BACKEND_API_SECRET to the same value as Firebase functions:secrets:set BACKEND_API_SECRET (no quotes), then redeploy.",
        code: "backend_auth",
      },
      { status: 503 }
    );
  }
  if (upstream.status >= 500) {
    console.error(`extract upstream ${upstream.status} (base=${base}):`, text.slice(0, 500));
    let error = "Could not extract text from PDF.";
    try {
      const parsed = JSON.parse(text);
      if (typeof parsed.detail === "string") error = parsed.detail;
    } catch {
      // keep generic copy
    }
    return Response.json({ error }, { status: 502 });
  }
  return new Response(text, {
    status: upstream.status,
    headers: {
      "Content-Type": upstream.headers.get("content-type") || "application/json",
    },
  });
}
