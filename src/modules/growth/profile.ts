// Customer profile + request context — assembled ONLY from real system data
// (Subscription/Plan, Site, ManagedDomain, AiCall usage, ledger wallet, finance
// orders, invoices). The growth engine never keeps a parallel copy of
// financial/subscription state (spec §3).

import { db } from "@/lib/db";
import { getUserMonthUsage } from "@/modules/analytics/usage";
import { getCurrentSubscription } from "@/modules/billing/billing-service";
import { isPlacement, type GrowthContext, type GrowthCustomerProfile, type PlacementId } from "./types";

const DAY_MS = 86_400_000;
const DOMAIN_EXPIRY_WINDOW_DAYS = 30;

export async function buildCustomerProfile(userId: string): Promise<GrowthCustomerProfile> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { id: true, locale: true, marketingOptIn: true, createdAt: true },
  });
  if (!user) throw new Error("USER_NOT_FOUND");

  // Plan + subscription (ACTIVE only — the only state the legacy billing
  // module ever sets; PAST_DUE subscriptions never transition today).
  const sub = await getCurrentSubscription(userId);
  const plan = sub?.plan ?? null;

  // Sites (soft-deleted invisible, same rule as the dashboard).
  const [sitesCount, publishedCount, customDomainCount] = await Promise.all([
    db.site.count({ where: { ownerId: userId, status: { not: "DELETED" } } }),
    db.site.count({ where: { ownerId: userId, status: { not: "DELETED" }, published: true } }),
    db.site.count({ where: { ownerId: userId, status: { not: "DELETED" }, domainMode: "CUSTOM" } }),
  ]);

  // Managed domains (Domain Core assets).
  const now = new Date();
  const in30 = new Date(now.getTime() + DOMAIN_EXPIRY_WINDOW_DAYS * DAY_MS);
  const [domainsCount, expiring, autoRenewCount, domainRows] = await Promise.all([
    db.managedDomain.count({ where: { ownerId: userId } }),
    db.managedDomain.count({
      where: {
        ownerId: userId,
        status: { in: ["ACTIVE", "EXPIRING"] },
        expiresAt: { not: null, lte: in30, gt: now },
      },
    }),
    db.managedDomain.count({ where: { ownerId: userId, autoRenew: true } }),
    db.managedDomain.findMany({
      where: { ownerId: userId },
      select: { name: true },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  // AI usage this month (same source as the dashboard quota meter).
  let ai = { monthTokens: 0, quota: 0, utilizationPct: 0 };
  try {
    const usage = await getUserMonthUsage(userId);
    ai = {
      monthTokens: usage.totalTokens,
      quota: usage.quota,
      utilizationPct: usage.quota > 0 ? Math.round((usage.totalTokens / usage.quota) * 100) : 0,
    };
  } catch {
    // Usage query must never block offer serving.
  }

  // Wallet (USD spendable — read-only aggregation, no advisory lock needed
  // because journal lines are immutable once posted).
  let usdSpendableMinor = 0;
  try {
    const accounts = await db.ledgerAccount.findMany({
      where: { code: { startsWith: `WALLET:${userId}:USD:`, not: { endsWith: ":HELD" } } },
      select: { id: true },
    });
    if (accounts.length > 0) {
      const agg = await db.journalLine.aggregate({
        where: { accountId: { in: accounts.map((a) => a.id) } },
        _sum: { creditMinor: true, debitMinor: true },
      });
      const credit = agg._sum.creditMinor ?? 0n;
      const debit = agg._sum.debitMinor ?? 0n;
      usdSpendableMinor = credit > debit ? Number(credit - debit) : 0;
    }
  } catch {
    // Wallet reads must never block offer serving.
  }

  // Distinct SKUs the customer actually bought (finance orders that reached a
  // paid/fulfilled state). Legacy plan purchases are represented by the plan.
  const paidStatuses = ["PAID", "COMPLETED", "PARTIALLY_REFUNDED", "REFUNDED"] as const;
  const purchasedItems = await db.orderItem.findMany({
    where: { order: { userId, status: { in: [...paidStatuses] } } },
    select: { sku: true },
    distinct: ["sku"],
  });

  const pastDueInvoices = await db.invoice.count({ where: { userId, status: "PAST_DUE" } });

  return {
    userId,
    locale: user.locale,
    accountAgeDays: Math.max(0, Math.floor((now.getTime() - user.createdAt.getTime()) / DAY_MS)),
    marketingOptIn: user.marketingOptIn,
    plan: {
      slug: plan?.slug ?? null,
      isFree: plan ? plan.priceUsd === 0 : true,
      priceUsdCents: plan?.priceUsd ?? null,
      sitesLimit: plan?.sitesLimit ?? null,
      agentTokenQuota: plan?.agentTokenQuota ?? null,
    },
    subscriptionStatus: sub?.status ?? null,
    subscriptionPastDue: sub?.status === "PAST_DUE",
    pastDueInvoices,
    sites: { count: sitesCount, publishedCount, customDomainCount },
    domains: {
      count: domainsCount,
      expiringWithin30: expiring,
      withAutoRenew: autoRenewCount,
      names: domainRows.map((d) => d.name),
    },
    ai,
    wallet: { usdSpendableMinor, hasBalance: usdSpendableMinor > 0 },
    purchases: { skus: purchasedItems.map((i) => i.sku) },
  };
}

/**
 * Placement context enrichment — only the customer's OWN domain/site data is
 * attached (ownership-verified), so rules can key off "this domain expires in
 * N days" without leaking other customers' data.
 */
export async function buildGrowthContext(
  placement: PlacementId,
  userId: string,
  refs: { domainId?: string | null; siteId?: string | null } = {}
): Promise<GrowthContext> {
  if (!isPlacement(placement)) throw new Error("GROWTH_PLACEMENT_UNKNOWN");
  const context: GrowthContext = {
    placement,
    domainId: null,
    domainName: null,
    domainExpiresInDays: null,
    siteId: null,
  };

  if (refs.domainId) {
    const domain = await db.managedDomain.findFirst({
      where: { id: refs.domainId, ownerId: userId },
      select: { id: true, name: true, expiresAt: true },
    });
    if (domain) {
      context.domainId = domain.id;
      context.domainName = domain.name;
      if (domain.expiresAt) {
        context.domainExpiresInDays = Math.max(
          0,
          Math.ceil((domain.expiresAt.getTime() - Date.now()) / DAY_MS)
        );
      }
    }
  }

  if (refs.siteId) {
    const site = await db.site.findFirst({
      where: { id: refs.siteId, ownerId: userId, status: { not: "DELETED" } },
      select: { id: true },
    });
    if (site) context.siteId = site.id;
  }

  return context;
}
