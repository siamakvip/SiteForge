// Domain ORDER service — the financial + execution heart of Domain Core.
//
// Layering (spec §7): this service NEVER calls a payment provider directly.
// It asks the BILLING layer (billing-service) for checkout/settlement, and
// only after a CONFIRMED payment does it enqueue a registrar job.
//
// Concurrency (spec §4): every order creation runs inside a per-name PG
// advisory-lock transaction (lock + duplicate check + create are atomic);
// the checkout network call happens AFTER the transaction commits — a failed
// checkout cancels the order so it cannot block the name forever.
//
// Timeout rule (spec §2-C): a registrar submit that TIMES OUT (or dies on a
// 5xx) leaves the order in PENDING_UNKNOWN and is NEVER blindly re-sent;
// reconciliation queries the provider instead.

import { db } from "@/lib/db";
import { DomainAdapterError, type AdapterOpLogEntry, type DomainAdapter, type RegistrationStatus } from "./types";
import { resolveDomainAdapter, requireAdapter } from "./adapters";
import { normalizeDomainInput, validateContact, validateNameservers, clampYears, type ContactInput, type DomainContactShape } from "./validation";
import { computeSaleCents, type TldMarkupOverride } from "./pricing";
import { recordDomainEvent, DOMAIN_EVENT_TYPES } from "./events";
import { forbiddenError } from "./access";
import { startDomainCheckout, settleDomainCheckout } from "@/modules/billing/payment-gateway";
import { claimAttribution, safeFinalizeGrowthAttribution, safeReleaseGrowthClaim } from "@/modules/growth/attribution";

// ---------- coded service errors ----------

export class DomainServiceError extends Error {
  code: string;
  constructor(code: string, message?: string) {
    super(message ?? code);
    this.name = "DomainServiceError";
    this.code = code;
  }
}

/** Retryable marker for the queue policy (policy.ts checks `.retryable`). */
function transientError(message: string): DomainAdapterError {
  return new DomainAdapterError("PROVIDER_ERROR", message, { retryable: true });
}

const ACTIVE_ORDER_STATUSES = ["PENDING_PAYMENT", "PAID", "QUEUED", "SUBMITTED", "PENDING_UNKNOWN"] as const;

// ---------- concurrency guard ----------

type Tx = Parameters<Parameters<typeof db.$transaction>[0]>[0];

/**
 * Advisory-lock a domain NAME for a whole transaction (hashtext key). `fn`
 * receives the transaction client — anything it must serialize goes through
 * `tx`, NOT the global `db` (separate connections would bypass the lock).
 */
async function withDomainNameLock<T>(name: string, fn: (tx: Tx) => Promise<T>): Promise<T> {
  return db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`domain-order:${name}`}))`;
    return fn(tx);
  });
}

async function assertNoActiveOrder(tx: Tx, name: string): Promise<void> {
  const existing = await tx.domainOrder.findFirst({
    where: { name, status: { in: [...ACTIVE_ORDER_STATUSES] } },
    select: { id: true },
  });
  if (existing) throw new DomainServiceError("DOMAIN_ORDER_DUPLICATE");
}

// ---------- shared helpers ----------

async function getDomainSettings() {
  const s = await db.setting.findUnique({ where: { id: "system" } });
  return {
    markupPct: s?.domainMarkupPct ?? 15,
    // FALSE fallback: registrar-side auto-renew has no financing mechanism.
    autoRenewDefault: s?.domainAutoRenewDefault ?? false,
    warningDays: s?.domainRenewalWarningDays ?? 30,
  };
}

async function tldOverridesFor(): Promise<TldMarkupOverride[]> {
  const policies = await db.tldPolicy.findMany({ where: { markupOverridePct: { not: null } } });
  return policies.map((p) => ({ tld: p.tld, markupOverridePct: p.markupOverridePct ?? null }));
}

async function tldBounds(tld: string): Promise<{ min: number; max: number; supported: boolean }> {
  const policy = await db.tldPolicy.findUnique({ where: { tld } });
  if (policy && !policy.supported) return { min: 1, max: 1, supported: false };
  return { min: policy?.minYears ?? 1, max: policy?.maxYears ?? 10, supported: true };
}

function drainOps(adapter: DomainAdapter): AdapterOpLogEntry[] {
  try {
    return adapter.drainOpLog();
  } catch {
    return [];
  }
}

async function persistOpLog(orderId: string, entries: AdapterOpLogEntry[]): Promise<void> {
  if (entries.length === 0) return;
  await db.domainOrder.update({ where: { id: orderId }, data: { providerLogJson: entries as never } }).catch(() => undefined);
}

/** Cancel an order whose checkout could not even start (frees the name). */
async function cancelOrder(orderId: string, reason: string): Promise<void> {
  await db.domainOrder.updateMany({
    where: { id: orderId, status: "PENDING_PAYMENT" },
    data: { status: "CANCELLED", errorMessage: reason },
  });
  // Release the PENDING growth claim — cancel must not consume the click.
  await safeReleaseGrowthClaim({ orderType: "domain_order", orderId });
  await recordDomainEvent({ orderId, type: "ORDER_CANCELLED", detail: { reason } });
}

// ---------- registration order (spec §2-C steps 1–9) ----------

export type PurchaseInput = {
  userId: string;
  name: string;
  years?: number;
  contact: ContactInput;
  autoRenew?: boolean;
  acceptTerms?: boolean;
  /** BCP-47 language for IDN registrations (Vercel requires it for punycode). */
  languageCode?: string;
  /** SERVED growth event id from the offer CTA — claimed server-side
   *  (ownership/window/product binding validated in growth/attribution);
   *  a rejected claim never fails the order. */
  growthEventId?: string;
};

export type PurchaseOutcome =
  | { mode: "instant"; orderId: string }
  | { mode: "redirect"; orderId: string; redirectUrl: string };

/**
 * Create a REGISTER order and start checkout:
 *   normalize → FRESH availability (never the search cache) → fresh provider
 *   price → snapshot → advisory-locked create (duplicate guard) → billing
 *   checkout (after commit; failure cancels the order).
 */
export async function createRegisterOrder(input: PurchaseInput): Promise<PurchaseOutcome> {
  const norm = normalizeDomainInput(input.name);
  if (!norm.ok) throw new DomainServiceError(norm.error);

  const resolution = await resolveDomainAdapter();
  if (!resolution.ok) throw new DomainServiceError(resolution.error);
  const adapter = requireAdapter(resolution);

  if (input.acceptTerms !== true) throw new DomainServiceError("DOMAIN_TERMS_REQUIRED");
  const contact = validateContact(input.contact);
  if (!contact.ok) throw new DomainServiceError(contact.error);
  const settings = await getDomainSettings();
  // FINANCING GUARD (audit: renewal & financial safety): the auto-renew flag
  // is forwarded to the REGISTRAR, which then auto-bills the PLATFORM's own
  // payment method at expiry — with no customer-side funding mechanism yet
  // (wallet auto-charge is a later finance phase). Registering with
  // autoRenew=true would commit platform money silently, so it is refused
  // outright until that mechanism exists.
  if ((input.autoRenew ?? settings.autoRenewDefault) === true) {
    throw new DomainServiceError("DOMAIN_AUTORENEW_NO_FINANCING");
  }
  const autoRenew = false;
  const tld = norm.tld;

  const bounds = await tldBounds(tld);
  if (!bounds.supported) throw new DomainServiceError("DOMAIN_TLD_UNSUPPORTED");
  const years = clampYears(input.years ?? 1, bounds.min, bounds.max);
  if (years === null) throw new DomainServiceError("DOMAIN_YEARS_INVALID");

  // FRESH availability — the search cache is never trusted for money.
  const availability = await adapter.searchAvailability([norm.name]);
  const row = availability.find((r) => r.name === norm.name);
  if (!row || row.status === "Unknown") throw new DomainServiceError("DOMAIN_AVAILABILITY_UNKNOWN");
  if (row.status === "Taken") throw new DomainServiceError("DOMAIN_TAKEN");
  if (row.status === "Unsupported") throw new DomainServiceError("DOMAIN_TLD_UNSUPPORTED");
  if (row.status === "Premium") throw new DomainServiceError("DOMAIN_PREMIUM_UNSUPPORTED");

  const purchaseCents = row.pricing?.registerUsdCents ?? null;
  if (purchaseCents === null || purchaseCents <= 0) throw new DomainServiceError("DOMAIN_PRICE_UNAVAILABLE");
  const saleCents = computeSaleCents(purchaseCents, settings.markupPct, await tldOverridesFor(), tld);

  // Atomic section: one ACTIVE order per name, ever.
  const orderId = await withDomainNameLock(norm.name, async (tx) => {
    await assertNoActiveOrder(tx, norm.name);
    const order = await tx.domainOrder.create({
      data: {
        ownerId: input.userId,
        action: "REGISTER",
        status: "PENDING_PAYMENT",
        name: norm.name,
        unicodeName: norm.unicodeName,
        periodYears: years,
        purchasePriceUsdCents: purchaseCents,
        salePriceUsdCents: saleCents,
        provider: adapter.provider,
        contactJson: contact.contact as never,
        autoRenewFlag: autoRenew,
        languageCode: input.languageCode ?? null,
      },
      select: { id: true },
    });
    await tx.domainEvent.create({
      data: {
        orderId: order.id,
        actorId: input.userId,
        actorRole: "USER",
        type: DOMAIN_EVENT_TYPES.ORDER_CREATED,
        detailJson: {
          name: norm.name, years, purchaseUsdCents: purchaseCents, saleUsdCents: saleCents, provider: adapter.provider,
        } as never,
      },
    });
    return order.id;
  });

  // Attribution claim (post-commit, fail-safe) — the domain ORDER was born
  // PENDING_PAYMENT; if checkout below fails, cancelOrder releases the claim.
  if (input.growthEventId) {
    await claimAttribution({
      userId: input.userId,
      eventId: input.growthEventId,
      orderType: "domain_order",
      orderId,
      domainAction: "REGISTER",
    }).catch((e) => {
      console.warn(`[growth] attribution claim error on domain order ${orderId}:`, e instanceof Error ? e.message : e);
    });
  }

  // Checkout AFTER commit (the billing layer may do network I/O).
  try {
    const checkout = await startDomainCheckout(orderId, input.userId);
    if (checkout.mode === "instant") {
      // Mock/dev settle: flip to PAID + enqueue the registrar job now.
      await confirmOrderPaid(orderId);
    }
    return checkout;
  } catch (e) {
    await cancelOrder(orderId, e instanceof Error ? e.message : "checkout failed");
    throw e;
  }
}

// ---------- renewal order (spec §2-E) ----------

export async function createRenewOrder(input: {
  userId: string;
  role: string;
  domainId: string;
  years?: number;
  growthEventId?: string;
}): Promise<PurchaseOutcome> {
  const domain = await db.managedDomain.findUnique({ where: { id: input.domainId } });
  if (!domain) throw new DomainServiceError("DOMAIN_NOT_FOUND");
  if (input.role !== "ADMIN" && domain.ownerId !== input.userId) throw forbiddenError();

  const renewable = ["ACTIVE", "EXPIRING", "EXPIRED", "RENEWAL_PENDING"].includes(domain.status);
  if (!renewable) throw new DomainServiceError("DOMAIN_NOT_RENEWABLE", `status=${domain.status}`);

  const resolution = await resolveDomainAdapter();
  if (!resolution.ok) throw new DomainServiceError(resolution.error);
  const adapter = requireAdapter(resolution);
  if (!adapter.capabilities.has("renew")) throw new DomainServiceError("DOMAIN_RENEW_UNSUPPORTED");

  const bounds = await tldBounds(domain.tld);
  const years = clampYears(input.years ?? 1, bounds.min, bounds.max);
  if (years === null) throw new DomainServiceError("DOMAIN_YEARS_INVALID");

  // Fresh RENEW price for the quote; fall back to the asset's purchase snapshot.
  const pricing = await adapter.getPricing(domain.name).catch(() => null);
  const purchaseCents = pricing?.renewUsdCents ?? domain.purchasePriceUsdCents;
  if (purchaseCents === null || purchaseCents <= 0) throw new DomainServiceError("DOMAIN_PRICE_UNAVAILABLE");
  const settings = await getDomainSettings();
  const saleCents = computeSaleCents(purchaseCents, settings.markupPct, await tldOverridesFor(), domain.tld);

  const orderId = await withDomainNameLock(domain.name, async (tx) => {
    await assertNoActiveOrder(tx, domain.name);
    const order = await tx.domainOrder.create({
      data: {
        ownerId: domain.ownerId,
        domainId: domain.id,
        action: "RENEW",
        status: "PENDING_PAYMENT",
        name: domain.name,
        unicodeName: domain.unicodeName,
        periodYears: years,
        purchasePriceUsdCents: purchaseCents,
        salePriceUsdCents: saleCents,
        provider: domain.provider,
      },
      select: { id: true },
    });
    await tx.domainEvent.create({
      data: {
        domainId: domain.id,
        orderId: order.id,
        actorId: input.userId,
        actorRole: input.role,
        type: DOMAIN_EVENT_TYPES.ORDER_CREATED,
        detailJson: { action: "RENEW", years, purchaseUsdCents: purchaseCents, saleUsdCents: saleCents } as never,
      },
    });
    return order.id;
  });

  if (input.growthEventId) {
    await claimAttribution({
      userId: domain.ownerId,
      eventId: input.growthEventId,
      orderType: "domain_order",
      orderId,
      domainAction: "RENEW",
    }).catch((e) => {
      console.warn(`[growth] attribution claim error on domain order ${orderId}:`, e instanceof Error ? e.message : e);
    });
  }

  try {
    const checkout = await startDomainCheckout(orderId, domain.ownerId);
    if (checkout.mode === "instant") {
      await confirmOrderPaid(orderId);
    }
    return checkout;
  } catch (e) {
    await cancelOrder(orderId, e instanceof Error ? e.message : "checkout failed");
    throw e;
  }
}

// ---------- settlement (called from the billing domain callback) ----------

/**
 * Mark an order PAID after the billing layer verified the gateway callback,
 * then enqueue the registrar job. Idempotent AND race-safe: the PENDING_PAYMENT
 * → PAID transition is a conditional UPDATE — exactly ONE concurrent callback
 * wins it and only the winner enqueues the registrar job (double callbacks are
 * normal for gateways; two submissions to the registrar are not).
 */
export async function confirmOrderPaid(orderId: string): Promise<{ ok: boolean; orderId: string }> {
  const won = await db.domainOrder.updateMany({
    where: { id: orderId, status: "PENDING_PAYMENT" },
    data: { status: "PAID", paidAt: new Date() },
  });

  if (won.count === 0) {
    // Lost the race or not payable — ack only if the order already advanced.
    const order = await db.domainOrder.findUnique({ where: { id: orderId }, select: { status: true } });
    if (!order) return { ok: false, orderId };
    return { ok: ["PAID", "QUEUED", "SUBMITTED", "PENDING_UNKNOWN", "COMPLETED"].includes(order.status), orderId };
  }

  const order = await db.domainOrder.findUnique({ where: { id: orderId } });
  if (!order) return { ok: false, orderId };

  await recordDomainEvent({
    domainId: order.domainId,
    orderId,
    type: DOMAIN_EVENT_TYPES.PAYMENT_CONFIRMED,
    detail: { saleUsdCents: order.salePriceUsdCents, currency: order.currency },
  });

  // Growth attribution finalize — conversion fires exactly ON the payment-
  // confirmed transition (the conditional update above is the single race-
  // safe PAID writer), value = the USD-cents sale snapshot (fail-safe).
  await safeFinalizeGrowthAttribution({
    orderType: "domain_order",
    orderId,
    valueMinor: BigInt(order.salePriceUsdCents),
    currency: order.currency,
  });

  await db.domainJob.create({
    data: {
      type: order.action === "RENEW" ? "RENEW" : "REGISTER",
      orderId: order.id,
      domainId: order.domainId,
      payloadJson: { orderId: order.id },
      maxAttempts: 3,
    },
  });
  return { ok: true, orderId };
}

/** Gateway callback entry — resolves the order via the billing layer. */
export async function settleByAuthority(authority: string): Promise<{ ok: boolean; orderId?: string }> {
  const settled = await settleDomainCheckout(authority);
  if (!settled.ok || !settled.orderId) return { ok: false };
  return confirmOrderPaid(settled.orderId);
}

// ---------- job executors (registered by runner.ts) ----------

export type JobLike = {
  id: string;
  type: string;
  orderId?: string | null;
  domainId?: string | null;
  payloadJson?: unknown;
  attempts: number;
  maxAttempts: number;
};

/** Pure decision: what should the REGISTER/SYNC flow do with a status? */
export function decideRegisterNext(status: RegistrationStatus): "finalize" | "reschedule-sync" | "fail" | "stay-unknown" {
  switch (status.kind) {
    case "completed": return "finalize";
    case "pending": return "reschedule-sync";
    case "failed": return "fail";
    default: return "stay-unknown";
  }
}

const SYNC_RESCHEDULE_MS = 90_000;

async function finalizeRegistration(orderId: string, opts: { expiresAt?: Date | null; nameservers?: string[]; providerOrderId?: string | null }) {
  const order = await db.domainOrder.findUnique({ where: { id: orderId } });
  if (!order) return;
  const now = new Date();
  const expiresAt = opts.expiresAt ?? new Date(now.getTime() + order.periodYears * 365 * 24 * 3600 * 1000);

  const domain = await db.managedDomain.upsert({
    where: { name: order.name },
    update: {
      status: "ACTIVE",
      providerOrderId: opts.providerOrderId ?? order.providerOrderId ?? undefined,
      registeredAt: now,
      expiresAt,
      periodYears: order.periodYears,
      nameserversJson: opts.nameservers ? (opts.nameservers as never) : undefined,
      contactJson: (order.contactJson ?? undefined) as never,
      purchasePriceUsdCents: order.purchasePriceUsdCents,
      salePriceUsdCents: order.salePriceUsdCents,
      autoRenew: order.autoRenewFlag ?? true,
      lastSyncAt: now,
      lastOpAt: now,
    },
    create: {
      ownerId: order.ownerId,
      name: order.name,
      unicodeName: order.unicodeName,
      tld: order.name.split(".").pop() ?? "",
      status: "ACTIVE",
      provider: order.provider,
      providerOrderId: opts.providerOrderId ?? order.providerOrderId,
      registeredAt: now,
      expiresAt,
      periodYears: order.periodYears,
      nameserversJson: opts.nameservers ? (opts.nameservers as never) : undefined,
      contactJson: (order.contactJson ?? undefined) as never,
      purchasePriceUsdCents: order.purchasePriceUsdCents,
      salePriceUsdCents: order.salePriceUsdCents,
      autoRenew: order.autoRenewFlag ?? true,
      lastSyncAt: now,
      lastOpAt: now,
    },
  });

  await db.domainOrder.update({
    where: { id: orderId },
    data: { status: "COMPLETED", domainId: domain.id, completedAt: now, providerOrderId: opts.providerOrderId ?? order.providerOrderId ?? undefined },
  });
  await recordDomainEvent({
    domainId: domain.id,
    orderId,
    type: DOMAIN_EVENT_TYPES.PROVIDER_COMPLETED,
    detail: { expiresAt: expiresAt.toISOString() },
  });
}

/** Deterministic provider answer — money was taken, registration can never
 * complete → REFUND_PENDING (admin refund / credit adjustment, spec §7). */
async function failRegistration(orderId: string, errorCode?: string, errorMessage?: string): Promise<void> {
  const order = await db.domainOrder.findUnique({ where: { id: orderId } });
  if (!order) return;
  await db.domainOrder.update({
    where: { id: orderId },
    data: { status: "REFUND_PENDING", errorCode: errorCode ?? "PROVIDER_FAILED", errorMessage: errorMessage ?? null },
  });
  await recordDomainEvent({
    domainId: order.domainId,
    orderId,
    type: DOMAIN_EVENT_TYPES.PROVIDER_FAILED,
    detail: { errorCode, message: errorMessage, money: "PAID — refund/credit required" },
  });
  if (order.domainId) {
    await db.managedDomain.update({ where: { id: order.domainId }, data: { status: "REGISTRATION_FAILED", lastOpAt: new Date() } }).catch(() => undefined);
  }
}

/** REGISTER job body — submits ONCE, then only ever QUERIES. */
export async function runRegisterJob(job: JobLike): Promise<void> {
  const order = job.orderId ? await db.domainOrder.findUnique({ where: { id: job.orderId } }) : null;
  if (!order) throw new DomainServiceError("DOMAIN_ORDER_NOT_FOUND");
  if (!["PAID", "QUEUED", "SUBMITTED"].includes(order.status)) return; // already advanced

  const resolution = await resolveDomainAdapter();
  if (!resolution.ok) throw new DomainServiceError(resolution.error);
  const adapter = requireAdapter(resolution);

  const contactRaw = order.contactJson as DomainContactShape | null;
  const contact = validateContact(contactRaw ?? {});
  if (!contact.ok) throw new DomainServiceError("CONTACT_INVALID");

  try {
    const outcome = await adapter.registerDomain({
      name: order.name,
      years: order.periodYears,
      expectedPriceUsdCents: order.purchasePriceUsdCents,
      autoRenew: order.autoRenewFlag ?? true,
      contact: contact.contact,
      languageCode: order.languageCode ?? undefined,
    });
    await persistOpLog(order.id, drainOps(adapter));

    if (outcome.providerOrderId) {
      await db.domainOrder.update({
        where: { id: order.id },
        data: { status: "SUBMITTED", providerOrderId: outcome.providerOrderId },
      });
    } else {
      // Submitted but no order id returned → only probe-based reconciliation.
      await db.domainOrder.update({ where: { id: order.id }, data: { status: "PENDING_UNKNOWN" } });
    }
    await recordDomainEvent({
      domainId: order.domainId,
      orderId: order.id,
      type: DOMAIN_EVENT_TYPES.PROVIDER_SUBMITTED,
      detail: { providerOrderId: outcome.providerOrderId ?? null },
    });

    // Immediate poll — many orders complete fast; otherwise SYNC reschedules.
    if (outcome.providerOrderId) {
      const status = await adapter.getRegistrationStatus(outcome.providerOrderId, order.name);
      await persistOpLog(order.id, drainOps(adapter));
      const next = decideRegisterNext(status);
      if (next === "finalize") {
        await finalizeRegistration(order.id, { expiresAt: status.expiresAt, nameservers: status.nameservers, providerOrderId: outcome.providerOrderId });
      } else if (next === "fail") {
        await failRegistration(order.id, status.errorCode, status.errorMessage);
      } else {
        await db.domainJob.create({
          data: {
            type: "SYNC",
            orderId: order.id,
            domainId: order.domainId,
            payloadJson: { orderId: order.id, poll: true },
            runAfter: new Date(Date.now() + SYNC_RESCHEDULE_MS),
          },
        });
      }
    }
  } catch (e) {
    await persistOpLog(order.id, drainOps(adapter));
    if (e instanceof DomainAdapterError) {
      // Config/credentials problem → money taken but retryable by the ADMIN
      // after fixing config; keep the order PAID and fail the job loudly.
      if (e.code === "AUTH" || e.code === "NOT_CONFIGURED") {
        await db.domainOrder.update({
          where: { id: order.id },
          data: { errorCode: e.code, errorMessage: e.message },
        });
        throw new DomainServiceError(e.code, e.message);
      }
      // RATE_LIMITED → the request was rejected before processing: safe retry.
      if (e.code === "RATE_LIMITED") throw e;
      // TIMEOUT / retryable 5xx: the submit MAY have gone through —
      // NEVER resend. Park as unknown; reconciliation probes the provider.
      if (e.code === "TIMEOUT" || (e.code === "PROVIDER_ERROR" && e.retryable)) {
        await db.domainOrder.update({
          where: { id: order.id },
          data: { status: "PENDING_UNKNOWN", errorCode: e.code, errorMessage: e.message },
        });
        await recordDomainEvent({ orderId: order.id, type: DOMAIN_EVENT_TYPES.RECONCILE_NEEDED, detail: { reason: `submit ${e.code}` } });
        await db.domainJob.create({
          data: {
            type: "SYNC",
            orderId: order.id,
            domainId: order.domainId,
            payloadJson: { orderId: order.id, probe: true },
            runAfter: new Date(Date.now() + 5 * 60_000),
          },
        });
        return;
      }
      // EVERY other terminal provider answer (UNAVAILABLE, PRICE_CHANGED,
      // TLD_UNSUPPORTED, INVALID_INPUT, NOT_FOUND, non-retryable PROVIDER_ERROR
      // from an unmapped 4xx…) is deterministic: the registration can never
      // complete. Money WAS taken → REFUND_PENDING (audit B3: previously these
      // stranded in PAID when the error code was not in the known list).
      await failRegistration(order.id, e.code, e.message);
      return;
    }
    // Client-side error (never reached the provider) → queue retry is safe.
    throw e;
  }
}

/** SYNC job — the ONLY path that may advance SUBMITTED/PENDING_UNKNOWN. */
export async function runSyncJob(job: JobLike): Promise<void> {
  const payload = (job.payloadJson ?? {}) as { orderId?: string; poll?: boolean; probe?: boolean };
  const orderId = job.orderId ?? payload.orderId;
  if (!orderId) return;
  const order = await db.domainOrder.findUnique({ where: { id: orderId } });
  if (!order) return;
  if (!["SUBMITTED", "PENDING_UNKNOWN"].includes(order.status)) return;

  const resolution = await resolveDomainAdapter();
  if (!resolution.ok) throw new DomainServiceError(resolution.error);
  const adapter = requireAdapter(resolution);

  // ----- RENEW orders: advance from the provider's ORDER status -----
  if (order.action === "RENEW") {
    const domain = order.domainId ? await db.managedDomain.findUnique({ where: { id: order.domainId } }) : null;
    if (!domain) return;

    if (!order.providerOrderId) {
      // Timeout before an orderId existed: there is nothing to poll (the
      // availability probe is meaningless for an existing domain). Leave the
      // order PENDING_UNKNOWN for admin reconciliation.
      if (order.status === "SUBMITTED") {
        await db.domainOrder.update({ where: { id: order.id }, data: { status: "PENDING_UNKNOWN", errorMessage: "renewal submitted without a provider order id — reconcile manually" } });
        await recordDomainEvent({ orderId: order.id, type: DOMAIN_EVENT_TYPES.RECONCILE_NEEDED, detail: { reason: "renew without providerOrderId" } });
      }
      return;
    }

    const status = await adapter.getRegistrationStatus(order.providerOrderId, order.name);
    await persistOpLog(order.id, drainOps(adapter));
    if (status.kind === "completed") {
      await completeRenewal(order, domain, { expiresAt: status.expiresAt ?? null });
      return;
    }
    if (status.kind === "failed") {
      await db.domainOrder.update({
        where: { id: order.id },
        data: { status: "REFUND_PENDING", errorCode: status.errorCode ?? "PROVIDER_FAILED", errorMessage: status.errorMessage ?? null },
      });
      await db.managedDomain.update({ where: { id: domain.id }, data: { status: "ACTIVE" } }).catch(() => undefined);
      await recordDomainEvent({ domainId: domain.id, orderId: order.id, type: DOMAIN_EVENT_TYPES.PROVIDER_FAILED, detail: { errorCode: status.errorCode, money: "PAID — refund/credit required" } });
      return;
    }
    if (status.kind === "pending") {
      if (job.attempts >= job.maxAttempts) {
        await db.domainOrder.update({ where: { id: order.id }, data: { status: "PENDING_UNKNOWN", errorMessage: "sync attempts exhausted" } });
        await recordDomainEvent({ orderId: order.id, type: DOMAIN_EVENT_TYPES.RECONCILE_NEEDED, detail: { reason: "renew sync attempts exhausted" } });
        return;
      }
      throw transientError("provider still processing renewal");
    }
    // unknown → keep polling via reschedule until attempts exhausted
    if (job.attempts >= job.maxAttempts) {
      await db.domainOrder.update({ where: { id: order.id }, data: { status: "PENDING_UNKNOWN", errorMessage: "renewal status unknown — reconcile manually" } });
      await recordDomainEvent({ orderId: order.id, type: DOMAIN_EVENT_TYPES.RECONCILE_NEEDED, detail: { reason: "renew status unknown" } });
      return;
    }
    throw transientError("renewal status unknown — will re-poll");
  }

  // ----- REGISTER orders (unchanged semantics) -----
  if (order.providerOrderId) {
    const status = await adapter.getRegistrationStatus(order.providerOrderId, order.name);
    await persistOpLog(order.id, drainOps(adapter));
    const next = decideRegisterNext(status);
    if (next === "finalize") {
      await finalizeRegistration(order.id, { expiresAt: status.expiresAt, nameservers: status.nameservers });
      return;
    }
    if (next === "fail") {
      await failRegistration(order.id, status.errorCode, status.errorMessage);
      return;
    }
    if (next === "reschedule-sync") {
      if (job.attempts >= job.maxAttempts) {
        await db.domainOrder.update({ where: { id: order.id }, data: { status: "PENDING_UNKNOWN", errorMessage: "sync attempts exhausted" } });
        await recordDomainEvent({ orderId: order.id, type: DOMAIN_EVENT_TYPES.RECONCILE_NEEDED, detail: { reason: "sync attempts exhausted" } });
        return;
      }
      throw transientError("provider still processing");
    }
    // unknown → fall through to probe
  }

  if (payload.probe || !order.providerOrderId) {
    // Probe the registry view: if the name shows TAKEN the submit probably
    // succeeded somewhere we cannot see — surface for ADMIN reconciliation
    // (never claim ownership on a guess).
    const availability = await adapter.searchAvailability([order.name]).catch((e: unknown) => {
      if (e instanceof DomainAdapterError) persistOpLog(order.id, drainOps(adapter));
      return null;
    });
    await persistOpLog(order.id, drainOps(adapter));
    const row = availability?.find((r) => r.name === order.name);
    if (row && row.status === "Taken") {
      await db.domainOrder.update({ where: { id: order.id }, data: { errorMessage: "provider reports name taken after submit — reconcile manually" } });
      await recordDomainEvent({ orderId: order.id, type: DOMAIN_EVENT_TYPES.RECONCILE_NEEDED, detail: { reason: "probe: name taken", money: "PAID — reconcile" } });
      return;
    }
    await recordDomainEvent({
      orderId: order.id,
      type: DOMAIN_EVENT_TYPES.RECONCILE_NEEDED,
      detail: { reason: row ? `probe: ${row.status.toLowerCase()}` : "probe: provider unreachable" },
    });
  }
}

/** Shared completion for a CONFIRMED renewal (order → COMPLETED, expiry extended). */
type OrderRow = NonNullable<Awaited<ReturnType<typeof db.domainOrder.findUnique>>>;
type DomainRow = NonNullable<Awaited<ReturnType<typeof db.managedDomain.findUnique>>>;

async function completeRenewal(order: OrderRow, domain: DomainRow, opts: { expiresAt?: Date | null }): Promise<void> {
  const now = new Date();
  const base = domain.expiresAt && domain.expiresAt > now ? domain.expiresAt : now;
  const expiresAt = opts.expiresAt ?? new Date(base.getTime() + order.periodYears * 365 * 24 * 3600 * 1000);
  await db.domainOrder.update({ where: { id: order.id }, data: { status: "COMPLETED", completedAt: now } });
  await db.managedDomain.update({
    where: { id: domain.id },
    data: { status: "ACTIVE", expiresAt, lastSyncAt: now, lastOpAt: now },
  });
  await recordDomainEvent({
    domainId: domain.id,
    orderId: order.id,
    type: DOMAIN_EVENT_TYPES.RENEWAL_COMPLETED,
    detail: { expiresAt: expiresAt.toISOString(), years: order.periodYears },
  });
}

/** RENEW job — submit once; completion is verified via the provider's ORDER status. */
export async function runRenewJob(job: JobLike): Promise<void> {
  const order = job.orderId ? await db.domainOrder.findUnique({ where: { id: job.orderId } }) : null;
  if (!order || !order.domainId) throw new DomainServiceError("DOMAIN_ORDER_NOT_FOUND");
  const domain = await db.managedDomain.findUnique({ where: { id: order.domainId } });
  if (!domain) throw new DomainServiceError("DOMAIN_NOT_FOUND");
  // Double-submit guard: an order that already left PAID/QUEUED has either
  // reached the provider (SUBMITTED → SYNC advances it) or settled elsewhere.
  if (!["PAID", "QUEUED"].includes(order.status)) return;

  const resolution = await resolveDomainAdapter();
  if (!resolution.ok) throw new DomainServiceError(resolution.error);
  const adapter = requireAdapter(resolution);

  await db.domainOrder.update({ where: { id: order.id }, data: { status: "SUBMITTED" } });
  await db.managedDomain.update({ where: { id: domain.id }, data: { status: "RENEWAL_PENDING", lastOpAt: new Date() } }).catch(() => undefined);

  try {
    const outcome = await adapter.renewDomain(domain.name, order.periodYears, order.purchasePriceUsdCents);
    await persistOpLog(order.id, drainOps(adapter));
    if (outcome.kind === "completed") {
      // Provider finished synchronously — verified expiry when present.
      await completeRenewal(order, domain, { expiresAt: outcome.expiresAt ?? null });
      return;
    }
    // Provider accepted the renewal ASYNC (Vercel renew → { orderId }). The
    // order status is now only queried by a SYNC job — the renewal is NEVER
    // assumed complete without provider confirmation (audit B4: a renewal
    // that later fails must not leave a fake expiry behind).
    if (outcome.providerOrderId) {
      await db.domainOrder.update({
        where: { id: order.id },
        data: { providerOrderId: outcome.providerOrderId },
      });
    }
    await recordDomainEvent({
      domainId: domain.id,
      orderId: order.id,
      type: DOMAIN_EVENT_TYPES.PROVIDER_SUBMITTED,
      detail: { providerOrderId: outcome.providerOrderId ?? null, action: "RENEW" },
    });
    await db.domainJob.create({
      data: {
        type: "SYNC",
        orderId: order.id,
        domainId: order.domainId,
        payloadJson: { orderId: order.id, poll: true },
        runAfter: new Date(Date.now() + SYNC_RESCHEDULE_MS),
      },
    });
  } catch (e) {
    await persistOpLog(order.id, drainOps(adapter));
    if (e instanceof DomainAdapterError) {
      if (e.code === "AUTH" || e.code === "NOT_CONFIGURED") {
        await db.domainOrder.update({ where: { id: order.id }, data: { errorCode: e.code, errorMessage: e.message } });
        throw new DomainServiceError(e.code, e.message);
      }
      // Rejected before processing → queue retry is safe.
      if (e.code === "RATE_LIMITED") throw e;
      // TIMEOUT / retryable 5xx: the renewal MAY have been applied — a blind
      // resubmit risks DOUBLE-CHARGING the renewal (audit B4: the old code
      // retried and then silently stranded the order in SUBMITTED). Park as
      // unknown; the admin verifies against the provider dashboard.
      if (e.code === "TIMEOUT" || (e.code === "PROVIDER_ERROR" && e.retryable)) {
        await db.domainOrder.update({
          where: { id: order.id },
          data: { status: "PENDING_UNKNOWN", errorCode: e.code, errorMessage: e.message },
        });
        await db.managedDomain.update({ where: { id: domain.id }, data: { status: "ACTIVE" } }).catch(() => undefined);
        await recordDomainEvent({
          domainId: domain.id,
          orderId: order.id,
          type: DOMAIN_EVENT_TYPES.RECONCILE_NEEDED,
          detail: { reason: `renew submit ${e.code}`, money: "PAID — verify at provider, then retry or refund" },
        });
        return;
      }
      // Deterministic provider answer → REFUND_PENDING; the domain itself is
      // untouched (only the renewal failed) → back to ACTIVE.
      await db.domainOrder.update({
        where: { id: order.id },
        data: { status: "REFUND_PENDING", errorCode: e.code, errorMessage: e.message },
      });
      await db.managedDomain.update({ where: { id: domain.id }, data: { status: "ACTIVE" } }).catch(() => undefined);
      await recordDomainEvent({ domainId: domain.id, orderId: order.id, type: DOMAIN_EVENT_TYPES.PROVIDER_FAILED, detail: { errorCode: e.code, money: "PAID — refund/credit required" } });
      return;
    }
    throw e; // client-side error → queue retry (submit never reached the provider)
  }
}

/** NAMESERVERS job. */
export async function runNameserversJob(job: JobLike): Promise<void> {
  const payload = (job.payloadJson ?? {}) as { domainId?: string; nameservers?: string[]; actorId?: string; actorRole?: string };
  const domainId = job.domainId ?? payload.domainId;
  if (!domainId) return;
  const domain = await db.managedDomain.findUnique({ where: { id: domainId } });
  if (!domain) throw new DomainServiceError("DOMAIN_NOT_FOUND");
  const ns = validateNameservers(payload.nameservers);
  if (!ns.ok) throw new DomainServiceError("NAMESERVERS_INVALID");

  const resolution = await resolveDomainAdapter();
  if (!resolution.ok) throw new DomainServiceError(resolution.error);
  const adapter = requireAdapter(resolution);
  if (!adapter.capabilities.has("nameservers")) throw new DomainServiceError("DOMAIN_NS_UNSUPPORTED");

  const result = await adapter.updateNameservers(domain.name, ns.nameservers);
  const now = new Date();
  await db.managedDomain.update({ where: { id: domain.id }, data: { nameserversJson: result.nameservers as never, lastOpAt: now } });
  await recordDomainEvent({
    domainId: domain.id,
    actorId: payload.actorId,
    actorRole: payload.actorRole,
    type: DOMAIN_EVENT_TYPES.NAMESERVERS_UPDATED,
    detail: { nameservers: result.nameservers },
  });
}

// ---------- management operations (synchronous where cheap) ----------

export async function setAutoRenew(domainId: string, actor: { id: string; role: string }, enabled: boolean): Promise<void> {
  const domain = await db.managedDomain.findUnique({ where: { id: domainId } });
  if (!domain) throw new DomainServiceError("DOMAIN_NOT_FOUND");
  if (actor.role !== "ADMIN" && domain.ownerId !== actor.id) throw forbiddenError();

  // FINANCING GUARD — registrar-side auto-renew bills the PLATFORM's own
  // payment method; no customer funding mechanism exists yet (see
  // createRegisterOrder). Enabling it is refused until wallet auto-charge ships.
  if (enabled) throw new DomainServiceError("DOMAIN_AUTORENEW_NO_FINANCING");

  const resolution = await resolveDomainAdapter();
  if (!resolution.ok) throw new DomainServiceError(resolution.error);
  const adapter = requireAdapter(resolution);
  if (!adapter.capabilities.has("autoRenew")) throw new DomainServiceError("DOMAIN_AUTORENEW_UNSUPPORTED");

  await adapter.setAutoRenew(domain.name, enabled);
  await db.managedDomain.update({ where: { id: domain.id }, data: { autoRenew: enabled, lastOpAt: new Date() } });
  await recordDomainEvent({ domainId: domain.id, actorId: actor.id, actorRole: actor.role, type: DOMAIN_EVENT_TYPES.AUTORENEW_CHANGED, detail: { enabled } });
}

export async function updateNameservers(domainId: string, actor: { id: string; role: string }, rawNameservers: unknown): Promise<{ nameservers: string[] }> {
  const domain = await db.managedDomain.findUnique({ where: { id: domainId } });
  if (!domain) throw new DomainServiceError("DOMAIN_NOT_FOUND");
  if (actor.role !== "ADMIN" && domain.ownerId !== actor.id) throw forbiddenError();
  const ns = validateNameservers(rawNameservers);
  if (!ns.ok) throw new DomainServiceError("NAMESERVERS_INVALID");

  const resolution = await resolveDomainAdapter();
  if (!resolution.ok) throw new DomainServiceError(resolution.error);
  const adapter = requireAdapter(resolution);
  if (!adapter.capabilities.has("nameservers")) throw new DomainServiceError("DOMAIN_NS_UNSUPPORTED");

  const result = await adapter.updateNameservers(domain.name, ns.nameservers);
  await db.managedDomain.update({ where: { id: domain.id }, data: { nameserversJson: result.nameservers as never, lastOpAt: new Date() } });
  await recordDomainEvent({ domainId: domain.id, actorId: actor.id, actorRole: actor.role, type: DOMAIN_EVENT_TYPES.NAMESERVERS_UPDATED, detail: { nameservers: result.nameservers } });
  return result;
}

export async function getDomainForActor(domainId: string, actor: { id: string; role: string }) {
  const domain = await db.managedDomain.findUnique({
    where: { id: domainId },
    include: { siteDomains: { select: { id: true, siteId: true, domain: true, status: true } } },
  });
  if (!domain) throw new DomainServiceError("DOMAIN_NOT_FOUND");
  if (actor.role !== "ADMIN" && domain.ownerId !== actor.id) throw forbiddenError();
  return domain;
}

/** Mask contact PII before any client serialization. */
export function maskDomainForClient<T extends { contactJson?: unknown }>(domain: T): Omit<T, "contactJson"> & { contactMasked: boolean } {
  const { contactJson, ...rest } = domain as T & { contactJson?: unknown };
  void contactJson;
  return { ...rest, contactMasked: true } as Omit<T, "contactJson"> & { contactMasked: boolean };
}
