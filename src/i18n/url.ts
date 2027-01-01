// URL-based locale plumbing for the public platform surface (0.19.0).
//
// The public marketing pages live under "/{locale}/..." (e.g. /fa/showcase,
// /en/pricing). Middleware rewrites those to the plain routes and stamps the
// resolved locale into the x-sf-locale request header; server components read
// it via getLocale() (src/i18n/index.ts).
//
// This file must stay dependency-free (only sibling pure modules): it is
// imported by middleware (edge runtime), by client components (language
// switcher) and by unit tests. App-internal areas (/dashboard, /admin, /api,
// /s/…, /site-bridge, /preview, /editor, /login, /register, /suspended) never
// get a locale prefix — they stay cookie-based.

import { ENABLED_LOCALE_CODES, type SiteLocale } from "./locales";

/** Request header stamped by middleware on locale-prefixed rewrites. */
export const LOCALE_HEADER = "x-sf-locale";

/**
 * Path prefixes that are app-internal / customer-site surfaces. A locale
 * prefix in front of these is bounced back to the clean path (e.g.
 * /fa/dashboard → /dashboard) instead of being rewritten.
 */
const APP_PREFIXES = [
  "api",
  "dashboard",
  "admin",
  "s",
  "site-bridge",
  "preview",
  "editor",
  "login",
  "register",
  "suspended",
] as const;

/** Regex that matches "/{enabled-locale}" or "/{enabled-locale}/…" at start. */
const LOCALE_PREFIX_RE = new RegExp(`^/(${ENABLED_LOCALE_CODES.join("|")})(/.*)?$`);

export type LocalePath = { locale: SiteLocale; rest: string };

/**
 * Match "/fa", "/fa/", "/fa/showcase", "/en/showcase/x" →
 * { locale, rest } where rest is the remainder WITHOUT the leading slash
 * ("" means the locale root). Anything else → null (no locale prefix).
 */
export function matchLocalePath(pathname: string): LocalePath | null {
  const m = LOCALE_PREFIX_RE.exec(pathname.replace(/\/+$/, "") || pathname);
  if (!m) return null;
  return { locale: m[1] as SiteLocale, rest: (m[2] ?? "").replace(/^\//, "") };
}

/**
 * Build a locale-prefixed public URL. `path` may be "", "/", "showcase" or
 * "showcase/x" — the result never carries a trailing slash.
 *   localeUrl("fa", "")        → "/fa"
 *   localeUrl("fa", "showcase")→ "/fa/showcase"
 */
export function localeUrl(locale: string, path: string): string {
  const clean = path.replace(/^\/+/, "").replace(/\/+$/, "");
  return clean ? `/${locale}/${clean}` : `/${locale}`;
}

/**
 * Link to a section anchor of the locale home page ("/fa#how"). Anchors are
 * appended without a slash so the locale root route is hit directly.
 */
export function localeHomeAnchor(locale: string, anchor: string): string {
  return `/${locale}#${anchor.replace(/^#/, "")}`;
}

/**
 * First enabled locale found in an Accept-Language header, respecting q-values
 * ("fa-IR,fa;q=0.9,en;q=0.8" → "fa"). Regional tags match their base code.
 * No match / empty header → null (caller falls back to the default locale).
 */
export function localeFromAcceptLanguage(header: string | null | undefined): SiteLocale | null {
  if (!header) return null;
  const parts = header
    .split(",")
    .map((chunk) => {
      const [tag, ...params] = chunk.trim().split(";");
      let q = 1;
      for (const p of params) {
        const m = /^\s*q\s*=\s*([0-9.]+)\s*$/i.exec(p);
        if (m) q = parseFloat(m[1]);
      }
      return { tag: tag.trim().toLowerCase(), q: Number.isFinite(q) ? q : 0 };
    })
    .sort((a, b) => b.q - a.q);
  for (const { tag } of parts) {
    if (!tag) continue;
    const base = tag.split("-")[0];
    if (ENABLED_LOCALE_CODES.includes(base as SiteLocale)) return base as SiteLocale;
  }
  return null;
}

/**
 * Segment-aware check whether a locale-relative path belongs to an
 * app-internal area ("dashboard" ✓, "dashboard/x" ✓, "settings" ✗ — only the
 * exact "s" segment is app-internal, not every s* path).
 */
export function isAppPrefixPath(rest: string): boolean {
  const clean = rest.replace(/\/+$/, "");
  return APP_PREFIXES.some((p) => clean === p || clean.startsWith(`${p}/`));
}
