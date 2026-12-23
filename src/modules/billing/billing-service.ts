// Billing module — plans, subscriptions and mock payments.

import { db } from "@/lib/db";
import { addDays } from "@/lib/utils";

export async function listPlans() {
  return db.plan.findMany({ where: { active: true }, orderBy: { priceUsd: "asc" } });
}

// ---------- effective limits (management essentials) ----------

export type EffectiveLimits = {
  /** Max simultaneously active (non-deleted) sites the user may own. */
  sitesLimit: number;
  /** Monthly AI token (credit) allowance enforced by the gateway quota. */
  tokenQuota: number;
  planName: string;
  /** Where each limit comes from — "override" beats "plan". */
  sitesLimitSource: "plan" | "override";
  tokenQuotaSource: "plan" | "override";
};

/**
 * The one authoritative place where per-user limits are computed.
 * Precedence: User.sitesLimitOverride / User.tokenQuotaOverride (admin-set)
 * over the active plan's sitesLimit / agentTokenQuota; plan-less users fall
 * back to the Free defaults. Every enforcement point (site creation, quota,
 * usage dashboard, admin detail) MUST read through this helper.
 */
export async function getEffectiveLimits(userId: string): Promise<EffectiveLimits> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { sitesLimitOverride: true, tokenQuotaOverride: true },
  });
  const sub = await getCurrentSubscription(userId);
  const planSitesLimit = sub?.plan.sitesLimit ?? 1;
  const planTokenQuota = sub?.plan.agentTokenQuota ?? DEFAULT_FREE_TOKEN_QUOTA;

  const sitesLimit = user?.sitesLimitOverride ?? planSitesLimit;
  const tokenQuota = user?.tokenQuotaOverride ?? planTokenQuota;
  return {
    sitesLimit,
    tokenQuota,
    planName: sub?.plan.name ?? "Free",
    sitesLimitSource: user?.sitesLimitOverride != null ? "override" : "plan",
    tokenQuotaSource: user?.tokenQuotaOverride != null ? "override" : "plan",
  };
}

/** Free-plan fallback (kept in sync with ai-gateway/quota DEFAULT_QUOTA). */
const DEFAULT_FREE_TOKEN_QUOTA = 50_000;

export async function getPlanBySlug(slug: string) {
  return db.plan.findUnique({ where: { slug } });
}

export async function getCurrentSubscription(userId: string) {
  return db.subscription.findFirst({
    where: { userId, status: "ACTIVE" },
    orderBy: { createdAt: "desc" },
    include: { plan: true },
  });
}

export type CheckoutResult = {
  payment: { id: string; status: string };
  subscription: { id: string; planId: string };
};

/** Mock checkout: creates a PAID Payment and an ACTIVE Subscription. */
export async function mockCheckout(
  userId: string,
  planSlug: string
): Promise<CheckoutResult> {
  const plan = await getPlanBySlug(planSlug);
  if (!plan || !plan.active) throw new Error("PLAN_NOT_FOUND");

  return db.$transaction(async (tx) => {
    const payment = await tx.payment.create({
      data: {
        userId,
        planId: plan.id,
        amountUsd: plan.priceUsd,
        provider: "MOCK",
        status: "PAID",
      },
    });

    // Cancel any previous active subscriptions, then start the new one.
    await tx.subscription.updateMany({
      where: { userId, status: "ACTIVE" },
      data: { status: "CANCELED" },
    });

    const subscription = await tx.subscription.create({
      data: {
        userId,
        planId: plan.id,
        status: "ACTIVE",
        currentPeriodEnd: addDays(new Date(), 30),
      },
    });

    return {
      payment: { id: payment.id, status: payment.status },
      subscription: { id: subscription.id, planId: subscription.planId },
    };
  });
}
