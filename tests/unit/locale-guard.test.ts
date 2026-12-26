// Bug fix 2026-12-27 — dashboard language mixing: an English site generated
// from a Persian brief showed Persian structural labels (content-type tabs
// like "یادداشت‌ها (0)") inside the English dashboard. Locks the
// deterministic locale guard:
//  - script mismatch detection per locale (en ↔ fa, both directions)
//  - the exact structural paths checked (nav / pages / seo / contentTypes /
//    footer / widget props)
//  - brand.name exemption, ref-like value skipping, tolerant thresholds
//  - the repair-feedback builder for the bounded plan retry
import { test } from "node:test";
import assert from "node:assert/strict";

import {
  collectLocaleIssues,
  planLocaleFeedback,
  scriptMismatch,
} from "@/modules/ai-gateway/locale-guard";
import { sanitizeSpec, type SiteSpec } from "@/modules/ai-gateway/spec";
import type { BlueprintWidgetRef } from "@/modules/ai-gateway/blueprint";
import { rawSpecFixture } from "./fixtures";

function specWith(locale: "en" | "fa", mutate?: (s: SiteSpec) => void): SiteSpec {
  const s = sanitizeSpec({ ...rawSpecFixture(), locale });
  assert.ok(s, "fixture must sanitize");
  mutate?.(s);
  return s;
}

test("scriptMismatch: per-locale direction + tolerant thresholds", () => {
  assert.equal(scriptMismatch("درباره ما", "en"), true);
  assert.equal(scriptMismatch("یادداشت‌ها", "en"), true);
  assert.equal(scriptMismatch("About us", "en"), false);
  assert.equal(scriptMismatch("About us", "fa"), true);
  assert.equal(scriptMismatch("درباره ما", "fa"), false);
  // a genuinely mixed string is flagged in both directions (a stray foreign
  // word or two stays tolerated — protects legit brand mentions)
  assert.equal(scriptMismatch("درباره About ما us", "en"), true);
  assert.equal(scriptMismatch("درباره About ما us", "fa"), true);
  // numbers, punctuation, single letters — never prose
  assert.equal(scriptMismatch("42 / #fff / 2026", "en"), false);
  assert.equal(scriptMismatch("a", "en"), false);
  assert.equal(scriptMismatch("", "fa"), false);
});

test("clean en spec → zero issues; English fixture labels on fa ARE mixed", () => {
  assert.deepEqual(collectLocaleIssues(specWith("en")), []);
  const fa = collectLocaleIssues(specWith("fa")).map((i) => i.path);
  assert.ok(fa.includes("nav[0].label"));
  assert.ok(fa.includes("pages[0].title"));
});

test("en site with Persian structural labels → exact paths reported", () => {
  const s = specWith("en", (spec) => {
    spec.nav[1].label = "تماس با ما";
    spec.pages[1].title = "تماس";
    spec.pages[1].seo = { title: "تماس", description: "راه‌های ارتباط" };
    spec.contentTypes = [
      {
        name: "notes",
        label: "یادداشت‌ها",
        fields: [{ name: "title", label: "عنوان", type: "text" }],
        items: [],
      },
    ];
    spec.footer.columns = [
      { title: "لینک‌ها", links: [{ label: "تماس", href: "#contact" }] },
    ];
  });
  const paths = collectLocaleIssues(s).map((i) => i.path);
  assert.ok(paths.includes("nav[1].label"));
  assert.ok(paths.includes("pages[1].title"));
  assert.ok(paths.includes("pages[1].seo.title"));
  assert.ok(paths.includes("pages[1].seo.description"));
  assert.ok(paths.includes("contentTypes[0].label"));
  assert.ok(paths.includes("contentTypes[0].fields[0].label"));
  assert.ok(paths.includes("footer.columns[0].title"));
  assert.ok(paths.includes("footer.columns[0].links[0].label"));
});

test("brand.name is exempt (real names keep their script)", () => {
  const s = specWith("en", (spec) => {
    spec.brand.name = "کافه ما";
  });
  const paths = collectLocaleIssues(s).map((i) => i.path);
  assert.ok(!paths.includes("brand.name"));
  assert.deepEqual(paths, []);
});

test("fa site with leaked English labels → flagged", () => {
  const s = specWith("fa", (spec) => {
    spec.pages[0].title = "Home sweet home";
    spec.brand.tagline = "Coffee first, always";
  });
  const paths = collectLocaleIssues(s).map((i) => i.path);
  assert.ok(paths.includes("pages[0].title"));
  assert.ok(paths.includes("brand.tagline"));
});

test("widget props: prose flagged, media refs / identifier keys skipped", () => {
  const s = specWith("en");
  const widgets: BlueprintWidgetRef[] = [
    {
      id: "w1",
      widget: "slider",
      pagePath: "home",
      props: {
        slides: [
          { title: "اسلاید اول", image: "sf-media:123", caption: "درباره ما" },
          { title: "Second slide", image: "/api/media/9" },
        ],
        autoplay: true,
      },
    },
  ];
  const issues = collectLocaleIssues(s, widgets);
  const paths = issues.map((i) => i.path);
  assert.ok(paths.includes("widgets[0].props.slides[0].title"));
  assert.ok(paths.includes("widgets[0].props.slides[0].caption"));
  assert.ok(!paths.some((p) => p.includes("image")));
  assert.equal(issues.length, 2);
});

test("ref-like values never count as prose", () => {
  const s = specWith("fa", (spec) => {
    spec.footer.columns = [
      { title: "پیوندها", links: [{ label: "https://example.com/docs", href: "https://example.com/docs" }] },
    ];
  });
  const paths = collectLocaleIssues(s).map((i) => i.path);
  assert.ok(!paths.includes("footer.columns[0].links[0].label"));
});

test("issue list is capped (guard stays cheap on huge specs)", () => {
  const s = specWith("en", (spec) => {
    spec.contentTypes = Array.from({ length: 60 }, (_, i) => ({
      name: `ct${i}`,
      label: "یادداشت‌ها",
      fields: [],
      items: [],
    }));
  });
  // collector hard-caps at 40 issues
  assert.equal(collectLocaleIssues(s).length, 40);
});

test("planLocaleFeedback: self-contained, names paths + locale + exemption", () => {
  const issues = [
    { path: "nav[1].label", text: "تماس با ما" },
    { path: "contentTypes[0].label", text: "یادداشت‌ها" },
  ];
  const msg = planLocaleFeedback(issues, "en");
  assert.ok(msg.includes("nav[1].label"));
  assert.ok(msg.includes('"en"'));
  assert.ok(msg.includes("brand.name"));
  assert.ok(msg.includes("COMPLETE corrected JSON"));
  // capped listing mentions the overflow
  const many = Array.from({ length: 25 }, (_, i) => ({ path: `p[${i}]`, text: " Persian " }));
  const capped = planLocaleFeedback(many, "en");
  assert.ok(capped.includes("(+ 5 more)"));
});
