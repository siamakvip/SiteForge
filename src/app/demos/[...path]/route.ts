// Self-hosted showcase demos (0.19.3).
//
// The 20 demo micro-sites are a Next static export relocated into
// public/demos/ by showcases/scripts/relocate.mjs (all internal references
// rewritten to /demos/…). In production Plesk nginx serves the docroot
// public/ directly, so a URL like /demos/reshteh-conf/ resolves to
// public/demos/reshteh-conf/index.html and never reaches this handler.
//
// This handler exists for every path where the Node app DOES own the
// request (next start / next dev / Passenger fallback): static file serving
// resolves exact files only — a directory URL like /demos/reshteh-conf/
// (which Next first 308-normalizes to /demos/reshteh-conf because the app
// has no trailing slash) has no exact public file and would 404.
import { createReadStream, existsSync, statSync } from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";

const DEMOS_ROOT = path.join(process.cwd(), "public", "demos");

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};

/** Resolve a request path to a file inside public/demos (traversal-safe). */
function resolveDemoFile(segments: string[]): string | null {
  if (segments.length === 0) return null;
  // Segment-level guard: no dot segments, no separators, no backslashes.
  for (const seg of segments) {
    if (!seg || seg === "." || seg === ".." || seg.includes("/") || seg.includes("\\")) {
      return null;
    }
  }
  let file = path.join(DEMOS_ROOT, ...segments);
  if (statSync(file, { throwIfNoEntry: false })?.isDirectory()) {
    file = path.join(file, "index.html");
  }
  if (!existsSync(file) || !statSync(file).isFile()) return null;
  // Hard guarantee: stay inside public/demos even after normalization.
  const resolved = path.resolve(file);
  return resolved.startsWith(DEMOS_ROOT + path.sep) ? resolved : null;
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await params;
  const file = resolveDemoFile(segments ?? []);
  if (!file) return NextResponse.json({ error: "not found" }, { status: 404 });

  const ext = path.extname(file).toLowerCase();
  const isHtml = ext === ".html";
  const body = createReadStream(file);
  return new NextResponse(body as unknown as ReadableStream, {
    status: 200,
    headers: {
      "content-type": MIME[ext] ?? "application/octet-stream",
      "x-content-type-options": "nosniff",
      "cache-control": isHtml ? "public, max-age=0, must-revalidate" : "public, max-age=86400",
    },
  });
}
