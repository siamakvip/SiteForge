// SiteBundle — the ENGINE-PIVOT P2 data contract for agent-built sites.
//
// When SiteBlueprint.engine === "static", the BUILD stage no longer renders
// the transitional SiteSpec through the fixed renderer. Instead the build
// agent writes REAL HTML/CSS/JS per page; the platform sanitizes the output
// and commits it as a SiteBundle:
//   - files: pages/<slug>.html (full documents), assets/styles.css,
//     assets/app.js — each with a content hash (dedupe/observe).
//   - the manifest lives in Site.bundleJson and, as a per-version snapshot,
//     in SiteVersion.bundle (same append-only ledger pattern as spec).
//
// Serving NEVER uses the raw documents directly: the serving layer extracts
// body/styles/scripts (bundle/serve.tsx) so platform chrome (analytics,
// report form, chat) keeps working and internal links resolve to the
// preview/public routes of the platform.

import { createHash } from "crypto";
import type { BlueprintEngine } from "@/modules/ai-gateway/blueprint";

export const BUNDLE_VERSION = 1;

export type BundleFile = {
  /** "pages/home.html" | "assets/styles.css" | "assets/app.js" | ... */
  path: string;
  mime: string;
  bytes: number;
  /** sha256 of the content — dedupe/observability (MediaAsset pattern). */
  hash: string;
  content: string;
};

export type SiteBundle = {
  bundleVersion: 1;
  engine: BlueprintEngine;
  /** Page slugs present in the bundle (home first). */
  pages: string[];
  /** Entry document path (pages/<home>.html). */
  entry: string;
  files: BundleFile[];
  /** sha256 over canonical manifest (files+paths) — change detection. */
  contentHash: string;
  /** Which build job produced this bundle (observability). */
  buildJobId?: string;
};

export const BUNDLE_PAGE_MIME = "text/html; charset=utf-8";
export const BUNDLE_CSS_MIME = "text/css; charset=utf-8";
export const BUNDLE_JS_MIME = "text/javascript; charset=utf-8";

export function sha256(content: string): string {
  return createHash("sha256").update(content).digest("hex");
}

export function pagePathOf(slug: string): string {
  return `pages/${slug}.html`;
}

export function slugOfPagePath(path: string): string | null {
  const m = /^pages\/(.+)\.html$/.exec(path);
  return m ? m[1] : null;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Safe path check: no traversal, no absolute, no control chars.
 *  UNICODE-AWARE (production incident 2026-12-26): the ASCII-only \w regex
 *  rejected every bundle page whose slug is Persian/custom ("pages/تاریخچه-ما.html"),
 *  which made assembleBundle return null and the whole build fail permanently
 *  with BUNDLE_ASSEMBLE_FAILED. \p{L}\p{N} accepts any script while still
 *  blocking traversal, separators and control characters. */
export function isSafeBundlePath(path: string): boolean {
  if (typeof path !== "string" || !path) return false;
  if (path.includes("..") || path.startsWith("/") || path.includes("\\")) return false;
  if (/[\u0000-\u001f]/.test(path)) return false;
  return /^[\p{L}\p{N}_][\p{L}\p{N}\-./]*$/u.test(path);
}

function makeFile(path: string, content: string, mime: string): BundleFile | null {
  if (!isSafeBundlePath(path)) return null;
  if (typeof content !== "string" || !content.trim()) return null;
  return { path, mime, bytes: Buffer.byteLength(content, "utf8"), hash: sha256(content), content };
}

export type BundleInput = {
  engine?: BlueprintEngine;
  pages: string[];
  home: string;
  pageHtml: Record<string, string>;
  css?: string;
  js?: string;
  /** Extra assets beyond the single shared app.js — e.g. the react engine's
   *  per-page hydration bundles: assets/<slug>.js (ENGINE-PIVOT P5). */
  assets?: { path: string; content: string }[];
  buildJobId?: string;
};

/**
 * Assemble + validate a bundle from sanitized parts. Returns null when the
 * input is unrecoverable (no pages, empty home document, bad css/js).
 */
export function assembleBundle(input: BundleInput): SiteBundle | null {
  const pages = [...new Set(input.pages.filter((p) => typeof p === "string" && p.trim()))];
  if (pages.length === 0 || !pages.includes(input.home)) return null;
  const files: BundleFile[] = [];
  for (const slug of pages) {
    const html = input.pageHtml[slug];
    const f = makeFile(pagePathOf(slug), html, BUNDLE_PAGE_MIME);
    if (!f) return null;
    files.push(f);
  }
  if (input.css?.trim()) {
    const f = makeFile("assets/styles.css", input.css, BUNDLE_CSS_MIME);
    if (f) files.push(f);
  }
  if (input.js?.trim()) {
    const f = makeFile("assets/app.js", input.js, BUNDLE_JS_MIME);
    if (f) files.push(f);
  }
  for (const asset of input.assets ?? []) {
    const mime = guessMime(asset.path);
    const f = makeFile(asset.path, asset.content, mime);
    if (f) files.push(f);
  }
  // Canonical hash: file paths + content hashes, order-insensitive.
  const canonical = files
    .map((f) => `${f.path}:${f.hash}`)
    .sort()
    .join("|");
  return {
    bundleVersion: BUNDLE_VERSION,
    engine: input.engine === "react" ? "react" : "static",
    pages,
    entry: pagePathOf(input.home),
    files,
    contentHash: sha256(canonical),
    buildJobId: input.buildJobId,
  };
}

function parseManifestFiles(raw: unknown): BundleFile[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const files: BundleFile[] = [];
  for (const f of raw) {
    if (!isRecord(f)) return null;
    const path = typeof f.path === "string" ? f.path : "";
    const content = typeof f.content === "string" ? f.content : "";
    const mime = typeof f.mime === "string" ? f.mime : "";
    const hash = typeof f.hash === "string" ? f.hash : "";
    if (!isSafeBundlePath(path) || !content) return null;
    if (hash && sha256(content) !== hash) return null; // tampered/corrupted row
    files.push({
      path,
      mime: mime || guessMime(path),
      bytes: Buffer.byteLength(content, "utf8"),
      hash: hash || sha256(content),
      content,
    });
  }
  return files;
}

function guessMime(path: string): string {
  if (path.endsWith(".html")) return BUNDLE_PAGE_MIME;
  if (path.endsWith(".css")) return BUNDLE_CSS_MIME;
  if (path.endsWith(".js")) return BUNDLE_JS_MIME;
  return "application/octet-stream";
}

/** Validate a stored bundle (Site.bundleJson / SiteVersion.bundle). */
export function sanitizeBundle(raw: unknown): SiteBundle | null {
  if (!isRecord(raw)) return null;
  if (raw.bundleVersion !== BUNDLE_VERSION) return null;
  if (raw.engine !== "static" && raw.engine !== "react") return null;
  const files = parseManifestFiles(raw.files);
  if (!files) return null;
  const pages = Array.isArray(raw.pages)
    ? raw.pages.filter((p): p is string => typeof p === "string" && !!p)
    : [];
  const pageFiles = files.filter((f) => !!slugOfPagePath(f.path));
  if (pages.length === 0 || pageFiles.length === 0) return null;
  if (typeof raw.entry !== "string" || !files.some((f) => f.path === raw.entry)) return null;
  const canonical = files
    .map((f) => `${f.path}:${f.hash}`)
    .sort()
    .join("|");
  return {
    bundleVersion: BUNDLE_VERSION,
    engine: raw.engine,
    pages: pages.length ? pages : pageFiles.map((f) => slugOfPagePath(f.path)!),
    entry: raw.entry,
    files,
    contentHash: typeof raw.contentHash === "string" ? raw.contentHash : sha256(canonical),
    buildJobId: typeof raw.buildJobId === "string" ? raw.buildJobId : undefined,
  };
}

export function bundleFileOf(bundle: SiteBundle, path: string): BundleFile | null {
  return bundle.files.find((f) => f.path === path) ?? null;
}

export function bundlePageOf(bundle: SiteBundle, slug: string): BundleFile | null {
  return bundleFileOf(bundle, pagePathOf(slug)) ?? null;
}

export function bundleHomeSlug(bundle: SiteBundle): string {
  return slugOfPagePath(bundle.entry) ?? bundle.pages[0];
}

export function bundleBytes(bundle: SiteBundle): number {
  return bundle.files.reduce((a, f) => a + f.bytes, 0);
}
