// Upload storage service (Phase 0 — upload pipeline).
//
// Files live on local disk under <project>/storage/uploads (gitignored) and
// metadata in the Upload table. Serving goes through the API route, never
// through the webroot — so nothing user-supplied is ever executable or
// directly URL-guessable. Phase 4 (real publishing) swaps this module for
// object storage; callers keep the same contract.
//
// Limits: allowlisted mime types only, 5 MB per file, 8 live unattached
// uploads per user (the wizard offers at most 5).

import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { db } from "@/lib/db";
import { ALLOWED_MIME, resolveUploadMime } from "./upload-mime";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_OPEN_UPLOADS_PER_USER = 8;

export { resolveUploadMime };

function storageDir(): string {
  // PROJECT ROOT — uploads module lives at src/modules/builder/uploads.ts
  return path.join(process.cwd(), "storage", "uploads");
}

export class UploadValidationError extends Error {
  code: string;
  constructor(code: string) {
    super(code);
    this.code = code;
  }
}

export type StoredUpload = {
  id: string;
  filename: string;
  mime: string;
  size: number;
};

/** Brand-asset roles the wizard can declare for an upload (Upload.kind). */
export type UploadKind = "logo" | "brandguide";

/**
 * Persist one uploaded file for a user. Validates mime + size, stores bytes
 * under a server-generated UUID name (original filename is kept in the DB
 * row only — never on disk), and enforces the per-user cap. `kind` marks the
 * brief's brand-asset role: "logo" (images only) or "brandguide"
 * (text/pdf only); null = generic reference material.
 */
export async function saveUpload(
  userId: string,
  file: File,
  kind: UploadKind | null = null
): Promise<StoredUpload> {
  const mime = resolveUploadMime(file.type, file.name);
  if (!mime) throw new UploadValidationError("UPLOAD_TYPE_NOT_ALLOWED");
  const kindOk =
    kind === "logo" ? mime.startsWith("image/") :
    kind === "brandguide" ? mime === "text/plain" || mime === "text/markdown" || mime === "application/pdf" :
    true;
  if (!kindOk) throw new UploadValidationError("UPLOAD_TYPE_NOT_ALLOWED");
  const ext = ALLOWED_MIME[mime];
  if (file.size <= 0) throw new UploadValidationError("UPLOAD_EMPTY");
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadValidationError("UPLOAD_TOO_LARGE");

  const openCount = await db.upload.count({ where: { ownerId: userId, siteId: null } });
  if (openCount >= MAX_OPEN_UPLOADS_PER_USER) throw new UploadValidationError("UPLOAD_LIMIT_REACHED");

  const dir = storageDir();
  await mkdir(dir, { recursive: true });
  const diskName = `${randomUUID()}${ext}`;
  const bytes = Buffer.from(await file.arrayBuffer());

  // Defense in depth: a crafted File whose name escapes the directory is
  // impossible by construction (UUID name), and the mime was allowlisted.
  await writeFile(path.join(dir, diskName), bytes);

  const row = await db.upload.create({
    data: {
      ownerId: userId,
      filename: file.name.slice(0, 180) || `upload${ext}`,
      storedPath: diskName,
      mime,
      size: bytes.length,
      kind,
    },
  });

  return { id: row.id, filename: row.filename, mime: row.mime, size: row.size };
}

/**
 * Load an upload owned by the user (or any upload for admins). Returns the
 * bytes + metadata for serving, or null when not found / not permitted.
 */
export async function readUpload(
  id: string,
  user: { id: string; role: string }
): Promise<{ filename: string; mime: string; bytes: Buffer } | null> {
  const row = await db.upload.findUnique({ where: { id } });
  if (!row) return null;
  if (row.ownerId !== user.id && user.role !== "ADMIN") return null;

  // storedPath is server-generated (UUID + ext); still, refuse anything with
  // a path separator so a hand-edited DB row can never escape the directory.
  if (!/^[\w.-]+$/.test(row.storedPath) || row.storedPath.includes("/") || row.storedPath.includes("\\")) return null;

  try {
    const bytes = await readFile(path.join(storageDir(), row.storedPath));
    return { filename: row.filename, mime: row.mime, bytes };
  } catch {
    return null;
  }
}

/** Delete an upload the user owns (file + row). Missing file is not an error. */
export async function deleteUpload(id: string, userId: string): Promise<boolean> {
  const row = await db.upload.findUnique({ where: { id } });
  if (!row || row.ownerId !== userId) return false;
  await db.upload.delete({ where: { id } }).catch(() => undefined);
  if (/^[\w.-]+$/.test(row.storedPath)) {
    await unlink(path.join(storageDir(), row.storedPath)).catch(() => undefined);
  }
  return true;
}
