// SiteBlueprint — the ENGINE-PIVOT data contract (docs/ENGINE-PIVOT.md §2).
//
// The pivot replaces the fixed 14-section renderer with agent-written pages.
// The PLAN stage now produces a SiteBlueprint alongside the (transitional)
// SiteSpec:
//   - `engine` decides HOW the site will be built: "static" (agent writes
//     HTML/CSS/JS, no build step) or "react" (agent writes TSX, platform
//     bundles with esbuild). The user sees the choice on the plan page.
//   - `tokens` are the design foundation every site gets: brand palette +
//     font pair + the cross-cutting design knobs. Free layout, fixed tokens.
//   - `widgets` reference the controlled widget library (v1: contact-form,
//     newsletter-form, slider, faq-accordion) — the agent CALLS widgets, it
//     never re-implements them, so their data keeps flowing into the
//     dashboard (FormSubmission etc.).
//   - `brief` is the free-creation guidance for the build agent (structure,
//     layout ideas, tone) — creative freedom lives here, not in a schema.
//
// P1 status: blueprint is produced, stored (Site.blueprintJson +
// SiteVersion.blueprint) and displayed; the build pipeline still renders the
// transitional SiteSpec. P2 swaps the build for the agent-written SiteBundle.
//
// Contract version: blueprintVersion 1.

import type { SiteLocale, SiteSpec, SiteSpecColors, SiteSpecDesign, SiteSpecPageSeo } from "./spec";
import { DEFAULT_DESIGN, hexColor } from "./spec";
import { isSiteLocale } from "@/i18n/locales";

export const BLUEPRINT_VERSION = 1;

export type BlueprintEngine = "static" | "react";
export const BLUEPRINT_ENGINES: BlueprintEngine[] = ["static", "react"];

/** Widget library — v1 (4 widgets) + the V5 rollout (rate-table, stats-strip).
 *  New widgets register in ONE place (widgets/registry.ts + widgets/schema.ts)
 *  and the PLAN prompt, page prompts, injection, schema validation and the
 *  dashboard all derive from the registry — no other touchpoints. */
export type BlueprintWidgetName =
  | "contact-form"
  | "newsletter-form"
  | "slider"
  | "faq-accordion"
  | "rate-table"
  | "stats-strip";
export const BLUEPRINT_WIDGETS: BlueprintWidgetName[] = [
  "contact-form",
  "newsletter-form",
  "slider",
  "faq-accordion",
  "rate-table",
  "stats-strip",
];

export type BlueprintTokens = {
  theme: "dark" | "light";
  palette: SiteSpecColors;
  /** Font pair selector ("modern" | "elegant" | "classic"). */
  font: SiteSpec["brand"]["font"];
  /** Cross-cutting design knobs (density/radius/motion/align/buttonStyle). */
  design: SiteSpecDesign;
};

export type BlueprintPage = {
  path: string;
  title: string;
  navLabel?: string;
  seo?: SiteSpecPageSeo;
};

export type BlueprintWidgetRef = {
  /** Stable id (unique per site) the build pipeline uses as the slot handle. */
  id: string;
  widget: BlueprintWidgetName;
  /** Page the widget is injected into (must exist in `pages`). */
  pagePath: string;
  /** Widget props (validated per-widget contract in P3 — here: free object). */
  props?: Record<string, unknown>;
};

export type SiteBlueprint = {
  blueprintVersion: 1;
  engine: BlueprintEngine;
  locale: SiteLocale;
  contentLocales?: string[];
  tokens: BlueprintTokens;
  pages: BlueprintPage[];
  widgets: BlueprintWidgetRef[];
  /** Free-creation guidance for the build agent (layout/structure/tone). */
  brief: string;
  /** Transitional: carried over from the spec until the content model moves
   *  into the bundle contract (P2/P7). */
  contentTypes?: SiteSpec["contentTypes"];
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Whitelisted, versioned widget list — unknown widget names are dropped. */
function sanitizeWidgets(raw: unknown, pagePaths: Set<string>): BlueprintWidgetRef[] {
  if (!Array.isArray(raw)) return [];
  const out: BlueprintWidgetRef[] = [];
  const seenIds = new Set<string>();
  for (const w of raw) {
    if (!isRecord(w)) continue;
    const name = w.widget;
    if (typeof name !== "string" || !BLUEPRINT_WIDGETS.includes(name as BlueprintWidgetName)) continue;
    const pagePath = typeof w.pagePath === "string" && pagePaths.has(w.pagePath) ? w.pagePath : "home";
    let id = typeof w.id === "string" && w.id.trim() ? w.id.trim().slice(0, 60) : "";
    if (!id || seenIds.has(id)) id = `w-${name}-${out.length + 1}-${Math.random().toString(36).slice(2, 6)}`;
    seenIds.add(id);
    out.push({
      id,
      widget: name as BlueprintWidgetName,
      pagePath,
      props: isRecord(w.props) ? w.props : {},
    });
  }
  return out;
}

/**
 * Deterministic widget suggestion for the mock path (and for a real model
 * that returned a bare spec): a contact page/section gets contact-form, a
 * page with an faq section gets faq-accordion. The mock must produce the
 * same shape of blueprint as a real model would — no special-casing later.
 */
export function defaultWidgets(spec: SiteSpec): BlueprintWidgetRef[] {
  const widgets: BlueprintWidgetRef[] = [];
  const contactPage = spec.pages.find(
    (p) => p.slug === "contact" || p.sections.some((s) => s.type === "contact")
  );
  if (contactPage) {
    widgets.push({ id: "w-contact-form", widget: "contact-form", pagePath: contactPage.slug, props: {} });
  }
  const faqPage = spec.pages.find((p) => p.sections.some((s) => s.type === "faq"));
  if (faqPage) {
    widgets.push({ id: "w-faq-accordion", widget: "faq-accordion", pagePath: faqPage.slug, props: {} });
  }
  return widgets;
}

/**
 * ENGINE-PIVOT P4/P5 — deterministic engine choice when the PLAN output does
 * not carry one (mock path, or a real model that returned a bare spec).
 * App-like needs (filters, carts, dashboards, bookings) select the react
 * engine; everything else stays static (the default per the pivot decision).
 * The keywords are matched against the brand name (the only intake-derived
 * text reliably present on a bare spec).
 */
const REACT_HINTS = [
  "react",
  "web-app",
  "webapp",
  "dashboard",
  "filter",
  "filters",
  "cart",
  "booking",
  "interactive",
  "spa",
  "فیلتر",
  "سبد",
  "داشبورد",
  "تعاملی",
  "رزرو",
  "وب-اپ",
];

export function engineFromText(text: string): BlueprintEngine {
  const t = (text ?? "").toLowerCase();
  return REACT_HINTS.some((h) => t.includes(h)) ? "react" : "static";
}

export function engineFromSpec(spec: SiteSpec): BlueprintEngine {
  return engineFromText(`${spec.brand?.name ?? ""} ${spec.brand?.tagline ?? ""}`);
}

/**
 * Build the blueprint from a sanitized spec (single source of truth for
 * tokens/pages in P1) plus the model's free-creation extras.
 * `extras.engine/brief/widgets` come from the PLAN output; missing/invalid
 * values fall back to safe defaults so the blueprint is always valid.
 */
export function deriveBlueprint(
  spec: SiteSpec,
  extras: { engine?: unknown; brief?: unknown; widgets?: unknown } = {}
): SiteBlueprint {
  const engine = BLUEPRINT_ENGINES.includes(extras.engine as BlueprintEngine)
    ? (extras.engine as BlueprintEngine)
    : "static";
  const pages: BlueprintPage[] = spec.pages.map((p) => ({
    path: p.slug,
    title: p.title,
    navLabel: p.navLabel,
    seo: p.seo,
  }));
  const pagePaths = new Set(pages.map((p) => p.path));
  const brief =
    typeof extras.brief === "string" && extras.brief.trim()
      ? extras.brief.trim().slice(0, 2000)
      : spec.brand.tagline;
  return {
    blueprintVersion: 1,
    engine,
    locale: spec.locale,
    contentLocales: spec.contentLocales,
    tokens: {
      theme: spec.brand.theme,
      palette: spec.brand.colors,
      font: spec.brand.font,
      design: spec.design ?? DEFAULT_DESIGN,
    },
    pages,
    widgets: sanitizeWidgets(extras.widgets, pagePaths),
    brief,
    contentTypes: spec.contentTypes,
  };
}

/** Standalone blueprint validator (used when a blueprint is stored/restored
 *  without its parent spec). Returns null when the shape is unrecoverable. */
export function sanitizeBlueprint(raw: unknown): SiteBlueprint | null {
  if (!isRecord(raw)) return null;
  if (raw.blueprintVersion !== BLUEPRINT_VERSION) return null;
  if (!BLUEPRINT_ENGINES.includes(raw.engine as BlueprintEngine)) return null;
  const tokensRaw = isRecord(raw.tokens) ? raw.tokens : null;
  const paletteRaw = tokensRaw && isRecord(tokensRaw.palette) ? tokensRaw.palette : null;
  if (!tokensRaw || !paletteRaw) return null;
  const palette = {
    primary: hexColor(paletteRaw.primary),
    secondary: hexColor(paletteRaw.secondary),
    bg: hexColor(paletteRaw.bg),
    surface: hexColor(paletteRaw.surface),
    text: hexColor(paletteRaw.text),
    muted: hexColor(paletteRaw.muted),
  };
  if (Object.values(palette).some((c) => c === null)) return null;
  if (!Array.isArray(raw.pages) || raw.pages.length === 0) return null;
  const pages: BlueprintPage[] = [];
  for (const p of raw.pages) {
    if (!isRecord(p) || typeof p.path !== "string") continue;
    pages.push({
      path: p.path,
      title: typeof p.title === "string" ? p.title : p.path,
      navLabel: typeof p.navLabel === "string" ? p.navLabel : undefined,
      seo: isRecord(p.seo) ? (p.seo as SiteSpecPageSeo) : undefined,
    });
  }
  if (pages.length === 0) return null;
  const font =
    tokensRaw.font === "elegant" || tokensRaw.font === "classic" ? tokensRaw.font : "modern";
  const designRaw = isRecord(tokensRaw.design) ? tokensRaw.design : {};
  const design: SiteSpecDesign = { ...DEFAULT_DESIGN, ...designRaw };
  return {
    blueprintVersion: 1,
    engine: raw.engine as BlueprintEngine,
    locale: isSiteLocale(raw.locale) ? raw.locale : "en",
    contentLocales: Array.isArray(raw.contentLocales)
      ? raw.contentLocales.filter((l) => typeof l === "string").slice(0, 4)
      : undefined,
    tokens: {
      theme: tokensRaw.theme === "light" ? "light" : "dark",
      palette: palette as SiteSpecColors,
      font,
      design,
    },
    pages,
    widgets: sanitizeWidgets(raw.widgets, new Set(pages.map((p) => p.path))),
    brief: typeof raw.brief === "string" ? raw.brief.slice(0, 2000) : "",
    contentTypes: Array.isArray(raw.contentTypes) ? (raw.contentTypes as SiteSpec["contentTypes"]) : undefined,
  };
}
