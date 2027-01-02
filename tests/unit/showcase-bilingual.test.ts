// Showcase bilingual completeness (0.19.1) — the rule requested by product:
// EVERY showcase demo must exist completely in EVERY enabled site language.
// The public /showcase grid, its tag filters and the /showcase/[slug] intro
// pages resolve per URL locale (fa ↔ en), so each content/showcase/<id>.json
// must carry full native copy plus a full translation block for the opposite
// locale. This test locks that contract so a future demo can never ship
// single-language again (and the grid can never regress to mixed languages).
import { test } from "node:test";
import assert from "node:assert/strict";

import { readFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";

import { localizeShowcaseDetail, localizedTags, getAllShowcaseDetails, showcaseLangs } from "@/lib/showcase-content";
import { ENABLED_LOCALE_CODES } from "@/i18n/locales";

const CONTENT_DIR = path.join(process.cwd(), "content", "showcase");

type RawTranslation = {
  industry?: string;
  tagline?: string;
  story?: string;
  designDirection?: string;
  features?: string[];
  tags?: string[];
};

type RawDetail = {
  id?: string;
  brand?: string;
  brandEn?: string;
  lang?: string;
  industry?: string;
  tagline?: string;
  story?: string;
  designDirection?: string;
  features?: string[];
  pages?: string[];
  demoUrl?: string;
  demoUrlAlt?: string;
  pagesAlt?: string[];
  shots?: { home?: string } | null;
  shotsAlt?: { home?: string; shot1?: string; shot2?: string; mobile?: string } | null;
  translations?: { fa?: RawTranslation; en?: RawTranslation };
};

function readRawDetails(): Array<{ file: string; d: RawDetail }> {
  assert.ok(existsSync(CONTENT_DIR), "content/showcase directory must exist");
  const files = readdirSync(CONTENT_DIR).filter((f) => f.endsWith(".json")).sort();
  assert.ok(files.length >= 20, `expected at least 20 showcase JSONs, found ${files.length}`);
  return files.map((file) => ({
    file,
    d: JSON.parse(readFileSync(path.join(CONTENT_DIR, file), "utf8")) as RawDetail,
  }));
}

test("showcase: every demo JSON is structurally complete (brand, copy, pages, shots, demo URL)", () => {
  for (const { file, d } of readRawDetails()) {
    const id = d.id ?? file;
    assert.ok(d.id && /^[a-z0-9-]{2,64}$/.test(d.id), `${id}: valid slug id`);
    assert.ok(d.brand, `${id}: brand`);
    assert.ok(d.industry, `${id}: industry`);
    assert.ok(d.tagline, `${id}: tagline`);
    assert.ok(d.story && d.story.length >= 40, `${id}: story`);
    assert.ok(d.designDirection, `${id}: designDirection`);
    assert.ok((d.features?.length ?? 0) >= 3, `${id}: at least 3 features`);
    assert.ok((d.pages?.length ?? 0) >= 5, `${id}: at least 5 pages`);
    // Self-hosted demos (0.19.3): the demo must live on OUR domain under
    // /demos/<id>/ (relocated static export) — external demo hosts forbidden.
    assert.ok(d.demoUrl && d.demoUrl.startsWith("/demos/"), `${id}: self-hosted /demos/<id>/ demoUrl`);
    assert.ok(d.demoUrl === `/demos/${d.id}/`, `${id}: demoUrl matches /demos/<id>/`);
    assert.ok(d.shots?.home, `${id}: real screenshot cover — imageless "Coming soon" cards are forbidden`);
  }
});

test("showcase: every demo has a complete translation block for the opposite locale", () => {
  for (const { file, d } of readRawDetails()) {
    const id = d.id ?? file;
    assert.ok(d.lang === "fa" || d.lang === "en", `${id}: lang is fa|en`);
    const other = d.lang === "fa" ? "en" : "fa";
    const tr = d.translations?.[other];
    assert.ok(tr, `${id}: missing translations.${other} — every demo must exist in both languages`);
    assert.ok(tr!.industry, `${id}: translations.${other}.industry`);
    assert.ok(tr!.tagline, `${id}: translations.${other}.tagline`);
    assert.ok(tr!.story && tr!.story.length >= 40, `${id}: translations.${other}.story`);
    assert.ok(tr!.designDirection, `${id}: translations.${other}.designDirection`);
    assert.equal(
      tr!.features?.length ?? 0,
      d.features?.length ?? 0,
      `${id}: translations.${other}.features must translate every native feature`
    );
    assert.ok((tr!.tags?.length ?? 0) >= 2, `${id}: translations.${other}.tags (grid filter chips)`);
    // The EN card title of a Persian brand uses brandEn — required for fa→en.
    if (d.lang === "fa") {
      assert.ok(d.brandEn, `${id}: brandEn (EN card title)`);
    }
  }
});

test("showcase: localizeShowcaseDetail resolves ALL enabled locales with non-native copy", () => {
  const details = getAllShowcaseDetails();
  assert.ok(details.length >= 20, "20 Factory demos present");
  for (const base of details) {
    for (const locale of ENABLED_LOCALE_CODES) {
      const d = localizeShowcaseDetail(base, locale);
      // Persian copy must never leak onto the EN page and vice versa.
      const hasPersian = /[\u0600-\u06FF]/;
      const hasLatin = /[A-Za-z]/;
      if (locale === "en" && base.lang === "fa") {
        assert.equal(d.nativeCopy, false, `${base.id}: en page must show translation`);
        assert.ok(!hasPersian.test(d.industry + d.tagline + d.story + d.features.join(" ")),
          `${base.id}: Persian leaked into EN intro copy`);
        assert.match(d.brand, hasLatin);
      }
      if (locale === "fa" && base.lang === "en") {
        assert.equal(d.nativeCopy, false, `${base.id}: fa page must show translation`);
        assert.match(d.industry + d.tagline + d.story, hasPersian,
          `${base.id}: FA intro copy missing Persian`);
      }
      const tags = localizedTags(base, locale, "db,fallback");
      if (locale !== base.lang) {
        assert.notEqual(tags.join(","), "db,fallback", `${base.id}: ${locale} tags must come from the JSON`);
        if (locale === "en") assert.ok(!hasPersian.test(tags.join("")), `${base.id}: Persian tags on EN page`);
        if (locale === "fa") assert.match(tags.join(""), hasPersian, `${base.id}: FA page must use Persian tags`);
      }
    }
  }
});

test("showcase: slugs are unique and every demo is distinct", () => {
  const details = getAllShowcaseDetails();
  const ids = details.map((d) => d.id);
  assert.equal(new Set(ids).size, ids.length, "duplicate showcase ids");
});

/* ── 0.20.0: every demo is BUILT in BOTH languages ─────────────────────────
 * The bilingual layer used to be intro-copy-only (translation blocks above);
 * now the demo SITES themselves exist in both locales: native tree under
 * /demos/<id>/ and the translated tree under /demos/<other>/<id>/ (fa sites
 * → en tree, en sites → fa tree), each with its own real screenshots. These
 * tests lock that contract: the JSON must point at both trees with per-locale
 * shots/routes, and the relocated static export must actually contain both
 * HTML files with the right <html lang/dir>. */

const DEMOS_DIR = path.join(process.cwd(), "public", "demos");
const SHOWCASE_PUB_DIR = path.join(process.cwd(), "public");

function demoHtml(lang: string, id: string): string {
  const file = path.join(DEMOS_DIR, lang, id, "index.html");
  assert.ok(existsSync(file), `${id}: missing relocated demo HTML ${lang}/${id}/index.html`);
  return readFileSync(file, "utf8");
}

test("showcase: every demo points at its bilingual alt tree (demoUrlAlt, pagesAlt, shotsAlt)", () => {
  for (const { file, d } of readRawDetails()) {
    const id = d.id ?? file;
    assert.ok(d.lang === "fa" || d.lang === "en", `${id}: lang is fa|en`);
    const other = d.lang === "fa" ? "en" : "fa";
    assert.ok(d.demoUrlAlt, `${id}: missing demoUrlAlt — every demo must exist in both languages`);
    assert.equal(d.demoUrlAlt, `/demos/${other}/${id}/`, `${id}: demoUrlAlt must be /demos/<other>/<id>/`);
    assert.ok(
      (d.pagesAlt?.length ?? 0) >= (d.pages?.length ?? 0),
      `${id}: pagesAlt must mirror the native route list`,
    );
    for (const p of d.pagesAlt ?? []) {
      assert.ok(p.startsWith(`/${other}/${id}`), `${id}: alt route ${p} must live under /${other}/${id}`);
    }
    assert.ok(d.shotsAlt?.home, `${id}: missing shotsAlt — the alt tree needs real screenshots`);
    for (const key of ["home", "shot1", "shot2", "mobile"] as const) {
      const p = d.shotsAlt![key];
      assert.ok(p, `${id}: shotsAlt.${key} missing`);
      assert.ok(p!.startsWith(`/showcase/${id}/alt-`), `${id}: shotsAlt.${key} path must be /showcase/<id>/alt-*`);
      const onDisk = path.join(SHOWCASE_PUB_DIR, p!);
      assert.ok(existsSync(onDisk), `${id}: shotsAlt.${key} file missing on disk: ${p}`);
    }
  }
});

test("showcase: relocated static export contains BOTH trees with the right <html lang/dir>", () => {
  assert.ok(existsSync(DEMOS_DIR), "public/demos must exist (relocated showcases export)");
  for (const { file, d } of readRawDetails()) {
    const id = d.id ?? file;
    const other = d.lang === "fa" ? "en" : "fa";
    // native tree: /demos/<id>/index.html must exist and carry a direction
    const nativeFile = path.join(DEMOS_DIR, id, "index.html");
    assert.ok(existsSync(nativeFile), `${id}: missing relocated native demo HTML ${id}/index.html`);
    const nativeHtml = readFileSync(nativeFile, "utf8");
    assert.match(nativeHtml, /<html[^>]*dir="(rtl|ltr)"/, `${id}: native demo html tag`);
    // alt tree: /demos/<other>/<id>/index.html with lang + dir matching
    const altHtml = demoHtml(other, id);
    const htmlTag = altHtml.match(/<html[^>]*>/)?.[0] ?? "";
    assert.ok(htmlTag.includes(`lang="${other}"`), `${id}: alt tree <html lang="${other}">`);
    assert.ok(
      htmlTag.includes(other === "fa" ? 'dir="rtl"' : 'dir="ltr"'),
      `${id}: alt tree direction must match its language`,
    );
    // no Persian may leak into an EN alt tree
    if (other === "en") {
      assert.ok(!/[\u0600-\u06FF]/.test(altHtml.replace(/lang="fa"/g, "")), `${id}: Persian leaked into EN demo HTML`);
    }
  }
});

test("showcase: localizeShowcaseDetail switches demo URL/shots/pages with the locale", () => {
  const details = getAllShowcaseDetails();
  assert.ok(details.length >= 20, "20 Factory demos present");
  for (const base of details) {
    const other = base.lang === "fa" ? "en" : "fa";
    assert.deepEqual(showcaseLangs(base), ["fa", "en"], `${base.id}: bilingual demo must list both languages`);
    const nativeView = localizeShowcaseDetail(base, base.lang);
    assert.equal(nativeView.demoUrl, base.demoUrl, `${base.id}: native locale keeps the native demo URL`);
    assert.equal(nativeView.shots, base.shots, `${base.id}: native locale keeps the native shots`);
    const altView = localizeShowcaseDetail(base, other);
    assert.equal(altView.demoUrl, base.demoUrlAlt, `${base.id}: opposite locale must use the alt demo URL`);
    assert.equal(altView.shots, base.shotsAlt, `${base.id}: opposite locale must use the alt screenshots`);
    assert.deepEqual(altView.pages, base.pagesAlt, `${base.id}: opposite locale must list the alt routes`);
  }
});
