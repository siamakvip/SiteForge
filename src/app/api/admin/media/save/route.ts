// Admin media save — POST /api/admin/media/save
// Body: { query: string, images: StockImage[] }
// Downloads each selected image once, dedupes by content hash and stores it
// with full metadata (source, provider, license, photographer, query).

import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { ok, bad, errorResponse } from "@/lib/api";
import { saveStockAsset, toAssetView, MediaDownloadError } from "@/modules/media/store";
import type { StockImage } from "@/modules/media/types";

export async function POST(req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  const body = (await req.json().catch(() => null)) as
    | { query?: string; images?: StockImage[] }
    | null;

  const query = (body?.query ?? "").trim();
  const images = (body?.images ?? []).filter(
    (img) =>
      img &&
      typeof img.provider === "string" &&
      typeof img.remoteId === "string" &&
      typeof img.originUrl === "string" &&
      img.originUrl.startsWith("http")
  );
  if (!images.length) return bad("No valid images to save.");
  if (images.length > 20) return bad("Save at most 20 images per request.");

  const saved: unknown[] = [];
  const failed: { remoteId: string; error: string }[] = [];

  for (const image of images) {
    try {
      const asset = await saveStockAsset(image, query);
      saved.push(toAssetView(asset));
    } catch (e) {
      const message =
        e instanceof MediaDownloadError ? e.message : e instanceof Error ? e.message : String(e);
      failed.push({ remoteId: image.remoteId, error: message });
    }
  }

  try {
    return ok({ saved, failed });
  } catch (e) {
    console.error("[admin/media/save] failed:", e);
    return errorResponse(e);
  }
}
