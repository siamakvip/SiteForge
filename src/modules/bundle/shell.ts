// Shared Shell renderer (roadmap V1).
//
// The site-wide header (brand/logo/nav/CTA) and footer (columns/copyright)
// are PURE DATA on the blueprint (BlueprintShell — see ai-gateway/blueprint.ts).
// The platform renders that definition ONCE per request and injects it around
// every page document at serve time, so:
//   - every page carries the identical chrome (no per-page agent drift),
//   - the dashboard can edit the shell ZERO-TOKEN (pure blueprint data edit →
//     commitSpec MANUAL version → live on the next request),
//   - the build agent keeps full creative freedom INSIDE the page (free
//     layout, sections, styles) while the chrome contract stays platform-
//     controlled — the same definition/instance separation as the widgets.
//
// The renderer is self-contained: labels are HTML-escaped at render time (the
// sanitizer already strips <>, this is defense in depth) and SHELL_CSS ships
// with the injected chrome so the header/footer render coherently even when
// an agent stylesheet under-styles the sf-nav/sf-footer contract classes.

import type { BlueprintShell } from "@/modules/ai-gateway/blueprint";
import type { SiteLocale } from "@/i18n/locales";

export function escapeShellHtml(v: string): string {
  return v
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export type ShellRenderCtx = {
  locale: SiteLocale;
  /** Page currently rendered — the matching nav entry gets aria-current. */
  currentSlug: string;
};

/** The header <header class="sf-nav"> … </header> markup for one request. */
export function shellHeaderHtml(shell: BlueprintShell, ctx: ShellRenderCtx): string {
  const esc = escapeShellHtml;
  const brand = shell.brandText
    ? `<a class="sf-brand" href="home">${shell.logoUrl ? `<img class="sf-shell-logo" src="${esc(shell.logoUrl)}" alt="${esc(shell.brandText)}">` : ""}<span>${esc(shell.brandText)}</span></a>`
    : "";
  const links = shell.nav
    .map((n) => {
      const current = n.pagePath === ctx.currentSlug ? ' aria-current="page"' : "";
      return `<a href="${esc(n.pagePath)}"${current}>${esc(n.label)}</a>`;
    })
    .join("");
  const nav = links
    ? `<nav class="sf-nav-links" aria-label="Site navigation">${links}</nav>`
    : "";
  const cta =
    shell.ctaLabel && shell.ctaPagePath
      ? `<a class="sf-btn sf-shell-cta" href="${esc(shell.ctaPagePath)}">${esc(shell.ctaLabel)}</a>`
      : "";
  return `<header class="sf-nav sf-shell-header" data-sf-shell="header"><div class="sf-container sf-shell-row">${brand}${nav}${cta}</div></header>`;
}

/** The footer <footer class="sf-footer"> … </footer> markup for one request. */
export function shellFooterHtml(shell: BlueprintShell): string {
  const esc = escapeShellHtml;
  const cols = shell.footer.columns
    .filter((c) => c.title)
    .map((c) => {
      const links = c.links
        .filter((l) => l.label && l.href)
        .map((l) => `<a href="${esc(l.href)}"${/^https?:\/\//i.test(l.href) ? ' target="_blank" rel="noopener noreferrer"' : ""}>${esc(l.label)}</a>`)
        .join("");
      return `<div class="sf-shell-col"><h3>${esc(c.title)}</h3>${links ? `<div class="sf-shell-col-links">${links}</div>` : ""}</div>`;
    })
    .join("");
  const grid = cols ? `<div class="sf-shell-footer-grid">${cols}</div>` : "";
  const copyright = shell.footer.copyright
    ? `<div class="sf-container sf-shell-copyright">${esc(shell.footer.copyright)}</div>`
    : "";
  if (!grid && !copyright) return "";
  return `<footer class="sf-footer sf-shell-footer" data-sf-shell="footer"><div class="sf-container">${grid}</div>${copyright}</footer>`;
}

/**
 * Belt-and-braces chrome CSS, prepended when the shell is injected. Uses the
 * token variables WITH safe fallbacks, so it composes with (never overrides)
 * the agent stylesheet contract (.sf-nav/.sf-footer stay the agent's
 * creative surface; sf-shell-* only fixes structure and defaults).
 */
export const SHELL_CSS = [
  ".sf-shell-header{border-bottom:1px solid color-mix(in srgb,var(--sf-muted,#94a3b8) 25%,transparent);background:var(--sf-bg,transparent)}",
  ".sf-shell-row{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding-block:14px}",
  ".sf-shell-header .sf-shell-logo{height:34px;width:auto;object-fit:contain;display:inline-block;vertical-align:middle;margin-inline-end:10px}",
  ".sf-shell-header .sf-nav-links{display:flex;gap:18px;flex-wrap:wrap;margin-inline-start:auto}",
  ".sf-shell-header .sf-nav-links a{color:var(--sf-muted,#94a3b8);text-decoration:none;font-size:.95rem}",
  ".sf-shell-header .sf-nav-links a:hover,.sf-shell-header .sf-nav-links a[aria-current=\"page\"]{color:var(--sf-primary,#6366f1)}",
  ".sf-shell-cta{flex-shrink:0}",
  ".sf-shell-footer{border-top:1px solid color-mix(in srgb,var(--sf-muted,#94a3b8) 25%,transparent);padding:36px 0;color:var(--sf-muted,#94a3b8);font-size:.9rem}",
  ".sf-shell-footer-grid{display:flex;justify-content:space-between;gap:28px;flex-wrap:wrap}",
  ".sf-shell-footer-grid h3{font-size:.95rem;margin:0 0 10px;color:var(--sf-text,#e2e8f0)}",
  ".sf-shell-col{display:grid;gap:8px;align-content:start}",
  ".sf-shell-col-links{display:grid;gap:6px}",
  ".sf-shell-col-links a{color:var(--sf-muted,#94a3b8);text-decoration:none;font-size:.9rem}",
  ".sf-shell-col-links a:hover{color:var(--sf-primary,#6366f1)}",
  ".sf-shell-copyright{border-top:1px solid color-mix(in srgb,var(--sf-muted,#94a3b8) 20%,transparent);margin-top:20px;padding-top:16px;font-size:.85rem}",
  "@media(max-width:640px){.sf-shell-header .sf-nav-links{margin-inline-start:0}.sf-shell-footer-grid{flex-direction:column}}",
].join("\n");

/**
 * Strip site-chrome the AGENT wrote despite the prompt (static-engine pages).
 * Conservative by design: only a <header> that opens the <body> (or the
 * extracted body string) and a <footer> that closes it are removed — and
 * only when they look like chrome (sf-nav/sf-footer classes or a <nav>).
 * Everything else survives untouched; a no-op is a perfectly fine outcome.
 */
export function stripAgentShellChrome(body: string): string {
  let out = body;
  const headerRe = /^[ \t\r\n]*(<header\b[^>]*>[\s\S]*?<\/header\s*>)[ \t\r\n]*/i;
  const m = headerRe.exec(out);
  if (m && /class\s*=\s*["'][^"']*(sf-nav|sf-brand|sf-nav-links)|<nav[\s>]/i.test(m[1])) {
    out = out.slice(m[0].length);
  }
  // Footer: find the LAST <footer> and strip it only when (a) nothing but
  // whitespace follows it (scripts were already extracted at serve time) and
  // (b) it looks like chrome. matchAll keeps the scan non-greedy per element
  // so an in-page footer (e.g. inside a blockquote) is never swallowed.
  const footerRe = /<footer\b[^>]*>[\s\S]*?<\/footer\s*>/gi;
  let last: { index: number; end: number; tag: string } | null = null;
  for (const f of out.matchAll(footerRe)) {
    last = { index: f.index ?? 0, end: (f.index ?? 0) + f[0].length, tag: f[0] };
  }
  if (last && /^[\s\r\n]*$/.test(out.slice(last.end)) && /class\s*=\s*["'][^"']*(sf-footer|sf-shell-footer)|<nav[\s>]/i.test(last.tag)) {
    out = out.slice(0, last.index);
  }
  return out;
}
