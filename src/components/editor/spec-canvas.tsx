"use client";

// Spec canvas (roadmap V8): renders a page of the site through the platform's
// OWN section renderers — client-side, so every direct edit re-renders the
// real output instantly. Selection binds to REAL ids (section.id via the
// numbered refs, propPath via text matching on double-click), never to
// coordinates. Used for spec-rendered sites; bundle sites use IframeCanvas.

import { useMemo, useRef, useState } from "react";
import { MousePointerClick, PenLine } from "lucide-react";
import { makeT } from "@/i18n/client";
import { motionClass, themeVars } from "@/modules/runtime-engine/helpers";
import { SiteFooter, SiteNav } from "@/modules/runtime-engine/site-chrome";
import { SectionRenderer } from "@/modules/runtime-engine/sections";
import { collectTextProps } from "@/modules/editor/refs";
import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import type { SfRef } from "@/modules/editor/refs";
import { Button } from "@/components/ui/button";

export type EditorSectionUI = {
  id: string;
  type: string;
  variant?: string;
  props: Record<string, unknown>;
};
export type EditorPageUI = { path: string; title: string; sections: EditorSectionUI[] };
export type EditorMarker = { num: number; note: string; ref: { sectionId?: string; pagePath: string } };

// collectTextProps lives in modules/editor/refs (pure, shared with the
// bundle-iframe bridge resolution) — re-exported for compatibility.
export { collectTextProps };

function setByPath(obj: Record<string, unknown>, path: string, value: string): Record<string, unknown> {
  // paths: "props.title" | "props.items[2].q" | "props.body[1]"
  const m = /^props\.(.+)$/.exec(path);
  if (!m) return obj;
  const clone: Record<string, unknown> = JSON.parse(JSON.stringify(obj));
  const tokens = m[1].match(/[A-Za-z0-9_]+|\[\d+\]/g) ?? [];
  let node: unknown = clone;
  for (let i = 0; i < tokens.length - 1; i++) {
    const t = tokens[i];
    if (t.startsWith("[")) {
      if (!Array.isArray(node)) return obj;
      const idx = Number.parseInt(t.slice(1, -1), 10);
      const next = node[idx];
      if (typeof next !== "object" || next === null) return obj;
      node = next;
    } else {
      if (Array.isArray(node) || typeof node !== "object" || node === null) return obj;
      const next = (node as Record<string, unknown>)[t];
      if (typeof next !== "object" || next === null) return obj;
      node = next;
    }
  }
  const last = tokens[tokens.length - 1];
  if (last.startsWith("[")) {
    if (!Array.isArray(node)) return obj;
    node[Number.parseInt(last.slice(1, -1), 10)] = value;
  } else {
    if (Array.isArray(node) || typeof node !== "object" || node === null) return obj;
    (node as Record<string, unknown>)[last] = value;
  }
  return clone;
}

export function SpecCanvas({
  spec,
  pages,
  activePath,
  refs,
  selectedNum,
  markers,
  tool,
  locale,
  onNavigate,
  onSelect,
  onMarker,
}: {
  spec: SiteSpec;
  pages: EditorPageUI[];
  activePath: string;
  refs: SfRef[];
  selectedNum: number | null;
  markers: EditorMarker[];
  tool: "select" | "marker" | "off";
  /** Kept for API symmetry with the shell's edit mode (the PARENT decides
   *  where a selection lands via onSelect). NO browser prompts anywhere. */
  editMode?: "ai" | "manual";
  locale: string;
  onNavigate: (pagePath: string) => void;
  onSelect: (ref: SfRef, propPath?: string) => void;
  onMarker: (note: string, ref: SfRef) => void;
}) {
  const t = makeT(locale);
  const page = pages.find((p) => p.path === activePath) ?? pages[0];
  const specPage = spec.pages.find((p) => p.slug === (page?.path ?? activePath));
  const canvasRef = useRef<HTMLDivElement>(null);
  // Inline marker-note card (AI mode) — replaces the old browser prompt.
  const [markerDraft, setMarkerDraft] = useState<{ x: number; y: number; ref: SfRef } | null>(null);
  const [markerNote, setMarkerNote] = useState("");

  const sectionsByRef = useMemo(() => {
    const map = new Map<string, SfRef>();
    for (const r of refs) if (r.sectionId) map.set(r.sectionId, r);
    return map;
  }, [refs]);

  const canvasSpec = useMemo<SiteSpec>(() => {
    if (!page) return spec;
    return {
      ...spec,
      pages: spec.pages.map((p) =>
        p.slug === page.path
          ? { ...p, sections: page.sections.map((s) => ({ id: s.id, type: s.type, props: s.props, ...(s.variant ? { variant: s.variant } : {}) })) as SiteSpecSection[] }
          : p
      ),
    };
  }, [spec, page]);

  /** Match the clicked text against the section's text props — the SAME
   *  containment logic the double-click path uses — so a single click lands
   *  on the exact text element (button label, heading, price line), not just
   *  the enclosing section. */
  function preciseProp(section: EditorSectionUI, clicked: string): string | null {
    const candidates = collectTextProps(section.props);
    let hit = candidates.find((c) => c.value === clicked);
    if (!hit) {
      let best: { path: string; len: number } | null = null;
      for (const c of candidates) {
        if (clicked.includes(c.value) || c.value.includes(clicked)) {
          if (!best || c.value.length > best.len) best = { path: c.path, len: c.value.length };
        }
      }
      if (best) hit = candidates.find((c) => c.path === best!.path);
    }
    return hit ? hit.path : null;
  }

  function handleCanvasClick(e: React.MouseEvent) {
    if (tool === "off") return;
    const target = e.target as HTMLElement;
    // Nav links navigate INSIDE the editor instead of reloading.
    const anchor = target.closest("a");
    if (anchor) {
      e.preventDefault();
      e.stopPropagation();
      const href = anchor.getAttribute("href") ?? "";
      const slug = href.replace(/^\/+/, "").split(/[?#]/)[0];
      if (slug && pages.some((p) => p.path === slug)) {
        onNavigate(slug);
        return;
      }
    }
    if (target.closest("input, textarea, select, [contenteditable]")) return;
    if (target.closest("button")) e.preventDefault(); // selectable, but inert
    const wrapper = target.closest("[data-sf-section]");
    if (!wrapper) return;
    const sectionId = wrapper.getAttribute("data-sf-section") ?? "";
    const ref = sectionsByRef.get(sectionId);
    if (!ref) return;
    if (tool === "marker") {
      setMarkerDraft({ x: e.clientX, y: e.clientY, ref });
      setMarkerNote("");
      return;
    }
    // Prefer the precise text element the user aimed at; fall back to the
    // section ref (never silently swallow the click on a button).
    const section = page?.sections.find((s) => s.id === sectionId);
    const clicked = (target.innerText ?? target.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 300);
    if (section && clicked) {
      const propPath = preciseProp(section, clicked);
      if (propPath) {
        onSelect(ref, propPath);
        return;
      }
    }
    onSelect(ref);
  }

  function handleCanvasDoubleClick(e: React.MouseEvent) {
    const target = e.target as HTMLElement;
    const wrapper = target.closest("[data-sf-section]");
    if (!wrapper) return;
    const sectionId = wrapper.getAttribute("data-sf-section") ?? "";
    const section = page?.sections.find((s) => s.id === sectionId);
    if (!section) return;
    const clicked = (target.innerText ?? target.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 300);
    if (!clicked) return;
    const candidates = collectTextProps(section.props);
    let hit = candidates.find((c) => c.value === clicked);
    if (!hit) {
      let best: { path: string; len: number } | null = null;
      for (const c of candidates) {
        if (clicked.includes(c.value) || c.value.includes(clicked)) {
          if (!best || c.value.length > best.len) best = { path: c.path, len: c.value.length };
        }
      }
      if (best) hit = candidates.find((c) => c.path === best!.path);
    }
    if (!hit) {
      const ref = sectionsByRef.get(sectionId);
      if (ref) onSelect(ref);
      return;
    }
    // No browser prompt: the selection carries the precise prop. In manual
    // mode the inspector opens and highlights the owning field; in AI mode
    // the precise ref rides along into the chat context.
    const ref = sectionsByRef.get(sectionId);
    if (ref) onSelect(ref, hit.path);
  }

  const selectedRef = selectedNum !== null ? refs.find((r) => r.num === selectedNum) ?? null : null;

  if (!page || !specPage) return null;

  return (
    <div
      ref={canvasRef}
      dir={spec.locale === "fa" ? "rtl" : "ltr"}
      lang={spec.locale}
      style={themeVars(spec)}
      className={`min-h-full ${motionClass(spec)} ${tool === "select" ? "sf-cursor-select" : tool === "marker" ? "sf-cursor-marker" : ""}`}
      onClickCapture={handleCanvasClick}
      onDoubleClickCapture={handleCanvasDoubleClick}
    >
      <style>{`
        .sf-cursor-select [data-sf-section]{cursor:pointer}
        [data-sf-section]{position:relative}
        [data-sf-section]:hover{outline:1.5px dashed rgba(99,102,241,.65);outline-offset:-2px}
        [data-sf-section][data-sf-selected="1"]{outline:2px solid #6366f1;outline-offset:-2px}
        [data-sf-section] a,[data-sf-section] button{pointer-events:auto}
        .sf-num{position:absolute;top:6px;inset-inline-end:6px;z-index:30;min-width:20px;height:20px;border-radius:999px;background:#6366f1;color:#fff;font:600 11px/20px ui-sans-serif,system-ui;text-align:center;padding:0 5px;box-shadow:0 1px 6px rgba(0,0,0,.35);pointer-events:none}
        .sf-mark{position:absolute;top:6px;inset-inline-start:6px;z-index:30;min-width:20px;height:20px;border-radius:999px;background:#f59e0b;color:#fff;font:600 11px/20px ui-sans-serif,system-ui;text-align:center;padding:0 5px;box-shadow:0 1px 6px rgba(0,0,0,.35);pointer-events:none}
      `}</style>
      <SiteNav spec={canvasSpec} activeSlug={page.path} />
      <main>
        {page.sections.map((section, idx) => {
          const ref = sectionsByRef.get(section.id);
          const num = ref?.num ?? idx + 1;
          const marker = markers.find((m) => m.ref.sectionId === section.id);
          return (
            <div
              key={section.id}
              data-sf-section={section.id}
              data-sf-selected={selectedNum === num ? "1" : "0"}
              title={`${num}. ${ref?.label ?? section.type}`}
            >
              <span className="sf-num">{num}</span>
              {marker ? (
                <span className="sf-mark" title={marker.note}>
                  <PenLine className="inline h-3 w-3 align-middle" />
                </span>
              ) : null}
              <SectionRenderer section={{ id: section.id, type: section.type, props: section.props, ...(section.variant ? { variant: section.variant } : {}) } as SiteSpecSection} spec={canvasSpec} />
            </div>
          );
        })}
      </main>
      <SiteFooter spec={canvasSpec} />
      {selectedNum !== null ? (
        <div className="pointer-events-none fixed bottom-4 start-1/2 z-40 -translate-x-1/2 rounded-full border border-indigo-400/40 bg-[#0b0f19]/90 px-3 py-1.5 text-[11px] text-indigo-200 shadow-lg">
          <MousePointerClick className="me-1 inline h-3 w-3" />
          {t("ve.selectedElement")} #{selectedNum}
          {selectedRef ? ` — ${selectedRef.label.slice(0, 48)}` : null}
        </div>
      ) : null}

      {/* Inline marker-note card — replaces the old browser prompt() with a
          real in-editor surface (Escape cancels, Enter saves). */}
      {markerDraft ? (
        <div
          className="fixed z-50 w-64 rounded-xl border border-indigo-400/50 bg-[#0b0f19] p-3 shadow-2xl"
          style={{ top: Math.min(markerDraft.y + 12, window.innerHeight - 140), left: Math.min(markerDraft.x - 20, window.innerWidth - 280) }}
          role="dialog"
          aria-label={t("ve.markerPlaceholder")}
        >
          <p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-300">#{markerDraft.ref.num} · {markerDraft.ref.label.slice(0, 40)}</p>
          <textarea
            autoFocus
            rows={2}
            value={markerNote}
            onChange={(e) => setMarkerNote(e.target.value)}
            placeholder={t("ve.markerPlaceholder")}
            onKeyDown={(e) => {
              if (e.key === "Escape") setMarkerDraft(null);
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                if (markerNote.trim()) {
                  onMarker(markerNote.trim(), markerDraft.ref);
                  setMarkerDraft(null);
                }
              }
            }}
            className="mt-2 w-full rounded-lg border border-line bg-white/[0.04] p-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-accent/30"
          />
          <div className="mt-2 flex justify-end gap-1.5">
            <Button type="button" variant="outline" size="sm" className="h-7 px-2" onClick={() => setMarkerDraft(null)}>
              {t("common.cancel")}
            </Button>
            <Button
              type="button"
              size="sm"
              className="h-7 px-2"
              disabled={!markerNote.trim()}
              onClick={() => {
                if (!markerNote.trim()) return;
                onMarker(markerNote.trim(), markerDraft.ref);
                setMarkerDraft(null);
              }}
            >
              {t("common.save")}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export { setByPath };
