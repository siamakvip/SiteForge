// Host-based public hosting (Phase 4, S5). The middleware rewrites requests
// that arrive on a site host to this route:
//   /site-bridge/{subdomain}/{page}   → platform subdomain {sub}.{ROOT}
//   /site-bridge/_d/{page}            → verified custom domain (host lookup)
// On these hosts the site owns the ROOT of the URL, so the renderer gets
// basePath = "" and internal links stay absolute-root.

import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { absoluteBaseUrl } from "@/lib/base-url";
import { db } from "@/lib/db";
import type { Metadata } from "next";
import {
  PublicSiteView,
  buildPublicMetadata,
  decodeParam,
  loadPublicSiteById,
  loadPublicSiteBySlug,
} from "@/modules/publish/public-view";
import { loadSiteIdForHost } from "@/modules/publish/domains";
import { getT } from "@/i18n";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ site: string; rest?: string[] }> };

async function resolveSite(
  siteParam: string
): Promise<{ id: string; publicSlug: string; mode: "subdomain" | "custom" } | null> {
  if (siteParam === "_d") {
    const h = await headers();
    const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "").split(":")[0]?.toLowerCase() ?? "";
    if (!host) return null;
    const siteId = await loadSiteIdForHost(host);
    if (!siteId) return null;
    const site = await loadPublicSiteById(siteId);
    return site?.publicSlug ? { id: site.id, publicSlug: site.publicSlug, mode: "custom" } : null;
  }
  const site = await loadPublicSiteBySlug(decodeURIComponent(siteParam));
  return site?.publicSlug ? { id: site.id, publicSlug: site.publicSlug, mode: "subdomain" } : null;
}

/** Friendly canonical origin for the site (custom domain > subdomain > path). */
async function canonicalOrigin(resolved: { publicSlug: string; mode: "subdomain" | "custom" }): Promise<string> {
  const platformBase = await absoluteBaseUrl();
  if (resolved.mode === "custom") {
    // The visitor is ON the custom domain — it is its own canonical origin.
    const h = await headers();
    const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "").trim();
    if (host) {
      const proto = h.get("x-forwarded-proto") ?? "https";
      return `${proto}://${host}`;
    }
  }
  const root = (process.env.PLATFORM_ROOT_HOST ?? "").trim().toLowerCase();
  if (!root) return `${platformBase}/s/${resolved.publicSlug}`;
  const proto = platformBase.startsWith("http://") ? "http" : "https";
  return `${proto}://${resolved.publicSlug}.${root}`;
}

function pageParamOf(rest: string[] | undefined): string {
  return rest?.[0] ?? "home";
}

function canonicalUrlOf(origin: string, rest: string[] | undefined): string {
  const page = pageParamOf(rest);
  if (page === "home") return origin;
  return `${origin}/${rest?.[0] ?? ""}`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata | null> {
  const { site: siteParam, rest } = await params;
  const resolved = await resolveSite(siteParam);
  if (!resolved) return null;
  const site = await loadPublicSiteById(resolved.id);
  if (!site?.publicSlug) return null;

  const platformBase = await absoluteBaseUrl();
  const origin = await canonicalOrigin(resolved);

  return buildPublicMetadata({
    site,
    requestedPage: pageParamOf(rest),
    canonicalUrl: canonicalUrlOf(origin, rest),
    absoluteBase: platformBase,
  });
}

export default async function SiteBridgePage({ params }: Props) {
  const { site: siteParam, rest } = await params;
  const resolved = await resolveSite(siteParam);
  if (!resolved) notFound();
  const site = await loadPublicSiteById(resolved.id);
  if (!site?.publicSlug) notFound();

  const platformBase = await absoluteBaseUrl();
  const origin = await canonicalOrigin(resolved);
  const requested = pageParamOf(rest);
  const { locale } = await getT();

  return (
    <PublicSiteView
      site={site}
      requestedPage={requested}
      basePath=""
      trackPath={requested === "home" ? "/" : `/${decodeParam(requested)}`}
      canonicalUrl={canonicalUrlOf(origin, rest)}
      absoluteBase={platformBase}
      locale={locale}
    />
  );
}
