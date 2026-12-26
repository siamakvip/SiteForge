// Roadmap V3 — SEO v2: social cards + structured data + sitemap lastmod.
// Locks the guarantees:
//  - twitterCard: summary vs summary_large_image derivation
//  - jsonLdForPage: WebSite+Organization only on home, BreadcrumbList always,
//    FAQPage only when real {q,a} pairs exist, logo resolved from sf-media ref
//  - ogLocale mapping
//  - sitePageUrls optional lastModified stamping (V3 additive param)
import { test, describe } from "node:test";
import assert from "node:assert/strict";

import { faqEntries, jsonLdForPage, ogLocale, twitterCard } from "../../src/modules/publish/seo-v2";
import { sitePageUrls } from "../../src/modules/publish/seo";
import { sanitizeSpec, type SiteSpecPage } from "@/modules/ai-gateway/spec";
import { rawSpecFixture } from "./fixtures";

function spec() {
  const s = sanitizeSpec(rawSpecFixture());
  assert.ok(s);
  return s;
}

function pageWith(overrides: Partial<SiteSpecPage>): SiteSpecPage {
  const s = spec();
  return { ...s.pages[0], ...overrides };
}

describe("twitterCard", () => {
  test("summary_large_image with image, plain summary without", () => {
    const withImg = twitterCard({ title: "T", description: "D", imageUrl: "https://x/img.jpg" });
    assert.equal(withImg.card, "summary_large_image");
    assert.deepEqual(withImg.images, ["https://x/img.jpg"]);
    const noImg = twitterCard({ title: "T", description: "D" });
    assert.equal(noImg.card, "summary");
    assert.equal(noImg.images, undefined);
  });
});

describe("ogLocale", () => {
  test("maps spec locales to OG format", () => {
    assert.equal(ogLocale("fa"), "fa_IR");
    assert.equal(ogLocale("en"), "en_US");
  });
});

describe("faqEntries", () => {
  test("extracts trimmed {q,a} pairs, skips garbage", () => {
    const page = pageWith({
      sections: [
        { id: "f1", type: "faq", props: { items: [{ q: " Q1 ", a: " A1 " }, { q: "", a: "x" }, "junk", null, { q: 5, a: "y" }] } },
        { id: "h1", type: "hero", props: { title: "not faq" } },
        { id: "f2", type: "faq", props: { items: [{ q: "Q2", a: "A2" }] } },
      ],
    });
    assert.deepEqual(faqEntries(page), [
      { q: "Q1", a: "A1" },
      { q: "Q2", a: "A2" },
    ]);
  });

  test("page without faq sections → empty", () => {
    assert.deepEqual(faqEntries(pageWith({ sections: [] })), []);
  });
});

describe("jsonLdForPage", () => {
  const s = spec();
  const base = {
    spec: s,
    canonicalUrl: "https://burya.ir/s/test-cafe",
    homeUrl: "https://burya.ir/s/test-cafe",
    absoluteBase: "https://burya.ir",
  };

  test("home page → WebSite + Organization (+logo) + BreadcrumbList", () => {
    const s2 = spec();
    s2.brand.logoRef = "sf-media:abcdefghij";
    const out = jsonLdForPage({ ...base, spec: s2, page: s2.pages[0], isHome: true });
    const types = out.map((o) => o["@type"]);
    assert.deepEqual(types, ["WebSite", "Organization", "BreadcrumbList"]);
    const org = out[1];
    assert.equal(org.name, "Test Cafe");
    assert.equal(org.logo, "https://burya.ir/api/media/abcdefghij");
    const crumb = out[2] as unknown as { itemListElement: { name?: string; item?: string }[] };
    assert.equal(crumb.itemListElement.length, 2);
    assert.equal(crumb.itemListElement[0].name, "Test Cafe");
    assert.equal(crumb.itemListElement[1].item, "https://burya.ir/s/test-cafe");
  });

  test("sub-page → BreadcrumbList only", () => {
    const contact = s.pages[1];
    const out = jsonLdForPage({ ...base, page: contact, canonicalUrl: "https://burya.ir/s/test-cafe/contact", isHome: false });
    assert.deepEqual(out.map((o) => o["@type"]), ["BreadcrumbList"]);
  });

  test("FAQPage appended only when the page has real faq pairs", () => {
    const withFaq = pageWith({
      sections: [{ id: "f1", type: "faq", props: { items: [{ q: "How fast?", a: "Very." }] } }],
    });
    const out = jsonLdForPage({ ...base, page: withFaq, isHome: false });
    assert.deepEqual(out.map((o) => o["@type"]), ["BreadcrumbList", "FAQPage"]);
    const faq = out[1] as unknown as { mainEntity: { name: string; acceptedAnswer: { text: string } }[] };
    assert.equal(faq.mainEntity[0].name, "How fast?");
    assert.equal(faq.mainEntity[0].acceptedAnswer.text, "Very.");

    const noFaq = pageWith({ sections: [{ id: "f1", type: "faq", props: { items: [{ q: "", a: "" }] } }] });
    const out2 = jsonLdForPage({ ...base, page: noFaq, isHome: false });
    assert.deepEqual(out2.map((o) => o["@type"]), ["BreadcrumbList"]);
  });
});

describe("sitePageUrls lastmod (V3)", () => {
  test("optional stamp lands on every entry; omission keeps them undefined", () => {
    const s = spec();
    const stamp = new Date("2026-12-27T10:00:00Z");
    const stamped = sitePageUrls(s, "https://x.dev", "/s/tc", stamp);
    assert.ok(stamped.length >= 2);
    assert.ok(stamped.every((e) => e.lastModified === stamp));
    const plain = sitePageUrls(s, "https://x.dev", "/s/tc");
    assert.ok(plain.every((e) => e.lastModified === undefined));
  });
});
