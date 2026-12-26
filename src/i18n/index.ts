// Server-side i18n glue: locale from the sf_locale cookie, t() resolved
// against the flat dictionaries. Used in server components and route handlers.

import { cookies } from "next/headers";
import { en, type TranslationKey } from "./en";
import { fa } from "./fa";
import { interpolate } from "./interpolate";
import { DEFAULT_LOCALE, ENABLED_LOCALE_CODES, localeDir, type SiteLocale } from "./locales";

const dictionaries = { en, fa } as const;

export type Locale = SiteLocale;

export async function getLocale(): Promise<Locale> {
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
