// Static-bundle sanitizer (ENGINE-PIVOT §5, step 1 — the static check).
//
// The build agent's HTML/CSS/JS is REAL code with creative freedom: inline
// event handlers, inline <script> blocks and arbitrary CSS stay ALLOWED.
// What is stripped is everything that reaches beyond the site itself:
//   - <script src="https://...">  — no third-party scripts (CSP-grade rule)
//   - <link href="https://...">   — no external stylesheets/fonts (tokens
//     come from the site's own assets/styles.css)
//   - <img src="https://..."> / <source srcset> — no external images
//     (only platform media /api/media/<id>, relative and data: URIs)
//   - <iframe> with a non-local src — embedding other origins is a hosting
//     abuse vector on the public surface
//   - <base href>, <meta http-equiv="refresh"> — navigation hijacking
//   - <object>/<embed>/<applet> — legacy plugin surfaces
//   - CSS: @import of external sheets, url(...) to external hosts
// Outbound fetch()/XHR to foreign domains is verified at RUNTIME by the
// VERIFY gate (P4, headless render) — a static check cannot see it.
//
// Everything here is regex-based on purpose: the documents were produced by
// our own pipeline prompt (well-formed), and the sanitizer must run inside
// the build job with zero native dependencies.

const LOCAL_SRC = /^(?!https?:|\/\/)([./#]|data:image\/)/i;

function stripMatching(html: string, tagRe: RegExp): string {
  // Repeatedly remove tag blocks (non-greedy, case-insensitive) until stable.
  let out = html;
  for (;;) {
    const next = out.replace(tagRe, "");
    if (next === out) return out;
    out = next;
  }
}

/** <script src="external"> → gone; <script src="relative|assets/..."> → src dropped (inlined later), tag kept. */
function sanitizeScriptTags(html: string): string {
  let out = stripMatching(html, /<script\b[^>]*\bsrc\s*=\s*["'](?:https?:)?\/\/[^"']*["'][^>]*>[\s\S]*?<\/script\s*>/gi);
  out = stripMatching(out, /<script\b[^>]*\bsrc\s*=\s*["']https?:\/\/[^"']*["'][^>]*>[\s\S]*?<\/script\s*>/gi);
  // A relative src cannot resolve on the platform surface — the serving layer
  // inlines bundle assets; foreign file refs are dropped with the tag.
  out = stripMatching(
    out,
    /<script\b[^>]*\bsrc\s*=\s*["'](?!assets\/|\.\/assets\/)[^"']*["'][^>]*>[\s\S]*?<\/script\s*>/gi
  );
  return out;
}

function sanitizeLinkTags(html: string): string {
  // External stylesheets/icons are removed entirely; relative ones stay.
  return stripMatching(html, /<link\b[^>]*\bhref\s*=\s*["'](?:https?:)?\/\/[^"']*["'][^>]*\/?>/gi);
}

function sanitizeIframes(html: string): string {
  // Keep local iframes (none expected), drop everything pointing elsewhere.
  return stripMatching(html, /<iframe\b[^>]*\bsrc\s*=\s*["'](?![./]|data:)[^"']*["'][^>]*>[\s\S]*?<\/iframe\s*>/gi);
}

function sanitizeImages(html: string): string {
  let out = stripMatching(html, /<img\b[^>]*\bsrc\s*=\s*["'](?:https?:)?\/\/[^"']*["'][^>]*\/?>/gi);
  // srcset on surviving tags: drop the attribute if it references remote hosts.
  out = out.replace(/\ssrcset\s*=\s*["'][^"']*\/\/[^"']*["']/gi, "");
  return out;
}

function sanitizeEmbedded(html: string): string {
  let out = stripMatching(html, /<object\b[^>]*>[\s\S]*?<\/object\s*>/gi);
  out = stripMatching(out, /<embed\b[^>]*\/?>/gi);
  out = stripMatching(out, /<applet\b[^>]*>[\s\S]*?<\/applet\s*>/gi);
  return out;
}

function sanitizeHeadHazards(html: string): string {
  let out = stripMatching(html, /<base\b[^>]*>/gi);
  out = stripMatching(out, /<meta\b[^>]*http-equiv\s*=\s*["']refresh["'][^>]*>/gi);
  return out;
}

export function sanitizeStaticHtml(html: string): string {
  if (typeof html !== "string" || !html.trim()) return "";
  let out = html;
  out = sanitizeScriptTags(out);
  out = sanitizeLinkTags(out);
  out = sanitizeIframes(out);
  out = sanitizeImages(out);
  out = sanitizeEmbedded(out);
  out = sanitizeHeadHazards(out);
  // javascript: / vbscript: hrefs never navigate — replace with a dead anchor.
  out = out.replace(/\s(?:href|xlink:href)\s*=\s*["']\s*(?:javascript|vbscript|data:text\/html)[^"']*["']/gi, ' href="#"');
  return out;
}

/** url(...) / @import to external hosts are stripped from agent CSS. */
export function sanitizeStaticCss(css: string): string {
  if (typeof css !== "string" || !css.trim()) return "";
  let out = css;
  // @import url(https://...) / @import "https://..." — remove the statement.
  out = stripMatching(out, /@import\s+(?:url\s*\(\s*)?["']?(?:https?:)?\/\/[^;)"']*["']?\s*\)?\s*;/gi);
  // url(https://host/...) → url() (declaration becomes inert, not broken).
  out = out.replace(/url\(\s*["']?(?!data:|#)(?:https?:)?\/\/[^)"']*["']?\s*\)/gi, "url()");
  return out;
}
