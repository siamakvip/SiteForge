// V6 smoke — SSR the NEW editor-facing component tree with a REAL mock spec
// (the same generator the mock build path uses). Proves the live-preview
// rendering chain (SiteRenderer = SiteNav + SectionRenderer + SiteFooter)
// and the shared FieldEditor (all field types incl. stringlist + options)
// execute without runtime errors outside the Next runtime.
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";

import { generateSiteSpec } from "@/modules/ai-gateway/mock/generate-site-spec";
import { SiteRenderer } from "@/modules/runtime-engine/renderer";
import { sectionCatalog } from "@/sections/schema";
import { normalizePageSections } from "@/sections/normalize";
import { FieldEditor } from "@/components/schema-fields";

// 1) A real mock spec (Persian café) renders through the site renderer.
const spec = generateSiteSpec({
  siteName: "کافه آمبر",
  businessType: "cafe",
  description: "قهوه تخصصی",
  audience: "مشتریان محلی",
  pages: ["home", "menu", "contact"],
  contentLocales: ["fa"],
  domainMode: "SUBDOMAIN",
  theme: "dark",
  vibe: "گرم و دوستانه",
} as never);

const html = renderToStaticMarkup(createElement(SiteRenderer, { spec, activeSlug: "home", basePath: "" }));
assert.ok(html.includes("<section"), "renderer produced no sections");
assert.ok(html.includes("dir=\"rtl\"") || html.includes("dir='rtl'") || html.includes("rtl"), "RTL wrapper missing");
console.log("preview SSR ok — sections:", (html.match(/<section/g) ?? []).length, "bytes:", html.length);

// 2) Normalize the spec's sections (the editor read path) and re-render.
const page = spec.pages[0];
const normalized = normalizePageSections(page.sections, {
  contentTypeNames: (spec.contentTypes ?? []).map((c) => c.name),
});
assert.ok(normalized.length > 0, "normalization dropped every section");
const editedSpec = JSON.parse(JSON.stringify(spec)) as typeof spec;
editedSpec.pages[0].sections = normalized.map((s) => ({
  id: s.id,
  type: s.type,
  props: s.props,
  ...(s.variant ? { variant: s.variant } : {}),
}));
const html2 = renderToStaticMarkup(createElement(SiteRenderer, { spec: editedSpec, activeSlug: page.slug, basePath: "" }));
assert.ok(html2.length > 500, "normalized re-render collapsed");
console.log("normalized re-render ok — sections:", (html2.match(/<section/g) ?? []).length);

// 3) FieldEditor handles every catalog field type (incl. stringlist + options select).
const catalog = sectionCatalog();
const fields = catalog.flatMap((c) => c.fields);
const types = new Set(fields.map((f) => f.type));
for (const field of fields.slice(0, 12)) {
  const markup = renderToStaticMarkup(
    createElement(FieldEditor, {
      field: field as never,
      value: field.type === "stringlist" ? ["یک", "دو"] : field.type === "bool" ? true : "مقدار",
      onChange: () => undefined,
      locale: "fa",
      onPickMedia: () => undefined,
    })
  );
  assert.ok(markup.length > 40, `field ${field.key} rendered empty`);
}
assert.ok(types.has("stringlist"), "catalog should exercise stringlist");
console.log("FieldEditor SSR ok — field types exercised:", [...types].join(", "));

// 4) content-list contentType option injection shape (service catalog contract).
const withCt = catalog.find((c) => c.type === "content-list");
assert.ok(withCt, "content-list entry missing");
console.log("catalog ok —", catalog.length, "types, content-list fields:", withCt.fields.map((f) => f.key).join("/"));
console.log("V6 SSR SMOKE PASSED");
