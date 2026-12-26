// Media module service — user upload path + per-site status queries (Phase 2).
// Route handlers stay thin; DB-touching logic lives here (module pattern).

import { db } from "@/lib/db";
import { MAX_MEDIA_BYTES, isImageMime, saveMedia } from "./store";
import { isMediaRef, mediaUrl } from "./slots";

export class MediaValidationError extends Error {
  code: string;
  constructor(code: string) {
    super(code);
    this.code = code;
  }
}

export type UploadedMedia = { id: string; ref: string; url: string; alt: string; width: number; height: number };

/**
 * Store a user-uploaded image as a READY asset bound to the site. The user
 * then references it from content fields (picker writes the sf-media ref).
 * Acceptance criterion 4: non-image or oversized files are rejected with a
 * transparent, coded error.
 */
export async function uploadSiteMedia(
  siteId: string,
  userId: string,
  file: File
): Promise<UploadedMedia> {
  const site = await db.site.findUnique({ where: { id: siteId }, select: { ownerId: true } });
  if (!site || site.ownerId !== userId) throw new MediaValidationError("SITE_NOT_FOUND");

  const mime = (file.type || "").toLowerCase();
  if (!mime || !isImageMime(mime)) throw new MediaValidationError("MEDIA_TYPE_NOT_ALLOWED");
  if (file.size <= 0) throw new MediaValidationError("MEDIA_EMPTY");
  if (file.size > MAX_MEDIA_BYTES) throw new MediaValidationError("MEDIA_TOO_LARGE");

  // PNG/JPEG/WebP/SVG/GIF only — image/* alone would allow image/x-oddities.
  const probe = await file.slice(0, 4).arrayBuffer();
  const sig = new Uint8Array(probe);
  const isPng = sig[0] === 0x89 && sig[1] === 0x50;
  const isJpeg = sig[0] === 0xff && sig[1] === 0xd8;
  const isGif = sig[0] === 0x47 && sig[1] === 0x49;
  const isRiff = sig[0] === 0x52 && sig[1] === 0x49; // WEBP (RIFF)
  const isSvg = mime === "image/svg+xml";
  const startsWithLt = sig[0] === 0x3c; // "<" — svg/xml
  if (!(isPng || isJpeg || isGif || isRiff || isSvg || startsWithLt)) {
    throw new MediaValidationError("MEDIA_TYPE_NOT_ALLOWED");
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const saved = await saveMedia(siteId, mime, bytes);
  const alt = (file.name || "image").replace(/\.[a-z0-9]+$/i, "").slice(0, 120) || "image";

  const row = await db.mediaAsset.create({
    data: {
      siteId,
      kind: "UPLOADED",
      status: "READY",
      slotType: "upload",
      pageSlug: "-",
      slotKey: `upload:${crypto.randomUUID()}`,
      contentHash: "upload",
      alt,
      provider: "user-upload",
      mime,
      size: saved.size,
      width: 0,
      height: 0,
      storedPath: saved.storedPath,
    },
  });

  return { id: row.id, ref: `sf-media:${row.id}`, url: mediaUrl(`sf-media:${row.id}`), alt, width: row.width, height: row.height };
}

export type MediaStatus = {
  ready: number;
  failed: number;
  uploaded: number;
  failedItems: { slotKey: string; slotType: string; pageSlug: string; error: string | null; alt: string }[];
  lastProvider: string | null;
};

/** Status summary for the site page chip + build result screens. */
export async function getSiteMediaStatus(siteId: string): Promise<MediaStatus> {
  const assets = await db.mediaAsset.findMany({
    where: { siteId },
    select: { status: true, kind: true, slotKey: true, slotType: true, pageSlug: true, error: true, alt: true, provider: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  });
  const failedItems = assets
    .filter((a) => a.status === "FAILED")
    .map((a) => ({ slotKey: a.slotKey, slotType: a.slotType, pageSlug: a.pageSlug, error: a.error, alt: a.alt }))
    .slice(0, 10);
  return {
    ready: assets.filter((a) => a.status === "READY" && a.kind === "GENERATED").length,
    failed: assets.filter((a) => a.status === "FAILED").length,
    uploaded: assets.filter((a) => a.status === "READY" && a.kind === "UPLOADED").length,
    failedItems,
    lastProvider: assets.find((a) => a.kind === "GENERATED")?.provider ?? null,
  };
}

/** All stored paths (for site-delete cleanup). */
export async function listStoredPaths(siteId: string): Promise<string[]> {
  const rows = await db.mediaAsset.findMany({ where: { siteId }, select: { storedPath: true } });
  return rows.map((r) => r.storedPath);
}

export type ArchiveMediaItem = {
  id: string;
  url: string;
  alt: string;
  slotType: string;
  pageSlug: string;
  provider: string;
  tags: string[];
  width: number;
  height: number;
  createdAt: Date;
};

/**
 * Searchable media archive (roadmap V2): text query over the site's READY
 * assets — alt text, prompt, provider and tags. Zero-token dashboard reuse
 * (V4 UI) hits this; the pipeline's own reuse is contentHash-based.
 */
export async function searchSiteMedia(siteId: string, query: string, limit = 50): Promise<ArchiveMediaItem[]> {
  const q = query.trim();
  const rows = await db.mediaAsset.findMany({
    where: {
      siteId,
      status: "READY",
      ...(q
        ? {
            OR: [
              { alt: { contains: q, mode: "insensitive" } },
              { prompt: { contains: q, mode: "insensitive" } },
              { provider: { contains: q, mode: "insensitive" } },
              { slotType: { contains: q, mode: "insensitive" } },
              { tags: { has: q } },
              { tags: { hasSome: q.split(/\s+/).filter((t) => t.length > 1) } },
            ],
          }
        : {}),
    },
    select: {
      id: true,
      alt: true,
      slotType: true,
      pageSlug: true,
      provider: true,
      tags: true,
      width: true,
      height: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
    take: Math.min(Math.max(limit, 1), 100),
  });
  return rows.map((r) => ({
    ...r,
    url: mediaUrl(`sf-media:${r.id}`),
  }));
}

export { isMediaRef };
