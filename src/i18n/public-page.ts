// Server helpers for locale-prefixed public pages (0.19.0).
//
// Every public platform page (/, /pricing, /showcase, /showcase/[slug],
// /legal/*) is served under "/{locale}/…" via a middleware rewrite. Two
// guarantees live here:
//
// 1. requireLocalePrefix — legacy unprefixed URLs ("/showcase", "/pricing")
//    are permanent redirects to the admin-configured default locale, so
//    Google consolidates on exactly one address per language (no duplicate
//    content). Permanent redirect from the page layer because the target
//    locale comes from the DB Setting (middleware is edge-only).
// 2. publicPageMetadata — per-locale canonical + hreflang alternates
//    (+ x-default → "/") + og:locale, with a stable absolute base from
//    PUBLIC_BASE_URL (env) so the domain can change without code changes.

import type { Metadata } from "next";
import { headers } from "next/headers";
import { permanentRedirect } from "next/navigation";
import { ENABLED_LOCALE_CODES, LOCALES, type SiteLocale } from "./locales";
import { LOCALE_HEADER, localeUrl } from "./url";
import { defaultLocale } from "./default-locale";
import { absoluteBaseUrl } from "@/lib/base-url";

/**
 * Guard for public pages: when the request did NOT arrive through a
 * "/{locale}" rewrite (no x-sf-locale header), the URL is a legacy unprefixed
 * path → permanent (308) redirect to the default locale's equivalent.
 * Call at the top of every public page component, BEFORE rendering.
 */
export async function requireLocalePrefix(rest: string): Promise<void> {
  const h = await headers();
  const v = h.get(LOCALE_HEADER);
  if (v && ENABLED_LOCALE_CODES.includes(v as SiteLocale)) return;
  permanentRedirect(localeUrl(await defaultLocale(), rest));
}

/** Open Graph locale tag from the registry ("fa" → "fa_IR", "en" → "en_US"). */
function ogLocale(locale: string): string {
  const intl = LOCALES[locale]?.intl ?? "en-US";
  return intl.replace("-", "_");
}

/**
 * Per-locale SEO metadata for a public page.
 * `path` is the locale-relative route ("" for home, "pricing", "showcase/x").
 */
export async function publicPageMetadata(opts: {
  locale: SiteLocale;
  path: string;
  title: string;
  description: string;
  images?: string[];
}): Promise<Metadata> {
  const base = await absoluteBaseUrl();
  const canonical = `${base}${localeUrl(opts.locale, opts.path)}`;
  const languages: Record<string, string> = { "x-default": `${base}/` };
  for (const code of ENABLED_LOCALE_CODES) {
    languages[code] = `${base}${localeUrl(code, opts.path)}`;
  }
  return {
    metadataBase: new URL(base),
    title: opts.title,
    description: opts.description,
    alternates: { canonical, languages },
    openGraph: {
      type: "website",
      title: opts.title,
      description: opts.description,
      url: canonical,
      locale: ogLocale(opts.locale),
      ...(opts.images && opts.images.length > 0 ? { images: opts.images } : {}),
    },
  };
}
