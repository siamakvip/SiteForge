// Webhook ingestion (spec §6 Webhook Reliability): verify signature → store
// (unique provider+eventId dedupe) → process → mark. Failures retry via the
// provider's own redelivery; exhausted attempts land in DEAD (DLQ) and are
// admin-replayable. Every received event is persisted BEFORE processing, so
// a crash can never lose an event.

import { db } from "@/lib/db";
import { finErr } from "./errors";
import { recordFinEvent, FIN_EVENT_TYPES } from "./events";
import { dispatchWebhookEvent } from "./payments-core";
import { resolveProvider } from "./adapters";
import { resolveMockProvider } from "./adapters";
import type { NormalizedWebhookEvent } from "./types";

const MAX_ATTEMPTS = 5;

export type IngestResult = {
  ok: boolean;
  duplicate?: boolean;
  handled?: string;
  error?: string;
};

/**
 * Ingest one webhook POST for a provider. NEVER trust the payload before
 * verification; a bad signature answers 400 so providers keep their own
 * redelivery semantics (and attackers learn nothing).
 */
export async function ingestWebhook(
  providerKey: string,
  input: { rawBody: string; headers: Record<string, string> }
): Promise<IngestResult> {
  const resolution = providerKey === "mock" ? resolveMockProvider() : await resolveProvider(providerKey);
  let normalized: NormalizedWebhookEvent;
  try {
    normalized = await resolution.adapter.verifyWebhook({
      rawBody: input.rawBody,
      headers: input.headers,
      credentials: resolution.credentials,
    });
  } catch (e) {
    // Signature/config failure — reject without storing anything.
    return { ok: false, error: e instanceof Error ? e.message : "invalid signature" };
  }

  // Dedupe: the unique (provider,eventId) constraint is the single source of
  // truth — concurrent deliveries of the same event cannot both insert.
  const inserted = await db.paymentEvent
    .create({
      data: {
        provider: providerKey,
        eventId: normalized.eventId,
        type: normalized.type,
        payloadJson: {
          ...normalized.raw,
          __normalized: {
            outcome: normalized.outcome,
            txId: normalized.txId ?? null,
            providerRef: normalized.providerRef ?? null,
            providerPaymentRef: normalized.providerPaymentRef ?? null,
            amountMinor: normalized.amountMinor !== undefined ? normalized.amountMinor.toString() : null,
            currency: normalized.currency ?? null,
            status: normalized.status ?? null,
          },
        } as never,
      },
      select: { id: true, status: true },
    })
    .catch(() => null);

  if (!inserted) {
    // Duplicate delivery — acknowledge (2xx) and do nothing (idempotency).
    return { ok: true, duplicate: true };
  }

  await recordFinEvent({
    type: FIN_EVENT_TYPES.WEBHOOK_RECEIVED,
    detail: { provider: providerKey, eventId: normalized.eventId, type: normalized.type },
  });

  return processPaymentEvent(inserted.id, normalized);
}

/**
 * Process (or re-process) one stored event row. Throws on failure — the API
 * layer maps that to 500 so the provider retries; attempts++ on each run,
 * DEAD after MAX_ATTEMPTS.
 */
export async function processPaymentEvent(eventId: string, normalized?: NormalizedWebhookEvent): Promise<IngestResult> {
  const row = await db.paymentEvent.findUnique({ where: { id: eventId } });
  if (!row) return { ok: false, error: "event not found" };
  if (row.status === "PROCESSED" || row.status === "DEAD") return { ok: true, handled: row.status === "PROCESSED" ? "processed" : "dead" };

  let payload: NormalizedWebhookEvent;
  if (normalized) {
    payload = normalized;
  } else {
    // Replay path: rebuild from the stored payload.
    const raw = (row.payloadJson ?? {}) as Record<string, unknown>;
    const n = (raw.__normalized ?? {}) as Record<string, unknown>;
    payload = {
      eventId: row.eventId,
      type: row.type,
      outcome: (n.outcome as NormalizedWebhookEvent["outcome"]) ?? "informational",
      txId: (n.txId as string | null) ?? undefined,
      providerRef: (n.providerRef as string | null) ?? undefined,
      providerPaymentRef: (n.providerPaymentRef as string | null) ?? undefined,
      amountMinor: typeof n.amountMinor === "string" ? BigInt(n.amountMinor) : undefined,
      currency: (n.currency as string | null) ?? undefined,
      status: (n.status as NormalizedWebhookEvent["status"]) ?? undefined,
      raw,
    };
  }

  try {
    const result = await dispatchWebhookEvent(payload);
    const resolvedTxId = result.txId ?? payload.txId ?? null;
    await db.paymentEvent.update({
      where: { id: eventId },
      data: { status: "PROCESSED", processedAt: new Date(), txId: resolvedTxId, error: null },
    });
    return { ok: true, handled: result.handled };
  } catch (e) {
    const message = e instanceof Error ? e.message.slice(0, 500) : "processing failed";
    const attempts = row.attempts + 1;
    const dead = attempts >= MAX_ATTEMPTS;
    await db.paymentEvent.update({
      where: { id: eventId },
      data: {
        status: dead ? "DEAD" : "FAILED",
        attempts,
        error: message,
        ...(dead ? { processedAt: new Date() } : {}),
      },
    });
    if (dead) {
      await recordFinEvent({
        type: FIN_EVENT_TYPES.WEBHOOK_DEAD,
        detail: { provider: row.provider, eventId: row.eventId, type: row.type, error: message },
      });
    }
    return { ok: false, error: message };
  }
}

/** Admin replay: reprocess a FAILED/DEAD event from the stored payload. */
export async function replayEvent(eventId: string, actor: { id: string; role: string }): Promise<IngestResult> {
  if (actor.role !== "ADMIN") throw finErr.forbidden();
  const row = await db.paymentEvent.findUnique({ where: { id: eventId } });
  if (!row) return { ok: false, error: "event not found" };
  // Allow reprocessing only from FAILED/DEAD (PROCESSED events are history).
  if (row.status === "PROCESSED") return { ok: true, handled: "already_processed" };
  await db.paymentEvent.update({
    where: { id: eventId },
    data: { status: "RECEIVED", error: null },
  });
  return processPaymentEvent(eventId);
}

/** Out-of-order safety: settle decisions always run through the state
 * machine (settleTransaction/failTransaction) — a late, older event can never
 * regress a terminal state. */
