// Media module service — user upload path + per-site status queries (Phase 2),
// extended with the advanced archive (roadmap V7): stats, usage tracking,
// metadata edits and the gated delete. Pure decisions live in archive.ts;
// route handlers stay thin (module pattern).

import { db } from "@/lib/db";
import { MAX_MEDIA_BYTES, isImageMime, saveMedia, deleteMediaFile } from "./store";
import { isMediaRef, mediaUrl } from "./slots";
import {
  archiveWhere,
  canDeleteAsset,
  reduceStats,
  sanitizeAlt,
  sanitizeTags,
  scanJsonColumn,
  textMatchesMediaRef,
  MAX_ALT_LEN,
  type ArchiveMediaItem,
  type ArchiveStats,
} from "./archive";

export class MediaValidationError extends Error {
  code: string;
  constructor(code: string) {
    super(code);
    this.code = code;
  }
}

export type { ArchiveMediaItem, ArchiveStats };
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

/**
 * Searchable media archive (roadmap V2, extended in V7): text query plus
 * kind/tag filters over the site's READY assets — alt text, prompt, provider
 * and tags. Zero-token dashboard reuse (V4 UI) hits this; the pipeline's own
 * reuse is contentHash-based.
 */
export async function searchSiteMedia(
  siteId: string,
  query: string,
  opts: { kind?: string | null; tag?: string | null; limit?: number } = {}
): Promise<ArchiveMediaItem[]> {
  const rows = await db.mediaAsset.findMany({
    where: archiveWhere({ siteId, query, kind: opts.kind, tag: opts.tag }),
    select: {
      id: true,
      alt: true,
      kind: true,
      mime: true,
      size: true,
      slotType: true,
      pageSlug: true,
      provider: true,
      tags: true,
      width: true,
      height: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
    take: Math.min(Math.max(opts.limit ?? 50, 1), 100),
  });
  return rows.map((r) => ({
    ...r,
    url: mediaUrl(`sf-media:${r.id}`),
  }));
}

/** Storage + count stats for the archive header (single groupBy). */
export async function getSiteMediaStats(siteId: string): Promise<ArchiveStats> {
  const rows = await db.mediaAsset.groupBy({
    by: ["kind", "status"],
    _count: { kind: true },
    _sum: { size: true },
    where: { siteId },
  });
  return reduceStats(
    rows.map((r) => ({
      kind: r.kind as string,
      status: r.status as string,
      _count: { kind: r._count.kind },
      _sum: { size: r._sum.size },
    }))
  );
}

// ---------- V7: usage tracking + metadata edits + gated delete ----------

export type MediaUsage = {
  asset: ArchiveMediaItem | null;
  /** Raw asset status — delete policy input (READY only is deletable). */
  status: string;
  /** Internal: storage path for the file cleanup after row deletion. */
  storedPath: string;
  specPaths: string[];
  blueprintPaths: string[];
  /** The live bundle HTML still references the asset (raw hit — no paths). */
  bundleHit: boolean;
  used: boolean;
};

function toArchiveItem(row: {
  id: string; alt: string; kind: string; mime: string; size: number;
  slotType: string; pageSlug: string; provider: string; tags: string[];
  width: number; height: number; createdAt: Date;
}): ArchiveMediaItem {
  // Explicit picks (not a spread): status/storedPath stay internal.
  return {
    id: row.id, url: mediaUrl(`sf-media:${row.id}`), alt: row.alt, kind: row.kind,
    mime: row.mime, size: row.size, slotType: row.slotType, pageSlug: row.pageSlug,
    provider: row.provider, tags: row.tags, width: row.width, height: row.height,
    createdAt: row.createdAt,
  };
}

const ASSET_SELECT = {
  id: true, alt: true, kind: true, mime: true, size: true,
  slotType: true, pageSlug: true, provider: true, tags: true,
  width: true, height: true, createdAt: true, status: true, storedPath: true,
} as const;

/**
 * Where is this asset referenced? Scans the three live JSON surfaces with the
 * pure scanner: current spec ("sf-media:<id>"), widget blueprint
 * ("/api/media/<id>") and the live bundle HTML (resolved URLs). Old ledger
 * versions are intentionally NOT scanned — usage means "live today".
 */
export async function findMediaUsage(siteId: string, assetId: string): Promise<MediaUsage> {
  const [asset, site] = await Promise.all([
    db.mediaAsset.findFirst({ where: { id: assetId, siteId }, select: ASSET_SELECT }),
    db.site.findUnique({
      where: { id: siteId },
      select: { specJson: true, blueprintJson: true, bundleJson: true },
    }),
  ]);
  if (!asset) throw new MediaValidationError("MEDIA_ASSET_NOT_FOUND");
  const assetStatus = asset.status;

  const spec = scanJsonColumn(site?.specJson ?? null, assetId);
  const blueprint = scanJsonColumn(site?.blueprintJson ?? null, assetId);
  const bundleRaw =
    site?.bundleJson === null || site?.bundleJson === undefined
      ? ""
      : typeof site.bundleJson === "string"
        ? site.bundleJson
        : JSON.stringify(site.bundleJson);
  const bundleHit = bundleRaw.length > 0 && textMatchesMediaRef(bundleRaw, assetId);

  const paths = [...spec.paths, ...blueprint.paths];
  return {
    asset: toArchiveItem(asset),
    status: assetStatus,
    storedPath: asset.storedPath,
    specPaths: spec.paths,
    blueprintPaths: blueprint.paths,
    bundleHit,
    used: paths.length > 0 || bundleHit,
  };
}

/**
 * Edit archive metadata (alt + tags). Metadata is NOT part of the spec —
 * edits are live immediately, create no ledger version and never touch the
 * generated site. That is why no PENDING-plan lock applies here.
 */
export async function updateSiteMediaMeta(
  siteId: string,
  assetId: string,
  patch: { alt?: unknown; tags?: unknown }
): Promise<ArchiveMediaItem> {
  const hasAlt = "alt" in patch;
  const hasTags = "tags" in patch;
  if (!hasAlt && !hasTags) throw new MediaValidationError("MEDIA_INVALID_META");
  if (hasAlt && typeof patch.alt !== "string") throw new MediaValidationError("MEDIA_INVALID_META");
  if (hasTags && !Array.isArray(patch.tags)) throw new MediaValidationError("MEDIA_INVALID_META");

  const data: { alt?: string; tags?: string[] } = {};
  if (hasAlt) data.alt = sanitizeAlt(patch.alt).slice(0, MAX_ALT_LEN);
  if (hasTags) data.tags = sanitizeTags(patch.tags);

  const row = await db.mediaAsset.updateMany({
    where: { id: assetId, siteId, status: "READY" },
    data,
  });
  if (row.count === 0) throw new MediaValidationError("MEDIA_ASSET_NOT_FOUND");

  const fresh = await db.mediaAsset.findUniqueOrThrow({
    where: { id: assetId },
    select: ASSET_SELECT,
  });
  return toArchiveItem(fresh);
}

/**
 * Delete a READY asset — refused while anything still references it (spec,
 * blueprint or live bundle). The row is removed with a status-guarded
 * deleteMany so a concurrent pipeline write cannot be deleted by accident;
 * the file removal is best-effort after the row is gone.
 */
export async function deleteSiteMedia(
  siteId: string,
  assetId: string
): Promise<{ deleted: true; freedBytes: number }> {
  const usage = await findMediaUsage(siteId, assetId);
  const asset = usage.asset;
  if (!asset) throw new MediaValidationError("MEDIA_ASSET_NOT_FOUND");

  const verdict = canDeleteAsset({ status: usage.status }, [...usage.specPaths, ...usage.blueprintPaths], usage.bundleHit);
  if (!verdict.ok) throw new MediaValidationError(verdict.code);

  const gone = await db.mediaAsset.deleteMany({
    where: { id: assetId, siteId, status: "READY" },
  });
  if (gone.count === 0) throw new MediaValidationError("MEDIA_ASSET_NOT_FOUND");

  try {
    await deleteMediaFile(siteId, usage.storedPath || "");
  } catch (e) {
    // Row is already gone — an orphaned file must not fail the API call.
    console.warn(`[media:delete:${siteId}] file cleanup failed for ${assetId}:`, e);
  }
  return { deleted: true, freedBytes: asset.size };
}

export { isMediaRef };
