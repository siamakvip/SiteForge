// SiteSpec — the permanent, portable JSON contract for SiteForge sites.
// Full documentation: agent-ctx/SITESPEC.md

export type SiteLocale = "en" | "fa";

/** Visual motion intensity — asked in the wizard, default "standard". */
export type MotionLevel = "subtle" | "standard" | "lively";
export const MOTION_LEVELS: MotionLevel[] = ["subtle", "standard", "lively"];

/**
 * Visual variants per section type. Each type ships 2-3 layouts; the AI (or
 * the deterministic mock) picks one per section via `section.variant`. The
 * renderer falls back to the FIRST entry when variant is missing/unknown —
 * that first entry is always the pre-variants default layout.
 */
export const SECTION_VARIANTS: Record<SiteSpecSectionType, string[]> = {
  hero: ["centered", "split", "minimal"],
  features: ["grid", "rows", "mosaic"],
  services: ["cards", "rows"],
  about: ["panel", "split"],
  gallery: ["grid", "masonry"],
  testimonials: ["cards", "quotes"],
  pricing: ["cards", "table"],
  cta: ["banner", "inline"],
  contact: ["form", "split"],
  faq: ["accordion", "columns"],
  stats: ["band", "plain"],
  "blog-list": ["grid", "list"],
  "content-list": ["cards", "rows"],
  text: ["card", "narrow"],
};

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
  /** Visual layout variant — must be listed in SECTION_VARIANTS[type]. */
  variant?: string;
  props: Record<string, unknown>;
};

export type SiteSpecPage = {
  slug: string;
  title: string;
  navLabel?: string;
  sections: SiteSpecSection[];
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
    colors: SiteSpecColors;
    font: "modern" | "elegant" | "classic";
    /** Optional explicit heading family from a theme preset (overrides `font`). */
    headingFont?: "sans" | "display" | "serif";
    theme: "dark" | "light";
    /** Motion intensity for reveal/hover effects (default "standard"). */
    motion?: MotionLevel;
  };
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
  | "addContentType";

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

export function safeSlug(v: unknown): string {
  return typeof v === "string"
    ? v.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 60) || "page"
    : "page";
}

export function sanitizeSection(raw: unknown): SiteSpecSection | null {
  if (!isRecord(raw)) return null;
  const type = raw.type as SiteSpecSectionType;
  if (!SECTION_TYPES.includes(type)) return null;
  // Variant must be a known layout for this type — anything else falls back
  // to the renderer default (first entry), so AI-invented ids never break.
  const allowed = SECTION_VARIANTS[type];
  const variant = typeof raw.variant === "string" && allowed.includes(raw.variant) ? raw.variant : undefined;
  return {
    id: typeof raw.id === "string" && raw.id ? raw.id.slice(0, 60) : `sec-${Math.random().toString(36).slice(2, 10)}`,
    type,
    ...(variant ? { variant } : {}),
    props: isRecord(raw.props) ? raw.props : {},
  };
}

export function sanitizeSpec(raw: unknown): SiteSpec | null {
  if (!isRecord(raw)) return null;
  const brand = raw.brand;
  if (!isRecord(brand) || typeof brand.name !== "string") return null;
  if (!Array.isArray(raw.pages) || raw.pages.length === 0) return null;

  const colors = isRecord(brand.colors) ? brand.colors : {};
  const locale: SiteLocale = raw.locale === "fa" ? "fa" : "en";
  const theme: "dark" | "light" = brand.theme === "light" ? "light" : "dark";

  const pages: SiteSpecPage[] = [];
  for (const p of raw.pages) {
    if (!isRecord(p) || typeof p.slug !== "string") continue;
    const sections: SiteSpecSection[] = [];
    for (const s of Array.isArray(p.sections) ? p.sections : []) {
      const sec = sanitizeSection(s);
      if (sec) sections.push(sec);
    }
    pages.push({
      slug: safeSlug(p.slug),
      title: typeof p.title === "string" ? p.title : p.slug,
      navLabel: typeof p.navLabel === "string" ? p.navLabel : undefined,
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
  const headingFontRaw = (brand as { headingFont?: unknown }).headingFont;
  const headingFont: "sans" | "display" | "serif" | undefined =
    headingFontRaw === "sans" || headingFontRaw === "display" || headingFontRaw === "serif"
      ? headingFontRaw
      : undefined;
  const motionRaw = (brand as { motion?: unknown }).motion;
  const motion: MotionLevel | undefined =
    typeof motionRaw === "string" && MOTION_LEVELS.includes(motionRaw as MotionLevel)
      ? (motionRaw as MotionLevel)
      : undefined;

  return {
    version: 1,
    locale,
    contentLocales: Array.isArray(raw.contentLocales)
      ? raw.contentLocales.filter((l) => typeof l === "string").slice(0, 4)
      : undefined,
    brand: {
      name: brand.name.slice(0, 80),
      tagline: typeof brand.tagline === "string" ? brand.tagline : "",
      logoText: typeof brand.logoText === "string" && brand.logoText ? brand.logoText.slice(0, 12) : brand.name.slice(0, 2).toUpperCase(),
      colors: {
        primary: hexColor(colors.primary) ?? "#6366F1",
        secondary: hexColor(colors.secondary) ?? "#22D3EE",
        bg: hexColor(colors.bg) ?? (theme === "dark" ? "#0C0C14" : "#FBFAF7"),
        surface: hexColor(colors.surface) ?? (theme === "dark" ? "#14141F" : "#FFFFFF"),
        text: hexColor(colors.text) ?? (theme === "dark" ? "#ECECF1" : "#1C1B22"),
        muted: hexColor(colors.muted) ?? (theme === "dark" ? "#9CA3AF" : "#6B7280"),
      },
      font,
      headingFont,
      motion,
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
