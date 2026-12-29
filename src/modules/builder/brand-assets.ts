// Brand assets — the logo uploaded at the brief stage becomes a first-class
// part of the generated site.
//
// Production incident 2026-12-26: the wizard accepted a logo upload but
// nothing marked its role, so the planner never knew a logo existed and the
// generated site ignored it. Flow now:
//   brief ("logo" Upload row, set by createSiteFromIntake)
//     → ensureBrandLogoAsset() materializes it as a READY MediaAsset
//       (slotKey "brand:logo", provider "user-upload") and returns its
//       sf-media ref
//     → build runners stamp spec.brand.logoRef (sanitized passthrough in
//       spec.ts) BEFORE any agent call, so:
//       · the platform shell (site-chrome) renders the real logo image,
//       · the static/react page agent receives the logo URL in the brand
//         JSON + media list and is instructed to use it in the header.
//
// Idempotent: an existing READY brand:logo asset is reused (same ref), so
// calling this in every build is free. A missing/broken logo upload simply
// returns null — the site keeps the logoText mark.

import { createHash } from "node:crypto";
import { db } from "@/lib/db";
import { readUpload } from "@/modules/builder/uploads";
import { saveMedia } from "@/modules/media/store";
import type { SiteSpec } from "@/modules/ai-gateway/spec";

export const LOGO_SLOT_KEY = "brand:logo";

export type BrandLogo = { ref: string; url: string; alt: string } | null;

/**
 * Materialize the site's kind="logo" upload into a READY MediaAsset and
 * return its ref. Returns null when the site has no logo upload. Never
 * throws for storage problems — a broken logo must not fail a build; the
 * caller falls back to the logoText mark.
 */
export async function ensureBrandLogoAsset(siteId: string, ownerId: string, role: string = "USER"): Promise<BrandLogo> {
  try {
    const upload = await db.upload.findFirst({
      where: { siteId, kind: "logo" },
      orderBy: { createdAt: "asc" },
    });
    if (!upload) return null;

    // Reuse the existing READY asset (idempotent across builds).
    const existing = await db.mediaAsset.findUnique({
      where: { siteId_slotKey: { siteId, slotKey: LOGO_SLOT_KEY } },
      select: { id: true, status: true },
    });
    if (existing?.status === "READY") {
      return { ref: `sf-media:${existing.id}`, url: `/api/media/${existing.id}`, alt: "logo" };
    }

    const file = await readUpload(upload.id, { id: ownerId, role });
    if (!file) return null;

    const saved = await saveMedia(siteId, file.mime, file.bytes);
    const contentHash = createHash("sha256").update(file.bytes).digest("hex").slice(0, 16);
    const row = await db.mediaAsset.upsert({
      where: { siteId_slotKey: { siteId, slotKey: LOGO_SLOT_KEY } },
      create: {
        siteId,
        kind: "UPLOADED",
        status: "READY",
        slotType: "logo",
        pageSlug: "-",
        sectionId: null,
        slotKey: LOGO_SLOT_KEY,
        contentHash,
        alt: "logo",
        prompt: null,
        provider: "user-upload",
        mime: file.mime,
        size: saved.size,
        width: 0,
        height: 0,
        storedPath: saved.storedPath,
      },
      update: {
        status: "READY",
        contentHash,
        mime: file.mime,
        size: saved.size,
        storedPath: saved.storedPath,
        error: null,
      },
    });
    return { ref: `sf-media:${row.id}`, url: `/api/media/${row.id}`, alt: "logo" };
  } catch {
    return null;
  }
}

/**
 * Stamp spec.brand.logoRef with the site's materialized logo (idempotent).
 * Mutates the spec in place AND returns it for convenience. Called by every
 * build runner before the first agent call so both engines always see it.
 */
export async function stampBrandLogo(siteId: string, ownerId: string, spec: SiteSpec, role: string = "USER"): Promise<SiteSpec> {
  const logo = await ensureBrandLogoAsset(siteId, ownerId, role);
  if (logo) spec.brand.logoRef = logo.ref;
  return spec;
}
