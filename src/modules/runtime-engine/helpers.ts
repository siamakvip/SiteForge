// Runtime engine shared helpers: prop accessors, fonts, gradients.

import type { SiteSpec, SiteSpecSection, SiteSpecDesign } from "@/modules/ai-gateway/spec";
import { DEFAULT_DESIGN } from "@/modules/ai-gateway/spec";
import { hashStr } from "@/modules/ai-gateway/mock/generate-site-spec";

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

// Phase 1 (problem 14): the three font stocks are now visually DISTINCT.
// - modern  → Inter (sans) for everything
// - elegant → Playfair Display (display serif) headings + Inter body
// - classic → Lora (text serif) headings + Georgia body
// Persian stays on Vazirmatn (the only loaded FA face); elegant/classic FA
// headings are differentiated by weight/style (see headingStyle below).
export function fontStack(font: SiteSpec["brand"]["font"], locale: SiteSpec["locale"]): string {
  if (locale === "fa") return `"Vazirmatn", ui-sans-serif, system-ui, sans-serif`;
  switch (font) {
    case "elegant":
      return `"Inter", ui-sans-serif, system-ui, sans-serif`;
    case "classic":
      return `"Georgia", "Lora", "Times New Roman", serif`;
    default:
      return `"Inter", ui-sans-serif, system-ui, sans-serif`;
  }
}

export function headingStack(font: SiteSpec["brand"]["font"], locale: SiteSpec["locale"]): string {
  if (locale === "fa") return `"Vazirmatn", ui-sans-serif, system-ui, sans-serif`;
  switch (font) {
    case "elegant":
      return `"Playfair Display", "Georgia", serif`;
    case "classic":
      return `"Lora", "Georgia", "Times New Roman", serif`;
    default:
      return `"Inter", ui-sans-serif, system-ui, sans-serif`;
  }
}

/** Extra heading treatment so font stocks differ even inside one script. */
export function headingStyle(font: SiteSpec["brand"]["font"], locale: SiteSpec["locale"]): React.CSSProperties {
  if (locale === "fa") {
    // Only one FA face is loaded (Vazirmatn) — elegant/classic FA are
    // distinguished by weight/tracking instead of family.
    switch (font) {
      case "elegant":
        return { fontWeight: 600, letterSpacing: "0.01em" };
      case "classic":
        return { fontWeight: 700, letterSpacing: "0" };
      default:
        return { fontWeight: 800, letterSpacing: "-0.01em" };
    }
  }
  switch (font) {
    case "elegant":
      return { fontWeight: 600, letterSpacing: "0" };
    case "classic":
      return { fontWeight: 700, letterSpacing: "0.01em" };
    default:
      return { fontWeight: 800, letterSpacing: "-0.02em" };
  }
}

export function designOf(spec: SiteSpec): SiteSpecDesign {
  return spec.design ?? DEFAULT_DESIGN;
}

/** px radius for the given token scale. */
export function radiusOf(spec: SiteSpec, size: "sm" | "md" | "lg"): number {
  const d = designOf(spec);
  switch (d.radius) {
    case "sharp":
      return size === "lg" ? 2 : size === "md" ? 2 : 0;
    case "rounded":
      return size === "lg" ? 28 : size === "md" ? 20 : 12;
    default: // soft
      return size === "lg" ? 16 : size === "md" ? 12 : 8;
  }
}

/** Section vertical padding (px) from the density token. */
export function sectionPad(spec: SiteSpec): { y: number; yLg: number; gap: number } {
  switch (designOf(spec).density) {
    case "compact":
      return { y: 48, yLg: 64, gap: 20 };
    case "airy":
      return { y: 96, yLg: 144, gap: 40 };
    default:
      return { y: 64, yLg: 96, gap: 24 };
  }
}

/** Motion token → hover/entrance classes. Always returns a marker class so
 *  the active token is visible (and testable) in the rendered markup. */
export function motionClass(spec: SiteSpec): string {
  const m = designOf(spec).motion;
  switch (m) {
    case "none":
      return "sf-motion-none";
    case "expressive":
      return "sf-motion-expressive";
    default:
      return "sf-motion-subtle";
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
  const d = designOf(spec);
  const radiusPx = d.radius === "sharp" ? "2px" : d.radius === "rounded" ? "22px" : "12px";
  const pad = sectionPad(spec);
  return {
    ["--sf-primary" as string]: spec.brand.colors.primary,
    ["--sf-secondary" as string]: spec.brand.colors.secondary,
    ["--sf-bg" as string]: spec.brand.colors.bg,
    ["--sf-surface" as string]: spec.brand.colors.surface,
    ["--sf-text" as string]: spec.brand.colors.text,
    ["--sf-muted" as string]: spec.brand.colors.muted,
    ["--sf-radius" as string]: radiusPx,
    ["--sf-pad-y" as string]: `${pad.y}px`,
    ["--sf-pad-y-lg" as string]: `${pad.yLg}px`,
    background: spec.brand.colors.bg,
    color: spec.brand.colors.text,
    fontFamily: fontStack(spec.brand.font, spec.locale),
  } as React.CSSProperties;
}

/**
 * Primary button treatment from design.buttonStyle (Phase 1 — kills the
 * "one gradient button everywhere" cliché: solid / outline / gradient).
 */
export function primaryButtonStyle(spec: SiteSpec): React.CSSProperties {
  const c = spec.brand.colors;
  const style = designOf(spec).buttonStyle;
  switch (style) {
    case "solid":
      return {
        background: c.primary,
        color: pickContrast(c.primary),
        boxShadow: `0 8px 24px ${hexAlpha(c.primary, 0.3)}`,
      };
    case "outline":
      return {
        background: "transparent",
        color: c.text,
        border: `2px solid ${c.primary}`,
        boxShadow: "none",
      };
    default: // gradient
      return {
        background: `linear-gradient(90deg, ${c.primary}, ${c.secondary})`,
        color: "#FFFFFF",
        boxShadow: `0 10px 30px ${hexAlpha(c.primary, 0.35)}`,
      };
  }
}

/** Readable text color on top of an arbitrary background. */
export function pickContrast(hex: string): string {
  const m = hex.replace("#", "");
  if (m.length !== 6) return "#FFFFFF";
  const num = parseInt(m, 16);
  const luminance = (0.299 * ((num >> 16) & 255) + 0.587 * ((num >> 8) & 255) + 0.114 * (num & 255)) / 255;
  return luminance > 0.6 ? "#1C1B22" : "#FFFFFF";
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
