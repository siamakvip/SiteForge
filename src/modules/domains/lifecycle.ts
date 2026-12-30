// Domain LIFECYCLE — reconciliation, expiry sweep and state transitions.
//
// Pure transition logic lives here in testable functions; the DB-touching
// wrappers are thin. Statuses follow spec §2-D exactly (ManagedDomainStatus).

import { db } from "@/lib/db";
import type { ManagedDomainStatus } from "@/generated/prisma/client";
import { resolveDomainAdapter, requireAdapter } from "./adapters";
import { DomainAdapterError } from "./types";
import { recordDomainEvent, DOMAIN_EVENT_TYPES } from "./events";
import { confirmOrderPaid } from "./order-service";

// ---------- pure transition table (unit-tested) ----------

const ALLOWED_TRANSITIONS: Record<ManagedDomainStatus, ManagedDomainStatus[]> = {
  PENDING_REGISTRATION: ["REGISTERING", "REGISTRATION_FAILED", "CANCELLED", "UNKNOWN"],
  REGISTERING: ["ACTIVE", "REGISTRATION_FAILED", "UNKNOWN", "CANCELLED"],
  ACTIVE: ["RENEWAL_PENDING", "EXPIRING", "EXPIRED", "SUSPENDED", "TRANSFER_PENDING", "UNKNOWN", "CANCELLED"],
  REGISTRATION_FAILED: ["PENDING_REGISTRATION", "CANCELLED", "UNKNOWN"],
  RENEWAL_PENDING: ["ACTIVE", "EXPIRING", "EXPIRED", "UNKNOWN"],
  EXPIRING: ["ACTIVE", "EXPIRED", "RENEWAL_PENDING", "SUSPENDED", "UNKNOWN", "CANCELLED"],
  EXPIRED: ["REDEMPTION", "RENEWAL_PENDING", "ACTIVE", "CANCELLED", "UNKNOWN"],
  TRANSFER_PENDING: ["ACTIVE", "EXPIRED", "SUSPENDED", "CANCELLED", "UNKNOWN"],
  SUSPENDED: ["ACTIVE", "EXPIRED", "REDEMPTION", "CANCELLED", "UNKNOWN"],
  REDEMPTION: ["ACTIVE", "EXPIRED", "CANCELLED", "UNKNOWN"],
  CANCELLED: [],
  UNKNOWN: ["ACTIVE", "EXPIRED", "EXPIRING", "SUSPENDED", "REDEMPTION", "REGISTERING", "PENDING_REGISTRATION", "CANCELLED", "RENEWAL_PENDING", "TRANSFER_PENDING", "REGISTRATION_FAILED"],
};

/** Pure: is `next` reachable from `current`? UNKNOWN is always reachable FROM. */
export function canTransition(current: ManagedDomainStatus, next: ManagedDomainStatus): boolean {
  return ALLOWED_TRANSITIONS[current].includes(next);
}

/**
 * Pure: apply a provider-reported state to the internal state.
 * Never guesses: an unmatchable/unknown provider answer → UNKNOWN
 * (Needs Reconciliation) instead of a confident wrong status.
 */
export function applyProviderState(
  internal: ManagedDomainStatus,
  provider: { active?: boolean; expired?: boolean; suspended?: boolean; pending?: boolean; known: boolean }
): ManagedDomainStatus {
  void internal;
  if (!provider.known) return "UNKNOWN";
  if (provider.pending) return "UNKNOWN";
  if (provider.suspended) return internal === "REDEMPTION" ? "REDEMPTION" : "SUSPENDED";
  if (provider.expired) return internal === "REDEMPTION" ? "REDEMPTION" : "EXPIRED";
  if (provider.active) return "ACTIVE";
  return "UNKNOWN";
}

// ---------- DB-touching operations ----------

/**
 * Reconcile ONE domain against the provider. Order-status first (when the
 * adapter exposes details it is used as a secondary signal). Differences are
 * recorded — expiry dates adopt the provider value; status mismatch flips to
 * UNKNOWN only when the provider state contradicts ours.
 */
export async function reconcileDomain(domainId: string, actor?: { id: string; role: string }): Promise<{ changed: boolean; note?: string }> {
  const domain = await db.managedDomain.findUnique({ where: { id: domainId } });
  if (!domain) return { changed: false, note: "DOMAIN_NOT_FOUND" };

  const resolution = await resolveDomainAdapter();
  if (!resolution.ok) return { changed: false, note: resolution.error };
  const adapter = requireAdapter(resolution);

  const now = new Date();
  const details = await adapter.getDomainDetails(domain.name).catch((e: unknown) => {
    if (e instanceof DomainAdapterError && e.code === "UNSUPPORTED") return null;
    return undefined; // provider unreachable → leave state, record sync attempt
  });

  if (details === undefined) {
    await db.managedDomain.update({ where: { id: domain.id }, data: { lastSyncAt: now } });
    return { changed: false, note: "PROVIDER_UNREACHABLE" };
  }
  if (details === null) {
    // Adapter has no details capability → order-status based reconciliation
    // happens through runSyncJob; nothing to do here beyond a stamp.
    await db.managedDomain.update({ where: { id: domain.id }, data: { lastSyncAt: now } });
    return { changed: false, note: "DETAILS_UNSUPPORTED" };
  }

  const expired = details.expiresAt ? details.expiresAt.getTime() < now.getTime() : false;
  const providerState = {
    known: Boolean(details.status),
    active: !expired && (details.status ? /active|ok|registered/i.test(details.status) : domain.status === "ACTIVE"),
    expired,
    suspended: /hold|suspended|clienthold|serverhold/i.test(details.status ?? ""),
    pending: /pending|processing/i.test(details.status ?? ""),
  };
  const nextStatus = applyProviderState(domain.status, providerState);

  const data: Record<string, unknown> = { lastSyncAt: now, lastOpAt: now };
  let changed = false;

  if (details.expiresAt && domain.expiresAt?.getTime() !== details.expiresAt.getTime()) {
    data.expiresAt = details.expiresAt;
    changed = true;
  }
  if (details.nameservers?.length && Array.isArray(domain.nameserversJson) && (domain.nameserversJson as string[]).join(",") !== details.nameservers.join(",")) {
    data.nameserversJson = details.nameservers;
    changed = true;
  }
  if (nextStatus !== domain.status) {
    if (!canTransition(domain.status, nextStatus) && nextStatus !== "UNKNOWN") {
      await recordDomainEvent({
        domainId: domain.id,
        actorId: actor?.id,
        actorRole: actor?.role,
        type: DOMAIN_EVENT_TYPES.RECONCILE_NEEDED,
        detail: { reason: `illegal transition ${domain.status} → ${nextStatus}` },
      });
      return { changed: false, note: "ILLEGAL_TRANSITION" };
    }
    data.status = nextStatus;
    changed = true;
  }

  await db.managedDomain.update({ where: { id: domain.id }, data: data as never });
  await recordDomainEvent({
    domainId: domain.id,
    actorId: actor?.id,
    actorRole: actor?.role,
    type: changed ? DOMAIN_EVENT_TYPES.RECONCILED : DOMAIN_EVENT_TYPES.SYNCED,
    detail: { providerStatus: details.status ?? null, nextStatus, expiresAt: details.expiresAt?.toISOString() ?? null },
  });
  return { changed, note: nextStatus === "UNKNOWN" ? "NEEDS_RECONCILIATION" : undefined };
}

export type SweepResult = {
  checked: number;
  markedExpiring: number;
  markedExpired: number;
  healedPaidOrders: number;
  reconciledUnknowns: number;
};

/**
 * Daily sweep (driven by the queue's periodic sweeper + Setting.domainSweepAt):
 *  1. self-heal orders whose gateway verify succeeded but the process died
 *     before confirmOrderPaid (PENDING_PAYMENT + receiptRef present).
 *  2. ACTIVE → EXPIRING inside the warning window (event, once).
 *  3. EXPIRING/ACTIVE past expiry → EXPIRED (event; NO recovery promises —
 *     grace/redemption handling is a provider/TLD matter, see docs).
 *  4. PENDING_UNKNOWN orders older than an hour get one probe (SYNC job).
 */
export async function sweepDomains(): Promise<SweepResult> {
  const settings = await db.setting.findUnique({ where: { id: "system" } });
  const warningDays = settings?.domainRenewalWarningDays ?? 30;
  const now = new Date();
  const result: SweepResult = { checked: 0, markedExpiring: 0, markedExpired: 0, healedPaidOrders: 0, reconciledUnknowns: 0 };

  // 1. self-heal verified-but-unconfirmed payments — via confirmOrderPaid so
  // the healed order goes through the SAME PAID-transition + registrar-job
  // enqueue as a gateway callback (audit B1: flipping to PAID without
  // enqueueing left money taken with NO registration ever submitted).
  const healable = await db.domainOrder.findMany({
    where: { status: "PENDING_PAYMENT", receiptRef: { not: null } },
    select: { id: true },
    take: 100,
  });
  for (const o of healable) {
    const r = await confirmOrderPaid(o.id).catch(() => ({ ok: false as const, orderId: o.id }));
    if (r.ok) result.healedPaidOrders += 1;
  }

  // 2+3. expiry sweep
  const expiringCutoff = new Date(now.getTime() + warningDays * 24 * 3600 * 1000);
  const candidates = await db.managedDomain.findMany({
    where: { status: { in: ["ACTIVE", "EXPIRING"] }, expiresAt: { not: null } },
    select: { id: true, status: true, expiresAt: true, name: true },
  });
  result.checked = candidates.length;
  for (const d of candidates) {
    const exp = d.expiresAt as Date;
    if (exp.getTime() <= now.getTime()) {
      if (d.status !== "EXPIRED") {
        await db.managedDomain.update({ where: { id: d.id }, data: { status: "EXPIRED" } });
        await recordDomainEvent({ domainId: d.id, type: DOMAIN_EVENT_TYPES.STATUS_CHANGED, detail: { from: d.status, to: "EXPIRED" } });
        result.markedExpired += 1;
      }
    } else if (exp <= expiringCutoff && d.status === "ACTIVE") {
      await db.managedDomain.update({ where: { id: d.id }, data: { status: "EXPIRING" } });
      await recordDomainEvent({
        domainId: d.id,
        type: DOMAIN_EVENT_TYPES.WARNING,
        detail: { message: "domain expiring soon", expiresAt: exp.toISOString(), autoRenewNote: "platform auto-charge is NOT available (no financing mechanism); renew manually — registrar-side auto-renew stays disabled" },
      });
      result.markedExpiring += 1;
    }
  }

  // 4. stuck unknown orders → probe
  const stuck = await db.domainOrder.findMany({
    where: { status: "PENDING_UNKNOWN", updatedAt: { lt: new Date(now.getTime() - 60 * 60 * 1000) } },
    select: { id: true },
    take: 20,
  });
  for (const o of stuck) {
    await db.domainJob.create({
      data: { type: "SYNC", orderId: o.id, payloadJson: { orderId: o.id, probe: true }, maxAttempts: 2 },
    });
    result.reconciledUnknowns += 1;
  }

  await db.setting.update({ where: { id: "system" }, data: { domainSweepAt: now } }).catch(() => undefined);
  return result;
}
