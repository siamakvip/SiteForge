// Deterministic language-consistency guard (bug fix 2026-12-27).
//
// Live incident: an ENGLISH site was generated from a Persian brief and the
// model leaked brief-language text into STRUCTURAL labels — the dashboard
// then showed Persian type tabs ("یادداشت‌ها (0)") on the English UI. The
// plan prompt already orders every string into the site's content locale;
// this guard makes that order ENFORCEABLE: it detects script mismatches
// deterministically (letter-ratio per string, no AI involved) and
// gatewayPlan uses the result for ONE bounded repair retry with explicit
// per-field feedback.
//
// Pure module — no db, no AI calls, never throws.

import type { SiteSpec } from "@/modules/ai-gateway/spec";
import type { BlueprintWidgetRef } from "@/modules/ai-gateway/blueprint";

export type LocaleIssue = { path: string; text: string };

const ARABIC_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g;
const LATIN_RE = /[A-Za-z\u00C0-\u024F]/g;
const MAX_ISSUES = 40;
const FEEDBACK_ITEMS = 20;
const TEXT_CLIP = 60;

/** Props keys whose values are identifiers/refs — never prose. */
const SKIP_PROP_KEYS = new Set([
  "href", "src", "url", "slug", "pagePath", "image", "logo", "logoRef",
  "email", "phone", "id", "color", "colors", "icon", "date", "name",
]);

/**
 * True when `text` is written substantially in the WRONG script for `locale`.
 * Tolerant of numbers/punctuation/short loanwords: a string needs ≥2 letters
 * and ≥30% foreign-script letters to count as mixed.
 */
export function scriptMismatch(text: string, locale: string): boolean {
  const arabic = (text.match(ARABIC_RE) ?? []).length;
  const latin = (text.match(LATIN_RE) ?? []).length;
  const letters = arabic + latin;
  if (letters < 2) return false;
  // en (and every future latin-script locale) expects latin; fa expects arabic.
  const expected = locale === "fa" ? arabic : latin;
  return expected / letters < 0.7;
}

function isRefLike(s: string): boolean {
  return (
    s.startsWith("sf-media:") ||
    s.startsWith("/api/") ||
    s.startsWith("http://") ||
    s.startsWith("https://") ||
    s.startsWith("mailto:") ||
    s.startsWith("tel:") ||
    s.startsWith("#") ||
    /^#[0-9a-fA-F]{3,8}$/.test(s)
  );
}

function clip(s: string): string {
  return s.length > TEXT_CLIP ? `${s.slice(0, TEXT_CLIP)}…` : s;
}

function walkProps(
  node: unknown,
  path: string,
  depth: number,
  visit: (path: string, value: unknown) => void
): void {
  if (depth > 5) return;
  if (typeof node === "string") {
    visit(path, node);
    return;
  }
  if (Array.isArray(node)) {
    node.forEach((v, i) => walkProps(v, `${path}[${i}]`, depth + 1, visit));
    return;
  }
  if (node && typeof node === "object") {
    for (const [k, v] of Object.entries(node)) {
      if (SKIP_PROP_KEYS.has(k)) continue;
      walkProps(v, path ? `${path}.${k}` : k, depth + 1, visit);
    }
  }
}

/**
 * Collect every structural string whose script does not match the site's
 * content locale. Checked: brand.tagline, nav labels, page titles/navLabel,
 * per-page seo (incl. og), content-type + field labels, footer labels, and
 * widget instance prop text (slides, FAQ items, headlines…).
 *
 * brand.name is deliberately EXEMPT: a real business name legitimately keeps
 * its original script on a site in another language.
 */
export function collectLocaleIssues(
  spec: SiteSpec,
  widgets: BlueprintWidgetRef[] = []
): LocaleIssue[] {
  const locale = spec.locale;
  const issues: LocaleIssue[] = [];

  function check(path: string, text: unknown): void {
    if (issues.length >= MAX_ISSUES) return;
    if (typeof text !== "string" || text.length < 2) return;
    if (isRefLike(text)) return;
    if (scriptMismatch(text, locale)) issues.push({ path, text: clip(text) });
  }

  check("brand.tagline", spec.brand.tagline);
  spec.nav.forEach((n, i) => check(`nav[${i}].label`, n.label));
  spec.pages.forEach((page, pi) => {
    check(`pages[${pi}].title`, page.title);
    check(`pages[${pi}].navLabel`, page.navLabel);
    check(`pages[${pi}].seo.title`, page.seo?.title);
    check(`pages[${pi}].seo.description`, page.seo?.description);
    check(`pages[${pi}].seo.ogTitle`, page.seo?.ogTitle);
    check(`pages[${pi}].seo.ogDescription`, page.seo?.ogDescription);
  });
  (spec.contentTypes ?? []).forEach((ct, ci) => {
    check(`contentTypes[${ci}].label`, ct.label);
    ct.fields.forEach((f, fi) => check(`contentTypes[${ci}].fields[${fi}].label`, f.label));
  });
  spec.footer.columns.forEach((col, ci) => {
    check(`footer.columns[${ci}].title`, col.title);
    col.links.forEach((l, li) => check(`footer.columns[${ci}].links[${li}].label`, l.label));
  });

  widgets.forEach((w, wi) => {
    walkProps(w.props, "props", 0, (p, v) => check(`widgets[${wi}].${p}`, v));
  });

  return issues;
}

/**
 * Self-contained repair feedback appended to the plan user prompt on the ONE
 * retry: the model sees the intake again plus this block.
 */
export function planLocaleFeedback(issues: LocaleIssue[], locale: string): string {
  const lines = issues
    .slice(0, FEEDBACK_ITEMS)
    .map((i) => `- ${i.path}: "${i.text}"`)
    .join("\n");
  const more = issues.length > FEEDBACK_ITEMS ? `\n(+ ${issues.length - FEEDBACK_ITEMS} more)` : "";
  return [
    "LANGUAGE CONSISTENCY FIX REQUIRED.",
    `The site's content locale is "${locale}", but the JSON produced for this exact request writes the following strings in the WRONG language (script-based detection):`,
    lines + more,
    `Regenerate the COMPLETE corrected JSON in the same shape, rewriting every listed string — and every other string like them — in ${locale}.`,
    "Keep everything else EXACTLY as before: same pages, slugs, section ids/types/variants, design tokens, content types and widget placements. Only brand.name may keep a different script.",
  ].join("\n");
}
