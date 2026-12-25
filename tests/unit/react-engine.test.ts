// ENGINE-PIVOT P5: react-engine unit tests — the esbuild sandbox compiles the
// deterministic mock modules end-to-end in-process (no browser): SSR HTML,
// hydration bundles, page CSS export, per-page error isolation.
import { test } from "node:test";
import assert from "node:assert/strict";

import { compileReactSite } from "@/modules/builder/react-compile";
import { mockReactPage } from "@/modules/ai-gateway/mock/generate-react-pages";
import { deriveBlueprint } from "@/modules/ai-gateway/blueprint";
import { sanitizeSpec } from "@/modules/ai-gateway/spec";

const spec = sanitizeSpec({
  version: 1,
  locale: "en",
  brand: {
    name: "React Filter Cafe",
    tagline: "live menus",
    logoText: "rf",
    colors: { primary: "#8B5CF6", secondary: "#F59E0B" },
    font: "modern",
    theme: "dark",
  },
  nav: [{ label: "Home", pageSlug: "home" }],
  pages: [{ slug: "home", title: "Home", seo: { title: "React Filter Cafe", description: "demo" }, sections: [{ id: "s1", type: "hero", props: { title: "React Filter Cafe" } }] }],
  footer: { columns: [], copyright: "(c) 2026" },
});
if (!spec) throw new Error("fixture spec must sanitize");
const bp = deriveBlueprint(spec, {
  engine: "react",
  widgets: [{ id: "w-newsletter-1", widget: "newsletter-form", pagePath: "home", props: {} }],
});

test("react-compile: SSR + hydration bundle + shell for the mock module", async () => {
  const res = await compileReactSite({
    jobId: "unit-react-ok",
    pages: [{ slug: "home", title: "React Filter Cafe", description: "demo", tsx: mockReactPage(bp, spec, "home") }],
    dir: "ltr",
    lang: "en",
  });
  assert.deepEqual(Object.keys(res.errors), [], JSON.stringify(res.errors));
  assert.equal(res.pages.length, 1);
  const page = res.pages[0];
  assert.equal(page.slug, "home");
  // SSR content is complete without JS
  assert.ok(page.html.includes('id="sf-root"'), "root mount present");
  assert.ok(page.html.includes("React Filter Cafe"), "SSR body rendered");
  assert.ok(page.html.includes('lang="en"'), "lang applied");
  assert.ok(page.html.includes('src="assets/home.js"'), "hydration script tag present");
  assert.ok(page.html.includes('href="assets/styles.css"'), "shared stylesheet link present");
  // hydration bundle is a real minified IIFE
  assert.ok(page.js.length > 500, `${page.js.length} bytes`);
  assert.ok(page.js.includes("sf-root"), "bootstrap mounts into #sf-root");
  // widget slot survives SSR so serve-time injection can replace it
  assert.ok(page.html.includes('data-sf-widget="newsletter-form"'), "widget slot in SSR output");
  assert.ok(page.html.includes('data-sf-widget-id="w-newsletter-1"'), "slot id in SSR output");
});

test("react-compile: page-level css export is captured", async () => {
  const res = await compileReactSite({
    jobId: "unit-react-css",
    pages: [
      {
        slug: "styled",
        title: "Styled",
        tsx: `import { useState } from "react";
export default function Page() {
  const [n] = useState(41);
  return <div className="rf-t">{n + 1}</div>;
}
export const css = ".rf-t{padding:8px;color:var(--sf-primary)}";`,
      },
    ],
    dir: "ltr",
    lang: "en",
  });
  assert.deepEqual(Object.keys(res.errors), [], JSON.stringify(res.errors));
  assert.equal(res.pages[0].css.trim(), ".rf-t{padding:8px;color:var(--sf-primary)}");
  assert.ok(res.pages[0].html.includes(">42<"), "SSR evaluates hooks");
});

test("react-compile: a broken module fails ONLY its own page", async () => {
  const res = await compileReactSite({
    jobId: "unit-react-bad",
    pages: [
      { slug: "good", title: "Good", tsx: mockReactPage(bp, spec, "home") },
      { slug: "broken", title: "Broken", tsx: 'import { useState } from "react";\nexport default function X( { return <div/> }' },
    ],
    dir: "ltr",
    lang: "en",
  });
  assert.ok(res.errors.broken?.length, "broken page reports errors");
  assert.equal(res.pages.length, 1);
  assert.equal(res.pages[0].slug, "good");
});

test("react-compile: RTL shell carries dir=rtl for fa sites", async () => {
  const faSpec = sanitizeSpec({
    ...JSON.parse(JSON.stringify(spec)),
    locale: "fa",
  });
  assert.ok(faSpec);
  const faBp = deriveBlueprint(faSpec, { engine: "react" });
  const res = await compileReactSite({
    jobId: "unit-react-fa",
    pages: [{ slug: "home", title: "خانه", tsx: mockReactPage(faBp, faSpec, "home") }],
    dir: "rtl",
    lang: "fa",
  });
  assert.deepEqual(Object.keys(res.errors), []);
  assert.ok(res.pages[0].html.includes('dir="rtl"'), "RTL document");
  assert.ok(res.pages[0].html.includes('lang="fa"'), "fa lang");
});
