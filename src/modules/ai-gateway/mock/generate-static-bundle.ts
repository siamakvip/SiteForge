// Deterministic STATIC-bundle generator (mock path + per-page fallback).
//
// ENGINE-PIVOT §4: without a real API the mock must produce the SAME artifact
// shape as a real model — here a complete SiteBundle of real HTML documents.
// Pages are built from the transitional SiteSpec's content (section props)
// using the structural sf-* class contract (bundle/tokens-css.ts), so a mock
// page renders coherently inside agent-written CSS too (per-page fallback).
//
// This is NOT a schema-renderer revival: it exists so the pipeline always has
// a valid, testable baseline without burning tokens — the real agent's free
// creation replaces it whenever the model produces usable pages.

import type { SiteBlueprint } from "@/modules/ai-gateway/blueprint";
import type { SiteSpec, SiteSpecPage, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { mockAppJs, mockDesignCss } from "@/modules/bundle/tokens-css";
import { localeDir } from "@/i18n/locales";
import { WIDGET_REGISTRY } from "@/widgets/registry";

export function escapeHtml(v: unknown): string {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const str = (v: unknown, fb = ""): string => (typeof v === "string" && v.trim() ? v : fb);
const objList = (v: unknown): Record<string, unknown>[] =>
  Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x)) : [];
const strList = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && !!x) : [];

/** sf-media:<id> → /api/media/<id>; anything else (external) → null. */
function mediaUrl(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const m = /^sf-media:([\w-]+)$/.exec(v.trim());
  return m ? `/api/media/${m[1]}` : null;
}

function linkOf(href: string, bp: SiteBlueprint): string | null {
  const raw = href.trim().replace(/^\.?\//, "").replace(/\.html$/, "");
  if (!raw || raw === "home") return "home";
  return bp.pages.some((p) => p.path === raw) ? raw : null;
}

function linkAttr(target: string | null, fb = "#"): string {
  return `href="${target ? `${target}.html` : fb}"`;
}

function mediaTile(item: Record<string, unknown>, tall: boolean): string {
  const url = mediaUrl(item.image);
  const caption = str(item.caption ?? item.title);
  const cls = `sf-media${tall ? " tall" : ""}`;
  if (url) {
    return `<figure class="${cls}" style="display:grid;margin:0"><img src="${escapeHtml(url)}" alt="${escapeHtml(caption || "image")}" style="width:100%;height:100%;object-fit:cover;border-radius:inherit"/>${
      caption ? `<figcaption style="padding:10px 14px;color:var(--sf-muted);font-size:.9rem">${escapeHtml(caption)}</figcaption>` : ""
    }</figure>`;
  }
  return `<div class="${cls}" role="img" aria-label="${escapeHtml(caption || "visual")}">${
    caption ? `<div style="display:flex;align-items:flex-end;padding:14px;color:#fff;font-size:.95rem;text-shadow:0 1px 8px rgba(0,0,0,.4)">${escapeHtml(caption)}</div>` : ""
  }</div>`;
}

function sectionHtml(section: SiteSpecSection, bp: SiteBlueprint): string {
  const p = section.props ?? {};
  const title = str(p.title);
  const subtitle = str(p.subtitle);
  const head = title
    ? `<div class="sf-section-head"><h2>${escapeHtml(title)}</h2>${subtitle ? `<p>${escapeHtml(subtitle)}</p>` : ""}</div>`
    : "";
  const grid = (inner: string) => `<div class="sf-grid">${inner}</div>`;
  const card = (t: string, d: string) =>
    `<div class="sf-card">${t ? `<h3>${escapeHtml(t)}</h3>` : ""}${d ? `<p>${escapeHtml(d)}</p>` : ""}</div>`;

  switch (section.type) {
    case "hero": {
      const actions = [
        str(p.ctaLabel) ? `<a class="sf-btn" ${linkAttr(linkOf(str(p.ctaHref, "#"), bp))}>${escapeHtml(p.ctaLabel)}</a>` : "",
        str(p.secondaryLabel) ? `<a class="sf-btn ghost" ${linkAttr(linkOf(str(p.secondaryHref, "#"), bp))}>${escapeHtml(p.secondaryLabel)}</a>` : "",
      ]
        .filter(Boolean)
        .join("");
      const badges = strList(p.badges).map((b) => `<span class="sf-badge">${escapeHtml(b)}</span>`).join("");
      return `<section class="sf-hero"><div class="sf-container"><h1>${escapeHtml(str(p.title, "Welcome"))}</h1>${
        subtitle ? `<p>${escapeHtml(subtitle)}</p>` : ""
      }${badges ? `<div>${badges}</div>` : ""}${actions ? `<div class="sf-hero-actions">${actions}</div>` : ""}</div></section>`;
    }
    case "features":
    case "services":
      return `<section class="sf-section"><div class="sf-container">${head}${grid(
        objList(p.items).map((it) => card(str(it.title ?? it.name), str(it.description ?? it.text))).join("")
      )}</div></section>`;
    case "about":
    case "text": {
      const paras = strList(p.body).map((b) => `<p>${escapeHtml(b)}</p>`).join("");
      const points = strList(p.points);
      return `<section class="sf-section"><div class="sf-container">${head}${paras}${
        points.length ? `<ul class="sf-list">${points.map((x) => `<li><span>${escapeHtml(x)}</span></li>`).join("")}</ul>` : ""
      }</div></section>`;
    }
    case "gallery":
      return `<section class="sf-section alt"><div class="sf-container">${head}${grid(
        objList(p.items).map((it) => mediaTile(it, false)).join("")
      )}</div></section>`;
    case "testimonials":
      return `<section class="sf-section"><div class="sf-container">${head}${grid(
        objList(p.items)
          .map((it) => {
            const q = str(it.quote ?? it.text);
            const who = [str(it.name), str(it.role)].filter(Boolean).join(" — ");
            return `<div class="sf-card"><blockquote class="sf-quote" style="margin:0">“${escapeHtml(q)}”${
              who ? `<footer>${escapeHtml(who)}</footer>` : ""
            }</blockquote></div>`;
          })
          .join("")
      )}</div></section>`;
    case "pricing":
      return `<section class="sf-section"><div class="sf-container">${head}${grid(
        objList(p.plans ?? p.items)
          .map((it) => {
            const feats = strList(it.features);
            return `<div class="sf-card"><h3>${escapeHtml(str(it.name))}</h3><div class="sf-price-value">${escapeHtml(
              str(it.price, "—")
            )}${str(it.period) ? `<small style="font-size:.85rem;color:var(--sf-muted)"> / ${escapeHtml(it.period)}</small>` : ""}</div>${
              feats.length ? `<ul class="sf-price-list">${feats.map((f) => `<li>${escapeHtml(f)}</li>`).join("")}</ul>` : ""
            }${str(it.ctaLabel ?? it.buttonLabel) ? `<a class="sf-btn" ${linkAttr(linkOf(str(it.ctaHref ?? it.buttonHref, "#"), bp))}>${escapeHtml(it.ctaLabel ?? it.buttonLabel)}</a>` : ""}</div>`;
          })
          .join("")
      )}</div></section>`;
    case "faq":
      return `<section class="sf-section alt"><div class="sf-container">${head}<div class="sf-faq">${objList(p.items)
        .map((it) => `<details><summary>${escapeHtml(str(it.question, "—"))}</summary><p>${escapeHtml(str(it.answer))}</p></details>`)
        .join("")}</div></div></section>`;
    case "stats":
      return `<section class="sf-section"><div class="sf-container"><div class="sf-stats">${objList(p.items)
        .map((it) => `<div class="sf-stat"><b>${escapeHtml(str(it.value, "—"))}</b><span>${escapeHtml(str(it.label))}</span></div>`)
        .join("")}</div></div></section>`;
    case "blog-list":
      return `<section class="sf-section"><div class="sf-container">${head}<ul class="sf-list">${objList(p.posts)
        .map(
          (it) =>
            `<li><time>${escapeHtml(str(it.date))}</time><div><strong>${escapeHtml(str(it.title, "—"))}</strong>${
              str(it.excerpt) ? `<div style="color:var(--sf-muted);font-size:.95rem">${escapeHtml(it.excerpt)}</div>` : ""
            }</div></li>`
        )
        .join("")}</ul></div></section>`;
    case "content-list":
      return `<section class="sf-section"><div class="sf-container">${head}${grid(
        objList(p.items).map((it) => card(str(it.title ?? it.name), str(it.description ?? it.text))).join("")
      )}</div></section>`;
    case "cta":
      return `<section class="sf-section"><div class="sf-container"><div class="sf-cta"><h2>${escapeHtml(
        str(p.title, str(p.ctaLabel))
      )}</h2>${subtitle ? `<p style="color:var(--sf-muted)">${escapeHtml(subtitle)}</p>` : ""}${
        str(p.buttonLabel ?? p.ctaLabel)
          ? `<a class="sf-btn" style="margin-top:18px" ${linkAttr(linkOf(str(p.buttonHref ?? p.ctaHref, "#"), bp))}>${escapeHtml(p.buttonLabel ?? p.ctaLabel)}</a>`
          : ""
      }</div></div></section>`;
    case "contact": {
      const meta = [
        str(p.email) ? `<div>✉ ${escapeHtml(p.email)}</div>` : "",
        str(p.phone) ? `<div>☎ ${escapeHtml(p.phone)}</div>` : "",
        str(p.address) ? `<div>📍 ${escapeHtml(p.address)}</div>` : "",
        str(p.hours) ? `<div>🕘 ${escapeHtml(p.hours)}</div>` : "",
      ]
        .filter(Boolean)
        .join("");
      return `<section class="sf-section" id="contact"><div class="sf-container">${head}<div class="sf-card">${meta}<div class="sf-contact-meta"></div></div></div></section>`;
    }
    default: {
      const items = objList(p.items);
      const body = strList(p.body);
      return `<section class="sf-section"><div class="sf-container">${head}${
        items.length
          ? grid(items.map((it) => card(str(it.title ?? it.name), str(it.description ?? it.text ?? it.caption))).join(""))
          : body.length
            ? body.map((b) => `<p>${escapeHtml(b)}</p>`).join("")
            : ""
      }</div></section>`;
    }
  }
}

function chromeHtml(bp: SiteBlueprint, spec: SiteSpec, active: string): { nav: string; footer: string } {
  const brand = str(spec.brand?.name, "Site");
  const navLinks = bp.pages
    .map((pg) => {
      const label = escapeHtml(pg.navLabel ?? pg.title ?? pg.path);
      const target = pg.path === "home" ? "home.html" : `${pg.path}.html`;
      const current = pg.path === active ? ' aria-current="page"' : "";
      return `<a data-sf-nav href="${target}"${current}>${label}</a>`;
    })
    .join("");
  const tagline = str(spec.brand?.tagline);
  const year = new Date().getFullYear();
  const nav = `<header class="sf-nav"><div class="sf-container"><a class="sf-brand" href="home.html">${escapeHtml(brand)}</a><nav class="sf-nav-links" data-sf-nav-links>${navLinks}</nav><button data-sf-nav-toggle aria-label="menu" style="display:none">☰</button></div></header>`;
  const footer = `<footer class="sf-footer"><div class="sf-container"><div><strong style="color:var(--sf-text)">${escapeHtml(brand)}</strong>${
    tagline ? `<div>${escapeHtml(tagline)}</div>` : ""
  }</div><div>© ${year} ${escapeHtml(brand)}</div></div></footer>`;
  return { nav, footer };
}

function pageDocument(bp: SiteBlueprint, spec: SiteSpec, page: SiteSpecPage, active: string): string {
  const { nav, footer } = chromeHtml(bp, spec, active);
  const sections = page.sections.map((s) => sectionHtml(s, bp)).join("\n");
  // ENGINE-PIVOT P3: the mock places the declared widget slots exactly like a
  // real agent must — EMPTY containers; the platform injects the real widget
  // at serve time (see src/modules/bundle/widgets.ts).
  const widgetSlots = bp.widgets
    .filter((w) => w.pagePath === page.slug)
    .map(
      (w) =>
        `<section class="sf-section"><div class="sf-container"><h2>${escapeHtml(WIDGET_REGISTRY[w.widget]?.label[bp.locale] ?? w.widget)}</h2><div data-sf-widget="${w.widget}" data-sf-widget-id="${w.id}"></div></div></section>`
    )
    .join("\n");
  const lang = bp.locale;
  const dir = localeDir(bp.locale) === "rtl" ? ` dir="rtl"` : "";
  const seoTitle = page.seo?.title ?? (page.slug === "home" ? `${spec.brand?.name ?? page.title}` : `${page.title} | ${spec.brand?.name ?? ""}`);
  return `<!doctype html>
<html lang="${lang}"${dir}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(seoTitle)}</title>
${page.seo?.description ? `<meta name="description" content="${escapeHtml(page.seo.description)}">` : ""}
<link rel="stylesheet" href="assets/styles.css">
</head>
<body class="sf-body">
${nav}
<main>
${sections || `<section class="sf-hero"><div class="sf-container"><h1>${escapeHtml(page.title)}</h1></div></section>`}
${widgetSlots}
</main>
${footer}
<script src="assets/app.js" defer></script>
</body>
</html>`;
}

function placeholderPage(bp: SiteBlueprint, slug: string, brand: string): string {
  const lang = bp.locale;
  const dir = localeDir(bp.locale) === "rtl" ? ` dir="rtl"` : "";
  const title = bp.pages.find((p) => p.path === slug)?.title ?? slug;
  const bodyText = lang === "fa" ? "این صفحه به‌زودی با محتوای اختصاصی تکمیل می‌شود." : "This page will be filled with dedicated content shortly.";
  return `<!doctype html>
<html lang="${lang}"${dir}>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(title)} | ${escapeHtml(brand)}</title><link rel="stylesheet" href="assets/styles.css"></head>
<body class="sf-body">
<section class="sf-hero"><div class="sf-container"><h1>${escapeHtml(title)}</h1><p>${escapeHtml(bodyText)}</p></div></section>
<script src="assets/app.js" defer></script>
</body>
</html>`;
}

export type MockStaticBundle = { css: string; js: string; pageHtml: Record<string, string>; home: string };

/**
 * Full deterministic bundle: design CSS from tokens + one HTML document per
 * blueprint page (content from the spec when available).
 */
export function generateStaticBundleMock(bp: SiteBlueprint, spec: SiteSpec | null): MockStaticBundle {
  const brand = str(spec?.brand?.name, "Site");
  const css = mockDesignCss(bp);
  const js = mockAppJs(bp.tokens.design.motion);
  const pageHtml: Record<string, string> = {};
  for (const pg of bp.pages) {
    if (spec && isVerifyBadCase(bp, spec, pg.path)) {
      pageHtml[pg.path] = badVerifyPage(bp, spec);
      continue;
    }
    const specPage = spec?.pages.find((p) => p.slug === pg.path);
    pageHtml[pg.path] = specPage && spec
      ? pageDocument(bp, spec, specPage, pg.path)
      : placeholderPage(bp, pg.path, brand);
  }
  return { css, js, pageHtml, home: bp.pages[0]?.path ?? "home" };
}

/** Per-page fallback for the real path (uses agent CSS via the sf-* contract). */
export function mockStaticPage(bp: SiteBlueprint, spec: SiteSpec, slug: string): string {
  const brand = str(spec.brand?.name, "Site");
  const pg = bp.pages.find((p) => p.path === slug);
  const specPage = spec.pages.find((p) => p.slug === slug);
  if (isVerifyBadCase(bp, spec, slug)) return badVerifyPage(bp, spec);
  if (pg && specPage) return pageDocument(bp, spec, specPage, slug);
  return placeholderPage(bp, slug, brand);
}

// ---------- VERIFY-gate e2e seam (ENGINE-PIVOT P4) ----------
//
// A site whose brand name / brief contains the token "verify-bad" gets ONE
// deliberately broken page (the home document) so the e2e suite can prove the
// gate works: horizontal overflow + console.error + a foreign-origin fetch +
// an image without alt (axe). The mock is deterministic, so the repair rounds
// regenerate the SAME broken page — exactly the transparent FAILED path a
// permanently-bad agent output produces.

function isVerifyBadCase(bp: SiteBlueprint, spec: SiteSpec, slug: string): boolean {
  const haystack = `${bp.brief} ${spec.brand?.name ?? ""}`.toLowerCase();
  if (!haystack.includes("verify-bad")) return false;
  return slug === (bp.pages[0]?.path ?? "home");
}

function badVerifyPage(bp: SiteBlueprint, spec: SiteSpec): string {
  const lang = bp.locale;
  const dir = localeDir(bp.locale) === "rtl" ? ` dir="rtl"` : "";
  const brand = str(spec.brand?.name, "Site");
  return `<!doctype html>
<html lang="${lang}"${dir}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(brand)} — verify-bad fixture</title>
<link rel="stylesheet" href="assets/styles.css">
</head>
<body class="sf-body">
<section class="sf-hero"><div class="sf-container">
<h1>${escapeHtml(brand)}</h1>
<p>Deliberate VERIFY-gate fixture: overflow + console error + foreign request + missing alt.</p>
<div style="width:5000px;height:12px"></div>
<img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="80" height="80" style="display:block">
</div></section>
<script>console.error("sf-verify-bad: intentional console error");</script>
<script>fetch("https://external.invalid/sf-beacon").catch(function () {});</script>
</body>
</html>`;
}
