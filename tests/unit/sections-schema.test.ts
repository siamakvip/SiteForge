// Roadmap V6 — Visual Editor: the declarative SECTION schema layer.
// Locks the guarantees:
//  - every SECTION_TYPES entry has a schema and the schema covers every key
//    the runtime-engine renderers actually read (the de-facto contract);
//  - validateSectionProps never throws (garbage in → safe props out);
//  - normalization clamps lengths/counts, converts media refs to the
//    sf-media spec contract, and PRESERVES unknown scalar agent keys;
//  - normalizePageSections: type/variant whitelists, unique ids, caps and
//    the content-list contentType guard.
import { test } from "node:test";
import assert from "node:assert/strict";

import {
  SECTION_SCHEMAS,
  SECTION_TYPE_LABELS,
  sectionCatalog,
  summarizeSection,
  validateSectionProps,
  variantsOf,
} from "@/sections/schema";
import { SECTION_TYPES, SECTION_VARIANTS, type SiteSpecSectionType } from "@/modules/ai-gateway/spec";
import { normalizePageSections, MAX_SECTIONS_PER_PAGE } from "@/sections/normalize";

/** The renderer read-set per section type (runtime-engine/sections/*.tsx) —
 *  the battery that keeps the schemas honest. Update together with the
 *  renderers. */
const RENDERER_KEYS: Record<string, string[]> = {
  hero: ["title", "subtitle", "ctaLabel", "ctaHref", "secondaryLabel", "secondaryHref", "badges", "image", "imageQuery"],
  features: ["title", "subtitle", "items"],
  services: ["title", "subtitle", "items"],
  about: ["title", "body", "points"],
  gallery: ["title", "subtitle", "items"],
  testimonials: ["title", "items"],
  pricing: ["title", "subtitle", "plans"],
  // cta: "ctaLabel/ctaHref" are LEGACY ALIAS fallbacks the renderer tolerates
  // (they arrive through the unknown-scalar passthrough, not the schema).
  cta: ["title", "subtitle", "buttonLabel", "buttonHref"],
  contact: ["title", "subtitle", "email", "phone", "address", "hours"],
  faq: ["title", "items"],
  stats: ["items"],
  "blog-list": ["title", "posts"],
  "content-list": ["title", "subtitle", "contentType"],
  text: ["title", "body"],
};

/** Item keys the renderers read inside object lists. */
const RENDERER_ITEM_KEYS: Record<string, Record<string, string[]>> = {
  features: { items: ["title", "desc", "icon"] },
  services: { items: ["title", "desc", "price"] },
  gallery: { items: ["image", "caption", "gradient", "imageQuery"] },
  testimonials: { items: ["quote", "author", "role"] },
  pricing: { plans: ["name", "price", "period", "features", "featured"] },
  faq: { items: ["q", "a"] },
  stats: { items: ["value", "label"] },
  "blog-list": { posts: ["title", "tag", "date", "excerpt"] },
};

test("V6: every section type has a schema + labels; catalog covers SECTION_TYPES", () => {
  for (const type of SECTION_TYPES) {
    assert.ok(SECTION_SCHEMAS[type], `missing schema for ${type}`);
    assert.ok(SECTION_TYPE_LABELS[type]?.en, `missing label for ${type}`);
    assert.ok(SECTION_TYPE_LABELS[type]?.fa, `missing fa label for ${type}`);
  }
  const cat = sectionCatalog();
  assert.equal(cat.length, SECTION_TYPES.length);
  for (const entry of cat) {
    const allowed = SECTION_VARIANTS[entry.type] ?? [];
    assert.deepEqual(entry.variants.map((v) => v.value), allowed);
    // Variant labels come out locale-aware (never a raw value when known).
    for (const v of entry.variants) {
      if (allowed.includes(v.value)) assert.ok(v.label.en.length > 0);
    }
  }
});

test("V6: schema covers the renderer read-set per type (battery)", () => {
  for (const type of SECTION_TYPES) {
    const schemaKeys = new Set(SECTION_SCHEMAS[type].fields.map((f) => f.key));
    for (const key of RENDERER_KEYS[type] ?? []) {
      assert.ok(schemaKeys.has(key), `${type}: renderer reads "${key}" but the schema misses it`);
    }
    // Renderer alias fallbacks (e.g. cta reading ctaLabel when buttonLabel is
    // absent) survive normalization through the unknown-scalar passthrough.
    const out = validateSectionProps(SECTION_SCHEMAS.cta, { ctaLabel: "Go", ctaHref: "/x" });
    assert.equal(out.ctaLabel, "Go");
    assert.equal(out.ctaHref, "/x");
    const items = (RENDERER_ITEM_KEYS[type] ?? {}) as Record<string, string[]>;
    for (const [listKey, itemKeys] of Object.entries(items)) {
      const listField = SECTION_SCHEMAS[type].fields.find((f) => f.key === listKey);
      assert.ok(listField && listField.type === "list", `${type}: missing list field ${listKey}`);
      const itemFieldKeys = new Set((listField.itemFields ?? []).map((f) => f.key));
      for (const k of itemKeys) {
        // gradient survives via unknown-scalar passthrough, not the schema.
        if (k === "gradient") continue;
        assert.ok(itemFieldKeys.has(k), `${type}.${listKey}: renderer reads item "${k}" but itemFields miss it`);
      }
    }
  }
});

test("V6: variantsOf matches SECTION_VARIANTS whitelists", () => {
  for (const [type, variants] of Object.entries(SECTION_VARIANTS)) {
    assert.deepEqual(
      variantsOf(type as SiteSpecSectionType).map((v) => v.value),
      variants
    );
  }
});

test("V6: validateSectionProps never throws on hostile input", () => {
  const hostile: unknown[] = [
    undefined,
    null,
    42,
    "str",
    [],
    { title: 5, items: "nope" },
    { title: null, badges: [{ evil: "object" }] },
    { __proto__: { x: 1 }, constructor: "evil" },
    { items: new Array(500).fill(0).map(() => ({ q: "x", a: "y" })) },
  ];
  for (const type of SECTION_TYPES) {
    for (const input of hostile) {
      const out = validateSectionProps(SECTION_SCHEMAS[type], input);
      assert.equal(typeof out, "object");
      assert.ok(!Array.isArray(out));
    }
  }
});

test("V6: normalization clamps lengths, counts and lists", () => {
  const out = validateSectionProps(SECTION_SCHEMAS.hero, {
    title: "H".repeat(130), // > 120 chars (strProp trims THEN slices)
    subtitle: "S".repeat(400),
    badges: ["a", "", "b", 42, null, "c"],
    image: "https://evil.example/x.png",
  });
  assert.equal((out.title as string).length, 120);
  assert.equal((out.subtitle as string).length, 300);
  // scalars coerce to strings; empties/non-scalars drop (strlist contract)
  assert.deepEqual(out.badges, ["a", "b", "42", "c"]);
  // external URL → dropped (media must be a spec ref)
  assert.equal(out.image, undefined);

  const faq = validateSectionProps(SECTION_SCHEMAS.faq, {
    items: [
      { q: "Q1", a: "A1" },
      { q: "", a: "A2" }, // dropped (all-required)
      { q: "Q3" }, // dropped (a missing)
      { q: "Q4", a: "" }, // dropped
      "garbage",
    ],
  });
  assert.equal((faq.items as unknown[]).length, 1);

  const pricing = validateSectionProps(SECTION_SCHEMAS.pricing, {
    plans: [{ name: "Pro", features: "F1\n\nF2\nF3", featured: "yes" }],
  });
  const plan = (pricing.plans as Record<string, unknown>[])[0];
  assert.deepEqual(plan.features, ["F1", "F2", "F3"]);
  assert.equal(plan.featured, false); // boolProp: strict boolean, "yes" → default
  const featured = validateSectionProps(SECTION_SCHEMAS.pricing, {
    plans: [{ name: "Pro", featured: true }],
  });
  assert.equal(((featured.plans as Record<string, unknown>[])[0]).featured, true);
});

test("V6: media refs normalize to the sf-media spec contract", () => {
  const out = validateSectionProps(SECTION_SCHEMAS.hero, { image: "/api/media/abcdefghij" });
  assert.equal(out.image, "sf-media:abcdefghij");
  const ok2 = validateSectionProps(SECTION_SCHEMAS.hero, { image: "sf-media:abcdefghij" });
  assert.equal(ok2.image, "sf-media:abcdefghij");
  const bad = validateSectionProps(SECTION_SCHEMAS.hero, { image: "sf-media:short" });
  assert.equal(bad.image, undefined);
});

test("V6: unknown scalar agent keys are preserved, structures dropped", () => {
  const out = validateSectionProps(SECTION_SCHEMAS.gallery, {
    items: [{ caption: "Shot", gradient: "linear-gradient(90deg, #111, #222)" }],
    customNote: "agent extra",
    customNumber: 7,
    customFlag: true,
    customObj: { drop: "me" },
    customArr: ["drop", "me"],
  });
  assert.equal(out.customNote, "agent extra");
  assert.equal(out.customNumber, 7);
  assert.equal(out.customFlag, true);
  assert.equal(out.customObj, undefined);
  assert.equal(out.customArr, undefined);
  const item = (out.items as Record<string, unknown>[])[0];
  assert.equal(item.gradient, "linear-gradient(90deg, #111, #222)"); // item-level passthrough
  assert.equal(item.caption, "Shot");
});

test("V6: summarizeSection is locale-aware and terse", () => {
  const s = summarizeSection("hero", { title: "Welcome home", subtitle: "Sub" }, "en");
  assert.ok(s.includes("Welcome home"));
  const faS = summarizeSection("faq", { items: [{ q: "x", a: "y" }] }, "fa");
  assert.ok(faS.includes("پرسش‌ها"));
  assert.equal(summarizeSection("stats", {}, "en"), "");
});

test("V6: normalizePageSections — whitelist, ids, caps, content-list guard", () => {
  const names = ["products", "notes"];
  const out = normalizePageSections(
    [
      { id: "sec-keep-1", type: "hero", variant: "split", props: { title: "T" } },
      { type: "not-a-type", props: {} }, // dropped
      { type: "hero", variant: "bogus", props: {} }, // variant dropped
      { id: "dup", type: "text", props: { body: "a" } },
      { id: "dup", type: "text", props: { body: "b" } }, // id regenerated
      { type: "content-list", props: { contentType: "nope" } }, // coerced
      { type: "contact", props: {} },
    ],
    { contentTypeNames: names }
  );
  assert.equal(out.length, 6);
  assert.equal(out[0].id, "sec-keep-1");
  assert.equal(out[0].variant, "split");
  assert.equal(out[2].variant, undefined);
  assert.notEqual(out[3].id, out[4].id);
  const cl = out.find((s) => s.type === "content-list");
  assert.equal(cl?.props.contentType, "products");
  assert.ok(out.every((s) => Object.keys(s.props).length >= 0));
});

test("V6: normalizePageSections caps page length and drops content-list without types", () => {
  const many = new Array(50).fill(0).map((_, i) => ({ type: "text", props: { body: `p${i}` } }));
  const capped = normalizePageSections(many, { contentTypeNames: [] });
  assert.equal(capped.length, MAX_SECTIONS_PER_PAGE);

  const withList = normalizePageSections(
    [{ type: "content-list", props: { contentType: "products" } }],
    { contentTypeNames: [] }
  );
  assert.equal(withList.length, 0); // would render empty → dropped
});

test("V6: normalizePageSections is deterministic for already-clean input", () => {
  const clean = [
    { id: "a1", type: "hero", props: { title: "T", badges: ["x"] } },
    { id: "a2", type: "features", variant: "grid", props: { items: [{ title: "F", desc: "D" }] } },
  ];
  const once = normalizePageSections(JSON.parse(JSON.stringify(clean)), { contentTypeNames: [] });
  const twice = normalizePageSections(JSON.parse(JSON.stringify(once)), { contentTypeNames: [] });
  assert.deepEqual(twice, once);
});
