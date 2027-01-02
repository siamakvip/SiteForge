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

import { localizeShowcaseDetail, localizedTags, getAllShowcaseDetails } from "@/lib/showcase-content";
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
  shots?: { home?: string } | null;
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
