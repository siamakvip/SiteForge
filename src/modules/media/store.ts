// Media store (Phase 2 — image pipeline, roadmap scenario S4).
//
// Generated and user-uploaded site images live on local disk under
// <project>/storage/media/<siteId>/ with server-generated UUID file names —
// the same policy as the Phase 0 upload store, so nothing user-controlled is
// ever a filesystem path. Assets are PERMANENT (acceptance criterion 3:
// images must survive server restarts and later visits) and are cleaned up
// only when their site is deleted.
//
// Phase 4 (real publishing) swaps this module for object storage; callers
// keep the same contract.

import { randomUUID } from "node:crypto";
import { mkdir, readFile, rmdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

export const MAX_MEDIA_BYTES = 8 * 1024 * 1024; // 8 MB per generated/uploaded image

const ALLOWED_MIME: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
  "image/svg+xml": ".svg",
  "image/gif": ".gif",
};

export function mediaMimeExt(mime: string): string | null {
  return ALLOWED_MIME[mime.toLowerCase()] ?? null;
}

export function isImageMime(mime: string): boolean {
  return mime.toLowerCase().startsWith("image/");
}

function mediaRoot(): string {
  return path.join(process.cwd(), "storage", "media");
}

function siteDir(siteId: string): string {
  // siteId is a cuid from our own DB; still refuse anything path-like so a
  // hand-edited DB row can never escape the media root (defense in depth,
  // same posture as uploads.ts).
  if (!/^[\w-]+$/.test(siteId)) throw new Error("INVALID_SITE_ID");
  return path.join(mediaRoot(), siteId);
}

export function mediaFilePath(siteId: string, storedPath: string): string | null {
  // storedPath is server-generated (UUID + ext); refuse separators/oddities.
  if (!/^[\w.-]+$/.test(storedPath) || storedPath.includes("/") || storedPath.includes("\\")) return null;
  return path.join(siteDir(siteId), storedPath);
}

export type SavedMedia = { storedPath: string; size: number };

/** Persist image bytes for a site under a fresh UUID name. */
export async function saveMedia(siteId: string, mime: string, bytes: Buffer): Promise<SavedMedia> {
  const ext = mediaMimeExt(mime);
  if (!ext) throw new Error("MEDIA_MIME_NOT_ALLOWED");
  if (bytes.length <= 0) throw new Error("MEDIA_EMPTY");
  if (bytes.length > MAX_MEDIA_BYTES) throw new Error("MEDIA_TOO_LARGE");

  const dir = siteDir(siteId);
  await mkdir(dir, { recursive: true });
  const storedPath = `${randomUUID()}${ext}`;
  await writeFile(path.join(dir, storedPath), bytes);
  return { storedPath, size: bytes.length };
}

/**
 * Read a stored asset. Returns null when the file is missing/corrupt —
 * callers treat that as "not ready" and the renderer falls back to the
 * gradient (acceptance criterion 2: render must never break).
 */
export async function readMedia(siteId: string, storedPath: string): Promise<Buffer | null> {
  const p = mediaFilePath(siteId, storedPath);
  if (!p) return null;
  try {
    return await readFile(p);
  } catch {
    return null;
  }
}

/** Delete one asset file. Missing file is not an error (idempotent cleanup). */
export async function deleteMediaFile(siteId: string, storedPath: string): Promise<void> {
  const p = mediaFilePath(siteId, storedPath);
  if (!p) return;
  await unlink(p).catch(() => undefined);
}

/**
 * Retention policy: media lives exactly as long as its site. Called from the
 * site delete path — the DB rows cascade, the files are removed here.
 */
export async function deleteSiteMedia(siteId: string, storedPaths: string[]): Promise<void> {
  for (const sp of storedPaths) await deleteMediaFile(siteId, sp);
  // Best-effort empty directory removal (ignore when other assets remain).
  try {
    await rmdir(siteDir(siteId));
  } catch {
    // not empty (or already gone) — fine
  }
}
