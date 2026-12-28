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
import { DEFAULT_DESIGN, hexColor, sanitizeSpec } from "./spec";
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

/** Design direction (visual-quality layer, distilled from unslop's Direction
 *  step): the planner derives a concrete character/world/moments/signature
 *  quadruple from the intake; every build agent styles and writes FROM it.
 *  All fields optional strings — sanitized leniently, absent on old sites. */
export type BlueprintDirection = {
  /** 2–3 concrete feel-words ("calm, exact, a little warm"). */
  character: string;
  /** Material/place the palette tint + imagery come from. */
  world: string;
  /** The 1–2 places allowed to be rich and colorful. */
  moments: string;
  /** One repeated detail only this business has. */
  signature: string;
};

const DIRECTION_FIELD_MAX = { character: 80, world: 300, moments: 300, signature: 200 } as const;

function directionField(v: unknown, max: number): string {
  return typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "";
}

/** Lenient direction sanitizer: keeps the four fields that carry text, drops
 *  the whole block when nothing survived (never fabricates defaults). */
export function sanitizeDirection(raw: unknown): BlueprintDirection | null {
  if (!isRecord(raw)) return null;
  const direction: BlueprintDirection = {
    character: directionField(raw.character, DIRECTION_FIELD_MAX.character),
    world: directionField(raw.world, DIRECTION_FIELD_MAX.world),
    moments: directionField(raw.moments, DIRECTION_FIELD_MAX.moments),
    signature: directionField(raw.signature, DIRECTION_FIELD_MAX.signature),
  };
  const any = direction.character || direction.world || direction.moments || direction.signature;
  return any ? direction : null;
}

export type BlueprintPage = {
  path: string;
  title: string;
  navLabel?: string;
  seo?: SiteSpecPageSeo;
};

export type BlueprintShellNavLink = { label: string; pagePath: string };
export type BlueprintShellFooterLink = { label: string; href: string };
export type BlueprintShellFooterColumn = { title: string; links: BlueprintShellFooterLink[] };

/** Shared Shell definition (roadmap V1): the site-wide header/nav/footer
 *  chrome as PURE DATA on the blueprint. The platform renders it at serve
 *  time (bundle/shell.ts) so every page gets the identical shell, and the
 *  dashboard can edit it ZERO-TOKEN (same contract as widget instances —
 *  definition/instance separation, MANUAL ledger versions). */
export type BlueprintShell = {
  /** Brand mark text in the header (fallback: spec brand name). */
  brandText: string;
  /** Platform logo image (/api/media/<id>) — omitted = text-only brand. */
  logoUrl?: string;
  /** Optional header CTA button (label + a page path of the blueprint). */
  ctaLabel?: string;
  ctaPagePath?: string;
  /** Header navigation (subset of the blueprint pages, ordered). */
  nav: BlueprintShellNavLink[];
  footer: { columns: BlueprintShellFooterColumn[]; copyright: string };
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
  /** Shared Shell definition (roadmap V1). Optional for backward
   *  compatibility: pre-V1 blueprints resolve a shell from the parent spec
   *  at serve time (resolveShell below). New sites always carry one. */
  shell?: BlueprintShell;
  /** Free-creation guidance for the build agent (layout/structure/tone). */
  brief: string;
  /** Design direction (character/world/moments/signature) — optional for
   *  backward compatibility with pre-direction blueprints. */
  direction?: BlueprintDirection;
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

// ---------- Shared Shell (roadmap V1) ----------

const SHELL_MEDIA_RE = /^\/api\/media\/[A-Za-z0-9_-]+$/;

function shellText(v: unknown, max: number): string {
  return typeof v === "string" ? v.replace(/[<>\r\n]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "";
}

function shellFooterLink(raw: unknown): BlueprintShellFooterLink | null {
  if (!isRecord(raw)) return null;
  const label = shellText(raw.label, 60);
  const href = typeof raw.href === "string" ? raw.href.trim().slice(0, 200) : "";
  if (!label || !href) return null;
  // Footer links may point at an internal page ("about") or an absolute
  // https URL; anything else (javascript:, data:, protocol-relative) is
  // dropped — the shell is platform-rendered and must be safe by construction.
  if (!/^(https?:\/\/\S+|[\w\p{L}\p{N}\-./]+)$/u.test(href) || /^(java|vb|data)script:/i.test(href)) return null;
  return { label, href };
}

/** Sanitize a raw shell definition into the storage-boundary shape. Valid
 *  entries survive, invalid ones are dropped (never-throw), nav pagePaths
 *  must exist on the blueprint. */
export function sanitizeShell(raw: unknown, pagePaths: Set<string>): BlueprintShell {
  const out: BlueprintShell = { brandText: "", nav: [], footer: { columns: [], copyright: "" } };
  if (!isRecord(raw)) return out;
  out.brandText = shellText(raw.brandText, 60);
  const logoUrl = typeof raw.logoUrl === "string" ? raw.logoUrl.trim() : "";
  if (logoUrl && SHELL_MEDIA_RE.test(logoUrl)) out.logoUrl = logoUrl;
  const ctaLabel = shellText(raw.ctaLabel, 40);
  const ctaPagePath = typeof raw.ctaPagePath === "string" ? raw.ctaPagePath.trim() : "";
  if (ctaLabel && pagePaths.has(ctaPagePath)) {
    out.ctaLabel = ctaLabel;
    out.ctaPagePath = ctaPagePath;
  }
  if (Array.isArray(raw.nav)) {
    for (const n of raw.nav) {
      if (out.nav.length >= 12) break;
      if (!isRecord(n)) continue;
      const label = shellText(n.label, 60);
      const pagePath = typeof n.pagePath === "string" ? n.pagePath.trim() : "";
      if (!label || !pagePaths.has(pagePath)) continue;
      out.nav.push({ label, pagePath });
    }
  }
  const footerRaw = isRecord(raw.footer) ? raw.footer : null;
  if (footerRaw && Array.isArray(footerRaw.columns)) {
    for (const c of footerRaw.columns) {
      if (out.footer.columns.length >= 4) break;
      if (!isRecord(c)) continue;
      const title = shellText(c.title, 60);
      if (!title) continue;
      const links: BlueprintShellFooterLink[] = [];
      if (Array.isArray(c.links)) {
        for (const l of c.links) {
          if (links.length >= 6) break;
          const link = shellFooterLink(l);
          if (link) links.push(link);
        }
      }
      out.footer.columns.push({ title, links });
    }
  }
  out.footer.copyright = footerRaw ? shellText(footerRaw.copyright, 120) : "";
  return out;
}

/** Derive the default shell from the parent spec (nav/footer/brand already
 *  sanitized there). Used by deriveBlueprint, by pre-V1 blueprints at serve
 *  time, and as the dashboard editor's initial state. */
export function deriveShell(spec: {
  brand: { name: string; logoRef?: string };
  nav: { label: string; pageSlug: string }[];
  footer: { columns: { title: string; links: { label: string; href: string }[] }[]; copyright: string };
}): BlueprintShell {
  return {
    brandText: spec.brand.name,
    ...(spec.brand.logoRef ? { logoUrl: spec.brand.logoRef } : {}),
    nav: spec.nav.slice(0, 12).map((n) => ({ label: n.label, pagePath: n.pageSlug })),
    footer: {
      columns: spec.footer.columns.slice(0, 4).map((c) => ({
        title: c.title,
        links: c.links.slice(0, 6).map((l) => ({ label: l.label, href: l.href })),
      })),
      copyright: spec.footer.copyright,
    },
  };
}

/** Serve-time shell resolution: the blueprint's own definition when present
 *  (V1+ blueprints), else a spec-derived one (pre-V1 sites keep working
 *  with zero migration). The pagePaths set keeps nav entries honest. */
export function resolveShell(
  bp: SiteBlueprint,
  spec: { brand: { name: string; logoRef?: string }; nav: { label: string; pageSlug: string }[]; footer: { columns: { title: string; links: { label: string; href: string }[] }[]; copyright: string } } | null
): BlueprintShell {
  const pagePaths = new Set(bp.pages.map((p) => p.path));
  if (bp.shell) return sanitizeShell(bp.shell, pagePaths);
  const derived = spec ? deriveShell(spec) : null;
  if (derived) {
    const clean = sanitizeShell(derived, pagePaths);
    if (clean.nav.length === 0) {
      // Spec nav may reference pages that were renamed on the blueprint —
      // fall back to every blueprint page in order.
      clean.nav = bp.pages.slice(0, 8).map((p) => ({ label: p.navLabel ?? p.title, pagePath: p.path }));
    }
    if (!clean.brandText) clean.brandText = bp.pages[0]?.title ?? "Site";
    return clean;
  }
  // No spec either (standalone blueprint): pages-only shell.
  return {
    brandText: bp.pages[0]?.title ?? "Site",
    nav: bp.pages.slice(0, 8).map((p) => ({ label: p.navLabel ?? p.title, pagePath: p.path })),
    footer: { columns: [], copyright: "" },
  };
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
  extras: { engine?: unknown; brief?: unknown; widgets?: unknown; shell?: unknown; direction?: unknown } = {}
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
  // Shared Shell (roadmap V1): the PLAN agent may override the shell
  // definition (extras.shell); anything missing/invalid falls back to the
  // spec-derived default so the blueprint ALWAYS carries a usable shell.
  const shell = extras.shell !== undefined ? sanitizeShell(extras.shell, pagePaths) : deriveShell(spec);
  if (!shell.brandText) shell.brandText = spec.brand.name;
  if (shell.nav.length === 0) {
    shell.nav = pages
      .slice(0, 8)
      .map((p) => ({ label: p.navLabel ?? p.title, pagePath: p.path }));
  }
  if (!shell.footer.copyright) {
    shell.footer.copyright = `© ${new Date().getFullYear()} ${spec.brand.name}`;
  }
  const brief =
    typeof extras.brief === "string" && extras.brief.trim()
      ? extras.brief.trim().slice(0, 2000)
      : spec.brand.tagline;
  const direction = sanitizeDirection(extras.direction);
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
    shell,
    brief,
    ...(direction ? { direction } : {}),
    contentTypes: spec.contentTypes,
  };
}

/** Effective blueprint for a site row: the stored blueprint when valid, else
 *  a spec-derived one. Sites created before the ENGINE-PIVOT have no (or an
 *  invalid) blueprintJson — the serve-time renderer already treats them as
 *  spec-derived, so the dashboard services must resolve the SAME way instead
 *  of crashing with SITE_HAS_NO_BLUEPRINT. Write paths commit the derived
 *  blueprint, which migrates the site on first save. Returns null only when
 *  neither a blueprint nor a usable spec exists (genuinely broken site). */
export function effectiveBlueprint(site: { blueprintJson: unknown; specJson: unknown }): SiteBlueprint | null {
  const bp = sanitizeBlueprint(site.blueprintJson);
  if (bp) return bp;
  const spec = sanitizeSpec(site.specJson);
  return spec ? deriveBlueprint(spec) : null;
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
  const direction = sanitizeDirection(raw.direction);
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
    ...(isRecord(raw.shell) ? { shell: sanitizeShell(raw.shell, new Set(pages.map((p) => p.path))) } : {}),
    brief: typeof raw.brief === "string" ? raw.brief.slice(0, 2000) : "",
    ...(direction ? { direction } : {}),
    contentTypes: Array.isArray(raw.contentTypes) ? (raw.contentTypes as SiteSpec["contentTypes"]) : undefined,
  };
}
