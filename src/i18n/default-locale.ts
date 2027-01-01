// Admin-configurable default language (0.19.0 — Setting.defaultLocale).
//
// Different branded deployments of SiteForge serve different primary
// audiences, so the default language is data, not a constant: admins pick it
// in Admin → Settings → Localization and it drives
//   - the root redirect "/" → "/{defaultLocale}" (cookie/Accept-Language win
//     when present),
//   - legacy unprefixed public URLs ("/showcase" → "/{defaultLocale}/showcase").
//
// DB access lives here so middleware stays edge-safe; pages import
// defaultLocale() from this module only (never the raw registry constant).

import { db } from "@/lib/db";
import { DEFAULT_LOCALE, ENABLED_LOCALE_CODES, type SiteLocale } from "./locales";

/** Validate an untrusted default-locale value against the enabled registry. */
export function sanitizeDefaultLocale(value: unknown): SiteLocale {
  return typeof value === "string" && ENABLED_LOCALE_CODES.includes(value as SiteLocale)
    ? (value as SiteLocale)
    : DEFAULT_LOCALE;
}

/**
 * Effective default locale: Setting.defaultLocale when the DB row carries a
 * valid value, else the registry fallback. Never throws — a fresh DB or a
 * missing table must not break locale resolution.
 */
export async function defaultLocale(): Promise<SiteLocale> {
  try {
    const row = await db.setting.findUnique({
      where: { id: "system" },
      select: { defaultLocale: true },
    });
    if (row) return sanitizeDefaultLocale(row.defaultLocale);
  } catch {
    // DB not ready (fresh deploy, migration pending…) → registry fallback.
  }
  return DEFAULT_LOCALE;
}
