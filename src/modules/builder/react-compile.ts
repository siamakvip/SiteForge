// React-engine build toolchain (ENGINE-PIVOT P5).
//
// The agent writes ONE self-contained TSX module per page (default-exported
// component, optional `export const css`). The platform:
//   1. SERVER-RENDERS the module (esbuild → CJS → require → renderToStaticMarkup
//      inside the compiled entry) so the page HTML is complete without
//      JavaScript (SEO + a11y + VERIFY gate).
//   2. BUNDLES the module for the browser (esbuild → IIFE, react bundled,
//      minified) and emits assets/<slug>.js — a generated bootstrap hydrates
//      the SSR output into <div id="sf-root">.
//   3. Wraps both in the SAME document shell contract as the static engine
//      (<html dir lang> + <link assets/styles.css>), so bundle/serve.tsx
//      extracts styles/scripts, rewrites links and injects widgets unchanged.
//
// The work directory lives INSIDE the app tree (storage/react-build/<jobId>)
// on purpose: the SSR bundle marks react/react-dom external and resolves them
// by walking up to the app's own node_modules — one single react instance.

import { build } from "esbuild";
import { mkdirSync, writeFileSync, readFileSync, rmSync } from "fs";
import { join, resolve } from "path";
import { log } from "@/lib/logger";

export type ReactPageSource = {
  slug: string;
  title: string;
  description?: string;
  tsx: string;
};

export type CompiledReactPage = {
  slug: string;
  /** Full document (shell + SSR body + hydration script tag). */
  html: string;
  /** Browser bundle content (assets/<slug>.js). */
  js: string;
  /** Page-level CSS exported by the module ("" when none). */
  css: string;
};

export type ReactCompileResult = {
  pages: CompiledReactPage[];
  /** Per-slug compile errors (the runner feeds them back to the agent). */
  errors: Record<string, string[]>;
};

const WORK_ROOT = "storage/react-build";

function escapeHtml(v: unknown): string {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeSlugFile(slug: string): string {
  return slug.replace(/[^\w-]/g, "_");
}

// createElement — NOT a direct Page() call: hooks require a React render
// context, which only exists when the component is rendered as an element.
function clientBootstrap(slugFile: string): string {
  return `import { createElement } from "react";
import { createRoot } from "react-dom/client";
import * as PageModule from "./pages/${slugFile}.tsx";
const el = document.getElementById("sf-root");
if (el && PageModule.default) createRoot(el).render(createElement(PageModule.default));
`;
}

function ssrEntry(slugFile: string): string {
  return `import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as PageModule from "./pages/${slugFile}.tsx";
export function render(): string {
  return renderToStaticMarkup(React.createElement(PageModule.default));
}
export const pageCss: string = typeof PageModule.css === "string" ? PageModule.css : "";
`;
}

function formatBuildFailure(e: unknown): string[] {
  const errs = (e as { errors?: { text?: string; location?: { file?: string } }[] })?.errors;
  if (Array.isArray(errs) && errs.length) {
    return errs.slice(0, 6).map((f) => `${f.location?.file?.split("/").pop() ?? "page"}: ${f.text}`);
  }
  return [e instanceof Error ? e.message : String(e)];
}

/**
 * Compile + prerender a react-engine site. Per-page isolation: one page
 * failing to compile never blocks the others — the runner regenerates or
 * falls back for exactly the failing slugs.
 */
export async function compileReactSite(opts: {
  jobId: string;
  pages: ReactPageSource[];
  sharedCss?: string;
  dir: string;
  lang: string;
}): Promise<ReactCompileResult> {
  const work = resolve(process.cwd(), WORK_ROOT, opts.jobId);
  const pagesDir = join(work, "pages");
  const ssrDir = join(work, "ssr");
  const clientDir = join(work, "client");
  mkdirSync(pagesDir, { recursive: true });
  mkdirSync(ssrDir, { recursive: true });
  mkdirSync(clientDir, { recursive: true });

  const errors: Record<string, string[]> = {};
  const compiled: CompiledReactPage[] = [];

  log.info("react-compile", "compile start", {
    pages: opts.pages.map((p) => p.slug),
    hasBuildFn: typeof build,
  });

  try {
    for (const page of opts.pages) {
      const slugFile = safeSlugFile(page.slug);
      writeFileSync(join(pagesDir, `${slugFile}.tsx`), page.tsx, "utf8");
      writeFileSync(join(work, `ssr-${slugFile}.tsx`), ssrEntry(slugFile), "utf8");
      writeFileSync(join(work, `client-${slugFile}.tsx`), clientBootstrap(slugFile), "utf8");

      try {
        // ---- SSR: CJS with react/react-dom external → the app's own instance.
        const ssrOut = join(ssrDir, `${slugFile}.js`);
        await build({
          entryPoints: [join(work, `ssr-${slugFile}.tsx`)],
          outfile: ssrOut,
          bundle: true,
          platform: "node",
          format: "cjs",
          jsx: "automatic",
          logLevel: "silent",
          external: ["react", "react-dom"],
        });
        // Real CommonJS require (eval — the webpack-bundled server shims
        // `import { createRequire } from "module"`, which breaks .resolve).
        // eslint-disable-next-line no-eval
        const nodeRequire = eval("require") as NodeRequire;
        const mod = nodeRequire(ssrOut) as { render: () => string; pageCss?: string };
        const ssrHtml = mod.render();
        const pageCss = typeof mod.pageCss === "string" ? mod.pageCss : "";

        // ---- Client: IIFE with react bundled (hydration after SSR).
        const clientOut = join(clientDir, `${slugFile}.js`);
        await build({
          entryPoints: [join(work, `client-${slugFile}.tsx`)],
          outfile: clientOut,
          bundle: true,
          platform: "browser",
          format: "iife",
          jsx: "automatic",
          minify: true,
          logLevel: "silent",
          define: { "process.env.NODE_ENV": '"production"' },
        });
        const js = readFileSync(clientOut, "utf8");

        const html = `<!doctype html>
<html dir="${escapeHtml(opts.dir)}" lang="${escapeHtml(opts.lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(page.title)}</title>
${page.description ? `<meta name="description" content="${escapeHtml(page.description)}">` : ""}
<link rel="stylesheet" href="assets/styles.css">
</head>
<body class="sf-body sf-react">
<div id="sf-root">${ssrHtml}</div>
<script src="assets/${page.slug}.js" defer></script>
</body>
</html>`;

        compiled.push({ slug: page.slug, html, js, css: pageCss });
      } catch (e) {
        errors[page.slug] = formatBuildFailure(e);
        log.warn("react-compile", "page compile failed", { slug: page.slug, error: errors[page.slug] });
      }
    }
  } finally {
    rmSync(work, { recursive: true, force: true });
  }

  return { pages: compiled, errors };
}
