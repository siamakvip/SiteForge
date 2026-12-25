// Phase 4 (roadmap): publishing — the owner-facing publish/unpublish flow plus
// the globally-unique `publicSlug` namespace that backs every public URL form:
//   path mode:        /s/{publicSlug}                     (works with zero DNS setup)
//   subdomain mode:   {publicSlug}.{PLATFORM_ROOT_HOST}   (middleware rewrite)
//   custom domains:   verified SiteDomain rows            (site-bridge + TXT)
//
// Route handlers stay thin; everything DB-touching lives here (same policy as
// builder/site-service.ts, which we reuse for access control).

import { randomBytes } from "crypto";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { log } from "@/lib/logger";
import { getSiteForOwnerOrAdmin, parseSpec } from "@/modules/builder/site-service";

const PUBLISH_SELECT = {
  id: true,
  status: true,
  slug: true,
  publicSlug: true,
  published: true,
  publishedAt: true,
} as const;

export type PublishResult = {
  id: string;
  status: string;
  slug: string;
  publicSlug: string | null;
  published: boolean;
  publishedAt: Date | null;
};

type PublishSelectRow = {
  id: string;
  status: string;
  slug: string;
  publicSlug: string | null;
  published: boolean;
  publishedAt: Date | null;
};

function toResult(row: PublishSelectRow): PublishResult {
  return {
    id: row.id,
    status: row.status,
    slug: row.slug,
    publicSlug: row.publicSlug,
    published: row.published,
    publishedAt: row.publishedAt,
  };
}

/**
 * ASCII-safe public slug base. `slug` is unicode-aware by design (Persian
 * slugs are first-class for owner URLs), but subdomain labels must be
 * DNS-safe — so a non-ASCII slug falls back to its ASCII skeleton, and if
 * that is too short, to "site-<tail>". Path URLs always work either way.
 */
export function asciiPublicSlugBase(slug: string, siteId: string): string {
  const ascii = slug
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/^-+|-+$/g, "");
  if (ascii.replace(/-/g, "").length >= 2) return ascii;
  const tail = siteId.toLowerCase().replace(/[^a-z0-9]/g, "").slice(-8);
  return `site-${tail || randomBytes(4).toString("hex")}`;
}

/** Assign the globally-unique publicSlug on first publish (lazy backfill). */
export async function ensurePublicSlug(siteId: string, slug: string): Promise<string> {
  const existing = await db.site.findUnique({ where: { id: siteId }, select: { publicSlug: true } });
  if (existing?.publicSlug) return existing.publicSlug;

  const base = asciiPublicSlugBase(slug, siteId);
  let candidate = base;
  for (let n = 2; ; candidate = `${base}-${n++}`) {
    const clash = await db.site.findFirst({
      where: { publicSlug: candidate, NOT: { id: siteId } },
      select: { id: true },
    });
    if (!clash) break;
  }
  await db.site.update({ where: { id: siteId }, data: { publicSlug: candidate } });
  return candidate;
}

/**
 * Publish (publish=true) or unpublish (publish=false) a site.
 *
 * Publish guard (roadmap Phase 4, acceptance 6): only a READY site with a
 * still-valid committed spec may go public. DRAFT/PLANNING/BUILDING/FAILED
 * sites and spec-less rows are refused — the public web never sees a half-
 * generated site. Unpublishing is allowed in any non-deleted state (the
 * admin abuse queue relies on it).
 */
export async function setPublished(
  siteId: string,
  user: { id: string; role: string },
  publish: boolean
): Promise<PublishResult> {
  const site = await getSiteForOwnerOrAdmin(siteId, user);
  if (!site) throw new Error("SITE_NOT_FOUND");

  if (!publish) {
    const updated = await db.site.update({
      where: { id: siteId },
      data: { published: false, publishedAt: null },
      select: PUBLISH_SELECT,
    });
    return toResult(updated);
  }

  if (site.status !== "READY") throw new Error("SITE_NOT_READY");
  const spec = await parseSpec(site);
  if (!spec) throw new Error("SITE_HAS_NO_SPEC");

  // ENGINE-PIVOT P4 — the VERIFY publish gate: a bundle version that FAILED
  // the headless render check (console errors, foreign requests, horizontal
  // overflow, serious a11y violations) can never go public, no matter what
  // the caller asks for. Legacy spec-only versions have no bundle and are
  // unaffected; SKIPPED stays publishable (transparent, recorded).
  const lastBundleVersion = await db.siteVersion.findFirst({
    where: { siteId, bundle: { not: Prisma.DbNull } },
    orderBy: { versionNo: "desc" },
    select: { versionNo: true, verifyStatus: true },
  });
  if (lastBundleVersion?.verifyStatus === "FAILED") {
    log.warn("publish", "VERIFY gate blocked publish", { siteId, versionNo: lastBundleVersion.versionNo });
    throw new Error("PUBLISH_BLOCKED_VERIFY");
  }

  await ensurePublicSlug(siteId, site.slug);
  const updated = await db.site.update({
    where: { id: siteId },
    data: { published: true, publishedAt: new Date() },
    select: PUBLISH_SELECT,
  });
  return toResult(updated);
}
