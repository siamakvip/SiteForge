// Finance admin services: provider configuration (encrypted credentials),
// overview metrics, customer financial profile. RBAC enforced at the API
// layer (requireApiAdmin) AND here where money mutates.

import { db } from "@/lib/db";
import { encryptJson, decryptJson, maskSecret } from "@/lib/secret-box";
import { finErr } from "./errors";
import { normalizeCurrency } from "./currency";
import { credentialsFor } from "./types";
import { KNOWN_PROVIDERS, resolveProvider } from "./adapters";
import { walletBalances, walletAccountCode, accountBalance } from "./wallet";
import { recordFinEvent, FIN_EVENT_TYPES } from "./events";

// ---- provider configuration ---------------------------------------------------

export type ProviderView = {
  providerKey: string;
  enabled: boolean;
  mode: "test" | "live";
  currencies: string[] | null;
  priority: number;
  healthStatus: string | null;
  healthDetail: string | null;
  lastSuccessAt: string | null;
  lastErrorAt: string | null;
  lastErrorMessage: string | null;
  credentialsPresent: Record<string, boolean>;
  credentialsMasked: Record<string, string | null>;
  supportedCurrencies: string[];
};

export async function listProviderConfigs(): Promise<ProviderView[]> {
  const rows = await db.providerConfig.findMany({ orderBy: { priority: "asc" } });
  const views: ProviderView[] = [];
  for (const row of rows) {
    let creds: Record<string, string> = {};
    try {
      creds = row.credentialsEnc ? decryptJson<Record<string, string>>(row.credentialsEnc) : {};
    } catch {
      creds = {};
    }
    const fields = credentialsFor(row.providerKey);
    let supported: string[] = [];
    try {
      const resolution = await resolveProvider(row.providerKey);
      supported = resolution.adapter.getSupportedCurrencies();
    } catch {
      supported = [];
    }
    views.push({
      providerKey: row.providerKey,
      enabled: row.enabled,
      mode: row.mode === "live" ? "live" : "test",
      currencies: (row.currenciesJson as string[] | null) ?? null,
      priority: row.priority,
      healthStatus: row.healthStatus,
      healthDetail: row.healthDetail,
      lastSuccessAt: row.lastSuccessAt?.toISOString() ?? null,
      lastErrorAt: row.lastErrorAt?.toISOString() ?? null,
      lastErrorMessage: row.lastErrorMessage,
      credentialsPresent: Object.fromEntries(fields.map((f) => [f, Boolean(creds[f])])),
      credentialsMasked: Object.fromEntries(fields.map((f) => [f, maskSecret(creds[f])])),
      supportedCurrencies: supported,
    });
  }
  return views;
}

export type UpsertProviderInput = {
  providerKey: string;
  enabled?: boolean;
  mode?: "test" | "live";
  credentials?: Record<string, string>; // merged over existing (encrypted again)
  currencies?: string[]; // null → clear
  priority?: number;
};

export async function upsertProviderConfig(actor: { id: string; role: string }, input: UpsertProviderInput): Promise<void> {
  if (actor.role !== "ADMIN") throw finErr.forbidden();
  if (!KNOWN_PROVIDERS.includes(input.providerKey as "stripe" | "dodo") && input.providerKey !== "mock") {
    throw finErr.providerUnknown(input.providerKey);
  }
  const existing = await db.providerConfig.findUnique({ where: { providerKey: input.providerKey } });
  const mergedCreds: Record<string, string> = existing?.credentialsEnc
    ? decryptJson<Record<string, string>>(existing.credentialsEnc)
    : {};
  if (input.credentials) {
    for (const [k, v] of Object.entries(input.credentials)) {
      if (typeof v !== "string") continue;
      if (v.trim() === "") continue; // empty = keep existing (masked UI pattern)
      mergedCreds[k] = v.trim();
    }
  }
  const data = {
    ...(input.enabled !== undefined ? { enabled: input.enabled } : {}),
    ...(input.mode !== undefined ? { mode: input.mode } : {}),
    ...(input.credentials ? { credentialsEnc: encryptJson(mergedCreds) } : {}),
    ...(input.currencies !== undefined ? { currenciesJson: (input.currencies.length ? input.currencies : null) as never } : {}),
    ...(input.priority !== undefined ? { priority: Math.max(0, Math.min(input.priority, 1000)) } : {}),
  };
  await db.providerConfig.upsert({
    where: { providerKey: input.providerKey },
    update: data,
    create: { providerKey: input.providerKey, ...data, credentialsEnc: input.credentials ? encryptJson(mergedCreds) : null },
  });
  await recordFinEvent({
    type: FIN_EVENT_TYPES.PROVIDER_UPDATED,
    actorId: actor.id,
    actorRole: "ADMIN",
    detail: { providerKey: input.providerKey, enabled: input.enabled, mode: input.mode, credentialsRotated: Boolean(input.credentials) },
  });
}

/** Connection health probe — updates the health fields shown in admin. */
export async function checkProviderHealth(actor: { id: string; role: string }, providerKey: string) {
  if (actor.role !== "ADMIN") throw finErr.forbidden();
  const resolution = await resolveProvider(providerKey);
  const adapter = resolution.adapter;
  if (!adapter.healthCheck) {
    return { ok: true, detail: "no health check implemented for this adapter" };
  }
  const result = await adapter.healthCheck(resolution.credentials);
  await db.providerConfig.update({
    where: { providerKey },
    data: {
      healthStatus: result.ok ? "ok" : "error",
      healthDetail: result.detail?.slice(0, 300) ?? null,
      lastSuccessAt: result.ok ? new Date() : undefined,
      lastErrorAt: result.ok ? undefined : new Date(),
      lastErrorMessage: result.ok ? null : result.detail?.slice(0, 300) ?? null,
    },
  });
  await recordFinEvent({
    type: FIN_EVENT_TYPES.PROVIDER_HEALTH,
    actorId: actor.id,
    actorRole: "ADMIN",
    detail: { providerKey, ok: result.ok, detail: result.detail },
  });
  return result;
}

// ---- overview metrics -----------------------------------------------------------

export type FinanceOverview = {
  revenueByCurrency: Array<{ currency: string; grossMinor: string; refundsMinor: string; netMinor: string }>;
  walletLiabilities: Array<{ currency: string; availableMinor: string; heldMinor: string }>;
  invoices: { open: number; pastDue: number; outstandingByCurrency: Array<{ currency: string; outstandingMinor: string }> };
  payments24h: { succeeded: number; failed: number };
  orders: { pendingPayment: number; processing: number; completed: number; failedFulfillment: number };
  subscriptions: { active: number; pastDue: number };
  deadEvents: number;
};

/** Gross = Σ settled payments; refunds subtracted; wallet credits excluded
 * from revenue (they are liabilities, not income). Definitions are explicit
 * so the dashboard cannot double-count (spec §12). */
export async function financeOverview(): Promise<FinanceOverview> {
  const dayAgo = new Date(Date.now() - 24 * 3600 * 1000);
  const settled = await db.paymentTransaction.groupBy({
    by: ["currency"],
    where: { status: "SUCCEEDED", method: "PROVIDER" },
    _sum: { paidMinor: true },
  });
  const refunds = await db.refundRecord.groupBy({
    by: ["currency"],
    where: { status: "SUCCEEDED" },
    _sum: { amountMinor: true },
  });
  const refundsByCur = new Map(refunds.map((r) => [r.currency, r._sum.amountMinor ?? 0n]));
  const revenueByCurrency = settled.map((s) => {
    const gross = s._sum.paidMinor ?? 0n;
    const ref = refundsByCur.get(s.currency) ?? 0n;
    return {
      currency: s.currency,
      grossMinor: gross.toString(),
      refundsMinor: ref.toString(),
      netMinor: (gross - ref).toString(),
    };
  });

  // Wallet liabilities across all users (per currency).
  const accounts = await db.ledgerAccount.findMany({
    where: { code: { startsWith: "WALLET:" }, type: "LIABILITY" },
    select: { id: true, code: true, currency: true },
    take: 20000,
  });
  const liabilityByCurrency = new Map<string, bigint>();
  const heldByCurrency = new Map<string, bigint>();
  for (const acc of accounts) {
    const agg = await db.journalLine.aggregate({
      where: { accountId: acc.id },
      _sum: { creditMinor: true, debitMinor: true },
    });
    const balance = (agg._sum.creditMinor ?? 0n) - (agg._sum.debitMinor ?? 0n);
    if (balance <= 0n) continue;
    if (acc.code.endsWith(":HELD")) {
      heldByCurrency.set(acc.currency, (heldByCurrency.get(acc.currency) ?? 0n) + balance);
    } else {
      liabilityByCurrency.set(acc.currency, (liabilityByCurrency.get(acc.currency) ?? 0n) + balance);
    }
  }
  const walletLiabilities = [...new Set([...liabilityByCurrency.keys(), ...heldByCurrency.keys()])].map((c) => ({
    currency: c,
    availableMinor: (liabilityByCurrency.get(c) ?? 0n).toString(),
    heldMinor: (heldByCurrency.get(c) ?? 0n).toString(),
  }));

  const [openInvoices, pastDue, outstandingRows, paySucc, payFail, pendingOrders, processingOrders, completedOrders, failedFulfillment, activeSubs, pastDueSubs, dead] =
    await Promise.all([
      db.invoice.count({ where: { status: "OPEN" } }),
      db.invoice.count({ where: { status: "PAST_DUE" } }),
      db.invoice.groupBy({ by: ["currency"], where: { status: { in: ["OPEN", "PARTIALLY_PAID", "PAST_DUE"] } }, _sum: { remainingMinor: true } }),
      db.paymentTransaction.count({ where: { status: "SUCCEEDED", completedAt: { gte: dayAgo } } }),
      db.paymentTransaction.count({ where: { status: "FAILED", updatedAt: { gte: dayAgo } } }),
      db.order.count({ where: { status: "PENDING_PAYMENT" } }),
      db.order.count({ where: { status: "PROCESSING" } }),
      db.order.count({ where: { status: "COMPLETED" } }),
      db.order.count({ where: { fulfillmentStatus: "FAILED" } }),
      db.subscription.count({ where: { status: "ACTIVE" } }),
      db.subscription.count({ where: { status: "PAST_DUE" } }),
      db.paymentEvent.count({ where: { status: "DEAD" } }),
    ]);

  return {
    revenueByCurrency,
    walletLiabilities,
    invoices: {
      open: openInvoices,
      pastDue,
      outstandingByCurrency: outstandingRows.map((r) => ({ currency: r.currency, outstandingMinor: (r._sum.remainingMinor ?? 0n).toString() })),
    },
    payments24h: { succeeded: paySucc, failed: payFail },
    orders: { pendingPayment: pendingOrders, processing: processingOrders, completed: completedOrders, failedFulfillment },
    subscriptions: { active: activeSubs, pastDue: pastDueSubs },
    deadEvents: dead,
  };
}

// ---- customer financial profile ---------------------------------------------------

export async function customerFinancialProfile(userId: string) {
  const [user, profile, orders, invoices, txns, refunds, reservations] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { id: true, email: true, name: true, createdAt: true } }),
    db.billingProfile.findUnique({ where: { userId } }),
    db.order.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 50, include: { items: true } }),
    db.invoice.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 50 }),
    db.paymentTransaction.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 50 }),
    db.refundRecord.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 50 }),
    db.walletReservation.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 50 }),
  ]);
  if (!user) throw finErr.notFound("USER");

  // Wallet balances across currencies the user actually holds.
  const currencies = new Set<string>();
  for (const acc of await db.ledgerAccount.findMany({ where: { code: { startsWith: `WALLET:${userId}:` } }, select: { code: true } })) {
    const parts = acc.code.split(":");
    if (parts.length >= 3) currencies.add(parts[2]);
  }
  const wallets = [] as Array<{ currency: string; CASH: string; PROMO: string; REFUND: string; MANUAL: string; HELD: string }>;
  for (const currency of currencies) {
    const b = await walletBalances(db as never, userId, currency);
    wallets.push({
      currency,
      CASH: b.CASH.toString(),
      PROMO: b.PROMO.toString(),
      REFUND: b.REFUND.toString(),
      MANUAL: b.MANUAL.toString(),
      HELD: b.HELD.toString(),
    });
  }
  const events = await db.billingEvent.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 100 });
  return { user, profile, orders, invoices, transactions: txns, refunds, reservations, wallets, events };
}

// ---- billing profile (customer-facing service) -------------------------------------

export type BillingProfileInput = {
  type?: "INDIVIDUAL" | "BUSINESS";
  fullName?: string;
  companyTaxId?: string;
  billingEmail?: string;
  phone?: string;
  country?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  preferredLanguage?: string;
  preferredCurrency?: string;
};

/** Upsert the caller's OWN billing profile (ownership implicit). */
export async function upsertBillingProfile(userId: string, input: BillingProfileInput) {
  const existing = await db.billingProfile.findUnique({ where: { userId } });
  const data = {
    ...(input.type !== undefined ? { type: input.type } : {}),
    ...(input.fullName !== undefined ? { fullName: input.fullName.trim() } : {}),
    ...(input.companyTaxId !== undefined ? { companyTaxId: input.companyTaxId.trim() || null } : {}),
    ...(input.billingEmail !== undefined ? { billingEmail: input.billingEmail.trim() } : {}),
    ...(input.phone !== undefined ? { phone: input.phone.trim() || null } : {}),
    ...(input.country !== undefined ? { country: input.country.trim().toUpperCase().slice(0, 2) } : {}),
    ...(input.addressLine1 !== undefined ? { addressLine1: input.addressLine1.trim() || null } : {}),
    ...(input.addressLine2 !== undefined ? { addressLine2: input.addressLine2.trim() || null } : {}),
    ...(input.city !== undefined ? { city: input.city.trim() || null } : {}),
    ...(input.state !== undefined ? { state: input.state.trim() || null } : {}),
    ...(input.postalCode !== undefined ? { postalCode: input.postalCode.trim() || null } : {}),
    ...(input.preferredLanguage !== undefined ? { preferredLanguage: input.preferredLanguage.trim().slice(0, 10) } : {}),
    ...(input.preferredCurrency !== undefined ? { preferredCurrency: normalizeCurrency(input.preferredCurrency) } : {}),
  };
  if (!existing && (!data.fullName || !data.billingEmail || !data.country)) {
    throw finErr.invalid("PROFILE_REQUIRED_FIELDS");
  }
  const profile = await db.billingProfile.upsert({
    where: { userId },
    update: data,
    create: { userId, ...data } as never,
  });
  await recordFinEvent({
    type: FIN_EVENT_TYPES.PROFILE_UPDATED,
    userId,
    actorId: userId,
    actorRole: "USER",
    detail: { fields: Object.keys(data) },
  });
  return profile;
}
