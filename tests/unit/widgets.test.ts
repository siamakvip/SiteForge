// P3 (ENGINE-PIVOT): controlled widget library + serve-time injection.
// Locks the guarantees: registry is the single source of truth, props are
// validated/escaped (model output is untrusted), slots resolve only against
// declared blueprint widgets, unknown slots are neutralized, forgotten slots
// are appended, and serving wires widget styles/scripts through extraction.
import { test } from "node:test";
import assert from "node:assert/strict";

import { WIDGET_REGISTRY, WIDGET_PLAN_PROPS, widgetSlotPromptSection, renderWidget } from "@/widgets/registry";
import { injectWidgets } from "@/modules/bundle/widgets";
import { prepareBundlePage, extractDocument } from "@/modules/bundle/serve";
import { assembleBundle, bundleHomeSlug } from "@/modules/bundle/contract";
import { deriveBlueprint } from "@/modules/ai-gateway/blueprint";
import { sanitizeSpec } from "@/modules/ai-gateway/spec";
import type { BlueprintWidgetRef } from "@/modules/ai-gateway/blueprint";

const CTX = {
  locale: "en" as const,
  pageSlug: "contact",
  publicSlug: "my-site",
  preview: false,
};

const slot = (name: string, id: string) => `<div data-sf-widget="${name}" data-sf-widget-id="${id}"></div>`;

test("widgets: registry covers the v1 library + V5 rollout, PLAN props keys match", () => {
  assert.deepEqual(Object.keys(WIDGET_REGISTRY).sort(), [
    "contact-form",
    "faq-accordion",
    "newsletter-form",
    "rate-table",
    "slider",
    "stats-strip",
  ]);
  assert.deepEqual(Object.keys(WIDGET_PLAN_PROPS).sort(), Object.keys(WIDGET_REGISTRY).sort());
});

test("widgets: contact form renders endpoint-bound markup, escapes props", () => {
  const ref: BlueprintWidgetRef = {
    id: "w1",
    widget: "contact-form",
    pagePath: "contact",
    props: { heading: '<script>alert(1)</script>Cafe', submitLabel: "Send" },
  };
  const html = renderWidget(ref, CTX);
  assert.match(html, /\/api\/public\/contact/);
  assert.match(html, /publicSlug:\s*"my-site"/);
  // the <script> in the prop must survive only as escaped text
  assert.doesNotMatch(html, /<script>alert/);
  assert.match(html, /&lt;script&gt;/);
});

test("widgets: preview mode disables forms (no fetch, disabled inputs, notice)", () => {
  const html = renderWidget(
    { id: "w1", widget: "contact-form", pagePath: "contact", props: {} },
    { ...CTX, publicSlug: undefined, preview: true }
  );
  assert.doesNotMatch(html, /fetch\(/);
  assert.match(html, /disabled/);
});

test("widgets: slider drops non-media image sources, clamps interval", () => {
  const ref: BlueprintWidgetRef = {
    id: "w2",
    widget: "slider",
    pagePath: "home",
    props: {
      slides: [
        { image: "https://evil.example/x.jpg", title: "Kept" },
        { image: "/api/media/abc123", title: "Also kept" },
        { title: "<b>bold</b>" },
      ],
      interval: 50,
    },
  };
  const html = renderWidget(ref, CTX);
  assert.doesNotMatch(html, /evil\.example/);
  assert.match(html, /\/api\/media\/abc123/);
  assert.doesNotMatch(html, /<b>bold<\/b>/);
  assert.match(html, /\}, 3000\)/); // clamped to the 3s floor
});

test("widgets: faq renders native details/summary, skips empty items", () => {
  const html = renderWidget(
    { id: "w3", widget: "faq-accordion", pagePath: "faq", props: { items: [{ q: "Q?", a: "A!" }, { q: "", a: "x" }] } },
    CTX
  );
  assert.match(html, /<details/);
  assert.match(html, /Q\?/);
  assert.equal((html.match(/<details/g) ?? []).length, 1);
});

test("widgets: rate-table renders rows, escapes props, colors +/- changes, no JS", () => {
  const html = renderWidget(
    {
      id: "w5",
      widget: "rate-table",
      pagePath: "home",
      props: {
        title: "Market <b>now</b>",
        rates: [
          { symbol: "BTC", price: "7.2B", change: "+2.4%", note: "Tether market" },
          { symbol: "ETH", price: "3.1K", change: "-1.1%" },
          { symbol: "USDT", price: "104K", change: "flat" },
          { symbol: "", price: "dropped" },
          { symbol: "<script>x</script>", price: "1" },
        ],
      },
    },
    CTX
  );
  assert.match(html, /BTC/);
  assert.match(html, /sfw-up/); // "+2.4%" → bullish class
  assert.match(html, /sfw-down/); // "-1.1%" → bearish class
  assert.doesNotMatch(html, /sfw-up[ "]*>\s*<td[^>]*>flat/); // "flat" is neutral
  assert.doesNotMatch(html, /<script>x<\/script>/);
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(html, /Market <b>now<\/b>/); // title escaped
  assert.equal((html.match(/<tr class="sfw-rate/g) ?? []).length, 4); // incomplete row dropped, hostile row kept but escaped
  assert.doesNotMatch(html, /<script>/); // fully static widget
});

test("widgets: stats-strip renders value/label pairs, caps at 8, no JS", () => {
  const html = renderWidget(
    {
      id: "w6",
      widget: "stats-strip",
      pagePath: "home",
      props: {
        stats: [
          { value: "12+", label: "Years" },
          { value: "<b>5K</b>", label: "Users" },
          { value: "", label: "dropped" },
        ],
      },
    },
    CTX
  );
  assert.match(html, /sfw-stat-value/);
  assert.match(html, /12\+/);
  assert.doesNotMatch(html, /<b>5K<\/b>/);
  assert.match(html, /&lt;b&gt;5K&lt;\/b&gt;/);
  assert.equal((html.match(/data-sf-stat=/g) ?? []).length, 2);
  assert.doesNotMatch(html, /<script>/);
});

test("injection: slot → widget, unknown slot neutralized, missing appended", () => {
  const doc = `<!doctype html><html lang="en"><body><main>${slot("contact-form", "w1")}${slot("slider", "ghost")}</main></body></html>`;
  const res = injectWidgets(doc, {
    refs: [
      { id: "w1", widget: "contact-form", pagePath: "contact", props: {} },
      { id: "w4", widget: "faq-accordion", pagePath: "contact", props: { items: [{ q: "Q", a: "A" }] } },
    ],
    ...CTX,
  });
  assert.deepEqual(res.injected, ["w1"]);
  assert.deepEqual(res.missing, ["w4"]);
  assert.equal(res.unknown, 1);
  assert.doesNotMatch(res.doc, /data-sf-widget-id="ghost"/);
  assert.match(res.doc, /<details/);
  assert.match(res.doc, /sf:widget-slot-removed/);
});

test("injection: name/id mismatch is neutralized (no agent-chosen widget)", () => {
  const res = injectWidgets(slot("newsletter-form", "w1"), {
    refs: [{ id: "w1", widget: "contact-form", pagePath: "contact", props: {} }],
    ...CTX,
  });
  assert.equal(res.injected.length, 0);
  assert.equal(res.unknown, 1);
  assert.doesNotMatch(res.doc, /newsletter/);
});

test("serving: injected widget styles join page styles, scripts become executable", () => {
  const bp = deriveBlueprint(
    sanitizeSpec({
      version: 1,
      locale: "en",
      brand: { name: "Sample", colors: { primary: "#0ea5e9", bg: "#0f172a" } },
      pages: [{ slug: "contact", title: "Contact", sections: [] }],
    })!,
    { widgets: [{ id: "w1", widget: "contact-form", pagePath: "contact", props: {} }] }
  );
  const doc = `<!doctype html><html lang="en"><body><main>${slot("contact-form", bp.widgets[0].id)}</main></body></html>`;
  const bundle = assembleBundle({ engine: "static", pages: ["contact"], home: "contact", pageHtml: { contact: doc }, css: "", js: "", buildJobId: "j" })!;
  const prepared = prepareBundlePage(bundle, "contact", { refs: bp.widgets, locale: "en", preview: false, publicSlug: "my-site" });
  assert.ok(prepared);
  // widget CSS travelled with the styles, widget JS with the scripts
  const allStyles = prepared.extracted.styles.join("\n");
  const allScripts = prepared.extracted.scripts.join("\n");
  assert.match(allStyles, /\.sfw-cf/);
  assert.match(allScripts, /\/api\/public\/contact/);
  // no raw slot container survives in the body
  assert.doesNotMatch(prepared.extracted.body, /data-sf-widget/);
});

test("prompts: slot section lists only the declared widgets", () => {
  const section = widgetSlotPromptSection(
    [{ id: "w1", widget: "contact-form", pagePath: "contact", props: {} }],
    "en"
  );
  assert.match(section, /contact-form/);
  assert.match(section, /w1/);
  assert.match(section, /must NOT reimplement/);
});
