// Admin media search — GET /api/admin/media/search?q=…&count=8
// Returns normalized stock results (not yet saved to the library). The UI
// shows the grid; saving selected images happens via /api/admin/media/save.

import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { ok, bad, errorResponse } from "@/lib/api";
import { searchStock } from "@/modules/media/config";

export async function GET(req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  const q = (req.nextUrl.searchParams.get("q") ?? "").trim();
  const count = Number(req.nextUrl.searchParams.get("count") ?? 8);
  if (q.length < 2) return bad("Provide a search query (min 2 chars).");

  try {
    const result = await searchStock({ query: q, count: Number.isFinite(count) ? count : 8 });
    return ok(result);
  } catch (e) {
    console.error("[admin/media/search] failed:", e);
    return errorResponse(e);
  }
}
