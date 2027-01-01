// Phase 4 (roadmap, acceptance 2): dynamic sitemap.xml.
//   platform host → every published site's public URL (/s/{publicSlug}) plus
//                   the platform's own public pages
//   site host     → the pages of the site serving that host (platform
//                   subdomain or verified custom domain)
//
// Force-dynamic: the list changes on every publish/unpublish, and the build
// environment has no database.

import { headers } from "next/headers";
import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { absoluteBaseUrl } from "@/lib/base-url";
import { getAllShowcaseDetails } from "@/lib/showcase-content";
import { sanitizeSpec } from "@/modules/ai-gateway/spec";
import {
  hostSurface,
  platformLocaleEntries,
  sitePageUrls,
  type SitemapEntry,
} from "@/modules/publish/seo";
import { loadPublicSiteForHost } from "@/modules/publish/host-resolve";

export const dynamic = "force-dynamic";

async function requestOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
  return `${proto}://${host}`;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const requestBase = await requestOrigin();
  const root = (process.env.PLATFORM_ROOT_HOST ?? "").trim().toLowerCase();
  const host = requestBase.replace(/^https?:\/\//, "");

  // Site-host surface: one published site's own pages on its own origin.
  // Roadmap V3: lastmod = site's last update so crawlers see fresh dates.
  if (hostSurface(host, root) === "site") {
    const site = await loadPublicSiteForHost(host, root);
    if (!site) return [];
    const spec = sanitizeSpec(site.specJson);
    if (!spec) return [];
    return sitePageUrls(spec, requestBase, "", site.updatedAt ?? site.publishedAt ?? undefined);
  }

  // Platform surface. Origin = PUBLIC_BASE_URL (env) when set, so the
  // canonical URLs survive a domain move (0.19.0); header origin otherwise.
  const origin = await absoluteBaseUrl();

  const entries: SitemapEntry[] = [
    // Public pages exist per locale (/en/…, /fa/…) with hreflang alternates;
    // the bare "/" is a redirect resolver and intentionally NOT listed.
    ...platformLocaleEntries(origin, "", { changeFrequency: "daily", priority: 1 }),
    ...platformLocaleEntries(origin, "pricing", { changeFrequency: "weekly", priority: 0.8 }),
    ...platformLocaleEntries(origin, "showcase", { changeFrequency: "weekly", priority: 0.8 }),
  ];

  // Showcase Factory intro pages (content/showcase/*.json → /{locale}/showcase/[slug]).
  for (const d of getAllShowcaseDetails()) {
    entries.push(
      ...platformLocaleEntries(origin, `showcase/${d.id}`, {
        changeFrequency: "monthly",
        priority: 0.6,
      })
    );
  }

  const published = await db.site.findMany({
    where: { published: true, status: { not: "DELETED" }, publicSlug: { not: null } },
    orderBy: { publishedAt: "desc" },
    select: { publicSlug: true, publishedAt: true },
    take: 5000, // hard cap: the MVP platform never needs more in one sitemap
  });

  for (const s of published) {
    entries.push({
      url: `${origin}/s/${s.publicSlug}`,
      lastModified: s.publishedAt ?? undefined,
      changeFrequency: "weekly",
      priority: 0.7,
    });
  }
  return entries;
}
