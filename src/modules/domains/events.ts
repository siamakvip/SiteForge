// Domain event/audit helper — every sensitive domain operation writes an
// immutable DomainEvent row (spec §4: audit log; §2-F: operation history).
// detailJson is ALWAYS passed through redactContactDeep by callers that
// embed provider payloads.

import { db } from "@/lib/db";

export type DomainEventInput = {
  domainId?: string | null;
  orderId?: string | null;
  actorId?: string | null;
  actorRole?: string | null;
  type: string;
  detail?: Record<string, unknown> | null;
};

export const DOMAIN_EVENT_TYPES = {
  ORDER_CREATED: "ORDER_CREATED",
  PAYMENT_CONFIRMED: "PAYMENT_CONFIRMED",
  PAYMENT_FAILED: "PAYMENT_FAILED",
  PROVIDER_SUBMITTED: "PROVIDER_SUBMITTED",
  PROVIDER_COMPLETED: "PROVIDER_COMPLETED",
  PROVIDER_FAILED: "PROVIDER_FAILED",
  STATUS_CHANGED: "STATUS_CHANGED",
  NAMESERVERS_UPDATED: "NAMESERVERS_UPDATED",
  AUTORENEW_CHANGED: "AUTORENEW_CHANGED",
  RENEWAL_COMPLETED: "RENEWAL_COMPLETED",
  SYNCED: "SYNCED",
  RECONCILED: "RECONCILED",
  RECONCILE_NEEDED: "RECONCILE_NEEDED",
  REFUND_MARKED: "REFUND_MARKED",
  ADMIN_RETRY: "ADMIN_RETRY",
  ATTACHED: "ATTACHED",
  DETACHED: "DETACHED",
  TRANSFER_STARTED: "TRANSFER_STARTED",
  WARNING: "WARNING",
} as const;

/** Fire-and-forget safe: audit failures never break the business flow. */
export async function recordDomainEvent(input: DomainEventInput): Promise<void> {
  try {
    await db.domainEvent.create({
      data: {
        domainId: input.domainId ?? null,
        orderId: input.orderId ?? null,
        actorId: input.actorId ?? null,
        actorRole: input.actorRole ?? null,
        type: input.type,
        detailJson: (input.detail ?? null) as never,
      },
    });
  } catch (e) {
    // Audit must not crash the flow; the structured logger keeps a trace.
    console.error("[domains/audit] failed to record event", input.type, e instanceof Error ? e.message : e);
  }
}
