import { requireFirebaseUser } from "../../../server/auth";
import { backendHeaders, getBackendBase } from "../../../server/backend";
import { clientKey, rateLimit } from "../../../server/rateLimit";
import { PDF_MAX_BYTES, PDF_MAX_LABEL } from "../../../utils/pdfLimits.js";

export const runtime = "nodejs";
export const maxDuration = 60;

const MULTIPART_OVERHEAD_BYTES = 64 * 1024;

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

  const contentType = request.headers.get("content-type") || "";
  if (!contentType.includes("multipart/form-data")) {
    return Response.json({ error: "Invalid multipart body" }, { status: 400 });
  }

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > PDF_MAX_BYTES + MULTIPART_OVERHEAD_BYTES) {
    return Response.json(
      { error: `File too large (max ${PDF_MAX_LABEL})` },
      { status: 413 }
    );
  }

  let body;
  try {
    body = await request.arrayBuffer();
  } catch {
    return Response.json({ error: "Invalid multipart body" }, { status: 400 });
  }

  if (body.byteLength > PDF_MAX_BYTES + MULTIPART_OVERHEAD_BYTES) {
    return Response.json(
      { error: `File too large (max ${PDF_MAX_LABEL})` },
      { status: 413 }
    );
  }

  const base = getBackendBase();
  let upstream;
  try {
    upstream = await fetch(`${base}/extract`, {
      method: "POST",
      headers: backendHeaders({ "Content-Type": contentType }),
      body,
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
