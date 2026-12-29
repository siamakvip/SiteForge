// Roadmap V4 — Schema Dashboard: the declarative prop-schema layer.
// Locks the guarantees:
//  - validatePropsBySchema matches each embed's own validateProps exactly
//    (canonical JSON equality) — the schema layer may be used as the
//    storage-boundary trust check without weakening the render boundary;
//  - it never throws (garbage in → safe defaults out);
//  - the PLAN prompt props strings are GENERATED from the schemas and carry
//    the decisive constraints (limits/ranges/media paths).
import { test } from "node:test";
import assert from "node:assert/strict";

import { WIDGET_SCHEMAS, validatePropsBySchema, describePropsSchema, summarizeProps } from "@/widgets/schema";
import { WIDGET_REGISTRY, WIDGET_PLAN_PROPS } from "@/widgets/registry";
import type { BlueprintWidgetName } from "@/modules/ai-gateway/blueprint";

const NAMES = Object.keys(WIDGET_REGISTRY) as BlueprintWidgetName[];

/** Canonical JSON — undefined-free, key-order-insensitive comparison. */
function canon(v: unknown): string {
  if (v === null || typeof v === "number" || typeof v === "boolean") return JSON.stringify(v);
  if (typeof v === "string") return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map((x) => canon(x ?? null)).join(",")}]`;
  if (typeof v === "object") {
    const entries = Object.entries(v as Record<string, unknown>)
      .filter(([, x]) => x !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, x]) => `${JSON.stringify(k)}:${canon(x)}`).join(",")}}`;
  }
  return "null";
}

/** Raw-prop battery: clean, dirty, hostile and boundary inputs per widget. */
function battery(name: BlueprintWidgetName): unknown[] {
  const common = [undefined, null, 42, "str", [], {}, { extra: "dropped" }];
  switch (name) {
    case "contact-form":
      return [
        ...common,
        { heading: "  Contact us  " },
        { heading: "", submitLabel: null, successMessage: 5 },
        { heading: "x".repeat(250) },
        { submitLabel: "Send", successMessage: "Thanks!" },
      ];
    case "newsletter-form":
      return [
        ...common,
        { heading: "Join", placeholder: "you@x.com", submitLabel: "Go" },
        { placeholder: "  spaced  " },
        { heading: "y".repeat(300) },
      ];
    case "slider":
      return [
        ...common,
        { slides: [], autoplay: false },
        { slides: [{}, { image: "/api/media/abc" }, { title: "T", caption: "C" }] },
        { slides: [{ image: "javascript:alert(1)" }, { image: 7, title: 42 }, null, 9] },
        { slides: [{ image: "/api/media/x" }], autoplay: "yes", interval: 2 },
        { slides: Array.from({ length: 30 }, (_, i) => ({ title: `s${i}` })), interval: 99_999 },
        { interval: 5000, autoplay: true },
        { slides: "not-an-array" },
      ];
    case "faq-accordion":
      return [
        ...common,
        { items: [] },
        { items: [{ q: "Q1", a: "A1" }, { q: "Q2", a: "A2" }] },
        { items: [{ q: "", a: "A" }, { q: "Q", a: "" }, { q: "Q" }, null, { q: "Keep", a: "Keep too" }] },
        { items: [{ q: 1, a: 2 }] },
        { items: Array.from({ length: 40 }, (_, i) => ({ q: `q${i}`, a: `a${i}` })) },
      ];
    case "rate-table":
      return [
        ...common,
        { rates: [] },
        { title: "  BTC/IRR  ", rates: [{ symbol: "BTC", price: "7.2B", change: "+2.4%", note: "tether" }] },
        { rates: [{ symbol: "", price: "1" }, { symbol: "ETH", price: "" }, { symbol: "ETH", price: "3.1K" }] },
        { rates: [{ symbol: 9, price: 9, change: null }] },
        { rates: [{ symbol: "X", price: "1", change: "weird" }, null, 5] },
        { rates: Array.from({ length: 40 }, (_, i) => ({ symbol: `s${i}`, price: `${i}` })) },
      ];
    case "stats-strip":
      return [
        ...common,
        { stats: [] },
        { stats: [{ value: "12+", label: "Years" }, { value: "5K", label: "Users" }] },
        { stats: [{ value: "", label: "x" }, { value: "1", label: "" }, { value: "ok", label: "kept" }] },
        { stats: Array.from({ length: 12 }, (_, i) => ({ value: `${i}`, label: `l${i}` })) },
      ];
  }
}

test("schema: validatePropsBySchema is canonically EQUAL to each embed's validateProps", () => {
  for (const name of NAMES) {
    for (const raw of battery(name)) {
      const viaSchema = validatePropsBySchema(WIDGET_SCHEMAS[name], raw);
      const viaEmbed = WIDGET_REGISTRY[name].validateProps(raw);
      assert.equal(
        canon(viaSchema),
        canon(viaEmbed),
        `${name}: mismatch for raw=${JSON.stringify(raw)}\n schema=${canon(viaSchema)}\n embed =${canon(viaEmbed)}`
      );
    }
  }
});

test("schema: never throws and always returns a record — even on hostile input", () => {
  for (const name of NAMES) {
    for (const raw of [Symbol("x"), () => {}, { toJSON: () => { throw new Error("boom"); } }, { slides: { evil: true }, items: { evil: true } }]) {
      const out = validatePropsBySchema(WIDGET_SCHEMAS[name], raw);
      assert.equal(typeof out, "object");
      assert.notEqual(out, null);
    }
  }
});

test("schema: defaults and clamps match the embed contracts", () => {
  const slider = validatePropsBySchema(WIDGET_SCHEMAS.slider, {});
  assert.deepEqual(slider, { slides: [], autoplay: true, interval: 5000 });

  const clamped = validatePropsBySchema(WIDGET_SCHEMAS.slider, { interval: 1, autoplay: "no" });
  assert.equal(clamped.interval, 3000);
  // non-boolean autoplay falls back to the schema default (true) — same as the embed
  assert.equal(clamped.autoplay, true);

  const faq = validatePropsBySchema(WIDGET_SCHEMAS["faq-accordion"], {});
  assert.deepEqual(faq, { items: [] });

  // slider list keeps items with ANY field; drops fully-empty ones
  const slides = validatePropsBySchema(WIDGET_SCHEMAS.slider, {
    slides: [{}, { title: "only title" }],
  }) as { slides: unknown[] };
  assert.equal(slides.slides.length, 1);
  assert.deepEqual(slides.slides[0], { title: "only title" });

  // faq list keeps items where ALL required fields are non-empty
  const items = validatePropsBySchema(WIDGET_SCHEMAS["faq-accordion"], {
    items: [{ q: "Q", a: "" }, { q: "Q2", a: "A2" }],
  }) as { items: { q: string; a: string }[] };
  assert.equal(items.items.length, 1);
  assert.deepEqual(items.items[0], { q: "Q2", a: "A2" });

  // media fields only accept platform paths
  const media = validatePropsBySchema(WIDGET_SCHEMAS.slider, {
    slides: [{ image: "https://evil.example/x.png" }, { image: "data:text/html,x" }, { image: "/api/media/ok_1" }],
  }) as { slides: { image?: string }[] };
  assert.deepEqual(media.slides, [{ image: "/api/media/ok_1" }]);

  // list maxItems slicing
  const many = validatePropsBySchema(WIDGET_SCHEMAS.slider, {
    slides: Array.from({ length: 15 }, (_, i) => ({ title: `t${i}` })),
  }) as { slides: unknown[] };
  assert.equal(many.slides.length, 12);
});

test("schema: describePropsSchema generates the PLAN strings (single source of truth)", () => {
  const slider = describePropsSchema("slider");
  assert.match(
    slider,
    /"slides"\?: \[\{ "image"\?: "\/api\/media\/<id>", "title"\?: string \(≤120\), "caption"\?: string \(≤300\) \}\] \(≤12\)/
  );
  assert.match(slider, /"autoplay"\?: boolean \(default true\)/);
  assert.match(slider, /"interval"\?: number \(3000–10000, default 5000\)/);

  const faq = describePropsSchema("faq-accordion");
  assert.match(faq, /"q": string \(≤200\), "a": string \(≤1000\)/);

  const contact = describePropsSchema("contact-form");
  assert.match(contact, /"heading"\?: string, "submitLabel"\?: string, "successMessage"\?: string/);

  // WIDGET_PLAN_PROPS (used by the PLAN prompt) must stay GENERATED, not hand-maintained
  for (const name of NAMES) {
    assert.equal(WIDGET_PLAN_PROPS[name], describePropsSchema(name));
  }
});

test("schema: summarizeProps gives a locale-aware one-line summary", () => {
  const s = summarizeProps("slider", { slides: [1, 2, 3], title: "ignored" }, "en");
  assert.match(s, /Slides: 3/);
  const f = summarizeProps("faq-accordion", { items: [{}, {}] }, "fa");
  assert.match(f, /پرسش‌ها: 2/);
  const heading = summarizeProps("contact-form", { heading: "Call us today" }, "fa");
  assert.match(heading, /Call us today/);
  assert.equal(summarizeProps("contact-form", {}, "en"), "");
});
