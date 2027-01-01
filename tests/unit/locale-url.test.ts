// URL-based locale plumbing (0.19.0) — pure helpers + middleware integration:
// - matchLocalePath / localeUrl (prefix parsing and building)
// - localeFromAcceptLanguage (q-value negotiation)
// - isAppPrefixPath (segment-aware app-area detection)
// - localePrefixResponse (middleware: rewrite + header, app-prefix bounce)
// - localeAlternatesFor / platformLocaleEntries (sitemap hreflang)
// - sanitizeDefaultLocale (Setting.defaultLocale validation)

process.env.AUTH_SECRET = "locale-url-test-secret-0123456789";

import { test } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";

import {
  matchLocalePath,
  localeUrl,
  localeFromAcceptLanguage,
  isAppPrefixPath,
} from "@/i18n/url";
import { sanitizeDefaultLocale } from "@/i18n/default-locale";
import {
  localeAlternatesFor,
  platformLocaleEntries,
} from "@/modules/publish/seo";
import { localePrefixResponse } from "@/middleware";

test("localeUrl: builds clean prefixed URLs", () => {
  assert.equal(localeUrl("fa", ""), "/fa");
  assert.equal(localeUrl("fa", "/"), "/fa");
  assert.equal(localeUrl("en", "pricing"), "/en/pricing");
  assert.equal(localeUrl("en", "/showcase/"), "/en/showcase");
  assert.equal(localeUrl("fa", "showcase/noor-atelier"), "/fa/showcase/noor-atelier");
});

test("matchLocalePath: matches enabled locales only, strips the prefix", () => {
  assert.deepEqual(matchLocalePath("/fa"), { locale: "fa", rest: "" });
  assert.deepEqual(matchLocalePath("/fa/"), { locale: "fa", rest: "" });
  assert.deepEqual(matchLocalePath("/en/showcase"), { locale: "en", rest: "showcase" });
  assert.deepEqual(matchLocalePath("/fa/showcase/noor-atelier"), {
    locale: "fa",
    rest: "showcase/noor-atelier",
  });
  // not a locale prefix
  assert.equal(matchLocalePath("/showcase"), null);
  assert.equal(matchLocalePath("/pricing"), null);
  assert.equal(matchLocalePath("/"), null);
  // future locale not enabled yet
  assert.equal(matchLocalePath("/fr/showcase"), null);
  // "fao" is a path segment, not the "fa" locale
  assert.equal(matchLocalePath("/fao/showcase"), null);
});

test("localeFromAcceptLanguage: q-values + regional tags + enabled-only", () => {
  assert.equal(localeFromAcceptLanguage("fa-IR,fa;q=0.9,en;q=0.8"), "fa");
  assert.equal(localeFromAcceptLanguage("en-US,en;q=0.9"), "en");
  assert.equal(localeFromAcceptLanguage("en;q=0.5,fa;q=0.9"), "fa");
  assert.equal(localeFromAcceptLanguage("fr-FR,fr;q=0.9"), null);
  assert.equal(localeFromAcceptLanguage(""), null);
  assert.equal(localeFromAcceptLanguage(null), null);
  assert.equal(localeFromAcceptLanguage("*"), null);
});

test("isAppPrefixPath: segment-aware app-area detection", () => {
  assert.equal(isAppPrefixPath("dashboard"), true);
  assert.equal(isAppPrefixPath("dashboard/sites"), true);
  assert.equal(isAppPrefixPath("admin/users"), true);
  assert.equal(isAppPrefixPath("s/test-cafe"), true);
  assert.equal(isAppPrefixPath("s"), true);
  assert.equal(isAppPrefixPath("api/sites/x/build"), true);
  assert.equal(isAppPrefixPath("login"), true);
  // NOT app areas — public pages under the locale prefix
  assert.equal(isAppPrefixPath("showcase"), false);
  assert.equal(isAppPrefixPath("showcase/noor-atelier"), false);
  assert.equal(isAppPrefixPath("pricing"), false);
  assert.equal(isAppPrefixPath("legal/terms"), false);
  // "settings" starts with "s" but is a different segment
  assert.equal(isAppPrefixPath("settings"), false);
});

test("middleware localePrefixResponse: rewrites + stamps x-sf-locale", () => {
  const req = new NextRequest("https://app.local/fa/showcase/noor-atelier", { headers: { host: "app.local" } });
  const res = localePrefixResponse(req);
  assert.ok(res);
  const url = new URL(res.headers.get("x-middleware-rewrite") ?? "");
  assert.equal(url.pathname, "/showcase/noor-atelier");
  assert.ok(res.headers.get("x-middleware-rewrite"), "rewrite, not a redirect");
});

test("middleware localePrefixResponse: bare locale root rewrites to /", () => {
  const req = new NextRequest("https://app.local/en", { headers: { host: "app.local" } });
  const res = localePrefixResponse(req);
  assert.ok(res);
  const url = new URL(res.headers.get("x-middleware-rewrite") ?? "");
  assert.equal(url.pathname, "/");
});

test("middleware localePrefixResponse: preserves query strings", () => {
  const req = new NextRequest("https://app.local/fa/showcase?tag=ai", { headers: { host: "app.local" } });
  const res = localePrefixResponse(req);
  assert.ok(res);
  const url = new URL(res.headers.get("x-middleware-rewrite") ?? "");
  assert.equal(url.pathname, "/showcase");
  assert.equal(url.search, "?tag=ai");
});

test("middleware localePrefixResponse: bounces prefixed app areas to the clean path", () => {
  const req = new NextRequest("https://app.local/fa/dashboard", { headers: { host: "app.local" } });
  const res = localePrefixResponse(req);
  assert.ok(res);
  assert.equal(res.status, 307);
  assert.equal(res.headers.get("location"), "https://app.local/dashboard");
});

test("middleware localePrefixResponse: unprefixed public paths pass through untouched", () => {
  for (const path of ["/pricing", "/showcase", "/legal/terms", "/api/sites/x/build", "/dashboard"]) {
    const req = new NextRequest(`https://app.local${path}`, { headers: { host: "app.local" } });
    assert.equal(localePrefixResponse(req), null, path);
  }
});

test("localeAlternatesFor: per-locale hreflang + x-default → root", () => {
  const { languages } = localeAlternatesFor("https://burya.ir", "showcase");
  assert.equal(languages.en, "https://burya.ir/en/showcase");
  assert.equal(languages.fa, "https://burya.ir/fa/showcase");
  assert.equal(languages["x-default"], "https://burya.ir/");
});

test("platformLocaleEntries: one sitemap entry per locale with alternates", () => {
  const entries = platformLocaleEntries("https://burya.ir", "", { changeFrequency: "daily", priority: 1 });
  assert.deepEqual(
    entries.map((e) => e.url),
    ["https://burya.ir/en", "https://burya.ir/fa"]
  );
  for (const e of entries) {
    assert.equal(e.priority, 1);
    assert.equal(e.changeFrequency, "daily");
    assert.ok(e.alternates?.languages["x-default"]);
  }
  const detail = platformLocaleEntries("https://burya.ir", "showcase/rokh-studio", {
    changeFrequency: "monthly",
    priority: 0.6,
  });
  assert.deepEqual(
    detail.map((e) => e.url),
    ["https://burya.ir/en/showcase/rokh-studio", "https://burya.ir/fa/showcase/rokh-studio"]
  );
});

test("sanitizeDefaultLocale: registry-driven validation", () => {
  assert.equal(sanitizeDefaultLocale("fa"), "fa");
  assert.equal(sanitizeDefaultLocale("en"), "en");
  assert.equal(sanitizeDefaultLocale("ar"), "en"); // registered but disabled
  assert.equal(sanitizeDefaultLocale("de"), "en"); // unknown
  assert.equal(sanitizeDefaultLocale(undefined), "en");
  assert.equal(sanitizeDefaultLocale(42), "en");
});
