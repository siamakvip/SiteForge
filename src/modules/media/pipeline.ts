// Image pipeline orchestration (Phase 2 — runs inside the build job).
//
// Contract with the build runner:
// - NEVER throws for slot-level failures: a failed slot is recorded as a
//   FAILED MediaAsset (error + retry count) and the spec slot simply keeps
//   its gradient. A broken image provider can degrade a build, not kill it
//   (roadmap acceptance: "قطع دسترسی سرویس تصویر → رندر بدون خطا").
// - Retries happen on the NEXT build: every build re-scans the spec and
//   regenerates slots that are FAILED or whose contentHash changed; READY
//   slots with an unchanged hash are reused for free (cache).
// - Budget: at most settings.maxImagesPerBuild GENERATIONS per build,
//   priority hero > gallery > content-list; deferred slots stay gradients.
//
// Refs are written back as opaque "sf-media:<id>" strings into the exact
// spot each slot describes — section prop (hero panel), gallery item, or
// content-type item image field. The renderer resolves refs to /api/media/
// and ignores anything that is not a well-formed ref.

import { db } from "@/lib/db";
import { sanitizeSpec, type SiteSpec } from "@/modules/ai-gateway/spec";
import { getSystemSettings } from "@/modules/ai-gateway/config";
import { saveMedia, readMedia } from "./store";
import { generateSlotImage } from "./generate";
import { scanImageSlots, slotPriority, mediaUrl, type ImageSlot } from "./slots";

export type MediaStats = {
  slots: number;
  generated: number;
  reused: number;
  failed: number;
  deferred: number;
  provider: string;
  /** Generated (not reused) per resolved strategy. */
  aiGenerated: number;
  svgGenerated: number;
};

export type MediaLog = (phase: string, msg: string) => Promise<void> | void;

type ExistingAsset = {
  id: string;
  status: string;
  contentHash: string;
};

/**
 * Archive twin (roadmap V2 — cross-site reuse): any READY asset on ANOTHER
 * site with the identical content hash. Generated content only (the hash
 * covers our own prompt/palette/aspect pipeline), so copying it is free of
 * external-license concerns and saves a whole generation round-trip.
 */
async function findArchiveTwin(siteId: string, contentHash: string) {
  return db.mediaAsset.findFirst({
    where: {
      siteId: { not: siteId },
      status: "READY",
      contentHash,
      storedPath: { not: "" },
    },
    orderBy: { createdAt: "desc" },
  });
}

/** Write the sf-media ref into the exact spot the slot describes. */
function writeRef(spec: SiteSpec, slot: ImageSlot, ref: string): boolean {
  const page = spec.pages.find((p) => p.slug === slot.pageSlug);
  const section = page?.sections.find((s) => s.id === slot.sectionId);
  if (!section) return false;
  const target = slot.target;

  if (target.kind === "sectionProp") {
    section.props[target.prop] = ref;
    return true;
  }
  if (target.kind === "galleryItem") {
    const items = Array.isArray(section.props.items) ? section.props.items : undefined;
    const item = items?.[target.itemIndex];
    if (item && typeof item === "object") {
      (item as Record<string, unknown>).image = ref;
      return true;
    }
    return false;
  }
  // contentItem — the ref goes into the contentType's image field so the
  // content manager sees it as the field's value (and may replace it).
  const ct = spec.contentTypes?.find((c) => c.name === target.contentType);
  const imageField = ct?.fields.find((f) => f.type === "image");
  const item = ct?.items[target.itemIndex];
  if (ct && imageField && item) {
    item[imageField.name] = ref;
    return true;
  }
  return false;
}

/**
 * Run the image phase for one site build. Mutates `spec` in place (refs),
 * returns stats for the build log / result payload.
 */
export async function runImagePipeline(
  siteId: string,
  spec: SiteSpec,
  log: MediaLog
): Promise<MediaStats> {
  const stats: MediaStats = { slots: 0, generated: 0, reused: 0, failed: 0, deferred: 0, provider: "local-svg", aiGenerated: 0, svgGenerated: 0 };
  try {
    // Re-sanitize defensively: the caller always passes a sanitized spec, but
    // a pipeline run must never operate on an unvalidated shape.
    const safe = sanitizeSpec(spec);
    if (!safe) return stats;

    const settings = await getSystemSettings();
    const providerSetting = settings?.imageProvider === "openai" ? "openai" : "local";
    stats.provider = providerSetting === "openai" ? "openai-images+local-fallback" : "local-svg";
    const budget = Math.max(0, settings?.maxImagesPerBuild ?? 24);

    const slots = scanImageSlots(safe).sort((a, b) => slotPriority(a) - slotPriority(b));
    stats.slots = slots.length;
    if (slots.length === 0) {
      await log("images", "No image slots in this spec (hero split / gallery / content-list thumbs)");
      return stats;
    }

    const existing = await db.mediaAsset.findMany({
      where: { siteId },
      select: { id: true, slotKey: true, status: true, contentHash: true, storedPath: true },
    });
    const byKey = new Map<string, ExistingAsset & { storedPath: string }>();
    for (const a of existing) byKey.set(a.slotKey, a);

    let budgetLeft = budget;
    let providerErrors = 0;

    for (const slot of slots) {
      const prev = byKey.get(slot.key);

      // 1) Cache hit — same content, asset READY: reuse, zero cost.
      if (prev && prev.status === "READY" && prev.contentHash === slot.contentHash) {
        if (writeRef(safe, slot, `sf-media:${prev.id}`)) stats.reused++;
        continue;
      }

      // 2) Archive reuse (free) — same-site cache missed, but another site
      // already generated this exact content (same hash). Copy bytes.
      const twin = await findArchiveTwin(siteId, slot.contentHash);
      if (twin) {
        const bytes = await readMedia(twin.siteId, twin.storedPath);
        if (bytes) {
          const saved = await saveMedia(siteId, twin.mime, bytes);
          const tags = [slot.slotType, ...slot.keywords.slice(0, 5)];
          const row = await db.mediaAsset.upsert({
            where: { siteId_slotKey: { siteId, slotKey: slot.key } },
            create: {
              siteId,
              kind: "GENERATED",
              status: "READY",
              slotType: slot.slotType,
              pageSlug: slot.pageSlug,
              sectionId: slot.sectionId,
              slotKey: slot.key,
              contentHash: slot.contentHash,
              alt: slot.alt,
              prompt: slot.prompt,
              tags,
              provider: `${twin.provider}+archive`,
              mime: twin.mime,
              size: saved.size,
              width: twin.width,
              height: twin.height,
              storedPath: saved.storedPath,
            },
            update: {
              status: "READY",
              contentHash: slot.contentHash,
              alt: slot.alt,
              prompt: slot.prompt,
              tags,
              provider: `${twin.provider}+archive`,
              mime: twin.mime,
              size: saved.size,
              width: twin.width,
              height: twin.height,
              storedPath: saved.storedPath,
              error: null,
            },
          });
          if (writeRef(safe, slot, `sf-media:${row.id}`)) stats.reused++;
          else stats.failed++;
          continue;
        }
      }

      // 3) Budget exhausted → defer (stays gradient, next build retries).
      if (budgetLeft <= 0) {
        stats.deferred++;
        continue;
      }
      budgetLeft--;

      // 4) Generate — source routed per slot strategy (roadmap V2): schematic
      // content → deterministic local SVG; pictorial content → the configured
      // AI image provider (local fallback stays inside generateSlotImage).
      const slotProvider = slot.strategy === "ai-gen" && providerSetting === "openai" ? "openai" : "local";
      const result = await generateSlotImage(slot, safe, {
        aiBaseUrl: settings?.aiBaseUrl ?? null,
        aiApiKey: settings?.aiApiKey ?? null,
        imageModel: settings?.imageModel ?? null,
        imageProvider: slotProvider,
      });

      if ("error" in result) {
        providerErrors++;
        stats.failed++;
        await db.mediaAsset.upsert({
          where: { siteId_slotKey: { siteId, slotKey: slot.key } },
          create: {
            siteId,
            kind: "GENERATED",
            status: "FAILED",
            slotType: slot.slotType,
            pageSlug: slot.pageSlug,
            sectionId: slot.sectionId,
            slotKey: slot.key,
            contentHash: slot.contentHash,
            alt: slot.alt,
            prompt: slot.prompt,
            provider: slotProvider === "openai" ? "openai-images" : "local-svg",
            mime: "application/octet-stream",
            size: 0,
            width: 0,
            height: 0,
            storedPath: "",
            error: result.error.slice(0, 200),
          },
          update: {
            status: "FAILED",
            contentHash: slot.contentHash,
            error: result.error.slice(0, 200),
            provider: slotProvider === "openai" ? "openai-images" : "local-svg",
            retryCount: { increment: 1 },
          },
        });
        await log("images", `FAILED ${slot.key}: ${result.error} — slot keeps gradient (retry on next build)`);
        continue;
      }

      // 5) Persist + upsert READY + write ref. Archive tags from the slot's
      // own content keywords (searchable media archive, roadmap V2).
      const saved = await saveMedia(siteId, result.image.mime, result.image.bytes);
      const tags = [slot.slotType, ...slot.keywords.slice(0, 5)];
      const row = await db.mediaAsset.upsert({
        where: { siteId_slotKey: { siteId, slotKey: slot.key } },
        create: {
          siteId,
          kind: "GENERATED",
          status: "READY",
          slotType: slot.slotType,
          pageSlug: slot.pageSlug,
          sectionId: slot.sectionId,
          slotKey: slot.key,
          contentHash: slot.contentHash,
          alt: slot.alt,
          prompt: slot.prompt,
          tags,
          provider: result.image.provider,
          mime: result.image.mime,
          size: saved.size,
          width: result.image.width,
          height: result.image.height,
          storedPath: saved.storedPath,
        },
        update: {
          status: "READY",
          contentHash: slot.contentHash,
          alt: slot.alt,
          prompt: slot.prompt,
          tags,
          provider: result.image.provider,
          mime: result.image.mime,
          size: saved.size,
          width: result.image.width,
          height: result.image.height,
          storedPath: saved.storedPath,
          error: null,
        },
      });
      // A replaced asset (hash changed) leaves an orphan file — clean it.
      if (prev && prev.status === "READY" && prev.storedPath !== saved.storedPath) {
        const { deleteMediaFile } = await import("./store");
        await deleteMediaFile(siteId, prev.storedPath);
      }
      if (writeRef(safe, slot, `sf-media:${row.id}`)) {
        stats.generated++;
        if (result.image.provider === "openai-images") stats.aiGenerated++;
        else stats.svgGenerated++;
      } else stats.failed++;
    }

    await log(
      "images",
      `Image pipeline done: ${stats.slots} slots — ${stats.generated} generated (${stats.aiGenerated} ai-gen, ${stats.svgGenerated} svg), ${stats.reused} reused (archive), ${stats.failed} failed, ${stats.deferred} deferred (budget ${budget})`
    );
    return stats;
  } catch (e) {
    // Whole-phase guard: the build continues, everything stays gradient.
    await log("images", `Image phase skipped after error: ${e instanceof Error ? e.message : "unknown"}`);
    return stats;
  }
}

/** Public URL of a ref — re-exported for route/UI use. */
export { mediaUrl };
