// Structural diff between two SiteSpec versions (Phase 5 — roadmap:
// "versioning پیشرفته: تاریخچه‌ی کامل نسخه‌ها با diff"). Pure function —
// nothing here touches the DB. The output is a flat list of human-readable
// changes, grouped by kind, that the dashboard renders directly (including
// Persian labels via i18n keys computed client-side).

import type { SiteSpec } from "@/modules/ai-gateway/spec";

export type SpecChangeKind =
  | "brand"
  | "design"
  | "nav"
  | "footer"
  | "contentTypes"
  | "pageAdded"
  | "pageRemoved"
  | "sectionAdded"
  | "sectionRemoved"
  | "sectionMoved"
  | "sectionChanged"
  | "seoChanged";

export type SpecChange = {
  kind: SpecChangeKind;
  /** Human-readable path, e.g. `home / hero #hero-a1b2`. */
  path: string;
  /** Extra payload for the UI (e.g. old → new value). */
  detail?: string;
};

const fmtColor = (spec: SiteSpec) =>
  `${spec.brand.colors.primary} / ${spec.brand.colors.secondary}`;

function sectionPath(pageSlug: string, sectionId: string, type?: string): string {
  return `${pageSlug} / ${type ? `${type} ` : ""}#${sectionId}`;
}

function bodySignature(section: { props: Record<string, unknown>; variant?: string }): string {
  const parts: string[] = [];
  if (typeof section.props.title === "string") parts.push(section.props.title);
  if (typeof section.props.subtitle === "string") parts.push(section.props.subtitle);
  if (Array.isArray(section.props.body)) {
    parts.push((section.props.body as unknown[]).map((b) => String(b)).join("\n"));
  }
  if (Array.isArray(section.props.items)) {
    parts.push(JSON.stringify(section.props.items));
  }
  if (Array.isArray(section.props.plans)) {
    parts.push(JSON.stringify(section.props.plans));
  }
  if (section.variant) parts.push(`variant:${section.variant}`);
  return parts.join("\u0001");
}

const eqSet = (a: string[], b: string[]) =>
  a.length === b.length && a.every((x, i) => x === b[i]);

/**
 * Diff spec A → spec B (A = older, B = newer). Pages are matched by slug,
 * sections by id; everything else is compared structurally.
 */
export function diffSpecs(a: SiteSpec, b: SiteSpec): SpecChange[] {
  const changes: SpecChange[] = [];

  // ---- brand / design ----
  if (fmtColor(a) !== fmtColor(b)) {
    changes.push({ kind: "brand", path: "brand.colors", detail: `${fmtColor(a)} → ${fmtColor(b)}` });
  }
  if (a.brand.theme !== b.brand.theme) {
    changes.push({ kind: "brand", path: "brand.theme", detail: `${a.brand.theme} → ${b.brand.theme}` });
  }
  if (a.brand.font !== b.brand.font) {
    changes.push({ kind: "brand", path: "brand.font", detail: `${a.brand.font} → ${b.brand.font}` });
  }
  const da = JSON.stringify(a.design ?? null);
  const db_ = JSON.stringify(b.design ?? null);
  if (da !== db_) {
    changes.push({ kind: "design", path: "design", detail: `${da} → ${db_}` });
  }
  if (JSON.stringify(a.brand.tagline) !== JSON.stringify(b.brand.tagline)) {
    changes.push({ kind: "brand", path: "brand.tagline", detail: `${a.brand.tagline} → ${b.brand.tagline}` });
  }

  // ---- nav ----
  const navA = a.nav.map((n) => `${n.pageSlug}:${n.label}`);
  const navB = b.nav.map((n) => `${n.pageSlug}:${n.label}`);
  if (!eqSet(navA, navB)) {
    changes.push({ kind: "nav", path: "nav", detail: `${navA.length} → ${navB.length} items` });
  }

  // ---- pages ----
  const aBySlug = new Map(a.pages.map((p) => [p.slug, p]));
  const bBySlug = new Map(b.pages.map((p) => [p.slug, p]));
  for (const [slug, page] of bBySlug) {
    if (!aBySlug.has(slug)) changes.push({ kind: "pageAdded", path: slug, detail: `${page.sections.length} sections` });
  }
  for (const [slug, page] of aBySlug) {
    if (!bBySlug.has(slug)) changes.push({ kind: "pageRemoved", path: slug, detail: `${page.sections.length} sections` });
  }

  for (const [slug, pageB] of bBySlug) {
    const pageA = aBySlug.get(slug);
    if (!pageA) continue;

    // SEO
    const seoA = JSON.stringify(pageA.seo ?? null);
    const seoB = JSON.stringify(pageB.seo ?? null);
    if (seoA !== seoB) changes.push({ kind: "seoChanged", path: `${slug} / seo` });

    // sections
    const aSecs = new Map(pageA.sections.map((s) => [s.id, s]));
    const bSecs = new Map(pageB.sections.map((s) => [s.id, s]));
    for (const [id, secB] of bSecs) {
      if (!aSecs.has(id)) changes.push({ kind: "sectionAdded", path: sectionPath(slug, id, secB.type) });
    }
    for (const [id, secA] of aSecs) {
      if (!bSecs.has(id)) changes.push({ kind: "sectionRemoved", path: sectionPath(slug, id, secA.type) });
    }
    for (const [id, secB] of bSecs) {
      const secA = aSecs.get(id);
      if (!secA) continue;
      const before = bodySignature(secA);
      const after = bodySignature(secB);
      if (before !== after) {
        changes.push({ kind: "sectionChanged", path: sectionPath(slug, id, secB.type) });
        continue;
      }
      // Same content — did its POSITION move?
      const idxA = pageA.sections.findIndex((s) => s.id === id);
      const idxB = pageB.sections.findIndex((s) => s.id === id);
      if (idxA !== idxB) {
        changes.push({ kind: "sectionMoved", path: sectionPath(slug, id, secB.type), detail: `${idxA + 1} → ${idxB + 1}` });
      }
    }
  }

  // ---- contentTypes ----
  const ctA = a.contentTypes ?? [];
  const ctB = b.contentTypes ?? [];
  if (ctA.length !== ctB.length || ctA.some((ct, i) => ct.name !== ctB[i]?.name || JSON.stringify(ct.items) !== JSON.stringify(ctB[i]?.items))) {
    changes.push({ kind: "contentTypes", path: "contentTypes", detail: `${ctA.length} → ${ctB.length} types` });
  }

  // ---- footer ----
  if (JSON.stringify(a.footer) !== JSON.stringify(b.footer)) {
    changes.push({ kind: "footer", path: "footer" });
  }

  return changes;
}
