// Upload type policy (pure — no DB, unit-testable).
//
// mime → file extension (also the response content-type when serving).
// Text references added after the 2026-12-23 incident: the wizard advertised
// .txt/.md but the API rejected them — the user's txt upload failed.

export const ALLOWED_MIME: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "application/pdf": ".pdf",
  "text/plain": ".txt",
  "text/markdown": ".md",
};

// Extension → canonical mime. Fallback for browsers that report an empty or
// generic type (Windows often sends "" for .md and application/octet-stream
// for .txt) — inference is only allowed FOR types already on the allowlist,
// so this can never widen what is accepted.
const EXT_TO_MIME: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".pdf": "application/pdf",
  ".txt": "text/plain",
  ".md": "text/markdown",
  ".markdown": "text/markdown",
};

/**
 * Resolve the upload's mime from the declared type, falling back to filename
 * extension inference when the declared type is empty or not on the
 * allowlist. Returns the canonical allowlisted mime, or null when the file
 * type is simply not allowed.
 */
export function resolveUploadMime(declaredType: string, filename: string): string | null {
  const mime = (declaredType || "").toLowerCase().split(";")[0].trim();
  if (ALLOWED_MIME[mime]) return mime;
  const ext = (filename || "").toLowerCase().match(/\.([a-z0-9]+)$/)?.[0] ?? "";
  const inferred = EXT_TO_MIME[ext];
  return inferred && ALLOWED_MIME[inferred] ? inferred : null;
}
