// Roadmap V1 (Shared Shell) — unit tests for the shell contract:
//   1. sanitizeShell / deriveShell / resolveShell (storage boundary)
//   2. shell HTML rendering (escaping, aria-current, CTA, logo, footer)
//   3. stripAgentShellChrome (conservative agent-chrome removal)
//   4. serve-time injection through BundleSiteView (static gets the shell,
//      react keeps its own chrome)
import { test } from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import * as React from "react";
// The bundle views are compiled without an automatic JSX runtime under tsx
// (classic runtime → bare `React.createElement`); provide the binding.
(globalThis as unknown as { React: unknown }).React = React;

import {
  deriveBlueprint,
  deriveShell,
  resolveShell,
  sanitizeBlueprint,
  sanitizeShell,
  type BlueprintShell,
} from "@/modules/ai-gateway/blueprint";
import { sanitizeSpec } from "@/modules/ai-gateway/spec";
import {
  SHELL_CSS,
  shellFooterHtml,
  shellHeaderHtml,
  stripAgentShellChrome,
} from "@/modules/bundle/shell";
import { assembleBundle, type SiteBundle } from "@/modules/bundle/contract";
import { BundleSiteView } from "@/modules/bundle/view";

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
    { slug: "home", title: "خانه", seo: { title: "کافه نمونه" }, sections: [{ id: "s1", type: "hero", props: { title: "کافه" } }] },
    { slug: "contact", title: "تماس", sections: [{ id: "s2", type: "contact", props: {} }] },
  ],
  footer: { columns: [{ title: "ارتباط", links: [{ label: "اینستاگرام", href: "https://instagram.com/x" }] }], copyright: "© 2026 کافه" },
});
if (!validSpec) throw new Error("fixture spec must sanitize");

const pagePaths = new Set(["home", "contact", "about"]);

// ---------- 1. storage boundary ----------

test("sanitizeShell: keeps valid entries, drops invalid ones (never-throw)", () => {
  const s = sanitizeShell(
    {
      brandText: "  کافه <script>alert(1)</script> نمونه  ",
      logoUrl: "/api/media/abc-123",
      ctaLabel: "سفارش",
      ctaPagePath: "contact",
      nav: [
        { label: "خانه", pagePath: "home" },
        { label: "هک", pagePath: "not-a-page" },
        { label: "تماس", pagePath: "contact" },
      ],
      footer: {
        columns: [
          { title: "ارتباط", links: [{ label: "وب", href: "https://example.com" }, { label: "xss", href: "javascript:alert(1)" }] },
          { title: "", links: [] },
        ],
        copyright: "© <b>2026</b>",
      },
      junk: true,
    },
    pagePaths
  );
  assert.ok(!s.brandText.includes("<"));
  assert.ok(!s.brandText.includes(">"));
  assert.equal(s.logoUrl, "/api/media/abc-123");
  assert.equal(s.ctaLabel, "سفارش");
  assert.deepEqual(s.nav.map((n) => n.pagePath), ["home", "contact"]);
  assert.equal(s.footer.columns.length, 1);
  assert.deepEqual(s.footer.columns[0].links.map((l) => l.href), ["https://example.com"]);
  assert.ok(!s.footer.copyright.includes("<"));
});

test("sanitizeShell: clamps sizes and rejects non-platform logo urls", () => {
  const s = sanitizeShell(
    {
      brandText: "ب".repeat(200),
      logoUrl: "https://cdn.example.com/logo.png",
      nav: Array.from({ length: 30 }, (_, i) => ({ label: `n${i}`, pagePath: "home" })),
      footer: { columns: [], copyright: "ط".repeat(300) },
    },
    pagePaths
  );
  assert.equal(s.brandText.length, 60);
  assert.equal(s.logoUrl, undefined);
  assert.equal(s.nav.length, 12);
  assert.equal(s.footer.copyright.length, 120);
});

test("sanitizeShell: CTA requires both label and a valid pagePath", () => {
  const a = sanitizeShell({ brandText: "x", ctaLabel: "دکمه", ctaPagePath: "missing" }, pagePaths);
  assert.equal(a.ctaLabel, undefined);
  const b = sanitizeShell({ brandText: "x", ctaLabel: "دکمه", ctaPagePath: "contact" }, pagePaths);
  assert.equal(b.ctaLabel, "دکمه");
  assert.equal(b.ctaPagePath, "contact");
});

test("deriveBlueprint: derives a usable shell from the spec; extras.shell overrides", () => {
  const bp = deriveBlueprint(validSpec, {});
  assert.ok(bp.shell, "new blueprints always carry a shell");
  assert.equal(bp.shell!.brandText, "کافه نمونه");
  assert.deepEqual(bp.shell!.nav.map((n) => n.pagePath), ["home", "contact"]);
  assert.equal(bp.shell!.footer.copyright, "© 2026 کافه");
  assert.equal(bp.shell!.footer.columns[0].title, "ارتباط");

  const overridden = deriveBlueprint(validSpec, {
    shell: { brandText: "برند سفارشی", nav: [{ label: "درباره", pagePath: "about" }], footer: { columns: [], copyright: "" } },
  });
  assert.equal(overridden.shell!.brandText, "برند سفارشی");
  // The override's nav references a page the spec doesn't have → dropped →
  // the derived page-list fallback fills in.
  assert.ok(overridden.shell!.nav.length > 0);
  // copyright fallback comes from the spec brand.
  assert.ok(overridden.shell!.footer.copyright.includes("کافه نمونه"));
});

test("resolveShell: bp.shell wins; pre-V1 blueprints fall back to the spec", () => {
  const bp = deriveBlueprint(validSpec, {});
  const custom: BlueprintShell = { brandText: "کاستوم", nav: [{ label: "خانه", pagePath: "home" }], footer: { columns: [], copyright: "c" } };
  const withShell = sanitizeBlueprint(JSON.parse(JSON.stringify({ ...bp, shell: custom })));
  assert.ok(withShell);
  assert.equal(resolveShell(withShell, validSpec).brandText, "کاستوم");

  const { shell: _omit, ...withoutShell } = bp;
  const restored = sanitizeBlueprint(JSON.parse(JSON.stringify(withoutShell)));
  assert.ok(restored);
  const resolved = resolveShell(restored, validSpec);
  assert.equal(resolved.brandText, "کافه نمونه");
  assert.ok(resolved.nav.length > 0);

  // Spec nav pointing at pages that don't exist on the blueprint → the
  // blueprint page list fills in.
  const bpOdd = sanitizeBlueprint(JSON.parse(JSON.stringify(withoutShell)));
  assert.ok(bpOdd);
  const fallback = resolveShell(bpOdd, null);
  assert.deepEqual(fallback.nav.map((n) => n.pagePath), bpOdd.pages.map((p) => p.path));
});

test("deriveShell: carries the spec logo ref into the shell", () => {
  const withLogo = { ...validSpec, brand: { ...validSpec.brand, logoRef: "/api/media/logo1" } };
  const s = deriveShell(withLogo);
  assert.equal(s.logoUrl, "/api/media/logo1");
});

// ---------- 2. rendering ----------

const shell: BlueprintShell = {
  brandText: "کافه <script>",
  logoUrl: "/api/media/logo1",
  ctaLabel: "سفارش",
  ctaPagePath: "contact",
  nav: [
    { label: "خانه", pagePath: "home" },
    { label: "تماس", pagePath: "contact" },
  ],
  footer: {
    columns: [
      { title: "ارتباط", links: [{ label: "وب", href: "https://example.com" }, { label: "درباره", href: "about" }] },
    ],
    copyright: "© 2026",
  },
};

test("shellHeaderHtml: escapes text, marks the active page, renders logo + CTA", () => {
  const html = shellHeaderHtml(shell, { locale: "fa", currentSlug: "contact" });
  assert.ok(html.includes('data-sf-shell="header"'));
  assert.ok(!html.includes("<script>"), "brand text must be escaped");
  assert.ok(html.includes("&lt;script&gt;"));
  assert.ok(html.includes('<img class="sf-shell-logo" src="/api/media/logo1"'));
  assert.ok(html.includes('href="contact" aria-current="page"'));
  assert.ok(html.includes('href="home">خانه'));
  assert.ok(html.includes('class="sf-btn sf-shell-cta" href="contact"'));
});

test("shellHeaderHtml: omits logo/cta/nav blocks cleanly when absent", () => {
  const minimal: BlueprintShell = { brandText: "مینیمال", nav: [], footer: { columns: [], copyright: "" } };
  const html = shellHeaderHtml(minimal, { locale: "fa", currentSlug: "home" });
  assert.ok(html.includes("مینیمال"));
  assert.ok(!html.includes("<img"));
  assert.ok(!html.includes("sf-shell-cta"));
  assert.ok(!html.includes("<nav"));
});

test("shellFooterHtml: renders columns, external links get rel=noopener, internal stay plain", () => {
  const html = shellFooterHtml(shell);
  assert.ok(html.includes('data-sf-shell="footer"'));
  assert.ok(html.includes("ارتباط"));
  assert.ok(html.includes('href="https://example.com" target="_blank" rel="noopener noreferrer"'));
  assert.ok(html.includes('href="about">درباره'));
  assert.ok(html.includes("© 2026"));
  const empty = shellFooterHtml({ brandText: "x", nav: [], footer: { columns: [], copyright: "" } });
  assert.equal(empty, "");
});

// ---------- 3. agent-chrome strip ----------

test("stripAgentShellChrome: removes agent header/footer chrome, keeps in-page footers", () => {
  const doc =
    '<header class="sf-nav"><nav class="sf-nav-links"><a href="home">x</a></nav></header>' +
    "<main><section><blockquote>Quote<footer>inline source</footer></blockquote></section></main>" +
    '<footer class="sf-footer"><div>© old</div></footer>';
  const out = stripAgentShellChrome(doc);
  assert.ok(!out.includes("sf-nav"), "agent header must be stripped");
  assert.ok(!out.includes("sf-footer"), "agent footer must be stripped");
  assert.ok(out.includes("Quote<footer>inline source</footer>"), "in-page footer must survive");
  assert.ok(out.includes("<main>"));
});

test("stripAgentShellChrome: no-op for content without chrome marks", () => {
  const doc = "<main><h1>سلام</h1><header class='hero-title'>عنوان قهرمان</header></main>";
  assert.equal(stripAgentShellChrome(doc), doc);
});

// ---------- 4. serve-time injection through BundleSiteView ----------

function staticBundle(): SiteBundle {
  const pageHtml: Record<string, string> = {
    home: '<!doctype html><html lang="fa" dir="rtl"><head><title>خانه</title></head><body class="sf-body"><header class="sf-nav"><a class="sf-brand" href="home.html">old</a></header><main><section class="sf-hero"><h1>کافه</h1></section></main><footer class="sf-footer">© old</footer></body></html>',
    contact: '<!doctype html><html lang="fa" dir="rtl"><head><title>تماس</title></head><body class="sf-body"><main><p>تماس</p></main></body></html>',
  };
  return assembleBundle({
    engine: "static",
    pages: ["home", "contact"],
    home: "home",
    pageHtml,
    css: ":root{--sf-primary:#8B5CF6}",
    js: "",
    buildJobId: "job-test",
  })!;
}

function reactBundle(): SiteBundle {
  const pageHtml: Record<string, string> = {
    home: '<!doctype html><html lang="fa" dir="rtl"><head><title>خانه</title></head><body class="sf-body sf-react"><div id="sf-root"><header class="sf-nav">react chrome</header><main>ری‌اکت</main></div></body></html>',
  };
  return assembleBundle({
    engine: "react",
    pages: ["home"],
    home: "home",
    pageHtml,
    css: ":root{--sf-primary:#8B5CF6}",
    js: "",
    buildJobId: "job-test",
  })!;
}

test("BundleSiteView: static pages get the platform shell injected (chrome replaced, links rewritten)", () => {
  const bundle = staticBundle();
  const html = renderToStaticMarkup(
    BundleSiteView({
      bundle,
      requestedPage: "contact",
      basePath: "/preview/u/s",
      shell: { shell, locale: "fa", currentSlug: "contact" },
    })
  );
  assert.ok(html.includes('data-sf-shell="header"'), "platform header injected");
  assert.ok(html.includes('data-sf-shell="footer"'), "platform footer injected");
  assert.ok(!html.includes("© old"), "agent footer stripped");
  assert.ok(!html.includes('class="sf-brand" href="home.html"'), "agent header stripped");
  assert.ok(html.includes('href="/preview/u/s"'), "home nav link + brand rewritten to the surface root");
  assert.ok(html.includes('href="/preview/u/s/contact" aria-current="page"'), "non-home nav link rewritten to basePath");
  assert.ok(html.includes("--sf-muted"), "SHELL_CSS shipped alongside the shell");
  assert.ok(html.includes("تماس"), "page content intact");
});

test("BundleSiteView: react bundles keep their own chrome (no shell injection)", () => {
  const bundle = reactBundle();
  const html = renderToStaticMarkup(
    BundleSiteView({
      bundle,
      requestedPage: "home",
      basePath: "",
      shell: { shell, locale: "fa", currentSlug: "home" },
    })
  );
  assert.ok(!html.includes('data-sf-shell="header"'), "no platform shell on react");
  assert.ok(!html.includes("--sf-muted"), "no SHELL_CSS on react");
  assert.ok(html.includes("react chrome"), "agent chrome untouched");
});

test("SHELL_CSS ships fallback chrome styles using token variables", () => {
  assert.ok(SHELL_CSS.includes(".sf-shell-header"));
  assert.ok(SHELL_CSS.includes("var(--sf-primary"));
  assert.ok(SHELL_CSS.includes("@media(max-width:640px)"));
});
