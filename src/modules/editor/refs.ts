// Editor element references (roadmap V8 — Visual Editor redesign).
//
// The contract between the preview editor and the AI planner: every
// selectable element of a page gets a session-stable NUMBER plus its REAL
// structural ids (page slug / section id / widget id / shell area) — never
// screen coordinates. The numbered list is what the chat and the task runner
// hand to the revision agent, and the ops it emits target the structural ids,
// so a change lands on the element the user pointed at (and, for the shared
// shell, in the ORIGINAL definition — not just the current page).
//
// Pure module — no db imports (unit-testable per repo convention).

import type { SiteSpec } from "@/modules/ai-gateway/spec";
import { SECTION_VARIANTS } from "@/modules/ai-gateway/spec";
import { sectionCatalog, summarizeSection, type SectionCatalogEntry } from "@/sections/schema";
import type { SiteLocale } from "@/i18n/locales";

/** What the user selected. `num` is the on-canvas badge number (stable per
 *  page build); everything else binds the selection to real structures. */
export type SfRef = {
  num: number;
  /** "region" = a free selection inside the bundle iframe (bridge). */
  kind: "section" | "nav" | "footer" | "widget" | "region";
  pagePath: string;
  sectionId?: string;
  sectionType?: string;
  widgetId?: string;
  widget?: string;
  shellArea?: "nav" | "footer";
  /** Optional deeper binding: "props.title", "props.items[2].q", … */
  propPath?: string;
  /** Locale-aware display label ("Hero · Title …"). */
  label: string;
};

/** A free-region selection from the BUNDLE iframe (agent HTML has no stable
 *  ids — the bridge reports the nearest structural descriptor instead). */
export type SfRegionDescriptor = {
  tag: string;
  textSnippet: string;
};

/** Compact per-task ref stored in EditorTask (sanitized — see tasks.ts). */
export type TaskRef = {
  num?: number;
  kind: "section" | "nav" | "footer" | "widget" | "region";
  pagePath: string;
  sectionId?: string;
  sectionType?: string;
  widgetId?: string;
  widget?: string;
  shellArea?: "nav" | "footer";
  propPath?: string;
  label?: string;
  descriptor?: SfRegionDescriptor;
};

/** What the revision agent receives (locale-resolved labels, bounded). */
export type EditorRefSummary = {
  num: number;
  kind: TaskRef["kind"];
  sectionId?: string;
  widgetId?: string;
  shellArea?: "nav" | "footer";
  label: string;
};

export type RevisionEditorContext = {
  pagePath: string;
  refs: EditorRefSummary[];
  /** Numbers the user explicitly selected/annotated for THIS request. */
  selectionNums: number[];
};

const MAX_REFS = 40;

function catalogLabels(): { entries: SectionCatalogEntry[]; byType: Record<string, { en: string; fa: string }> } {
  const entries = sectionCatalog();
  const byType: Record<string, { en: string; fa: string }> = {};
  for (const e of entries) byType[e.type] = e.label;
  return { entries, byType };
}

/** Numbered refs for ONE page: sections (DOM order), then the page's widget
 *  instances, then the shared nav/footer (shared components — their ops go
 *  to the original definition via updateShell). Deterministic per input.
 *  `widgets` is the site's widget instance list (blueprint.widgets). */
export function buildPageRefs(
  spec: SiteSpec,
  widgets: { id: string; widget: string; pagePath: string }[],
  pagePath: string,
  locale: SiteLocale
): SfRef[] {
  const refs: SfRef[] = [];
  const { byType } = catalogLabels();
  const page = spec.pages.find((p) => p.slug === pagePath) ?? spec.pages[0];
  if (!page) return refs;

  for (const section of page.sections) {
    if (refs.length >= MAX_REFS) break;
    const typeLabel = byType[section.type]?.[locale] ?? section.type;
    const summary = summarizeSection(section.type, section.props, locale);
    const variant = section.variant && (SECTION_VARIANTS[section.type] ?? []).includes(section.variant) ? ` (${section.variant})` : "";
    refs.push({
      num: refs.length + 1,
      kind: "section",
      pagePath: page.slug,
      sectionId: section.id,
      sectionType: section.type,
      label: `${typeLabel}${variant}${summary ? ` — ${summary}` : ""}`.slice(0, 120),
    });
  }

  const pageWidgets = (widgets ?? []).filter((w) => w.pagePath === page.slug);
  for (const w of pageWidgets) {
    if (refs.length >= MAX_REFS) break;
    refs.push({
      num: refs.length + 1,
      kind: "widget",
      pagePath: page.slug,
      widgetId: w.id,
      widget: w.widget,
      label: `${w.widget} (#${w.id.slice(0, 8)})`,
    });
  }

  if (refs.length < MAX_REFS) {
    refs.push({ num: refs.length + 1, kind: "nav", pagePath: page.slug, shellArea: "nav", label: locale === "fa" ? "منوی سربرگ (مشترک بین صفحات)" : "Header nav (shared across pages)" });
  }
  if (refs.length < MAX_REFS) {
    refs.push({ num: refs.length + 1, kind: "footer", pagePath: page.slug, shellArea: "footer", label: locale === "fa" ? "پاورقی (مشترک بین صفحات)" : "Footer (shared across pages)" });
  }
  return refs;
}

/** Compact prompt form of the ref list (accepts either shape). */
export function summarizeRefsForPrompt(refs: (EditorRefSummary | SfRef)[], selectionNums: number[] = []): string {
  if (refs.length === 0) return "";
  const sel = new Set(selectionNums);
  return refs
    .map((r) => {
      const mark = sel.has(r.num) ? " [SELECTED]" : "";
      const id = r.sectionId ? ` sectionId=${r.sectionId}` : r.widgetId ? ` widgetId=${r.widgetId}` : "";
      return `  ${r.num}. ${r.kind}${id} — ${r.label}${mark}`;
    })
    .join("\n");
}

/** Resolve a ref number into the structural ref (used by the task runner). */
export function refByNum(refs: SfRef[], num: number | undefined): SfRef | null {
  if (typeof num !== "number" || !Number.isInteger(num) || num < 1) return null;
  return refs.find((r) => r.num === num) ?? null;
}

/** Walk a section's props and collect every string with its prop path —
 *  the double-click → inline-edit matcher. Depth-limited, bounded.
 *  Pure module (no React) so BOTH the spec canvas and the bundle-iframe
 *  bridge resolution share one implementation. */
export function collectTextProps(props: Record<string, unknown>): { path: string; value: string }[] {
  const out: { path: string; value: string }[] = [];
  const visit = (obj: Record<string, unknown>, prefix: string, depth: number) => {
    if (depth > 3 || out.length >= 80) return;
    for (const [key, value] of Object.entries(obj)) {
      const path = `${prefix}${key}`;
      if (typeof value === "string" && value.trim()) {
        out.push({ path, value });
      } else if (Array.isArray(value)) {
        value.forEach((item, i) => {
          if (typeof item === "string" && item.trim()) out.push({ path: `${path}[${i}]`, value: item });
          else if (item && typeof item === "object") visit(item as Record<string, unknown>, `${path}[${i}].`, depth + 1);
        });
      }
    }
  };
  visit(props, "props.", 0);
  return out;
}

/** Read a value at a setByPath-style prop path ("props.title",
 *  "props.items[2].q") — the bundle double-click inline-edit reader. */
export function getPropByPath(props: Record<string, unknown>, path: string): unknown {
  const m = /^props\.(.+)$/.exec(path);
  if (!m) return undefined;
  const tokens = m[1].match(/[A-Za-z0-9_]+|\[\d+\]/g) ?? [];
  let node: unknown = props;
  for (const t of tokens) {
    if (t.startsWith("[")) {
      if (!Array.isArray(node)) return undefined;
      node = node[Number.parseInt(t.slice(1, -1), 10)];
    } else {
      if (Array.isArray(node) || typeof node !== "object" || node === null) return undefined;
      node = (node as Record<string, unknown>)[t];
    }
    if (node === undefined || node === null) return undefined;
  }
  return node;
}

/** Shape of a bundle-iframe region resolution: a REAL section (optionally a
 *  precise prop), a shared-chrome area (nav/footer), or null. */
export type RegionMatch = {
  sectionId?: string;
  shellArea?: "nav" | "footer";
  propPath?: string;
  propValue?: string;
};

function normText(v: string): string {
  return v.replace(/\s+/g, " ").trim().toLowerCase();
}

/** Exact/containment hit of the needle against ONE candidate text — used for
 *  the shared chrome (nav/footer labels are short, so containment is the
 *  right matcher, not word overlap). */
function labelHit(needle: string, candidate: string): boolean {
  const c = normText(candidate);
  if (c.length < 3) return false;
  return needle === c || (needle.includes(c) && c.length >= 3) || (c.includes(needle) && needle.length >= 3);
}

/**
 * CLIENT-SIDE resolution of a bundle-iframe region selection against the
 * CURRENT spec:
 *   1. shared chrome first — a nav/footer label hit (e.g. the "About" menu
 *      item) resolves to the SHELL editor, never to a guessed section;
 *   2. then sections — word-overlap on the section props (JSON haystack) plus
 *      a text-prop overlap score, best total wins;
 *   3. the precise PROP the user double-clicked resolves last (exact →
 *      longest containment over collectTextProps).
 * Returns null when nothing matches: the caller keeps the plain "region"
 * selection (AI-chat-only path) instead of guessing.
 */
export function matchRegionToSection(
  spec: SiteSpec,
  pagePath: string,
  textSnippet: string,
  preciseText?: string
): RegionMatch | null {
  const page = spec.pages.find((p) => p.slug === pagePath);
  if (!page) return null;
  const needle = normText(textSnippet).slice(0, 120);
  if (needle.length < 3) return null;

  // 1. Shared chrome — the platform renders nav/footer from the spec, so a
  //    label hit maps the selection onto the SHELL area directly.
  for (const item of spec.nav ?? []) {
    if (labelHit(needle, item.label)) return { shellArea: "nav" };
  }
  const footerTexts: string[] = [];
  if (spec.footer?.copyright) footerTexts.push(spec.footer.copyright);
  for (const col of spec.footer?.columns ?? []) {
    footerTexts.push(col.title);
    for (const link of col.links ?? []) footerTexts.push(link.label);
  }
  for (const text of footerTexts) {
    if (labelHit(needle, text)) return { shellArea: "footer" };
  }

  // 2. Sections — word overlap on the JSON haystack (legacy behavior, kept
  //    for parity with the server-side resolveTaskRef) PLUS a text-prop
  //    overlap score (catches rendered copy that JSON words miss).
  let best: { id: string; score: number } | null = null;
  for (const section of page.sections) {
    const haystack = JSON.stringify(section.props ?? {}).toLowerCase();
    const words = needle.split(/\s+/).filter((w) => w.length > 2);
    let score = words.filter((w) => haystack.includes(w)).length;
    for (const c of collectTextProps(section.props ?? {})) {
      const value = normText(c.value);
      if (value.length < 3) continue;
      if (needle.includes(value) || value.includes(needle)) score += 2;
    }
    if (score > 0 && (!best || score > best.score)) best = { id: section.id, score };
  }
  if (!best) return null;

  const section = page.sections.find((s) => s.id === best!.id)!;
  // 3. Precise prop — ONLY from the double-click text (a plain click snippet
  //    is too coarse to bind an exact prop).
  const target = preciseText ? normText(preciseText).slice(0, 300) : "";
  if (target.length >= 2) {
    let hit: { path: string; len: number } | null = null;
    for (const c of collectTextProps(section.props)) {
      const v = normText(c.value);
      const exact = v === target;
      const contains = (target.includes(v) || v.includes(target)) && v.length > 2 && target.length > 2;
      if (exact || contains) {
        if (!hit || v.length > hit.len) hit = { path: c.path, len: v.length };
      }
    }
    if (hit) {
      const found = collectTextProps(section.props).find((c) => c.path === hit!.path)!;
      return { sectionId: best.id, propPath: found.path, propValue: found.value };
    }
  }
  return { sectionId: best.id };
}

/**
 * SERVER-SIDE resolution of a stored TaskRef against the CURRENT spec —
 * client-supplied ids are never trusted blindly: a sectionId must exist on
 * the claimed page, otherwise the runner degrades to descriptor matching and
 * finally to "no ref" (the planner then targets from the message text alone).
 */
export function resolveTaskRef(spec: SiteSpec, ref: TaskRef | undefined): { pagePath: string; sectionId?: string; widgetId?: string; shellArea?: "nav" | "footer"; propPath?: string; descriptor?: SfRegionDescriptor } | null {
  if (!ref) return null;
  const page = spec.pages.find((p) => p.slug === ref.pagePath);
  if (!page) return null;

  if (ref.kind === "section" && ref.sectionId) {
    const section = page.sections.find((s) => s.id === ref.sectionId);
    if (section) {
      return { pagePath: page.slug, sectionId: section.id, propPath: ref.propPath };
    }
    return null; // claimed id no longer exists — do NOT guess
  }

  if (ref.kind === "region" && ref.descriptor?.textSnippet) {
    // Bundle-engine free selection: find the section whose title/subtitle/
    // body text best overlaps the clicked snippet.
    const needle = ref.descriptor.textSnippet.trim().toLowerCase().slice(0, 80);
    if (needle.length >= 3) {
      let best: { id: string; score: number } | null = null;
      for (const section of page.sections) {
        const haystack = JSON.stringify(section.props ?? {}).toLowerCase();
        const score = needle.split(/\s+/).filter((w) => w.length > 2 && haystack.includes(w)).length;
        if (score > 0 && (!best || score > best.score)) best = { id: section.id, score };
      }
      if (best) return { pagePath: page.slug, sectionId: best.id, propPath: ref.propPath, descriptor: ref.descriptor };
    }
    return { pagePath: page.slug, descriptor: ref.descriptor };
  }

  if (ref.kind === "nav" || ref.kind === "footer") {
    return { pagePath: page.slug, shellArea: ref.kind };
  }
  return null;
}
