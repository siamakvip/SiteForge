import type { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { getSystemSettings, updateSystemSettings } from "@/modules/ai-gateway/config";
import { bad, ok } from "@/lib/api";

export async function GET() {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  return ok({ settings: await getSystemSettings() });
}

export async function PUT(req: NextRequest) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  const body = (await req.json().catch(() => null)) as {
    aiBaseUrl?: string | null;
    aiApiKey?: string | null;
    aiModel?: string | null;
    aiMaxTokensPerJob?: number;
    umamiUrl?: string | null;
    umamiSiteId?: string | null;
    mockPayment?: boolean;
  } | null;

  if (!body) return bad("Invalid payload.");

  const maxTokens =
    typeof body.aiMaxTokensPerJob === "number" && body.aiMaxTokensPerJob > 0
      ? Math.floor(body.aiMaxTokensPerJob)
      : 200000;

  const settings = await updateSystemSettings({
    aiBaseUrl: body.aiBaseUrl ?? null,
    aiApiKey: body.aiApiKey ?? null,
    aiModel: body.aiModel ?? null,
    aiMaxTokensPerJob: maxTokens,
    umamiUrl: body.umamiUrl ?? null,
    umamiSiteId: body.umamiSiteId ?? null,
    mockPayment: body.mockPayment ?? true,
  });

  return ok({ settings });
}
