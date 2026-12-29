// SiteSpec — the permanent, portable JSON contract for SiteForge sites.
// Full documentation: agent-ctx/SITESPEC.md
// SiteLocale + its validation live in src/i18n/locales.ts (single source of
// truth for every locale the platform can serve, including future ar/fr/es).

import { isSiteLocale, type SiteLocale } from "@/i18n/locales";
import { isMediaRef } from "@/modules/media/refs";

export type { SiteLocale };

export type SiteSpecSectionType =
  | "hero"
  | "features"
  | "services"
  | "about"
  | "gallery"
  | "testimonials"
  | "pricing"
  | "cta"
  | "contact"
  | "faq"
  | "stats"
  | "blog-list"
  | "content-list"
  | "text";

export type SiteSpecSection = {
  id: string;
  type: SiteSpecSectionType;
  props: Record<string, unknown>;
  /** Layout variant (Phase 1) — validated against SECTION_VARIANTS[type].
   *  Absent/unknown → renderer default, so old specs keep rendering. */
  variant?: string;
};

export type SiteSpecPageSeo = {
  title?: string;
  description?: string;
  ogTitle?: string;
  ogDescription?: string;
};

export type SiteSpecPage = {
  slug: string;
  title: string;
  navLabel?: string;
  /** Per-page SEO metadata (Phase 1, S1). Undefined → derived from the
   *  page title / brand at render time (generateMetadata). */
  seo?: SiteSpecPageSeo;
  sections: SiteSpecSection[];
};

// ---------- Design tokens (Phase 1, additive with fallbacks) ----------

export type SiteSpecDesignDensity = "compact" | "regular" | "airy";
export type SiteSpecDesignRadius = "sharp" | "soft" | "rounded";
export type SiteSpecDesignMotion = "none" | "subtle" | "expressive";
export type SiteSpecDesignAlign = "center" | "start";
export type SiteSpecDesignButton = "solid" | "gradient" | "outline";

export type SiteSpecDesign = {
  /** Section padding scale. */
  density: SiteSpecDesignDensity;
  /** Corner radius scale for cards/buttons/images. */
  radius: SiteSpecDesignRadius;
  /** Animation level for hover/entrance effects. */
  motion: SiteSpecDesignMotion;
  /** Default heading alignment for sections. */
  align: SiteSpecDesignAlign;
  /** Primary button treatment. */
  buttonStyle: SiteSpecDesignButton;
};

/** Layout variants per section type. "a" = current/default rendering. */
export const SECTION_VARIANTS: Record<string, string[]> = {
  hero: ["centered", "split", "minimal"],
  features: ["grid", "list", "strip"],
  gallery: ["mosaic", "rows"],
  testimonials: ["cards", "quotes"],
};

export const DESIGN_DENSITIES: SiteSpecDesignDensity[] = ["compact", "regular", "airy"];
export const DESIGN_RADII: SiteSpecDesignRadius[] = ["sharp", "soft", "rounded"];
export const DESIGN_MOTIONS: SiteSpecDesignMotion[] = ["none", "subtle", "expressive"];
export const DESIGN_ALIGNS: SiteSpecDesignAlign[] = ["center", "start"];
export const DESIGN_BUTTONS: SiteSpecDesignButton[] = ["solid", "gradient", "outline"];

export const DEFAULT_DESIGN: SiteSpecDesign = {
  density: "regular",
  radius: "soft",
  motion: "subtle",
  align: "center",
  buttonStyle: "gradient",
};

export type SiteSpecFieldType = "text" | "textarea" | "number" | "image" | "date" | "boolean";

export type SiteSpecContentTypeField = {
  name: string;
  label: string;
  type: SiteSpecFieldType;
};

export type SiteSpecContentType = {
  name: string;
  label: string;
  fields: SiteSpecContentTypeField[];
  items: Record<string, unknown>[];
};

export type SiteSpecColors = {
  primary: string;
  secondary: string;
  bg: string;
  surface: string;
  text: string;
  muted: string;
};

export type SiteSpec = {
  version: 1;
  locale: SiteLocale;
  contentLocales?: string[];
  brand: {
    name: string;
    tagline: string;
    logoText: string;
    /** Opaque sf-media ref of the user-uploaded logo (brief step 4).
     *  Stamped by the build runners (brand-assets.ts); the platform shell
     *  renders it instead of the logoText mark when present. */
    logoRef?: string;
    colors: SiteSpecColors;
    font: "modern" | "elegant" | "classic";
    theme: "dark" | "light";
  };
  /** Cross-cutting design tokens (Phase 1). Absent on legacy specs →
   *  DEFAULT_DESIGN at render time (nothing breaks). */
  design?: SiteSpecDesign;
  nav: { label: string; pageSlug: string }[];
  pages: SiteSpecPage[];
  contentTypes?: SiteSpecContentType[];
  footer: {
    columns: { title: string; links: { label: string; href: string }[] }[];
    copyright: string;
  };
};

// ---------- ChangePlan diff ops ----------

export type ChangePlanOpType =
  | "setBrandColor"
  | "setTheme"
  | "rewriteSectionText"
  | "addSection"
  | "updateContact"
  | "addContentType"
  // Phase 5 (roadmap: function-calling for the chat agent):
  | "deletePage"
  | "moveSection"
  | "replaceImage"
  // Visual Editor (roadmap V8): element-level + shared-component scope.
  //   patchSectionProps — merge a partial prop object into ONE section
  //     (schema-clamped), driven by an editor selection ref (sectionId).
  //   updateShell — edit the SHARED chrome (nav/footer/brand text) so the
  //     change lands in the original definition, not just the current page.
  | "patchSectionProps"
  | "updateShell";

export type ChangePlanOp = {
  type: ChangePlanOpType;
  params: Record<string, unknown>;
};

export type ChangePlanDiff = {
  summary: string;
  ops: ChangePlanOp[];
};

export const OP_TYPES: ChangePlanOpType[] = [
  "setBrandColor",
  "setTheme",
  "rewriteSectionText",
  "addSection",
  "updateContact",
  "addContentType",
  "deletePage",
  "moveSection",
  "replaceImage",
  "patchSectionProps",
  "updateShell",
];

export const SECTION_TYPES: SiteSpecSectionType[] = [
  "hero",
  "features",
  "services",
  "about",
  "gallery",
  "testimonials",
  "pricing",
  "cta",
  "contact",
  "faq",
  "stats",
  "blog-list",
  "content-list",
  "text",
];

export const FIELD_TYPES: SiteSpecFieldType[] = [
  "text",
  "textarea",
  "number",
  "image",
  "date",
  "boolean",
];

// ---------- Sanitization (used for both mock output and real-API output) ----------

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function hexColor(v: unknown): string | null {
  return typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v) ? v : null;
}

// Unicode-aware slug: keeps letters/digits of ANY script (Latin, Persian/Arabic,
// Cyrillic…) so a Persian page name like «درباره ما» becomes «درباره-ما»
// instead of collapsing to the "page" fallback (roadmap Phase 0 — Persian
// slugs). Everything that is not a letter or number (spaces, punctuation,
// emoji) collapses to a single dash.
export function safeSlug(v: unknown): string {
  return typeof v === "string"
    ? v
        .toLowerCase()
        .trim()
        .replace(/[^\p{L}\p{N}]+/gu, "-")
        .replace(/(^-|-$)/g, "")
        .slice(0, 60)
        .replace(/(^-|-$)/g, "") || "page"
    : "page";
}

export function sanitizeSection(raw: unknown): SiteSpecSection | null {
  if (!isRecord(raw)) return null;
  const type = raw.type as SiteSpecSectionType;
  if (!SECTION_TYPES.includes(type)) return null;
  const section: SiteSpecSection = {
    id: typeof raw.id === "string" && raw.id ? raw.id.slice(0, 60) : `sec-${Math.random().toString(36).slice(2, 10)}`,
    type,
    props: isRecord(raw.props) ? raw.props : {},
  };
  // Phase 1: layout variant — only whitelisted values survive; anything else
  // (including legacy specs without a variant) falls back to the default.
  const variant = raw.variant;
  if (typeof variant === "string" && SECTION_VARIANTS[type]?.includes(variant)) {
    section.variant = variant;
  }
  return section;
}

const cleanText = (v: unknown, max: number): string | undefined =>
  typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined;

function sanitizePageSeo(raw: unknown): SiteSpecPageSeo | undefined {
  if (!isRecord(raw)) return undefined;
  const seo: SiteSpecPageSeo = {};
  const title = cleanText(raw.title, 120);
  const description = cleanText(raw.description, 300);
  const ogTitle = cleanText(raw.ogTitle, 120);
  const ogDescription = cleanText(raw.ogDescription, 300);
  if (title) seo.title = title;
  if (description) seo.description = description;
  if (ogTitle) seo.ogTitle = ogTitle;
  if (ogDescription) seo.ogDescription = ogDescription;
  return Object.keys(seo).length > 0 ? seo : undefined;
}

function sanitizeDesign(raw: unknown): SiteSpecDesign | undefined {
  if (!isRecord(raw)) return undefined;
  const pick = <T extends string>(v: unknown, allowed: T[]): T | null =>
    typeof v === "string" && (allowed as string[]).includes(v) ? (v as T) : null;
  const design: SiteSpecDesign = { ...DEFAULT_DESIGN };
  let touched = false;
  const density = pick(raw.density, DESIGN_DENSITIES);
  const radius = pick(raw.radius, DESIGN_RADII);
  const motion = pick(raw.motion, DESIGN_MOTIONS);
  const align = pick(raw.align, DESIGN_ALIGNS);
  const buttonStyle = pick(raw.buttonStyle, DESIGN_BUTTONS);
  if (density) { design.density = density; touched = true; }
  if (radius) { design.radius = radius; touched = true; }
  if (motion) { design.motion = motion; touched = true; }
  if (align) { design.align = align; touched = true; }
  if (buttonStyle) { design.buttonStyle = buttonStyle; touched = true; }
  return touched ? design : undefined;
}

export function sanitizeSpec(raw: unknown): SiteSpec | null {
  if (!isRecord(raw)) return null;
  const brand = raw.brand;
  if (!isRecord(brand) || typeof brand.name !== "string") return null;
  if (!Array.isArray(raw.pages) || raw.pages.length === 0) return null;

  const colors = isRecord(brand.colors) ? brand.colors : {};
  const locale: SiteLocale = isSiteLocale(raw.locale) ? raw.locale : "en";
  const theme: "dark" | "light" = brand.theme === "light" ? "light" : "dark";

  const pages: SiteSpecPage[] = [];
  const seenSlugs = new Set<string>();
  for (const p of raw.pages) {
    if (!isRecord(p) || typeof p.slug !== "string") continue;
    const sections: SiteSpecSection[] = [];
    for (const s of Array.isArray(p.sections) ? p.sections : []) {
      const sec = sanitizeSection(s);
      if (sec) sections.push(sec);
    }
    const slug = safeSlug(p.slug);
    // Phase 1 (S1): duplicate page slugs would silently shadow each other at
    // render time — drop the later duplicate instead of keeping ambiguity.
    if (seenSlugs.has(slug)) continue;
    seenSlugs.add(slug);
    pages.push({
      slug,
      title: typeof p.title === "string" ? p.title : p.slug,
      navLabel: typeof p.navLabel === "string" ? p.navLabel : undefined,
      seo: sanitizePageSeo(p.seo),
      sections,
    });
  }
  if (pages.length === 0) return null;

  const contentTypes: SiteSpecContentType[] = [];
  if (Array.isArray(raw.contentTypes)) {
    for (const ct of raw.contentTypes) {
      if (!isRecord(ct) || typeof ct.name !== "string" || !Array.isArray(ct.fields)) continue;
      const fields: SiteSpecContentTypeField[] = [];
      for (const f of ct.fields) {
        if (!isRecord(f) || typeof f.name !== "string") continue;
        const type = FIELD_TYPES.includes(f.type as SiteSpecFieldType)
          ? (f.type as SiteSpecFieldType)
          : "text";
        fields.push({
          name: safeSlug(f.name).replace(/-/g, "_"),
          label: typeof f.label === "string" ? f.label : f.name,
          type,
        });
      }
      if (fields.length === 0) continue;
      contentTypes.push({
        name: safeSlug(ct.name).replace(/-/g, "_"),
        label: typeof ct.label === "string" ? ct.label : ct.name,
        fields,
        items: Array.isArray(ct.items) ? ct.items.filter(isRecord) : [],
      });
    }
  }

  const nav: { label: string; pageSlug: string }[] = Array.isArray(raw.nav)
    ? raw.nav
        .filter(isRecord)
        .filter((n) => typeof n.label === "string" && typeof n.pageSlug === "string")
        .map((n) => ({ label: n.label as string, pageSlug: safeSlug(n.pageSlug) }))
    : [];

  const footerRaw = isRecord(raw.footer) ? raw.footer : {};
  const footer = {
    columns: Array.isArray(footerRaw.columns)
      ? footerRaw.columns.filter(isRecord).map((c) => ({
          title: typeof c.title === "string" ? c.title : "",
          links: Array.isArray(c.links)
            ? c.links.filter(isRecord).map((l) => ({
                label: typeof l.label === "string" ? l.label : "",
                href: typeof l.href === "string" ? l.href : "#",
              }))
            : [],
        }))
      : [],
    copyright: typeof footerRaw.copyright === "string" ? footerRaw.copyright : `© ${new Date().getFullYear()} ${brand.name}`,
  };

  const fontRaw = brand.font;
  const font: "modern" | "elegant" | "classic" =
    fontRaw === "elegant" || fontRaw === "classic" ? fontRaw : "modern";

  return {
    version: 1,
    locale,
    contentLocales: Array.isArray(raw.contentLocales)
      ? raw.contentLocales.filter((l) => typeof l === "string").slice(0, 4)
      : undefined,
    design: sanitizeDesign(raw.design),
    brand: {
      name: brand.name.slice(0, 80),
      tagline: typeof brand.tagline === "string" ? brand.tagline : "",
      logoText: typeof brand.logoText === "string" && brand.logoText ? brand.logoText.slice(0, 12) : brand.name.slice(0, 2).toUpperCase(),
      // Passthrough only for a well-formed opaque ref — anything else
      // (external URLs, arbitrary strings) is dropped; the runners re-stamp
      // it from the site's real logo upload on the next build.
      ...(isMediaRef(brand.logoRef) ? { logoRef: brand.logoRef } : {}),
      colors: {
        primary: hexColor(colors.primary) ?? "#6366F1",
        secondary: hexColor(colors.secondary) ?? "#22D3EE",
        bg: hexColor(colors.bg) ?? (theme === "dark" ? "#0C0C14" : "#FBFAF7"),
        surface: hexColor(colors.surface) ?? (theme === "dark" ? "#14141F" : "#FFFFFF"),
        text: hexColor(colors.text) ?? (theme === "dark" ? "#ECECF1" : "#1C1B22"),
        muted: hexColor(colors.muted) ?? (theme === "dark" ? "#9CA3AF" : "#6B7280"),
      },
      font,
      theme,
    },
    nav: nav.length > 0 ? nav : pages.slice(0, 5).map((p) => ({ label: p.navLabel ?? p.title, pageSlug: p.slug })),
    pages,
    contentTypes: contentTypes.length > 0 ? contentTypes : undefined,
    footer,
  };
}

export function sanitizeDiff(raw: unknown): ChangePlanDiff | null {
  if (!isRecord(raw) || !Array.isArray(raw.ops)) return null;
  const ops: ChangePlanOp[] = [];
  for (const op of raw.ops) {
    if (!isRecord(op) || typeof op.type !== "string") continue;
    if (!OP_TYPES.includes(op.type as ChangePlanOpType)) continue;
    ops.push({ type: op.type as ChangePlanOpType, params: isRecord(op.params) ? op.params : {} });
  }
  if (ops.length === 0) return null;
  return {
    summary: typeof raw.summary === "string" ? raw.summary : "Proposed changes",
    ops,
  };
}

export function estimateTokens(text: string) {
  return Math.max(16, Math.round(text.length / 4));
}
