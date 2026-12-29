// ENGINE-PIVOT P1: blueprint contract tests — sanitization, derivation and
// the gateway's plan-envelope parsing.
import { test } from "node:test";
import assert from "node:assert/strict";

import {
  BLUEPRINT_WIDGETS,
  defaultWidgets,
  deriveBlueprint,
  effectiveBlueprint,
  sanitizeBlueprint,
} from "@/modules/ai-gateway/blueprint";
import { sanitizeSpec } from "@/modules/ai-gateway/spec";

const validSpec = sanitizeSpec({
  version: 1,
  locale: "fa",
  brand: {
    name: "کافه نمونه",
    tagline: "قهوه تازه، هر روز",
    logoText: "ک ن",
    colors: { primary: "#8B5CF6", secondary: "#F59E0B" },
    font: "elegant",
    theme: "light",
  },
  nav: [{ label: "خانه", pageSlug: "home" }, { label: "تماس", pageSlug: "contact" }],
  pages: [
    { slug: "home", title: "خانه", seo: { title: "کافه نمونه", description: "بهترین قهوه" }, sections: [{ id: "s1", type: "hero", props: { title: "کافه نمونه" } }] },
    { slug: "contact", title: "تماس", sections: [{ id: "s2", type: "contact", props: {} }] },
  ],
  footer: { columns: [], copyright: "© 2026" },
});
if (!validSpec) throw new Error("fixture spec must sanitize");

test("deriveBlueprint: mirrors spec tokens/pages, defaults engine to static", () => {
  const bp = deriveBlueprint(validSpec, {});
  assert.equal(bp.blueprintVersion, 1);
  assert.equal(bp.engine, "static");
  assert.equal(bp.locale, "fa");
  assert.equal(bp.tokens.theme, "light");
  assert.equal(bp.tokens.palette.primary, "#8B5CF6");
  assert.equal(bp.tokens.font, "elegant");
  assert.deepEqual(bp.pages.map((p) => p.path), ["home", "contact"]);
  assert.equal(bp.pages[0].seo?.title, "کافه نمونه");
  // brief falls back to the tagline when the model sent none
  assert.equal(bp.brief, "قهوه تازه، هر روز");
});

test("deriveBlueprint: keeps engine/brief/widgets extras, drops invalid engine and unknown widgets", () => {
  const bp = deriveBlueprint(validSpec, {
    engine: "react",
    brief: "  Hero split با تصویر بارista، لحن صمیمی.  ",
    widgets: [
      { widget: "contact-form", pagePath: "contact", id: "w1", props: { email: "a@b.c" } },
      { widget: "self-destruct", pagePath: "home" }, // unknown → dropped
      { widget: "slider", pagePath: "nope" }, // unknown page → home
    ],
  });
  assert.equal(bp.engine, "react");
  assert.equal(bp.brief, "Hero split با تصویر بارista، لحن صمیمی.");
  assert.equal(bp.widgets.length, 2);
  assert.equal(bp.widgets[0].id, "w1");
  assert.equal(bp.widgets[1].pagePath, "home");
});

test("deriveBlueprint: invalid engine value falls back to static", () => {
  const bp = deriveBlueprint(validSpec, { engine: "vue" });
  assert.equal(bp.engine, "static");
});

test("defaultWidgets: contact page → contact-form, faq section → faq-accordion", () => {
  const widgets = defaultWidgets(validSpec);
  assert.ok(widgets.some((w) => w.widget === "contact-form" && w.pagePath === "contact"));
  assert.ok(!widgets.some((w) => w.widget === "faq-accordion"));
  const faqSpec = sanitizeSpec({
    ...JSON.parse(JSON.stringify(validSpec)),
    pages: [
      { slug: "home", title: "h", sections: [{ id: "s3", type: "faq", props: {} }] },
    ],
  });
  assert.ok(faqSpec && defaultWidgets(faqSpec).some((w) => w.widget === "faq-accordion" && w.pagePath === "home"));
});

test("sanitizeBlueprint: round-trips a derived blueprint", () => {
  const bp = deriveBlueprint(validSpec, { engine: "static", brief: "بریف", widgets: [{ widget: "contact-form", pagePath: "contact" }] });
  const parsed = sanitizeBlueprint(JSON.parse(JSON.stringify(bp)));
  assert.ok(parsed);
  assert.deepEqual(parsed.pages.map((p) => p.path), bp.pages.map((p) => p.path));
  assert.equal(parsed.widgets[0].widget, "contact-form");
  assert.equal(parsed.tokens.palette.primary, "#8B5CF6");
});

test("sanitizeBlueprint: rejects wrong version, bad engine, missing palette or empty pages", () => {
  const bp = JSON.parse(JSON.stringify(deriveBlueprint(validSpec)));
  assert.equal(sanitizeBlueprint({ ...bp, blueprintVersion: 2 }), null);
  assert.equal(sanitizeBlueprint({ ...bp, engine: "vue" }), null);
  const noPalette = JSON.parse(JSON.stringify(bp)); noPalette.tokens.palette = undefined;
  assert.equal(sanitizeBlueprint(noPalette), null);
  const badColor = JSON.parse(JSON.stringify(bp)); badColor.tokens.palette.primary = "red";
  assert.equal(sanitizeBlueprint(badColor), null);
  assert.equal(sanitizeBlueprint({ ...bp, pages: [] }), null);
});

test("widget whitelist is the v1 library + V5 rollout", () => {
  assert.deepEqual([...BLUEPRINT_WIDGETS].sort(), [
    "contact-form",
    "faq-accordion",
    "newsletter-form",
    "rate-table",
    "slider",
    "stats-strip",
  ]);
});

// ---------- effectiveBlueprint (pre-ENGINE-PIVOT fallback) ----------

test("effectiveBlueprint: returns the stored blueprint when it sanitizes", () => {
  const stored = JSON.parse(JSON.stringify(deriveBlueprint(validSpec, { engine: "static" })));
  const bp = effectiveBlueprint({ blueprintJson: stored, specJson: null });
  assert.ok(bp);
  assert.deepEqual(bp.pages.map((p: { path: string }) => p.path), stored.pages.map((p: { path: string }) => p.path));
});

test("effectiveBlueprint: derives a usable blueprint from the spec when blueprintJson is missing/invalid", () => {
  for (const blueprintJson of [null, undefined, "junk", { blueprintVersion: 2 }]) {
    const bp = effectiveBlueprint({ blueprintJson, specJson: JSON.parse(JSON.stringify(validSpec)) });
    assert.ok(bp, `fallback must work for ${JSON.stringify(blueprintJson)}`);
    assert.deepEqual(bp.pages.map((p) => p.path), ["home", "contact"]);
    assert.equal(bp.engine, "static");
    assert.equal(bp.shell?.brandText, "کافه نمونه");
    assert.ok(bp.shell && bp.shell.nav.length > 0, "derived shell must carry nav");
    assert.ok(bp.shell.footer.copyright.length > 0, "derived shell must carry copyright");
  }
});

test("effectiveBlueprint: returns null only when neither blueprint nor spec is usable", () => {
  assert.equal(effectiveBlueprint({ blueprintJson: null, specJson: null }), null);
  assert.equal(effectiveBlueprint({ blueprintJson: "junk", specJson: "junk" }), null);
});
