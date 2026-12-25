// Phase 4: resolve which published site a non-platform host serves.
// Two site-host shapes exist (mirrors middleware hostBridgeRewrite):
//   {publicSlug}.{PLATFORM_ROOT_HOST}  → Site.publicSlug lookup
//   anything else                      → verified custom domain (SiteDomain)
//
// Only PUBLISHED, non-deleted sites ever resolve — same visibility contract
// as loadPublicSiteBySlug/loadSiteIdForHost.

import { db } from "@/lib/db";
import { loadSiteIdForHost } from "@/modules/publish/domains";
import type { Site } from "@/generated/prisma/client";

function isPubliclyVisible(site: Site | null): site is Site {
  return !!site && site.published && site.status !== "DELETED";
}

/**
 * Resolve the published site serving `host`, or null.
 * `platformRoot` must already be normalized (lowercase, no port) — pass the
 * raw PLATFORM_ROOT_HOST value; empty disables subdomain resolution.
 */
export async function loadPublicSiteForHost(host: string, platformRoot: string | undefined): Promise<Site | null> {
  const root = (platformRoot ?? "").trim().toLowerCase();
  const h = host.trim().toLowerCase().split(":")[0];
  if (!h) return null;

  let site: Site | null = null;
  if (root && h.endsWith(`.${root}`)) {
    const rawSub = h.slice(0, h.length - root.length - 1);
    if (!rawSub || rawSub === "www") return null;
    let slug = rawSub;
    try {
      slug = decodeURIComponent(rawSub);
    } catch {
      /* keep raw */
    }
    site = await db.site.findUnique({ where: { publicSlug: slug } });
  } else {
    const siteId = await loadSiteIdForHost(h);
    if (!siteId) return null;
    site = await db.site.findUnique({ where: { id: siteId } });
  }
  return isPubliclyVisible(site) ? site : null;
}
