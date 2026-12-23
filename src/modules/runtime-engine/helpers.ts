// Runtime engine shared helpers: prop accessors, fonts, gradients, variants.

import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { SECTION_VARIANTS } from "@/modules/ai-gateway/spec";
import { hashStr } from "@/modules/ai-gateway/mock/generate-site-spec";

/**
 * Resolve a section's layout variant. Unknown/missing ids fall back to the
 * FIRST whitelist entry — which is always the pre-variants default layout,
 * so old specs render exactly as before.
 */
export function sectionVariant(section: SiteSpecSection): string {
  const allowed = SECTION_VARIANTS[section.type];
  return section.variant && allowed.includes(section.variant) ? section.variant : allowed[0];
}

export function getStr(section: SiteSpecSection, key: string, fallback = ""): string {
  const v = section.props[key];
  return typeof v === "string" ? v : fallback;
}

export function getStrList(section: SiteSpecSection, key: string): string[] {
  const v = section.props[key];
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}

export function getObjList(section: SiteSpecSection, key: string): Record<string, unknown>[] {
  const v = section.props[key];
  return Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => typeof x === "object" && x !== null) : [];
}

export function itemStr(item: Record<string, unknown>, key: string, fallback = ""): string {
  const v = item[key];
  return typeof v === "string" ? v : fallback;
}

export function fontStack(font: SiteSpec["brand"]["font"], locale: SiteSpec["locale"]): string {
  if (locale === "fa") return `"Vazirmatn", ui-sans-serif, system-ui, sans-serif`;
  switch (font) {
    case "elegant":
      return `"Georgia", "Times New Roman", serif`;
    case "classic":
      return `"Lora", "Georgia", "Times New Roman", serif`;
    default:
      return `"Inter", ui-sans-serif, system-ui, sans-serif`;
  }
}

export function headingStack(
  font: SiteSpec["brand"]["font"],
  locale: SiteSpec["locale"],
  headingFont?: SiteSpec["brand"]["headingFont"]
): string {
  if (locale === "fa") return `"Vazirmatn", ui-sans-serif, system-ui, sans-serif`;
  switch (headingFont) {
    case "display":
      return `"Space Grotesk", "Inter", ui-sans-serif, system-ui, sans-serif`;
    case "serif":
      return `"Playfair Display", "Georgia", "Times New Roman", serif`;
    case "sans":
      return `"Inter", ui-sans-serif, system-ui, sans-serif`;
    default:
      break;
  }
  switch (font) {
    case "elegant":
    case "classic":
      return `"Playfair Display", "Georgia", "Times New Roman", serif`;
    default:
      return `"Inter", ui-sans-serif, system-ui, sans-serif`;
  }
}

// Deterministic gradient placeholder for image slots (no external images).
export function gradientFor(seed: string, spec: SiteSpec, index = 0): string {
  const h = hashStr(seed + String(index));
  const angles = [135, 160, 120, 150, 200, 45];
  const hueShift = (h % 40) - 20;
  return `linear-gradient(${angles[h % angles.length]}deg, ${spec.brand.colors.primary}, ${spec.brand.colors.secondary} ${50 + hueShift}%, ${shiftColor(spec.brand.colors.primary, -30)})`;
}

function shiftColor(hex: string, amount: number): string {
  const m = hex.replace("#", "");
  if (m.length !== 6) return hex;
  const num = parseInt(m, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 255) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 255) + amount));
  const b = Math.min(255, Math.max(0, (num & 255) + amount));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

export function themeVars(spec: SiteSpec): React.CSSProperties {
  return {
    ["--sf-primary" as string]: spec.brand.colors.primary,
    ["--sf-secondary" as string]: spec.brand.colors.secondary,
    ["--sf-bg" as string]: spec.brand.colors.bg,
    ["--sf-surface" as string]: spec.brand.colors.surface,
    ["--sf-text" as string]: spec.brand.colors.text,
    ["--sf-muted" as string]: spec.brand.colors.muted,
    ["--sf-font-heading" as string]: headingStack(spec.brand.font, spec.locale, spec.brand.headingFont),
    background: spec.brand.colors.bg,
    color: spec.brand.colors.text,
    fontFamily: fontStack(spec.brand.font, spec.locale),
  } as React.CSSProperties;
}

export function surfaceStyle(spec: SiteSpec): React.CSSProperties {
  return {
    background: spec.brand.colors.surface,
    border: `1px solid ${hexAlpha(spec.brand.colors.muted, 0.18)}`,
  };
}

export function hexAlpha(hex: string, alpha: number): string {
  const m = hex.replace("#", "");
  if (m.length !== 6) return `rgba(0,0,0,${alpha})`;
  const num = parseInt(m, 16);
  return `rgba(${(num >> 16) & 255},${(num >> 8) & 255},${num & 255},${alpha})`;
}
