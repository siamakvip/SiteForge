// Server-side i18n glue: locale from the sf_locale cookie, t() resolved
// against the flat dictionaries. Used in server components and route handlers.

import { cookies } from "next/headers";
import { en, type TranslationKey } from "./en";
import { fa } from "./fa";

const dictionaries = { en, fa } as const;

export type Locale = "en" | "fa";

export async function getLocale(): Promise<Locale> {
  const store = await cookies();
  return store.get("sf_locale")?.value === "fa" ? "fa" : "en";
}

export async function getT() {
  const locale = await getLocale();
  const dict = dictionaries[locale];
  return {
    locale,
    dir: (locale === "fa" ? "rtl" : "ltr") as "rtl" | "ltr",
    t: (key: TranslationKey) => dict[key] ?? en[key] ?? key,
  };
}

export type TFunc = Awaited<ReturnType<typeof getT>>["t"];
