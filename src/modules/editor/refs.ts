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
