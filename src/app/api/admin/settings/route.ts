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
    // e.g. missing tables or unwritable SQLite file — surface the cause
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
    aiImageUrl?: string | null;
    aiImageModel?: string | null;
    aiMaxTokensPerJob?: number;
    pixabayApiKey?: string | null;
    openverseClientId?: string | null;
    openverseClientSecret?: string | null;
    umamiUrl?: string | null;
    umamiSiteId?: string | null;
    mockPayment?: boolean;
  } | null;

  if (!body) return bad("Invalid payload.");

  // NOTE: wrapped so that infrastructure failures (SQLite readonly, missing
  // table, disk full…) reach the admin UI as a readable toast message.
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
  aiImageUrl?: string | null;
  aiImageModel?: string | null;
  aiMaxTokensPerJob?: number;
  pixabayApiKey?: string | null;
  openverseClientId?: string | null;
  openverseClientSecret?: string | null;
  umamiUrl?: string | null;
  umamiSiteId?: string | null;
  mockPayment?: boolean;
}) {
  const maxTokens =
    typeof body.aiMaxTokensPerJob === "number" && body.aiMaxTokensPerJob > 0
      ? Math.floor(body.aiMaxTokensPerJob)
      : 200000;

  return updateSystemSettings({
    aiBaseUrl: body.aiBaseUrl ?? null,
    aiApiKey: body.aiApiKey ?? null,
    aiModel: body.aiModel ?? null,
    aiImageUrl: body.aiImageUrl ?? null,
    aiImageModel: body.aiImageModel ?? null,
    aiMaxTokensPerJob: maxTokens,
    pixabayApiKey: body.pixabayApiKey ?? null,
    openverseClientId: body.openverseClientId ?? null,
    openverseClientSecret: body.openverseClientSecret ?? null,
    umamiUrl: body.umamiUrl ?? null,
    umamiSiteId: body.umamiSiteId ?? null,
    mockPayment: body.mockPayment ?? true,
  });
}
