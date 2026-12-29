// Locale registry (src/i18n/locales.ts) — the single source of truth for
// every locale the platform can serve. These tests lock the multi-language
// guarantees: EN+FA enabled today, ar/fr/es pre-registered, direction data
// (never a binary fa-check), and registry-driven site fonts.
import { test } from "node:test";
import assert from "node:assert/strict";

import {
  LOCALES,
  ENABLED_LOCALE_CODES,
  isSiteLocale,
  localeDir,
  localeMeta,
} from "@/i18n/locales";
import { sanitizeSpec } from "@/modules/ai-gateway/spec";
import { cssVariableBlock } from "@/modules/bundle/tokens-css";
import { deriveBlueprint } from "@/modules/ai-gateway/blueprint";

const baseSpec = (locale: string) => ({
  version: 1,
  locale,
  brand: { name: "Sample", colors: { primary: "#0ea5e9", bg: "#0f172a" } },
  pages: [{ slug: "home", title: "Home", sections: [] }],
});

test("locales: en+fa enabled, future locales registered but disabled", () => {
  assert.deepEqual(ENABLED_LOCALE_CODES.sort(), ["en", "fa"]);
  for (const code of ["ar", "fr", "es"]) {
    assert.equal(LOCALES[code].enabled, false, `${code} must stay disabled`);
  }
});

test("locales: Arabic is RTL even while disabled (direction is data, not a fa-check)", () => {
  assert.equal(localeDir("ar"), "rtl");
  assert.equal(localeDir("fa"), "rtl");
  assert.equal(localeDir("fr"), "ltr");
  assert.equal(localeDir("unknown-xx"), "ltr");
});

test("locales: disabled locales are NOT accepted as site locales", () => {
  assert.equal(isSiteLocale("fa"), true);
  assert.equal(isSiteLocale("en"), true);
  assert.equal(isSiteLocale("ar"), false);
  assert.equal(isSiteLocale("fr"), false);
});

test("locales: sanitizeSpec rejects disabled locales, falls back to en", () => {
  const spec = sanitizeSpec(baseSpec("ar"));
  assert.equal(spec?.locale, "en");
  const faSpec = sanitizeSpec(baseSpec("fa"));
  assert.equal(faSpec?.locale, "fa");
});

test("locales: registry drives the site font of generated bundles", () => {
  const bp = deriveBlueprint(sanitizeSpec(baseSpec("fa"))!);
  const css = cssVariableBlock(bp);
  assert.match(css, /Vazirmatn/);
  const enBp = deriveBlueprint(sanitizeSpec(baseSpec("en"))!);
  assert.equal(localeMeta("en")?.siteFont, "");
  assert.doesNotMatch(cssVariableBlock(enBp), /Vazirmatn/);
});
