// Static-engine token CSS — the shared design-variable contract.
//
// Both the REAL build agent and the deterministic mock subscribe to the same
// contract, which makes per-page fallbacks and the reusable component
// vocabulary consistent:
//   1. EVERY stylesheet (agent-written or mock) MUST define the :root
//      variables below (the prompt embeds them verbatim).
//   2. A small set of structural classes (sf-*) is part of the contract so a
//      deterministic fallback page renders coherently inside agent CSS.

import type { SiteBlueprint } from "@/modules/ai-gateway/blueprint";
import type { SiteSpec } from "@/modules/ai-gateway/spec";
import { localeMeta } from "@/i18n/locales";

export function radiusVarOf(bp: SiteBlueprint): string {
  switch (bp.tokens.design.radius) {
    case "sharp":
      return "4px";
    case "rounded":
      return "24px";
    default:
      return "14px";
  }
}

export function padVarOf(bp: SiteBlueprint): { y: string; yLg: string } {
  switch (bp.tokens.design.density) {
    case "compact":
      return { y: "44px", yLg: "60px" };
    case "airy":
      return { y: "96px", yLg: "128px" };
    default:
      return { y: "64px", yLg: "88px" };
  }
}

/** The exact :root variable block required from every static stylesheet. */
export function cssVariableBlock(bp: SiteBlueprint): string {
  const c = bp.tokens.palette;
  const pad = padVarOf(bp);
  // Locale-specific font comes from the locale registry (fa → Vazirmatn now;
  // any future RTL locale like ar gets its own stack without touching this
  // file). Empty siteFont (latin locales) falls through to the design tokens.
  const localeFont = localeMeta(bp.locale)?.siteFont;
  const fontBody =
    localeFont ||
    (bp.tokens.font === "classic"
      ? `"Georgia", "Lora", "Times New Roman", serif`
      : `"Inter", ui-sans-serif, system-ui, sans-serif`);
  const fontHeading =
    localeFont ||
    (bp.tokens.font === "classic"
      ? `"Lora", "Georgia", serif`
      : bp.tokens.font === "elegant"
        ? `"Playfair Display", "Georgia", serif`
        : `"Inter", ui-sans-serif, system-ui, sans-serif`);
  return [
    `:root{`,
    `--sf-primary:${c.primary};`,
    `--sf-secondary:${c.secondary};`,
    `--sf-bg:${c.bg};`,
    `--sf-surface:${c.surface};`,
    `--sf-text:${c.text};`,
    `--sf-muted:${c.muted};`,
    `--sf-radius:${radiusVarOf(bp)};`,
    `--sf-pad-y:${pad.y};`,
    `--sf-pad-y-lg:${pad.yLg};`,
    `--sf-align:${bp.tokens.design.align};`,
    `--sf-motion:${bp.tokens.design.motion};`,
    `--sf-btn:${bp.tokens.design.buttonStyle};`,
    `--sf-font-body:${fontBody};`,
    `--sf-font-heading:${fontHeading};`,
    `--sf-btn-text:#ffffff;`,
    `}`,
  ].join("");
}

/**
 * The structural-class contract. The REAL agent is told these MUST exist in
 * styles.css; the deterministic fallback/mock pages use exactly them.
 */
export const STATIC_REQUIRED_CLASSES = [
  "sf-container",
  "sf-nav",
  "sf-brand",
  "sf-nav-links",
  "sf-hero",
  "sf-section",
  "sf-section-head",
  "sf-grid",
  "sf-card",
  "sf-btn",
  "sf-footer",
] as const;

/**
 * Deterministic design CSS (mock design phase). Uses the same variables it
 * declares, honors the design knobs (radius/density/motion/align/button)
 * and covers every structural class of the contract.
 *
 * Visual-quality layer: the fallback is held to the same DESIGN FLOOR as the
 * agent output — quiet surfaces (no color washes), restrained weights,
 * visible focus, reduced-motion safety, RTL typography guard, JS-off-safe
 * reveal. The deterministic path must never look less professional than the
 * promise.
 */
export function mockDesignCss(bp: SiteBlueprint): string {
  const dark = bp.tokens.theme !== "light";
  const motion = bp.tokens.design.motion;
  const btn = bp.tokens.design.buttonStyle;
  const align = bp.tokens.design.align;
  const rtl = localeMeta(bp.locale)?.dir === "rtl";
  const btnCss =
    btn === "outline"
      ? `.sf-btn{background:transparent;color:var(--sf-text);border:2px solid var(--sf-primary);box-shadow:none}
.sf-btn:hover{background:var(--sf-primary);color:var(--sf-btn-text)}`
      : btn === "solid"
        ? `.sf-btn{background:var(--sf-primary);color:var(--sf-btn-text);box-shadow:0 4px 16px rgba(0,0,0,.18)}
.sf-btn:hover{filter:brightness(1.08)}`
        : `.sf-btn{background:linear-gradient(90deg,var(--sf-primary),var(--sf-secondary));color:#fff;box-shadow:0 4px 16px rgba(0,0,0,.18)}
.sf-btn:hover{filter:brightness(1.06)}`;
  const motionCss =
    motion === "none"
      ? ``
      : motion === "expressive"
        ? `.sf-card,.sf-media{transition:transform .3s ease,box-shadow .3s ease}
.sf-card:hover,.sf-media:hover{transform:translateY(-4px);box-shadow:0 12px 32px rgba(0,0,0,.22)}`
        : `.sf-card,.sf-media{transition:transform .25s ease,box-shadow .25s ease}
.sf-card:hover,.sf-media:hover{transform:translateY(-2px);box-shadow:0 8px 24px rgba(0,0,0,.16)}`;
  // Scroll reveal (mockAppJs adds .sf-reveal ONLY via JS, so content stays
  // visible with scripting off; .sf-in completes the transition).
  const revealCss =
    motion === "none"
      ? ``
      : `.sf-reveal{opacity:0;transform:translateY(12px);transition:opacity .45s ease,transform .45s ease}
.sf-reveal.sf-in{opacity:1;transform:none}`;
  return `${cssVariableBlock(bp)}
*{box-sizing:border-box}
html{scroll-behavior:${motion === "none" ? "auto" : "smooth"}}
html,body{overflow-x:clip}
body.sf-body{margin:0;background:var(--sf-bg);color:var(--sf-text);font-family:var(--sf-font-body);font-size:16px;line-height:${rtl ? "1.8" : "1.6"};-webkit-font-smoothing:antialiased}
h1,h2,h3,h4{font-family:var(--sf-font-heading);line-height:${rtl ? "1.45" : "1.25"};margin:0 0 .5em}
${rtl ? `[dir="rtl"] body.sf-body{letter-spacing:0}
[dir="rtl"] .sf-quote{font-style:normal}` : ""}
:focus-visible{outline:2px solid var(--sf-primary);outline-offset:2px}
img{max-width:100%;display:block}
a{color:var(--sf-primary)}
.sf-container{max-width:1120px;margin:0 auto;padding:0 20px}
.sf-nav{border-bottom:1px solid color-mix(in srgb,var(--sf-muted) 25%,transparent);background:var(--sf-bg)}
.sf-nav .sf-container{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding-block:14px}
.sf-brand{font-family:var(--sf-font-heading);font-weight:700;font-size:1.15rem;color:var(--sf-text);text-decoration:none}
.sf-nav-links{display:flex;gap:18px;flex-wrap:wrap}
.sf-nav-links a{color:var(--sf-muted);text-decoration:none;font-size:.95rem}
.sf-nav-links a:hover,.sf-nav-links a[aria-current="page"]{color:var(--sf-primary)}
.sf-hero{padding:var(--sf-pad-y-lg) 0;text-align:${align}}
.sf-hero h1{font-size:clamp(2rem,5vw,3.2rem);font-weight:${bp.tokens.font === "elegant" ? 600 : 700};line-height:1.15}
.sf-hero p{color:var(--sf-muted);font-size:1.1rem;max-width:60ch;margin-inline:${align === "center" ? "auto" : "0"}}
.sf-hero-actions{display:flex;gap:12px;justify-content:${align === "center" ? "center" : "flex-start"};flex-wrap:wrap;margin-top:24px}
.sf-badge{display:inline-block;padding:.3em .8em;border-radius:var(--sf-radius);border:1px solid color-mix(in srgb,var(--sf-muted) 35%,transparent);color:var(--sf-muted);font-size:.85rem;margin:4px 4px 0 0}
.sf-section{padding:var(--sf-pad-y) 0}
.sf-section.alt{background:var(--sf-surface)}
.sf-section-head{text-align:${align};max-width:720px;margin-inline:${align === "center" ? "auto" : "0"};margin-bottom:36px}
.sf-section-head h2{font-size:clamp(1.5rem,3vw,2.1rem);font-weight:${bp.tokens.font === "elegant" ? 600 : 700}}
.sf-section-head p{color:var(--sf-muted);margin:0}
.sf-grid{display:grid;gap:20px;grid-template-columns:repeat(auto-fit,minmax(250px,1fr))}
.sf-card{background:var(--sf-surface);border:1px solid color-mix(in srgb,var(--sf-muted) 20%,transparent);border-radius:var(--sf-radius);padding:24px}
.sf-card h3{font-size:1.1rem}
.sf-card p,.sf-card li{color:var(--sf-muted);font-size:.95rem}
.sf-media{border-radius:var(--sf-radius);min-height:180px;background:linear-gradient(135deg,color-mix(in srgb,var(--sf-primary) 78%,var(--sf-surface)),color-mix(in srgb,var(--sf-secondary) 66%,var(--sf-surface)))}
.sf-media.tall{min-height:260px}
.sf-btn{display:inline-block;padding:.75em 1.6em;border-radius:var(--sf-radius);font-weight:600;text-decoration:none;border:none;cursor:pointer;font-family:inherit;font-size:1rem}
.sf-btn.ghost{background:transparent;color:var(--sf-text);border:1px solid color-mix(in srgb,var(--sf-muted) 40%,transparent);box-shadow:none}
.sf-quote{font-size:1.05rem;font-style:italic}
.sf-quote footer{font-style:normal;color:var(--sf-muted);font-size:.9rem;margin-top:10px}
.sf-price-value{font-size:1.8rem;font-weight:700;font-family:var(--sf-font-heading);font-variant-numeric:tabular-nums}
.sf-price-list{list-style:none;padding:0;margin:14px 0;display:grid;gap:8px}
.sf-price-list li{display:flex;gap:8px;align-items:baseline;color:var(--sf-muted);font-size:.95rem}
.sf-price-list li::before{content:"✓";color:var(--sf-primary);font-weight:700}
.sf-faq{display:grid;gap:10px}
.sf-faq details{background:var(--sf-surface);border:1px solid color-mix(in srgb,var(--sf-muted) 20%,transparent);border-radius:var(--sf-radius);padding:14px 18px}
.sf-faq summary{cursor:pointer;font-weight:600}
.sf-faq p{color:var(--sf-muted);margin:.6em 0 0}
.sf-stats{display:grid;gap:20px;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));text-align:center}
.sf-stat b{display:block;font-size:2rem;font-family:var(--sf-font-heading);color:var(--sf-primary);font-variant-numeric:tabular-nums}
.sf-stat span{color:var(--sf-muted);font-size:.9rem}
.sf-list{list-style:none;padding:0;margin:0;display:grid;gap:14px}
.sf-list li{display:flex;gap:12px;align-items:baseline}
.sf-list time{color:var(--sf-primary);font-size:.85rem;white-space:nowrap;font-variant-numeric:tabular-nums}
.sf-cta{background:var(--sf-surface);border:1px solid color-mix(in srgb,var(--sf-muted) 20%,transparent);border-radius:var(--sf-radius);padding:48px 32px;text-align:center}
.sf-contact-meta{display:grid;gap:10px;color:var(--sf-muted);margin-top:18px}
${btnCss}
${motionCss}
${revealCss}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}.sf-card,.sf-media{transition:none}.sf-reveal{opacity:1;transform:none;transition:none}}
.sf-footer{border-top:1px solid color-mix(in srgb,var(--sf-muted) 25%,transparent);padding:36px 0;color:var(--sf-muted);font-size:.9rem}
.sf-footer .sf-container{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap}
.sf-footer a{color:var(--sf-muted)}
@media(max-width:640px){.sf-nav-links{gap:12px}.sf-hero-actions{flex-direction:column;align-items:${align === "center" ? "center" : "stretch"}}}
${dark ? "" : ""}`;
}

/**
 * Deterministic tiny site script: mobile nav toggle + scroll reveal for
 * motion-subtle/expressive themes. Served as assets/app.js of mock bundles.
 */
export function mockAppJs(motion: string): string {
  const reveal = motion === "none" ? "" : `
// scroll reveal (motion:${motion}) — classes are added via JS ONLY so content
// stays visible when scripting is off (DESIGN FLOOR F5)
const els = document.querySelectorAll('.sf-section > .sf-container > *');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) { if (e.isIntersecting) { e.target.classList.add('sf-in'); io.unobserve(e.target); } }
  }, { threshold: 0.12 });
  els.forEach((el) => { el.classList.add('sf-reveal'); io.observe(el); });
} else {
  els.forEach((el) => { el.classList.add('sf-in'); });
}`;
  return `// SiteForge static bundle — generated site script
document.addEventListener('click', function (e) {
  const btn = e.target.closest('[data-sf-nav-toggle]');
  const links = document.querySelector('[data-sf-nav-links]');
  if (btn && links) links.classList.toggle('sf-open');
});
${reveal}`;
}
