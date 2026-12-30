// Funnel event tracking (spec §11) — SERVED events are the offer API's own
// write; their id IS the eventId handed to the client. Impression/click/
// dismiss interactions post back with that eventId; the @@unique([servedEventId,
// type]) constraint makes every interaction idempotent (double-count-proof).

import { db } from "@/lib/db";
import { growthErr } from "./errors";
import { resolveFrequencyFromConfig, dismissedUntilFor } from "./frequency";
import type { OfferCandidate, PlacementId } from "./types";

export type InteractionType = "IMPRESSION" | "CLICK" | "DISMISSED";

const INTERACTION_TYPES: InteractionType[] = ["IMPRESSION", "CLICK", "DISMISSED"];

export function isInteractionType(value: unknown): value is InteractionType {
  return typeof value === "string" && (INTERACTION_TYPES as string[]).includes(value);
}

/**
 * Persist the outcome of one placement evaluation: SERVED rows for what the
 * customer receives (eventId pre-assigned) + ELIGIBLE rows for candidates that
 * passed all gates but were dropped by caps/ranking (funnel analytics input).
 */
export async function writeServeOutcome(input: {
  customerId: string;
  placement: PlacementId;
  sessionId: string;
  served: Array<{ offer: OfferCandidate; eventId: string; matchedSegments: string[] }>;
  dropped: Array<{ offer: OfferCandidate; reason: string; matchedSegments: string[] }>;
}): Promise<void> {
  const servedRows = input.served.map((s) => ({
    id: s.eventId,
    type: "SERVED" as const,
    customerId: input.customerId,
    offerId: s.offer.id,
    campaignId: s.offer.campaignId,
    placement: input.placement,
    sessionId: input.sessionId,
    segments: s.matchedSegments,
    servedEventId: null,
  }));
  const eligibleRows = input.dropped.map((d) => ({
    type: "ELIGIBLE" as const,
    customerId: input.customerId,
    offerId: d.offer.id,
    campaignId: d.offer.campaignId,
    placement: input.placement,
    sessionId: input.sessionId,
    segments: d.matchedSegments,
    servedEventId: null,
    detailReason: d.reason,
  }));

  // ELIGIBLE rows keep a minimal funnel shape; the drop reason is used by
  // admin preview responses and structured logs, not stored on the event.
  if (servedRows.length > 0) {
    await db.growthEvent.createMany({ data: servedRows });
  }
  if (eligibleRows.length > 0) {
    await db.growthEvent.createMany({
      data: eligibleRows.map(({ detailReason: _reason, ...row }) => row),
    });
  }
}

/**
 * Record a client interaction against a SERVED event. Idempotent: the unique
 * (servedEventId, type) index absorbs duplicates (network retries, double
 * mounts). Dismiss also arms the suppression window on the per-customer state.
 */
export async function recordInteraction(input: {
  customerId: string;
  eventId: string;
  type: InteractionType;
}): Promise<{ recorded: boolean; duplicate: boolean }> {
  const served = await db.growthEvent.findFirst({
    where: { id: input.eventId, customerId: input.customerId, type: "SERVED" },
    select: {
      id: true, offerId: true, campaignId: true, placement: true,
      sessionId: true, segments: true, offer: { select: { frequencyJson: true, essential: true } },
    },
  });
  if (!served) throw growthErr.notFound("EVENT");

  try {
    await db.$transaction(async (tx) => {
      await tx.growthEvent.create({
        data: {
          type: input.type,
          customerId: input.customerId,
          offerId: served.offerId,
          campaignId: served.campaignId,
          placement: served.placement,
          sessionId: served.sessionId,
          segments: served.segments,
          servedEventId: served.id,
        },
      });

      const now = new Date();
      const caps = resolveFrequencyFromConfig(
        (served.offer.frequencyJson ?? null) as never,
        served.offer.essential
      );

      const state = await tx.growthOfferState.upsert({
        where: { customerId_offerId: { customerId: input.customerId, offerId: served.offerId } },
        create: { customerId: input.customerId, offerId: served.offerId },
        update: {},
        select: { id: true, dismissedUntil: true },
      });

      const data: Record<string, unknown> = {};
      if (input.type === "IMPRESSION") {
        data.impressions = { increment: 1 };
        data.lastImpressionAt = now;
      } else if (input.type === "CLICK") {
        data.clicks = { increment: 1 };
        data.lastClickAt = now;
      } else {
        data.lastDismissAt = now;
        data.dismissedUntil = dismissedUntilFor(caps, now);
      }

      await tx.growthOfferState.update({ where: { id: state.id }, data });
    });
    return { recorded: true, duplicate: false };
  } catch (e) {
    // P2002 = unique violation → the same (served, type) interaction already
    // exists. That is success from the analytics point of view.
    if ((e as { code?: string }).code === "P2002") {
      return { recorded: false, duplicate: true };
    }
    throw e;
  }
}

/**
 * Conversion recording — phase 1 infrastructure (spec §11/§15: full order
 * attribution lands with the promotion engine in phase 2). Idempotent per
 * served event via the same (servedEventId, type) unique index.
 */
export async function recordConversion(input: {
  customerId: string;
  offerId: string;
  servedEventId?: string | null;
  relatedOrderId?: string | null;
  conversionValueMinor?: bigint | null;
  currency?: string | null;
}): Promise<void> {
  await db.growthEvent.create({
    data: {
      type: "CONVERTED",
      customerId: input.customerId,
      offerId: input.offerId,
      placement: "conversion",
      servedEventId: input.servedEventId ?? null,
      relatedOrderId: input.relatedOrderId ?? null,
      conversionValueMinor: input.conversionValueMinor ?? null,
      currency: input.currency ?? null,
      segments: [],
    },
  });
  await db.growthOfferState.upsert({
    where: { customerId_offerId: { customerId: input.customerId, offerId: input.offerId } },
    create: {
      customerId: input.customerId,
      offerId: input.offerId,
      conversions: 1,
    },
    update: { conversions: { increment: 1 } },
  });
}
