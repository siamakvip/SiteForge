// Billing module — plans, subscriptions and mock payments.

import { db } from "@/lib/db";
import { addDays } from "@/lib/utils";

export async function listPlans() {
  return db.plan.findMany({ where: { active: true }, orderBy: { priceUsd: "asc" } });
}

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
