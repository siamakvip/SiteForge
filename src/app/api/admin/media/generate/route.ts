// Admin AI image generation — POST /api/admin/media/generate
// The single acquisition path for new imagery since the Dec 2026 stock-API
// sunset: text → image via the AI gateway, immediately persisted into the
// Asset library (content-addressed, prompt + model metadata kept) because
// provider links expire (Z.ai ~30 days) and must never be hot-linked.

import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { ok, bad, errorResponse } from "@/lib/api";
import { generateAiAsset, AiImageError } from "@/modules/media/ai";
import { toAssetView } from "@/modules/media/store";

export async function POST(req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  const body = (await req.json().catch(() => null)) as
    | { prompt?: string; size?: string; quality?: "standard" | "hd" }
    | null;

  const prompt = (body?.prompt ?? "").trim();
  if (prompt.length < 3) return bad("Provide an image prompt (min 3 chars).");
  const size = body?.size?.trim() || undefined;
  const quality =
    body?.quality === "hd" ? "hd" : body?.quality === "standard" ? "standard" : undefined;

  try {
    const asset = await generateAiAsset({ prompt, size, quality });
    return ok({ asset: toAssetView(asset) });
  } catch (e) {
    console.error("[admin/media/generate] failed:", e);
    // AiImageError carries the real provider/config cause — pass it through.
    if (e instanceof AiImageError) return bad(e.message, 502);
    return errorResponse(e);
  }
}
