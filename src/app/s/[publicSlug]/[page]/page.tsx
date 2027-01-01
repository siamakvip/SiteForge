// Public path-mode site hosting (Phase 4, S5): /s/{publicSlug}/{page}
// Unknown page slugs are a hard 404 (no silent first-page fallback).

import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  PublicSiteView,
  buildPublicMetadata,
  loadPublicSiteBySlug,
} from "@/modules/publish/public-view";
import { absoluteBaseUrl } from "@/lib/base-url";
import { getT } from "@/i18n";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ publicSlug: string; page: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata | null> {
  const { publicSlug, page } = await params;
  const site = await loadPublicSiteBySlug(decodeURIComponent(publicSlug));
  if (!site?.publicSlug) return null;
  const decoded = decodeURIComponent(page);
  if (decoded === "home") return null; // canonical home URL is /s/{slug}
  const base = await absoluteBaseUrl();
  return buildPublicMetadata({
    site,
    requestedPage: page,
    canonicalUrl: `${base}/s/${site.publicSlug}/${page}`,
    absoluteBase: base,
  });
}

export default async function PublicSubPage({ params }: Props) {
  const { publicSlug, page } = await params;
  const site = await loadPublicSiteBySlug(decodeURIComponent(publicSlug));
  if (!site?.publicSlug) notFound();
  const base = await absoluteBaseUrl();
  const { locale } = await getT();

  return (
    <PublicSiteView
      site={site}
      requestedPage={page}
      basePath={`/s/${site.publicSlug}`}
      trackPath={`/${decodeURIComponent(page)}`}
      canonicalUrl={`${base}/s/${site.publicSlug}/${page}`}
      absoluteBase={base}
      locale={locale}
    />
  );
}
