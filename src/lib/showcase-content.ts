import { readFileSync, readdirSync, existsSync } from "fs";
import path from "path";

/**
 * Showcase detail content (Showcase Factory).
 *
 * The 20 showcase micro-sites live in the sibling `showcases/` app (static
 * export). Each has a rich intro JSON under `content/showcase/<slug>.json`
 * written by `showcases/scripts/gen-sf-content.mjs` — real browser screenshots
 * live under `public/showcase/<slug>/`. This module is the read-side contract
 * for the public `/showcase/[slug]` intro pages; content stays out of the DB
 * and out of component code.
 */

export type ShowcaseDetail = {
  id: string;
  brand: string;
  industry: string;
  lang: "fa" | "en";
  accent: string;
  tagline: string;
  story: string;
  designDirection: string;
  features: string[];
  pages: string[];
  tech: string[];
  /** Public demo URL once the static export is deployed; empty until then. */
  demoUrl: string;
  shots: {
    home: string;
    shot1: string;
    shot2: string;
    mobile: string;
  } | null;
};

const CONTENT_DIR = path.join(process.cwd(), "content", "showcase");

function parseDetail(raw: string): ShowcaseDetail | null {
  try {
    const j = JSON.parse(raw) as Partial<ShowcaseDetail>;
    if (!j.id || !j.brand || !j.industry || !j.tagline || !j.story) return null;
    return {
      id: j.id,
      brand: j.brand,
      industry: j.industry,
      lang: j.lang === "en" ? "en" : "fa",
      accent: typeof j.accent === "string" ? j.accent : "#666666",
      tagline: j.tagline,
      story: j.story,
      designDirection: typeof j.designDirection === "string" ? j.designDirection : "",
      features: Array.isArray(j.features) ? j.features.filter((f) => typeof f === "string") : [],
      pages: Array.isArray(j.pages) ? j.pages.filter((p) => typeof p === "string") : [],
      tech: Array.isArray(j.tech) ? j.tech.filter((t) => typeof t === "string") : [],
      demoUrl: typeof j.demoUrl === "string" ? j.demoUrl : "",
      shots:
        j.shots && typeof j.shots.home === "string"
          ? { home: j.shots.home, shot1: j.shots.shot1 ?? "", shot2: j.shots.shot2 ?? "", mobile: j.shots.mobile ?? "" }
          : null,
    };
  } catch {
    return null;
  }
}

/** All showcase details that have a content JSON (sorted by id). */
export function getAllShowcaseDetails(): ShowcaseDetail[] {
  if (!existsSync(CONTENT_DIR)) return [];
  const out: ShowcaseDetail[] = [];
  for (const f of readdirSync(CONTENT_DIR)) {
    if (!f.endsWith(".json")) continue;
    try {
      const d = parseDetail(readFileSync(path.join(CONTENT_DIR, f), "utf8"));
      if (d) out.push(d);
    } catch {
      // unreadable file — skip, never fail the grid because of one bad JSON
    }
  }
  return out.sort((a, b) => a.id.localeCompare(b.id));
}

/** One detail by slug; null when missing/invalid. */
export function getShowcaseDetail(slug: string): ShowcaseDetail | null {
  if (!/^[a-z0-9-]{2,64}$/.test(slug)) return null;
  const file = path.join(CONTENT_DIR, `${slug}.json`);
  if (!existsSync(file)) return null;
  try {
    return parseDetail(readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

/** Slugs that have a full detail page (used to make grid cards clickable). */
export function getShowcaseDetailSlugs(): Set<string> {
  return new Set(getAllShowcaseDetails().map((d) => d.id));
}

/** Home-cover map for grid cards: slug → cover image URL (or null). */
export function getShowcaseCovers(): Map<string, string> {
  const map = new Map<string, string>();
  for (const d of getAllShowcaseDetails()) {
    if (d.shots?.home) map.set(d.id, d.shots.home);
  }
  return map;
}
