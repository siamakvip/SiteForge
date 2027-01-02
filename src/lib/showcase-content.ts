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
  /** Latin brand name shown in the EN locale (Persian brands otherwise). */
  brandEn: string;
  industry: string;
  lang: "fa" | "en";
  accent: string;
  tagline: string;
  story: string;
  designDirection: string;
  features: string[];
  pages: string[];
  tech: string[];
  /** Opposite-locale intro copy (en sites carry fa, fa sites carry en). */
  translations: { fa?: ShowcaseTranslation; en?: ShowcaseTranslation };
  /** Public demo URL once the static export is deployed; empty until then. */
  demoUrl: string;
  /** 0.20.0: the same demo BUILT in the opposite locale (self-hosted alt
   * tree); empty when the demo is single-language. fa sites → /demos/en/<id>/,
   * en sites → /demos/fa/<id>/. */
  demoUrlAlt: string;
  /** Route list of the alt tree (used for the opposite-locale pages chips). */
  pagesAlt: string[];
  /** Real browser screenshots of the alt tree (same filenames with alt- prefix). */
  shotsAlt: {
    home: string;
    shot1: string;
    shot2: string;
    mobile: string;
  } | null;
  shots: {
    home: string;
    shot1: string;
    shot2: string;
    mobile: string;
  } | null;
};

/** Localizable intro copy of a showcase site. */
export type ShowcaseTranslation = {
  industry: string;
  tagline: string;
  story: string;
  designDirection: string;
  features: string[];
  /** Localized tag chips for the grid card and its filter. */
  tags?: string[];
};

/** Detail fields resolved for the current locale (native copy as fallback). */
export type LocalizedShowcaseDetail = ShowcaseDetail & {
  /** Whether the copy shown is the site's own language (true) or a translation (false). */
  nativeCopy: boolean;
};

/** Resolve intro copy per locale: native fields when locale === site lang,
 * otherwise the opposite-locale translation block; fall back to native copy
 * when a translation block is missing (older JSON). 0.20.0: for the
 * opposite locale the DEMO URL, screenshots and route list also switch to
 * the bilingual alt tree, so an EN visitor sees the EN-built demo and its
 * EN screenshots, never a Persian demo with English captions. */
export function localizeShowcaseDetail(
  d: ShowcaseDetail,
  locale: string
): LocalizedShowcaseDetail {
  const wantsEn = locale === "en";
  const nativeIsEn = d.lang === "en";
  if (wantsEn === nativeIsEn) return { ...d, nativeCopy: true };
  const tr = wantsEn ? d.translations.en : d.translations.fa;
  const alt = (v: string, a: string) => a || v; // alt value when present
  return {
    ...d,
    brand: wantsEn && d.brandEn ? d.brandEn : d.brand,
    industry: tr?.industry || d.industry,
    tagline: tr?.tagline || d.tagline,
    story: tr?.story || d.story,
    designDirection: tr?.designDirection || d.designDirection,
    features: tr?.features?.length ? tr.features : d.features,
    demoUrl: alt(d.demoUrl, d.demoUrlAlt),
    shots: d.shotsAlt || d.shots,
    pages: d.pagesAlt.length ? d.pagesAlt : d.pages,
    nativeCopy: false,
  };
}

/** Languages a demo is actually BUILT in (0.20.0: bilingual demos list both,
 * so the grid shows them on every locale; single-language demos keep one). */
export function showcaseLangs(d: ShowcaseDetail): Array<"fa" | "en"> {
  return d.demoUrlAlt ? ["fa", "en"] : [d.lang];
}

/** Localized tags for a detail: translation block tags when present, else native DB tags. */
export function localizedTags(
  d: ShowcaseDetail,
  locale: string,
  fallback: string
): string[] {
  const wantsEn = locale === "en";
  const nativeIsEn = d.lang === "en";
  const tr = wantsEn === nativeIsEn ? undefined : wantsEn ? d.translations.en : d.translations.fa;
  if (tr?.tags?.length) return tr.tags;
  return fallback
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
}

const CONTENT_DIR = path.join(process.cwd(), "content", "showcase");

function isTranslation(v: unknown): v is ShowcaseTranslation {
  if (!v || typeof v !== "object") return false;
  const t = v as Partial<ShowcaseTranslation>;
  return typeof t.tagline === "string" && typeof t.story === "string";
}

function parseTags(v: unknown): string[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const tags = v.filter((x): x is string => typeof x === "string" && x.trim() !== "");
  return tags.length ? tags : undefined;
}

function parseDetail(raw: string): ShowcaseDetail | null {
  try {
    const j = JSON.parse(raw) as Partial<ShowcaseDetail>;
    if (!j.id || !j.brand || !j.industry || !j.tagline || !j.story) return null;
    return {
      id: j.id,
      brand: j.brand,
      brandEn: typeof j.brandEn === "string" ? j.brandEn : "",
      industry: j.industry,
      lang: j.lang === "en" ? "en" : "fa",
      accent: typeof j.accent === "string" ? j.accent : "#666666",
      tagline: j.tagline,
      story: j.story,
      designDirection: typeof j.designDirection === "string" ? j.designDirection : "",
      features: Array.isArray(j.features) ? j.features.filter((f) => typeof f === "string") : [],
      pages: Array.isArray(j.pages) ? j.pages.filter((p) => typeof p === "string") : [],
      tech: Array.isArray(j.tech) ? j.tech.filter((t) => typeof t === "string") : [],
      translations:
        j.translations && typeof j.translations === "object"
          ? {
              fa: isTranslation(j.translations.fa)
                ? { ...j.translations.fa, tags: parseTags(j.translations.fa.tags) }
                : undefined,
              en: isTranslation(j.translations.en)
                ? { ...j.translations.en, tags: parseTags(j.translations.en.tags) }
                : undefined,
            }
          : {},
      demoUrl: typeof j.demoUrl === "string" ? j.demoUrl : "",
      demoUrlAlt: typeof j.demoUrlAlt === "string" ? j.demoUrlAlt : "",
      pagesAlt: Array.isArray(j.pagesAlt) ? j.pagesAlt.filter((p) => typeof p === "string") : [],
      shotsAlt:
        j.shotsAlt && typeof j.shotsAlt === "object" && typeof (j.shotsAlt as { home?: unknown }).home === "string"
          ? {
              home: j.shotsAlt.home,
              shot1: j.shotsAlt.shot1 ?? "",
              shot2: j.shotsAlt.shot2 ?? "",
              mobile: j.shotsAlt.mobile ?? "",
            }
          : null,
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

/** Home-cover map for grid cards: slug → cover image URL for the given
 * locale (0.20.0: opposite-locale cards show the alt-tree cover when the
 * demo is bilingual). Called without a locale → native covers. */
export function getShowcaseCovers(locale?: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const d of getAllShowcaseDetails()) {
    if (!d.shots?.home) continue;
    const wantsAlt = !!locale && locale !== d.lang && !!d.shotsAlt?.home;
    map.set(d.id, wantsAlt ? d.shotsAlt!.home : d.shots.home);
  }
  return map;
}
