import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { getSystemSettings, updateSystemSettings } from "@/modules/ai-gateway/config";
import { bad, ok, errorResponse } from "@/lib/api";

export async function GET() {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  try {
    return ok({ settings: await getSystemSettings() });
  } catch (e) {
    // e.g. missing tables or DB permission problems — surface the cause
    console.error("[admin/settings] GET failed:", e);
    return errorResponse(e);
  }
}

export async function PUT(req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  const body = (await req.json().catch(() => null)) as {
    aiBaseUrl?: string | null;
    aiApiKey?: string | null;
    aiModel?: string | null;
    aiMaxTokensPerJob?: number;
    aiTimeoutMs?: number;
    umamiUrl?: string | null;
    umamiSiteId?: string | null;
    mockPayment?: boolean;
    aiMockDisabled?: boolean;
    imageProvider?: string | null;
    imageModel?: string | null;
    maxImagesPerBuild?: number;
  } | null;

  if (!body) return bad("Invalid payload.");

  // NOTE: wrapped so that infrastructure failures (DB permission errors,
  // missing table, disk full…) reach the admin UI as a readable toast message.
  try {
    return ok({ settings: await updateSettings(body) });
  } catch (e) {
    console.error("[admin/settings] PUT failed:", e);
    return errorResponse(e);
  }
}

async function updateSettings(body: {
  aiBaseUrl?: string | null;
  aiApiKey?: string | null;
  aiModel?: string | null;
  aiMaxTokensPerJob?: number;
  aiTimeoutMs?: number;
  umamiUrl?: string | null;
  umamiSiteId?: string | null;
  mockPayment?: boolean;
  aiMockDisabled?: boolean;
  imageProvider?: string | null;
  imageModel?: string | null;
  maxImagesPerBuild?: number;
}) {
  const maxTokens =
    typeof body.aiMaxTokensPerJob === "number" && body.aiMaxTokensPerJob > 0
      ? Math.floor(body.aiMaxTokensPerJob)
      : 200000;

  // Phase 3: per-call AI timeout policy (2s floor — lower values would abort
  // even healthy local calls; 10 min ceiling — a hung endpoint must never
  // wedge a worker slot forever).
  const aiTimeoutMs =
    typeof body.aiTimeoutMs === "number" && body.aiTimeoutMs > 0
      ? Math.min(600_000, Math.max(2_000, Math.floor(body.aiTimeoutMs)))
      : 120_000;

  // Image pipeline (Phase 2) — provider whitelist + sane budget bounds.
  const imageProvider = body.imageProvider === "openai" ? "openai" : "local";
  const maxImages =
    typeof body.maxImagesPerBuild === "number" && body.maxImagesPerBuild > 0
      ? Math.min(200, Math.floor(body.maxImagesPerBuild))
      : 24;

  return updateSystemSettings({
    aiBaseUrl: body.aiBaseUrl ?? null,
    aiApiKey: body.aiApiKey ?? null,
    aiModel: body.aiModel ?? null,
    aiMaxTokensPerJob: maxTokens,
    aiTimeoutMs,
    umamiUrl: body.umamiUrl ?? null,
    umamiSiteId: body.umamiSiteId ?? null,
    mockPayment: body.mockPayment ?? true,
    aiMockDisabled: body.aiMockDisabled ?? false,
    imageProvider,
    imageModel: body.imageModel ?? null,
    maxImagesPerBuild: maxImages,
  });
}
