// Domain NAME SUGGESTIONS — deterministic, no-AI rule engine behind the
// NameSuggester INTERFACE so an AI generator can be added later without
// touching the search service or UI (spec section 2-B).
//
// The suggester only produces CANDIDATES; availability + pricing are checked
// afterwards by search-service against the active adapter.

export type SuggestInput = {
  brand: string;
  industry?: string;
  keywords?: string[];
  /** "en" | "fa" — affects transliteration + pattern selection. */
  locale?: string;
  /** Desired TLDs (no dot). Empty → the default shortlist. */
  tlds?: string[];
  /** Max candidates returned. */
  limit?: number;
};

export type SuggestCandidate = {
  /** Full domain candidate WITHOUT the leading dot (punycode-safe ascii). */
  name: string;
  pattern: string;
};

export interface NameSuggester {
  suggest(input: SuggestInput): SuggestCandidate[];
}

// ---------- Persian → latin transliteration (rough, brand-name grade) ----------

const FA_TO_LATIN: Record<string, string> = {
  "ا": "a", "آ": "a", "ب": "b", "پ": "p", "ت": "t", "ث": "s", "ج": "j",
  "چ": "ch", "ح": "h", "خ": "kh", "د": "d", "ذ": "z", "ر": "r", "ز": "z",
  "ژ": "zh", "س": "s", "ش": "sh", "ص": "s", "ض": "z", "ط": "t", "ظ": "z",
  "ع": "a", "غ": "gh", "ف": "f", "ق": "gh", "ک": "k", "گ": "g", "ل": "l",
  "م": "m", "ن": "n", "و": "v", "ه": "h", "ی": "i", "ئ": "i", "ء": "",
  "ة": "h", "ي": "i", "ك": "k",
};

export function transliterateFa(input: string): string {
  return input
    .split("")
    .map((ch) => FA_TO_LATIN[ch] ?? ch)
    .join("");
}

// ---------- industry keyword dictionary (small, honest, extensible) ----------

const INDUSTRY_KEYWORDS: Record<string, string[]> = {
  restaurant: ["food", "grill", "dine", "kitchen"],
  cafe: ["coffee", "brew", "cafe", "roast"],
  shop: ["shop", "store", "market", "boutique"],
  clinic: ["clinic", "med", "health", "care"],
  lawyer: ["legal", "law", "advocate"],
  agency: ["studio", "agency", "media", "brand"],
  tech: ["app", "soft", "tech", "labs", "dev"],
  "real-estate": ["homes", "estate", "realtor", "property"],
  beauty: ["beauty", "salon", "style"],
  fitness: ["fit", "gym", "strong"],
  blog: ["blog", "daily", "journal"],
  photo: ["photo", "lens", "shot"],
  travel: ["travel", "trip", "tour"],
  construction: ["build", "construct", "structure"],
  education: ["learn", "academy", "edu"],
};

const DEFAULT_TLDS = ["com", "net", "io", "co", "app"];

const BRAND_PREFIXES = ["get", "try", "go"];
const BRAND_SUFFIXES = ["app", "hq", "now", "site"];

/** Latin-safe brand token (what the combiner works with). */
export function normalizeBrandToken(brand: string, locale?: string): string {
  let v = (locale === "fa" ? transliterateFa(brand) : brand).toLowerCase().trim();
  v = v.replace(/[^a-z0-9]+/g, "");
  return v.slice(0, 20);
}

/**
 * Deterministic combination engine:
 *   brand+tld, kw+brand, brand+kw, prefix+brand, brand+suffix,
 *   brand + tld-word (" getApp"), hyphen only as a last resort.
 * Invalid combos (too short/long, bad labels) are dropped; duplicates removed.
 */
export class RuleBasedSuggester implements NameSuggester {
  suggest(input: SuggestInput): SuggestCandidate[] {
    const brand = normalizeBrandToken(input.brand, input.locale);
    if (brand.length < 2) return [];

    const kws: string[] = [];
    for (const raw of [input.industry ?? "", ...(input.keywords ?? [])]) {
      const norm = normalizeBrandToken(raw);
      if (norm.length >= 2) kws.push(norm);
    }
    const dict = input.industry ? INDUSTRY_KEYWORDS[input.industry.toLowerCase()] ?? [] : [];
    kws.push(...dict.filter((k) => !kws.includes(k)));

    const tlds = (input.tlds?.length ? input.tlds : DEFAULT_TLDS)
      .map((t) => t.toLowerCase().replace(/^\./, "").replace(/[^a-z]/g, ""))
      .filter((t) => /^[a-z]{2,24}$/.test(t))
      .slice(0, 6);

    const combos: { name: string; pattern: string }[] = [];
    const push = (sld: string, tld: string, pattern: string) => {
      combos.push({ name: `${sld}.${tld}`, pattern });
    };

    for (const tld of tlds) {
      push(brand, tld, "brand-tld");
      for (const kw of kws.slice(0, 4)) {
        push(kw + brand, tld, "kw+brand");
        push(brand + kw, tld, "brand+kw");
      }
      for (const pre of BRAND_PREFIXES.slice(0, 2)) push(pre + brand, tld, "prefix+brand");
      for (const suf of BRAND_SUFFIXES.slice(0, 2)) push(brand + suf, tld, "brand+suffix");
    }

    // Dedupe + sanity (label shape, length, no leading/trailing dash issues —
    // the combiner only emits [a-z0-9] tokens so LABEL_RE holds by construction).
    const seen = new Set<string>();
    const out: SuggestCandidate[] = [];
    for (const c of combos) {
      if (seen.has(c.name)) continue;
      seen.add(c.name);
      const labels = c.name.split(".");
      const okShape =
        labels.length === 2 &&
        labels[0].length >= 2 &&
        labels[0].length <= 63 &&
        c.name.length <= 253 &&
        /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(labels[0]);
      if (okShape) out.push(c);
      if (out.length >= (input.limit ?? 24)) break;
    }
    return out;
  }
}
