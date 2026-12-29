// ENGINE-PIVOT P2: static-engine unit tests — bundle contract, sanitizer,
// serving extraction/link-rewrite and the deterministic mock bundle.
import { test } from "node:test";
import assert from "node:assert/strict";

import {
  assembleBundle,
  sanitizeBundle,
  bundlePageOf,
  bundleHomeSlug,
  bundleBytes,
  sha256,
} from "@/modules/bundle/contract";
import { sanitizeStaticHtml, sanitizeStaticCss } from "@/modules/bundle/sanitize";
import { extractDocument, rewriteInternalLinks, prepareBundlePage } from "@/modules/bundle/serve";
import { cssVariableBlock, mockDesignCss, mockAppJs } from "@/modules/bundle/tokens-css";
import { generateStaticBundleMock } from "@/modules/ai-gateway/mock/generate-static-bundle";
import { deriveBlueprint } from "@/modules/ai-gateway/blueprint";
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
    {
      slug: "home",
      title: "خانه",
      seo: { title: "کافه نمونه", description: "بهترین قهوه" },
      sections: [
        { id: "s1", type: "hero", props: { title: "کافه نمونه", subtitle: "قهوه تازه", ctaLabel: "منو", ctaHref: "menu" } },
        { id: "s2", type: "faq", props: { title: "سوالات", items: [{ question: "قیمت؟", answer: "ارزان" }] } },
      ],
    },
    { slug: "contact", title: "تماس", sections: [{ id: "s3", type: "contact", props: { email: "a@b.c" } }] },
  ],
  footer: { columns: [], copyright: "© 2026" },
});
if (!validSpec) throw new Error("fixture spec must sanitize");
const bp = deriveBlueprint(validSpec, { engine: "static" });

const pageDoc = (body: string) =>
  `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><link rel="stylesheet" href="assets/styles.css"><style>.p{color:red}</style></head><body class="sf-body"><a href="contact.html">تماس</a><a href="https://evil.example" rel="noopener">x</a>${body}<script src="assets/app.js"></script><script>alert(1)</script></body></html>`;

function mockBundle() {
  const m = generateStaticBundleMock(bp, validSpec);
  return assembleBundle({
    engine: "static",
    pages: bp.pages.map((p) => p.path),
    home: m.home,
    pageHtml: m.pageHtml,
    css: m.css,
    js: m.js,
  });
}

test("contract: assembleBundle builds a valid manifest with hashed files", () => {
  const bundle = mockBundle();
  assert.ok(bundle);
  assert.equal(bundle.engine, "static");
  assert.equal(bundle.pages.length, 2);
  assert.equal(bundle.entry, "pages/home.html");
  const page = bundlePageOf(bundle, "home");
  assert.ok(page);
  assert.equal(page.hash, sha256(page.content));
  assert.ok(bundle.files.some((f) => f.path === "assets/styles.css"));
  assert.ok(bundle.files.some((f) => f.path === "assets/app.js"));
  assert.ok(bundleBytes(bundle) > 0);
  // round-trip through the stored-payload validator
  const restored = sanitizeBundle(JSON.parse(JSON.stringify(bundle)));
  assert.ok(restored);
  assert.equal(restored.contentHash, bundle.contentHash);
});

test("contract: sanitizeBundle rejects tampered/corrupt payloads", () => {
  const bundle = mockBundle();
  if (!bundle) throw new Error("bundle must assemble");
  const tampered = JSON.parse(JSON.stringify(bundle)) as { files: { hash: string }[] };
  tampered.files[0].hash = "deadbeef";
  assert.equal(sanitizeBundle(tampered), null);
  assert.equal(sanitizeBundle({ ...bundle, bundleVersion: 99 }), null);
  assert.equal(sanitizeBundle("nope"), null);
});

test("contract: unsafe paths rejected", () => {
  const bad = assembleBundle({
    pages: ["../evil"],
    home: "../evil",
    pageHtml: { "../evil": "<html></html>" },
  });
  assert.equal(bad, null);
});

test("sanitizer: strips external scripts/links/images/iframes, keeps inline JS + handlers", () => {
  const html = sanitizeStaticHtml(
    `<div onclick="go()">ok</div>
     <script src="https://cdn.evil.example/x.js"></script>
     <script>console.log("inline ok")</script>
     <link rel="stylesheet" href="https://fonts.evil.example/a.css">
     <img src="https://evil.example/pixel.png">
     <img src="/api/media/abc123">
     <iframe src="https://evil.example"></iframe>
     <a href="javascript:alert(1)">bad</a>
     <base href="https://evil.example/">`
  );
  assert.ok(html.includes('onclick="go()"'));
  assert.ok(html.includes("console.log"));
  assert.ok(html.includes("/api/media/abc123"));
  assert.ok(!html.includes("cdn.evil"));
  assert.ok(!html.includes("fonts.evil"));
  assert.ok(!html.includes("pixel.png"));
  assert.ok(!html.includes("<iframe"));
  assert.ok(!html.includes("javascript:"));
  assert.ok(!html.includes("<base"));
});

test("sanitizer: css strips external @import and url(), keeps data URIs", () => {
  const css = sanitizeStaticCss(
    `@import url("https://evil.example/x.css"); body{background:url(https://evil.example/i.png)} .a{background:url("data:image/svg+xml;base64,AAA")} .b{background:url(/api/media/x)}`
  );
  assert.ok(!css.includes("evil.example/x.css"));
  assert.ok(!css.includes("url(https://evil.example/i.png)"));
  assert.ok(css.includes("data:image/svg+xml"));
  assert.ok(css.includes("url(/api/media/x)"));
});

test("serve: extractDocument collects styles/scripts/body and inlines assets", () => {
  const bundle = mockBundle();
  if (!bundle) throw new Error("bundle must assemble");
  const doc = pageDoc("<main>متن</main>");
  const { styles, scripts, body } = extractDocument(doc, bundle);
  // styles: inline <style> + the referenced bundle stylesheet
  assert.ok(styles.some((s) => s.includes(".p{color:red}")));
  assert.ok(styles.some((s) => s.includes(":root")));
  // scripts: inline + the referenced app.js
  assert.ok(scripts.includes("alert(1)"));
  assert.ok(scripts.some((s) => s.includes("SiteForge static bundle")));
  assert.ok(body.includes("متن"));
  assert.ok(!body.includes("<script"));
});

test("serve: rewriteInternalLinks maps contract links to the surface prefix", () => {
  const body = `<a href="contact.html">c</a><a href="./contact">c2</a><a href="/contact">c3</a><a href="home.html">h</a><a href="https://ok.example">ext</a><a href="missing.html">m</a>`;
  const out = rewriteInternalLinks(body, ["home", "contact"], "/s/demo");
  assert.ok(out.includes('href="/s/demo/contact"'));
  assert.ok(out.includes('href="/s/demo"'));
  assert.ok(out.includes('href="https://ok.example"'));
  assert.ok(out.includes('href="missing.html"'));
  const onHost = rewriteInternalLinks(body, ["home", "contact"], "");
  assert.ok(onHost.includes('href="/contact"'));
  assert.ok(onHost.includes('href="/"'));
});

test("serve: prepareBundlePage falls back to home for unknown slugs", () => {
  const bundle = mockBundle();
  if (!bundle) throw new Error("bundle must assemble");
  assert.equal(prepareBundlePage(bundle, "nope")?.slug, bundleHomeSlug(bundle));
  assert.equal(prepareBundlePage(bundle, "contact")?.slug, "contact");
});

test("tokens: css variable block carries the exact palette + knobs", () => {
  const vars = cssVariableBlock(bp);
  assert.ok(vars.includes("--sf-primary:#8B5CF6"));
  assert.ok(vars.includes("--sf-secondary:#F59E0B"));
  assert.ok(vars.includes("--sf-font-heading"));
  const css = mockDesignCss(bp);
  assert.ok(css.includes(".sf-container"));
  assert.ok(css.includes(".sf-nav"));
  assert.ok(css.includes(".sf-btn"));
  assert.ok(mockAppJs("subtle").includes("IntersectionObserver"));
  assert.equal(mockAppJs("none").includes("IntersectionObserver"), false);
});

test("mock bundle: RTL fa documents, pages carry content from the spec", () => {
  const bundle = mockBundle();
  if (!bundle) throw new Error("bundle must assemble");
  const home = bundlePageOf(bundle, "home");
  if (!home) throw new Error("home page must exist");
  assert.ok(home.content.includes('dir="rtl"'));
  assert.ok(home.content.includes("کافه نمونه"));
  assert.ok(home.content.includes('href="contact.html"'));
  // sanitizer contract honored by the mock itself: no external resources
  const clean = sanitizeStaticHtml(home.content);
  assert.equal(clean, home.content);
});
