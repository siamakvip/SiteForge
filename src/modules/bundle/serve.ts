// Bundle serving layer (ENGINE-PIVOT P2) — renders a SiteBundle page inside
// the platform shell for BOTH surfaces (preview and public).
//
// Why extract instead of serving raw documents? The platform chrome must keep
// working on every surface: analytics beacon (TrackView), abuse-report form
// (public) and the revision chat (preview). So a page document is split into
// styles / body / scripts:
//   - styles  → <style> blocks (link refs to bundle assets are inlined)
//   - body    → the <body> inner HTML (dangerouslySetInnerHTML)
//   - scripts → re-emitted as real <script> tags AFTER the body so the
//               browser executes them; bundle asset refs are inlined
// Internal links (contract: href="slug" / "slug.html") are rewritten to the
// surface's route prefix (basePath), e.g. /s/{publicSlug}/about or /about.

import type { SiteBundle } from "./contract";
import { bundleFileOf, bundleHomeSlug, bundlePageOf } from "./contract";
import { injectWidgets, type WidgetInjectionCtx } from "./widgets";

export type ExtractedDocument = {
  styles: string[];
  scripts: string[];
  body: string;
  /** Document direction/language from the agent's <html> tag — the platform
   *  shell owns <html>, so the serving layer re-applies them on a wrapper. */
  dir?: string;
  lang?: string;
};

function inlineAsset(bundle: SiteBundle, ref: string): string | null {
  const clean = ref.trim().replace(/^\.?\//, "");
  const f = bundleFileOf(bundle, clean);
  return f ? f.content : null;
}

/**
 * Split a (sanitized at build time) page document into serving parts. Tolerant
 * by design: any structure the extractor does not recognize degrades to
 * "whole string is the body".
 */
export function extractDocument(doc: string, bundle: SiteBundle): ExtractedDocument {
  const styles: string[] = [];
  const scripts: string[] = [];
  let work = doc;

  // Direction/language of the site document (RTL contract for fa sites).
  const htmlTag = /<html\b([^>]*)>/i.exec(work)?.[1] ?? "";
  const dir = /\bdir\s*=\s*["'](\w+)["']/i.exec(htmlTag)?.[1];
  const lang = /\blang\s*=\s*["']([\w-]+)["']/i.exec(htmlTag)?.[1];

  // <link rel=stylesheet href=...> → inline the bundle asset it references.
  work = work.replace(/<link\b[^>]*>/gi, (tag) => {
    const href = /href\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1];
    const rel = /rel\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1] ?? "";
    if (href && /stylesheet/i.test(rel)) {
      const css = inlineAsset(bundle, href);
      if (css) {
        styles.push(css);
        return "";
      }
    }
    return "";
  });

  // <style> blocks (head or body) → collected.
  work = work.replace(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi, (_m, css: string) => {
    if (css.trim()) styles.push(css);
    return "";
  });

  // <script> — inline content collected; asset srcs inlined; the rest dropped.
  work = work.replace(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi, (_m, attrs: string, body: string) => {
    const src = /\bsrc\s*=\s*["']([^"']+)["']/i.exec(attrs)?.[1];
    if (src) {
      const js = inlineAsset(bundle, src);
      if (js) scripts.push(js);
    } else if (body.trim()) {
      scripts.push(body);
    }
    return "";
  });

  // Body extraction (fallback: the remaining string is treated as body).
  const bodyMatch = /<body\b[^>]*>([\s\S]*?)<\/body\s*>/i.exec(work);
  let body = bodyMatch ? bodyMatch[1] : work;
  // Head leftovers that survived without a <body> wrapper must not leak.
  if (!bodyMatch) body = body.replace(/<head\b[^>]*>[\s\S]*?<\/head\s*>/i, "").replace(/<!doctype[^>]*>/gi, "");
  body = body
    .replace(/<\/?html\b[^>]*>/gi, "")
    .replace(/<head\b[^>]*>[\s\S]*?<\/head\s*>/gi, "")
    .replace(/<!doctype[^>]*>/gi, "");

  return { styles, scripts, body: body.trim(), dir, lang };
}

/**
 * Rewrite contract-internal links (href="about" | "./about" | "/about" |
 * "about.html") to the surface route prefix. Unknown/external links stay.
 * Home always resolves to the surface root.
 */
export function rewriteInternalLinks(body: string, slugs: string[], basePath: string): string {
  const slugSet = new Set(slugs);
  const prefix = (basePath ?? "").replace(/\/+$/, "");
  return body.replace(/(\shref\s*=\s*["'])([^"']*)(["'])/gi, (m, open: string, href: string, close: string) => {
    if (/^(https?:)?\/\//i.test(href) || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:") || /^data:/i.test(href)) return m;
    const slug = href.trim().replace(/^\.?\//, "").replace(/\.html$/i, "").replace(/\/+$/, "");
    if (!slugSet.has(slug)) return m;
    if (slug === "home") return `${open}${prefix || "/"}${close}`;
    return `${open}${prefix}/${slug}${close}`;
  });
}

/** Full serve-time transform for one bundle page. When `widgets` is given,
 *  the agent's placeholder containers are replaced with the real platform
 *  widgets BEFORE extraction — so widget styles join the page styles and
 *  widget scripts are re-emitted as executable scripts like bundle scripts. */
export function prepareBundlePage(
  bundle: SiteBundle,
  requestedSlug: string,
  widgets?: Omit<WidgetInjectionCtx, "pageSlug"> & { pageSlug?: string }
): { extracted: ExtractedDocument; slug: string } | null {
  const home = bundleHomeSlug(bundle);
  const slug =
    bundle.pages.includes(requestedSlug) && bundlePageOf(bundle, requestedSlug)
      ? requestedSlug
      : home;
  const file = bundlePageOf(bundle, slug);
  if (!file) return null;
  let doc = file.content;
  if (widgets && widgets.refs.length > 0) {
    doc = injectWidgets(doc, {
      refs: widgets.refs.filter((r) => r.pagePath === slug),
      locale: widgets.locale,
      pageSlug: widgets.pageSlug ?? slug,
      publicSlug: widgets.publicSlug,
      preview: widgets.preview,
    }).doc;
  }
  const extracted = extractDocument(doc, bundle);
  return { extracted, slug };
}
