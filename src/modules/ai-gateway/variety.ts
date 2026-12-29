// VARIETY DEAL — anti-convergence for the PLAN stage.
//
// Generated sites converge: the same owner building three sites in a row gets
// three near-identical token sets (dark + modern + centered + gradient), the
// hallmark skill's "mirror test" failure. This module fingerprints the owner's
// recent blueprints and deals a VARIETY block into the plan user prompt: the
// planner must differ from the recent axes unless the brand genuinely demands
// otherwise. Pure functions — deterministic, unit-testable, no DB access.

import type { SiteBlueprint } from "./blueprint";
import type { SiteSpec } from "./spec";

/** The design axes one recent site consumed. */
export type RecentDesignFingerprint = {
  theme?: string;
  font?: string;
  density?: string;
  radius?: string;
  motion?: string;
  align?: string;
  buttonStyle?: string;
  /** The hero variant used on the home page (centered/split/minimal). */
  heroVariant?: string;
};

const AXIS_LABELS: Record<keyof Omit<RecentDesignFingerprint, never>, string> = {
  theme: "theme",
  font: "font pair",
  density: "density",
  radius: "radius",
  motion: "motion",
  align: "align",
  buttonStyle: "button style",
  heroVariant: "hero variant",
};

/** Lenient fingerprint off a stored SiteSpec JSON (jsonb-parsed shape; never
 *  throws — junk fields are simply absent). */
export function fingerprintOfSpec(specJson: unknown): RecentDesignFingerprint | null {
  if (typeof specJson !== "object" || specJson === null) return null;
  const raw = specJson as Record<string, unknown>;
  const design = (typeof raw.design === "object" && raw.design !== null ? raw.design : {}) as Record<string, unknown>;
  const brand = (typeof raw.brand === "object" && raw.brand !== null ? raw.brand : {}) as Record<string, unknown>;
  const fp: RecentDesignFingerprint = {};
  if (typeof brand.theme === "string") fp.theme = brand.theme;
  if (typeof brand.font === "string") fp.font = brand.font;
  for (const key of ["density", "radius", "motion", "align", "buttonStyle"] as const) {
    if (typeof design[key] === "string") fp[key] = design[key] as string;
  }
  // Hero variant: first hero section of the first page.
  const pages = Array.isArray(raw.pages) ? raw.pages : [];
  const first = pages.find(
    (p): p is Record<string, unknown> => typeof p === "object" && p !== null && Array.isArray((p as Record<string, unknown>).sections)
  );
  const sections = Array.isArray(first?.sections) ? (first!.sections as unknown[]) : [];
  const hero = sections.find(
    (s): s is Record<string, unknown> => typeof s === "object" && s !== null && (s as Record<string, unknown>).type === "hero"
  );
  if (typeof hero?.variant === "string") fp.heroVariant = hero.variant;
  return Object.keys(fp).length > 0 ? fp : null;
}

/** Fingerprint straight off a sanitized blueprint (used when a site row has a
 *  blueprint but its spec is the transitional mirror — both carry the tokens). */
export function fingerprintOfBlueprint(bp: SiteBlueprint): RecentDesignFingerprint {
  return {
    theme: bp.tokens.theme,
    font: bp.tokens.font,
    density: bp.tokens.design.density,
    radius: bp.tokens.design.radius,
    motion: bp.tokens.design.motion,
    align: bp.tokens.design.align,
    buttonStyle: bp.tokens.design.buttonStyle,
  };
}

function axisSummary(values: (string | undefined)[]): { counts: Map<string, number>; top: string | null } {
  const counts = new Map<string, number>();
  for (const v of values) {
    if (!v) continue;
    counts.set(v, (counts.get(v) ?? 0) + 1);
  }
  let top: string | null = null;
  let topCount = 0;
  for (const [v, n] of counts) {
    if (n > topCount) {
      top = v;
      topCount = n;
    }
  }
  return { counts, top: topCount >= 2 ? top : null };
}

/**
 * Build the VARIETY DEAL block for the plan user prompt.
 * - No recent sites → null (prompt stays identical to the pre-feature shape).
 * - Otherwise: lists the dominant recent axes and instructs the planner to
 *   differ on at least two of them (hero variant counts double — it is the
 *   most visible convergence signal), and to never reuse the recent palette
 *   temperature when the business type allows a choice.
 */
export function dealGuidance(recent: RecentDesignFingerprint[]): string | null {
  const usable = recent.filter((r) => r && Object.keys(r).length > 0);
  if (usable.length === 0) return null;
  const axes = Object.keys(AXIS_LABELS) as (keyof RecentDesignFingerprint)[];
  const dominated: string[] = [];
  const seenValues: string[] = [];
  for (const axis of axes) {
    const { counts, top } = axisSummary(usable.map((r) => r[axis]));
    if (top) dominated.push(`${AXIS_LABELS[axis]} "${top}" (${counts.get(top)} of ${usable.length} recent sites)`);
    for (const v of counts.keys()) if (!seenValues.includes(`${axis}:${v}`)) seenValues.push(`${axis}:${v}`);
  }
  const lines = [
    `VARIETY DEAL — the same owner recently built ${usable.length} site(s) on this platform. Their design axes were:`,
    ...dominated.map((d) => `- repeatedly used: ${d}`),
    "This new site MUST differ from that recent run on at least TWO of these axes (theme, font pair, density, radius, motion, align, button style, hero variant) — hero variant counts double. Differ ONLY where the business type and intake.brandNotes allow it: a brand note pinning a color or a clinic needing soft radii wins over variety. Do not vary randomly — pick the combination that fits THIS business best among the non-recent options.",
  ];
  return lines.join("\n");
}
