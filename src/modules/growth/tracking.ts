// Funnel event tracking (spec §11) — SERVED events are the offer API's own
// write; their id IS the eventId handed to the client. Impression/click/
// dismiss interactions post back with that eventId; the @@unique([servedEventId,
// type]) constraint makes every interaction idempotent (double-count-proof).

import { db } from "@/lib/db";
import { growthErr } from "./errors";
import { resolveFrequencyFromConfig, dismissedUntilFor } from "./frequency";
import type { OfferCandidate, PlacementId } from "./types";

type DbLike = Pick<
  import("@/generated/prisma/client").Prisma.TransactionClient,
  "growthEvent" | "growthOfferState"
>;

export type InteractionType = "IMPRESSION" | "CLICK" | "DISMISSED";

const INTERACTION_TYPES: InteractionType[] = ["IMPRESSION", "CLICK", "DISMISSED"];

/**
 * Drop reasons that still mean "eligible but not shown" — the candidate passed
 * every gate (campaign, product, consent, past-due, ownership, audience,
 * exclusion) and was only stopped by frequency caps / the global cap / the
 * per-page ranking cut. ONLY these are persisted as ELIGIBLE rows, so the
 * funnel metric keeps its documented meaning and every page load cannot write
 * a row per ineligible candidate (audit §7/§8).
 */
export const ELIGIBLE_DROP_REASONS: ReadonlySet<string> = new Set([
  "cap_lifetime",
  "cap_day",
  "cap_week",
  "cap_cooldown",
  "dismissed",
  "global_cap",
  "ranked_out",
]);

export function isInteractionType(value: unknown): value is InteractionType {
  return typeof value === "string" && (INTERACTION_TYPES as string[]).includes(value);
}

/**
 * Persist the outcome of one placement evaluation: SERVED rows for what the
 * customer receives (eventId pre-assigned) + ELIGIBLE rows for candidates that
 * passed all gates but were dropped by caps/ranking (funnel analytics input).
 * Pass a transaction client when called inside the serve advisory lock.
 */
export async function writeServeOutcome(
  input: {
    customerId: string;
    placement: PlacementId;
    sessionId: string;
    served: Array<{ offer: OfferCandidate; eventId: string; matchedSegments: string[] }>;
    dropped: Array<{ offer: OfferCandidate; reason: string; matchedSegments: string[] }>;
  },
  client: DbLike = db
): Promise<void> {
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
  const eligibleRows = input.dropped
    .filter((d) => ELIGIBLE_DROP_REASONS.has(d.reason))
    .map((d) => ({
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

  // ELIGIBLE rows keep a minimal funnel shape; the drop reason IS persisted
  // (detailReason) so caps/ranking outcomes stay analyzable per candidate.
  if (servedRows.length > 0) {
    await client.growthEvent.createMany({ data: servedRows });
  }
  if (eligibleRows.length > 0) {
    await client.growthEvent.createMany({ data: eligibleRows });
  }
}

/**
 * Record a client interaction against a SERVED event. Idempotent: the unique
 * (servedEventId, type) index absorbs duplicates (network retries, double
 * mounts). Dismiss also arms the suppression window on the per-customer state.
 *
 * Funnel ordering (audit §3): CLICK/DISMISSED physically imply the card was
 * visible, so a missing IMPRESSION is synthesized first. That keeps CTR and
 * dismissal-rate denominators honest (a fast click can never push CTR above
 * 100%) while still recording the real interaction — out-of-order client
 * beacons and retries degrade to duplicates, never to a broken funnel.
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

  // Phase 1 — synthesize the missing IMPRESSION (before the interaction tx so
  // a P2002 race cannot abort the Postgres transaction mid-flight).
  if (input.type !== "IMPRESSION") {
    const hasImpression = await db.growthEvent.findFirst({
      where: { servedEventId: served.id, type: "IMPRESSION" },
      select: { id: true },
    });
    if (!hasImpression) {
      try {
        await db.growthEvent.create({
          data: {
            type: "IMPRESSION",
            customerId: input.customerId,
            offerId: served.offerId,
            campaignId: served.campaignId,
            placement: served.placement,
            sessionId: served.sessionId,
            segments: served.segments,
            servedEventId: served.id,
          },
        });
        await db.growthOfferState.upsert({
          where: { customerId_offerId: { customerId: input.customerId, offerId: served.offerId } },
          create: { customerId: input.customerId, offerId: served.offerId, impressions: 1, lastImpressionAt: new Date() },
          update: { impressions: { increment: 1 }, lastImpressionAt: new Date() },
        });
      } catch (e) {
        // Lost a race with a concurrent IMPRESSION for the same served event —
        // the unique index already did the job; the interaction continues.
        if ((e as { code?: string }).code !== "P2002") throw e;
      }
    }
  }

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
 * attribution lands with the promotion engine in phase 2). Attribution-grade
 * guards (audit §4):
 *   - when `servedEventId` is provided it must exist, belong to THIS customer
 *     and point at THIS offer — foreign/forged attribution is rejected;
 *   - placement/session/segments/campaign are copied from the SERVED row, not
 *     taken from caller input, so analytics buckets stay consistent;
 *   - the @@unique([servedEventId, type]) index makes conversion per served
 *     event idempotent (P2002 → duplicate, never a double conversion).
 */
export async function recordConversion(input: {
  customerId: string;
  offerId: string;
  servedEventId?: string | null;
  relatedOrderId?: string | null;
  conversionValueMinor?: bigint | null;
  currency?: string | null;
}): Promise<{ recorded: boolean; duplicate: boolean }> {
  let served: {
    id: string; offerId: string; campaignId: string | null; placement: string;
    sessionId: string | null; segments: string[];
  } | null = null;
  if (input.servedEventId) {
    // Ownership + offer binding enforced at the query level: the SERVED event
    // must exist AND belong to THIS customer AND point at THIS offer.
    const owned = await db.growthEvent.findFirst({
      where: {
        id: input.servedEventId,
        type: "SERVED",
        customerId: input.customerId,
        offerId: input.offerId,
      },
      select: {
        id: true, offerId: true, campaignId: true, placement: true,
        sessionId: true, segments: true,
      },
    });
    if (!owned) throw growthErr.notFound("EVENT");
    served = owned;
  }

  try {
    await db.$transaction(async (tx) => {
      await tx.growthEvent.create({
        data: {
          type: "CONVERTED",
          customerId: input.customerId,
          offerId: input.offerId,
          campaignId: served?.campaignId ?? null,
          placement: served?.placement ?? "conversion",
          sessionId: served?.sessionId ?? null,
          servedEventId: served?.id ?? null,
          segments: served?.segments ?? [],
          relatedOrderId: input.relatedOrderId ?? null,
          conversionValueMinor: input.conversionValueMinor ?? null,
          currency: input.currency ?? null,
        },
      });
      await tx.growthOfferState.upsert({
        where: { customerId_offerId: { customerId: input.customerId, offerId: input.offerId } },
        create: {
          customerId: input.customerId,
          offerId: input.offerId,
          conversions: 1,
        },
        update: { conversions: { increment: 1 } },
      });
    });
    return { recorded: true, duplicate: false };
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") {
      return { recorded: false, duplicate: true };
    }
    throw e;
  }
}
