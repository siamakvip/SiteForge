// Server-side i18n glue: locale from the URL header (public pages) or the
// sf_locale cookie (app areas), t() resolved against the flat dictionaries.
// Used in server components and route handlers.

import { cookies, headers } from "next/headers";
import { en, type TranslationKey } from "./en";
import { fa } from "./fa";
import { interpolate } from "./interpolate";
import { DEFAULT_LOCALE, ENABLED_LOCALE_CODES, localeDir, type SiteLocale } from "./locales";
import { LOCALE_HEADER } from "./url";

const dictionaries = { en, fa } as const;

export type Locale = SiteLocale;

/**
 * Resolution order (0.19.0 — URL-based locales):
 * 1. x-sf-locale request header — stamped by middleware on every
 *    "/{locale}/…" rewrite (the public platform surface). URL wins so every
 *    language has its own indexable address.
 * 2. sf_locale cookie — dashboard/admin/editor and every unprefixed surface
 *    (login, register, suspended) stay cookie-based as before.
 * 3. DEFAULT_LOCALE registry fallback ("en").
 */
export async function getLocale(): Promise<Locale> {
  const h = await headers();
  const urlLocale = h.get(LOCALE_HEADER);
  if (urlLocale && ENABLED_LOCALE_CODES.includes(urlLocale as Locale)) {
    return urlLocale as Locale;
  }
  const store = await cookies();
  const value = store.get("sf_locale")?.value;
  return ENABLED_LOCALE_CODES.includes(value as Locale) && value
    ? (value as Locale)
    : DEFAULT_LOCALE;
}

export { interpolate };

export async function getT() {
  const locale = await getLocale();
  const dict = dictionaries[locale] ?? dictionaries.en;
  const t = (key: TranslationKey) => dict[key] ?? en[key] ?? key;
  const tf = (key: TranslationKey, params: Record<string, string | number>) =>
    interpolate(dict[key] ?? en[key] ?? key, params);
  return { locale, dir: localeDir(locale), t, tf };
}

export type TFunc = Awaited<ReturnType<typeof getT>>["t"];
export type TfFunc = Awaited<ReturnType<typeof getT>>["tf"];
