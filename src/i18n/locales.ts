// Single source of truth for every locale SiteForge can serve, at any layer:
// - platform UI (sf_locale cookie → src/i18n dictionaries)
// - generated site content (spec.locale / blueprint.locale)
// - static bundles (dir/lang on the generated <html>, font stack, RTL-safe CSS)
//
// Adding a future locale (ar, fr, es …) is a three-step, code-free-elsewhere
// change: 1) add a dictionary pair in src/i18n/, 2) flip `enabled` here,
// 3) add content branches in the mock gateway + prompt guidance for copy.
// Direction, Intl tags and site fonts are read from this registry everywhere,
// so e.g. Arabic (RTL) is rendered correctly without touching render code.
//
// This file must stay dependency-free: it is imported by shared contracts
// (ai-gateway/spec.ts, bundle/tokens-css.ts) and by unit-tested pure modules.

export type LocaleDir = "rtl" | "ltr";

export type LocaleMeta = {
  code: string;
  /** BCP-47 tag used for Intl.DateTimeFormat / Intl.NumberFormat. */
  intl: string;
  dir: LocaleDir;
  /** Display name in English. */
  name: string;
  /** Display name in the locale itself (locale switcher). */
  nativeName: string;
  /**
   * Font stack for GENERATED SITES in this locale. Empty string = no
   * locale-specific font; the site falls back to the design tokens
   * (modern/classic/elegant). RTL scripts (fa, ar) always define one.
   */
  siteFont: string;
  /**
   * false = registered and planned, but not offered anywhere in the UI yet.
   * Generated-site locales must stay enabled-only, otherwise the mock gateway
   * would produce English copy with the wrong direction (half-feature ban).
   */
  enabled: boolean;
};

export const LOCALES: Record<string, LocaleMeta> = {
  en: {
    code: "en",
    intl: "en-US",
    dir: "ltr",
    name: "English",
    nativeName: "English",
    siteFont: "",
    enabled: true,
  },
  fa: {
    code: "fa",
    intl: "fa-IR",
    dir: "rtl",
    name: "Persian",
    nativeName: "فارسی",
    siteFont: `"Vazirmatn", ui-sans-serif, system-ui, sans-serif`,
    enabled: true,
  },
  // Pre-registered future locales (per the multi-language roadmap request).
  // Arabic is RTL — the registry guarantees it is never treated as LTR when
  // it gets enabled; fr/es inherit the latin font fallback via siteFont: "".
  ar: {
    code: "ar",
    intl: "ar",
    dir: "rtl",
    name: "Arabic",
    nativeName: "العربية",
    siteFont: `"Noto Naskh Arabic", "Vazirmatn", ui-sans-serif, system-ui, sans-serif`,
    enabled: false,
  },
  fr: {
    code: "fr",
    intl: "fr-FR",
    dir: "ltr",
    name: "French",
    nativeName: "Français",
    siteFont: "",
    enabled: false,
  },
  es: {
    code: "es",
    intl: "es-ES",
    dir: "ltr",
    name: "Spanish",
    nativeName: "Español",
    siteFont: "",
    enabled: false,
  },
};

export const ENABLED_LOCALES: readonly LocaleMeta[] = Object.values(LOCALES).filter(
  (l) => l.enabled,
);

/** Codes of locales currently offered to end users (UI + generated sites). */
export const ENABLED_LOCALE_CODES = ENABLED_LOCALES.map((l) => l.code) as SiteLocale[];

export function localeMeta(code: string): LocaleMeta | undefined {
  return LOCALES[code];
}

/** Direction of a locale code; unknown codes fall back to LTR. */
export function localeDir(code: string): LocaleDir {
  return LOCALES[code]?.dir ?? "ltr";
}

/** Locale codes that generated sites may declare in spec.locale. */
export function isSiteLocale(code: unknown): code is SiteLocale {
  return typeof code === "string" && ENABLED_LOCALE_CODES.includes(code as SiteLocale);
}

/** The locale used whenever input is missing or invalid. */
export const DEFAULT_LOCALE: SiteLocale = "en";

export type SiteLocale = "en" | "fa";
