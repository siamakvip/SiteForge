// Media store — downloads images once, stores them content-addressed on disk
// and keeps full metadata in the Asset table so nothing is ever re-fetched
// from the provider (and stock/AI sources survive their own rate limits and
// expiring links).

import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { db } from "@/lib/db";
import type { Asset, Prisma } from "@prisma/client";
import { MediaProviderError, type AssetView, type StockImage } from "./types";

/** Content-addressed storage root (same "uploads" convention as health.ts). */
export const MEDIA_ROOT = path.join(process.cwd(), "uploads", "media");

const MAX_BYTES = 15 * 1024 * 1024; // 15 MB per image
const DOWNLOAD_TIMEOUT_MS = 25_000;
const USER_AGENT = "SiteForge/1.0 (website builder; asset caching)";

const MIME_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export class MediaDownloadError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "MediaDownloadError";
    this.status = status;
  }
}

function extForMime(mime: string): string | null {
  return MIME_EXT[mime.toLowerCase()] ?? null;
}

/** Resolve a storedPath to an absolute path, refusing anything outside MEDIA_ROOT. */
export function resolveStoredPath(storedPath: string): string {
  const abs = path.resolve(MEDIA_ROOT, storedPath);
  if (!abs.startsWith(MEDIA_ROOT + path.sep)) {
    throw new MediaDownloadError("invalid stored path");
  }
  return abs;
}

export type DownloadedImage = { buffer: Buffer; mime: string; ext: string };

/** Fetch a remote image with size/type guards. */
export async function downloadImage(url: string): Promise<DownloadedImage> {
  let res: Response;
  try {
    res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "image/jpeg,image/png,image/webp,*/*;q=0.8" },
      signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
      redirect: "follow",
      cache: "no-store",
    });
  } catch (e) {
    throw new MediaDownloadError(`download failed: ${String(e)}`);
  }
  if (!res.ok) throw new MediaDownloadError(`HTTP ${res.status} for image`, res.status);

  const mime = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  const ext = extForMime(mime);
  if (!ext) {
    throw new MediaDownloadError(`unsupported content-type "${mime || "unknown"}"`);
  }

  const declared = Number(res.headers.get("content-length") ?? 0);
  if (declared > MAX_BYTES) throw new MediaDownloadError("image larger than 15 MB");

  const buffer = Buffer.from(await res.arrayBuffer());
  if (buffer.byteLength === 0) throw new MediaDownloadError("empty image body");
  if (buffer.byteLength > MAX_BYTES) throw new MediaDownloadError("image larger than 15 MB");

  return { buffer, mime, ext };
}

function hashBuffer(buffer: Buffer): string {
  return createHash("sha256").update(buffer).digest("hex");
}

function monthDir(): string {
  const now = new Date();
  return path.join(String(now.getUTCFullYear()), String(now.getUTCMonth() + 1).padStart(2, "0"));
}

async function persistFile(buffer: Buffer, ext: string, hash: string): Promise<string> {
  const rel = path.join("media", monthDir(), `${hash}.${ext}`).replaceAll("\\", "/");
  const abs = resolveStoredPath(rel);
  await mkdir(path.dirname(abs), { recursive: true });
  await writeFile(abs, buffer);
  return rel;
}

type AssetCreateInput = Prisma.AssetCreateInput;

async function createAsset(data: AssetCreateInput): Promise<Asset> {
  return db.asset.create({ data });
}

/**
 * Save a stock image: download once, dedupe by content hash (and per-provider
 * remote id), then persist file + full metadata for reuse.
 */
export async function saveStockAsset(image: StockImage, searchQuery: string): Promise<Asset> {
  // 1) Already in the library under this provider id? (re-search cache hit)
  const byRemote = await db.asset.findUnique({
    where: { provider_remoteId: { provider: image.provider, remoteId: image.remoteId } },
  });
  if (byRemote) {
    // keep originUrl fresh — providers rotate CDN hosts over time
    if (image.originUrl && image.originUrl !== byRemote.originUrl) {
      return db.asset.update({
        where: { id: byRemote.id },
        data: { originUrl: image.originUrl, thumbUrl: image.thumbUrl },
      });
    }
    return byRemote;
  }

  // 2) Download + global content dedupe (same file from any provider)
  const { buffer, mime, ext } = await downloadImage(image.originUrl);
  const fileHash = hashBuffer(buffer);
  const byHash = await db.asset.findUnique({ where: { fileHash } });
  if (byHash) {
    // content known — register the provider mapping so future searches hit it
    return db.asset
      .update({
        where: { id: byHash.id },
        data: { provider: image.provider, remoteId: image.remoteId, thumbUrl: image.thumbUrl },
      })
      .catch(() => byHash); // unique(provider, remoteId) clash → keep original
  }

  // 3) Persist file + row
  const storedPath = await persistFile(buffer, ext, fileHash);
  return createAsset({
    source: "STOCK",
    provider: image.provider,
    remoteId: image.remoteId,
    originUrl: image.originUrl,
    thumbUrl: image.thumbUrl,
    storedPath,
    mime,
    width: image.width,
    height: image.height,
    size: buffer.byteLength,
    fileHash,
    title: image.title,
    altText: image.altText,
    photographer: image.photographer,
    license: image.license,
    licenseUrl: image.licenseUrl,
    attribution: image.attribution,
    tags: image.tags.length ? image.tags.join(", ") : null,
    searchQuery,
  });
}

/** Save an uploaded file (site owner) as an UPLOAD asset. */
export async function saveUploadAsset(args: {
  buffer: Buffer;
  mime: string;
  ownerId: string;
  siteId?: string | null;
  title?: string | null;
  altText?: string | null;
}): Promise<Asset> {
  const ext = extForMime(args.mime);
  if (!ext) throw new MediaDownloadError(`unsupported upload type "${args.mime}"`);
  if (args.buffer.byteLength === 0 || args.buffer.byteLength > MAX_BYTES) {
    throw new MediaDownloadError("upload must be 1 byte – 15 MB");
  }

  const fileHash = hashBuffer(args.buffer);
  const byHash = await db.asset.findUnique({ where: { fileHash } });
  if (byHash) return byHash; // same file re-uploaded → reuse

  const storedPath = await persistFile(args.buffer, ext, fileHash);
  return createAsset({
    source: "UPLOAD",
    storedPath,
    mime: args.mime,
    size: args.buffer.byteLength,
    fileHash,
    title: args.title ?? null,
    altText: args.altText ?? null,
  });
}

/** Save an AI-generated image (source AI, prompt + model kept for provenance). */
export async function saveAiAsset(args: {
  buffer: Buffer;
  mime: string;
  originUrl?: string | null;
  prompt: string;
  model: string;
}): Promise<Asset> {
  const ext = extForMime(args.mime);
  if (!ext) throw new MediaDownloadError(`unsupported AI image type "${args.mime}"`);

  const fileHash = hashBuffer(args.buffer);
  const byHash = await db.asset.findUnique({ where: { fileHash } });
  if (byHash) return byHash;

  const storedPath = await persistFile(args.buffer, ext, fileHash);
  return createAsset({
    source: "AI",
    provider: args.model,
    originUrl: args.originUrl ?? null,
    storedPath,
    mime: args.mime,
    size: args.buffer.byteLength,
    fileHash,
    title: args.prompt.slice(0, 80),
    altText: args.prompt.slice(0, 200),
    license: "generated", // no third-party license applies
    prompt: args.prompt,
    model: args.model,
    tags: "ai-generated",
  });
}

/** Public URL under which the app serves a stored asset. */
export function assetUrl(id: string): string {
  return `/api/media/${id}`;
}

/** Mark assets as used by a site build (reuse statistics). */
export async function markAssetsUsed(ids: string[]): Promise<void> {
  if (!ids.length) return;
  await db.asset.updateMany({
    where: { id: { in: ids } },
    data: { useCount: { increment: 1 }, lastUsedAt: new Date() },
  });
}

/** UI-safe projection — never exposes file paths. */
export function toAssetView(asset: Asset): AssetView {
  return {
    id: asset.id,
    source: asset.source,
    provider: asset.provider,
    url: assetUrl(asset.id),
    thumbUrl: asset.thumbUrl ?? assetUrl(asset.id),
    title: asset.title,
    altText: asset.altText,
    photographer: asset.photographer,
    license: asset.license,
    licenseUrl: asset.licenseUrl,
    attribution: asset.attribution,
    width: asset.width,
    height: asset.height,
    tags: (asset.tags ?? "").split(",").map((t) => t.trim()).filter(Boolean),
    prompt: asset.prompt,
    size: asset.size,
    createdAt: asset.createdAt.toISOString(),
  };
}

export { MediaProviderError };
