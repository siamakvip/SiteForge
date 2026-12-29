// Admin: per-plan support quotas editor (product decision — the ADMIN sets
// which plans get the AI support chat and with what budget).
//
// GET   → active plans with their support quota fields.
// PATCH → update ONE plan's supportQuota / supportTokenQuota.
//         supportQuota: number = messages/month; null = AI support DISABLED
//         for this plan (Free ships null-able; Starter/Pro ship numbers via
//         the seed). supportTokenQuota: number = tokens/month; null = follow
//         Setting.supportMonthlyTokens.

import { requireApiAdmin } from "@/lib/auth";
import { errorResponse, ok } from "@/lib/api";
import { db } from "@/lib/db";

async function activePlans() {
  return db.plan.findMany({
    where: { active: true },
    orderBy: { priceUsd: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      priceUsd: true,
      sitesLimit: true,
      agentTokenQuota: true,
      supportQuota: true,
      supportTokenQuota: true,
    },
  });
}

export async function GET() {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;
  try {
    return ok({ plans: await activePlans() });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function PATCH(req: Request) {
  const guard = await requireApiAdmin();
  if (!guard.ok) return guard.response;

  try {
    const body = (await req.json().catch(() => null)) as {
      planId?: string;
      supportQuota?: number | null;
      supportTokenQuota?: number | null;
    } | null;
    if (!body?.planId) return ok({ error: "planId is required." }, 400);

    const data: { supportQuota?: number | null; supportTokenQuota?: number | null } = {};
    if (body.supportQuota !== undefined) {
      if (
        body.supportQuota !== null &&
        (!Number.isInteger(body.supportQuota) || body.supportQuota < 0 || body.supportQuota > 100_000)
      ) {
        return ok({ error: "INVALID_SUPPORT_QUOTA" }, 400);
      }
      data.supportQuota = body.supportQuota;
    }
    if (body.supportTokenQuota !== undefined) {
      if (
        body.supportTokenQuota !== null &&
        (!Number.isInteger(body.supportTokenQuota) || body.supportTokenQuota < 0 || body.supportTokenQuota > 50_000_000)
      ) {
        return ok({ error: "INVALID_SUPPORT_TOKEN_QUOTA" }, 400);
      }
      data.supportTokenQuota = body.supportTokenQuota;
    }

    const plan = await db.plan.update({ where: { id: body.planId }, data });
    return ok({ plan: { id: plan.id, supportQuota: plan.supportQuota, supportTokenQuota: plan.supportTokenQuota } });
  } catch (e) {
    return errorResponse(e);
  }
}
