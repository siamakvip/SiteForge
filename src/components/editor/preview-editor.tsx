"use client";

// PreviewEditor shell (roadmap V8 — Visual Editor redesign).
//
// Top bar: page tabs · tools (select/marker/off) · device width · undo/redo ·
// version + history · save state. Center: the site canvas (SpecCanvas for
// spec-rendered sites — instant direct editing; IframeCanvas for bundle
// sites — the REAL built pages with the selection bridge). Right rail:
// AI chat / task queue / inspector.
//
// Direct edits → client state → debounced auto-save via the zero-token
// sections API. AI requests → the task queue → explicit batch run → the
// runner applies them server-side → editor-state refetch → canvas updates
// (bundle engines additionally get ONE materializing rebuild + reload).

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  Eye,
  History,
  Loader2,
  Monitor,
  MousePointer2,
  PenLine,
  Redo2,
  Smartphone,
  SlidersHorizontal,
  Sparkles,
  Undo2,
} from "lucide-react";
import { makeT, makeTf } from "@/i18n/client";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { MediaPicker, defaultProps, type CatalogFieldUI } from "@/components/schema-fields";
import { cn } from "@/lib/utils";
import type { EditorState } from "@/modules/editor/state";
import { buildPageRefs, matchRegionToSection, type SfRef } from "@/modules/editor/refs";
import type { EditorTask } from "@/modules/editor/tasks";
import type { SectionCatalogEntry } from "@/sections/schema";
import type { SiteSpec, SiteSpecSection } from "@/modules/ai-gateway/spec";
import { SpecCanvas, type EditorPageUI, type EditorSectionUI, type EditorMarker } from "./spec-canvas";
import { IframeCanvas, type IframeSelection, type IframeDoubleClick } from "./iframe-canvas";
import { EditorChat, refToTaskRef } from "./editor-chat";
import { EditorTasks } from "./editor-tasks";
import { EditorInspector } from "./editor-inspector";
import { EditorSections } from "./editor-sections";

type Tab = "chat" | "tasks" | "settings" | "sections";
type Tool = "select" | "marker" | "off";
/** How a click/double-click on the canvas behaves:
 *  ai     → the selection lands in the AI chat (user describes the change);
 *  manual → the selection opens the Settings rail (schema-driven fields). */
type EditMode = "ai" | "manual";

const AUTO_SAVE_MS = 900;
const MAX_UNDO = 50;

export function PreviewEditor({ initial, initialPage, role }: { initial: EditorState; initialPage: string; role?: string }) {
  const locale = initial.locale;
  const t = makeT(locale);
  const tf = makeTf(locale);
  const { toast } = useToast();

  const [state, setState] = useState<EditorState>(initial);
  const [pagesState, setPagesState] = useState<EditorPageUI[]>(initial.pages as EditorPageUI[]);
  const [activePath, setActivePath] = useState(
    initialPage && initial.pages.some((p) => p.path === initialPage) ? initialPage : (initial.pages[0]?.path ?? "")
  );
  const [selection, setSelection] = useState<SfRef | null>(null);
  const [tool, setTool] = useState<Tool>("select");
  const [editMode, setEditMode] = useState<EditMode>("ai");
  const [width, setWidth] = useState<"desktop" | "mobile">("desktop");
  const [tab, setTab] = useState<Tab>("chat");
  /** Top-level prop field the inspector should scroll to + highlight
   *  (set by double-click in manual mode; cleared on selection change). */
  const [focusProp, setFocusProp] = useState<string | null>(null);
  const [dirty, setDirty] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [iframeKey, setIframeKey] = useState(1);
  const [markers, setMarkers] = useState<EditorMarker[]>([]);
  const [markersClearedAt, setMarkersClearedAt] = useState(0);
  const [buildQueuedNote, setBuildQueuedNote] = useState(false);
  const [preBatchVersion, setPreBatchVersion] = useState<number | null>(null);
  const [pendingPlanDismissed, setPendingPlanDismissed] = useState(false);
  const [pageMenuOpen, setPageMenuOpen] = useState(false);

  const undoStack = useRef<EditorPageUI[][]>([]);
  const redoStack = useRef<EditorPageUI[][]>([]);
  const [undoDepth, setUndoDepth] = useState(0);
  const [redoDepth, setRedoDepth] = useState(0);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pagesRef = useRef<EditorPageUI[]>(pagesState);
  // Bundle rebuild serialization: ONE materializing rebuild at a time; edits
  // landing mid-build coalesce into exactly one follow-up build.
  const rebuildingRef = useRef(false);
  const rebuildAgainRef = useRef(false);
  useEffect(() => {
    pagesRef.current = pagesState;
  }, [pagesState]);
  const [picker, setPicker] = useState<{ set: ((v: string) => void) | null }>({ set: null });

  const spec = state.spec;
  const hasBundle = state.hasBundle;
  const widgets = state.widgets;

  const refs = useMemo(
    // Ref labels follow the EDITOR UI locale (the chat and inspector speak it).
    () => buildPageRefs(spec, widgets, activePath, locale === "fa" ? "fa" : "en"),
    [spec, widgets, activePath, locale]
  );

  const activePage = pagesState.find((p) => p.path === activePath) ?? pagesState[0];
  const selectedSection = selection?.sectionId ? activePage?.sections.find((s) => s.id === selection.sectionId) ?? null : null;
  const selectedCatalog: SectionCatalogEntry | undefined = selectedSection
    ? state.catalog.find((c) => c.type === selectedSection.type)
    : undefined;
  const queuedCount = state.tasks.filter((task) => task.status === "QUEUED").length;
  const locked = !!state.pendingPlan && !pendingPlanDismissed;
  // MANAGER+ powers (AI plan apply/discard + extend) — EDITOR collaborators
  // get chat capture + direct editing but never token-spending actions.
  const canManage = role === undefined || role === "ADMIN" || role === "OWNER" || role === "MANAGER";

  // ---------- server state refresh ----------
  // `force` swaps in the server pages even when local edits are unsaved —
  // used ONLY after server-side content mutations (version restore, applied
  // plan). The default (poll Build/refresh paths) NEVER clobbers unsaved
  // client edits: a build finishing mid-typing used to silently wipe them
  // (data-loss race); the pending debounce save reconciles instead.
  const dirtyRef = useRef<Record<string, boolean>>({});
  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);
  const refreshState = useCallback(async (opts?: { force?: boolean }) => {
    const res = await fetch(`/api/sites/${state.siteId}/editor-state`);
    if (!res.ok) return;
    const data = (await res.json().catch(() => ({}))) as { state?: EditorState };
    if (!data.state) return;
    setState(data.state);
    if (opts?.force || !Object.values(dirtyRef.current).some(Boolean)) {
      setPagesState(data.state.pages as EditorPageUI[]);
      undoStack.current = [];
      redoStack.current = [];
      setUndoDepth(0);
      setRedoDepth(0);
      setDirty({});
    }
  }, [state.siteId]);

  // ---------- direct edits (client state + auto-save) ----------
  const recordUndo = useCallback((snapshot: EditorPageUI[]) => {
    undoStack.current = [...undoStack.current.slice(-MAX_UNDO + 1), snapshot];
    redoStack.current = [];
    setUndoDepth(undoStack.current.length);
    setRedoDepth(0);
  }, []);

  const mutateSections = useCallback(
    (path: string, next: EditorSectionUI[]) => {
      recordUndo(pagesRef.current);
      setPagesState((prev) => prev.map((p) => (p.path === path ? { ...p, sections: next } : p)));
      setDirty((prev) => ({ ...prev, [path]: true }));
    },
    [recordUndo]
  );

  // Bundle engines render BUILT html — after direct edits land, ONE
  // materializing rebuild + iframe reload makes them visible (task-batch
  // parity). Concurrent requests coalesce instead of stacking builds.
  const maybeRebuild = useCallback(async () => {
    if (rebuildingRef.current) {
      rebuildAgainRef.current = true;
      return;
    }
    rebuildingRef.current = true;
    try {
      do {
        rebuildAgainRef.current = false;
        const res = await fetch(`/api/sites/${state.siteId}/build`, { method: "POST" }).catch(() => null);
        if (!res || !res.ok) break;
        setBuildQueuedNote(true);
        toast({ title: t("common.success"), description: t("ve.rebuildQueued"), variant: "success" });
        await pollBuildThenReload();
      } while (rebuildAgainRef.current);
    } finally {
      rebuildingRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.siteId, t, toast]);

  const saveDirtyPages = useCallback(
    async (opts?: { rebuild?: boolean }) => {
      const paths = Object.keys(dirty).filter((p) => dirty[p]);
      if (paths.length === 0) return;
      setSaving(true);
      let savedAny = false;
      try {
        for (const path of paths) {
          const page = pagesRef.current.find((p) => p.path === path);
          if (!page) continue;
          const res = await fetch(`/api/sites/${state.siteId}/sections`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ pagePath: path, sections: page.sections }),
          });
          const data = (await res.json().catch(() => ({}))) as { versionNo?: number; error?: string };
          if (res.ok) {
            setDirty((prev) => ({ ...prev, [path]: false }));
            savedAny = true;
            if (data.versionNo) setState((s) => ({ ...s, versionNo: data.versionNo! }));
            toast({ title: t("common.success"), description: tf("ve.savedToast", { n: data.versionNo ?? "" }), variant: "success" });
          } else if (data.error === "PENDING_PLAN_LOCK") {
            toast({ title: t("common.error"), description: t("ve.pendingPlanNotice"), variant: "error" });
          } else {
            toast({ title: t("common.error"), description: t("ve.saveFailed"), variant: "error" });
          }
        }
      } finally {
        setSaving(false);
      }
      if (savedAny && (opts?.rebuild ?? true) && hasBundle) void maybeRebuild();
    },
    [dirty, state.siteId, t, tf, toast, hasBundle, maybeRebuild]
  );

  // debounce auto-save whenever dirt appears
  useEffect(() => {
    const has = Object.values(dirty).some(Boolean);
    if (!has) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => void saveDirtyPages(), AUTO_SAVE_MS);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [dirty, saveDirtyPages]);

  function applyProp(sectionId: string, key: string, value: unknown) {
    if (!activePage) return;
    mutateSections(
      activePage.path,
      activePage.sections.map((s) => (s.id === sectionId ? { ...s, props: { ...s.props, [key]: value } } : s))
    );
  }

  /** "props.items[2].q" → "items" — the inspector renders fields per
   *  TOP-LEVEL key, so focusing always lands on the owning field. */
  function topFieldKey(propPath: string): string | null {
    const m = /^props\.([A-Za-z0-9_]+)/.exec(propPath);
    return m ? m[1] : null;
  }

  function sectionAction(action: "up" | "down" | "duplicate" | "delete", sectionId: string) {
    if (!activePage) return;
    if (locked) {
      toast({ title: t("common.error"), description: t("ve.pendingPlanNotice"), variant: "error" });
      return;
    }
    const idx = activePage.sections.findIndex((s) => s.id === sectionId);
    if (idx < 0) return;
    const next = [...activePage.sections];
    if (action === "up" || action === "down") {
      const j = action === "up" ? idx - 1 : idx + 1;
      if (j < 0 || j >= next.length) return;
      [next[idx], next[j]] = [next[j], next[idx]];
      mutateSections(activePage.path, next);
    } else if (action === "delete") {
      mutateSections(activePage.path, next.filter((s) => s.id !== sectionId));
      if (selection?.sectionId === sectionId) setSelection(null);
    } else {
      if (next.length >= 20) {
        toast({ title: t("common.error"), description: t("sec.maxSections").replace("{n}", "20"), variant: "error" });
        return;
      }
      const src = next[idx];
      const copy = { ...src, id: `sec-${Math.random().toString(36).slice(2, 10)}`, props: JSON.parse(JSON.stringify(src.props)) as Record<string, unknown> };
      next.splice(idx + 1, 0, copy);
      mutateSections(activePage.path, next);
    }
  }

  // ---------- undo / redo (direct-edit history) ----------
  function undo() {
    const prev = undoStack.current.pop();
    if (!prev || !activePage) return;
    redoStack.current = [...redoStack.current, pagesRef.current];
    setPagesState(prev);
    setDirty((d) => ({ ...d, [activePage.path]: true }));
    setUndoDepth(undoStack.current.length);
    setRedoDepth(redoStack.current.length);
  }
  function redo() {
    const next = redoStack.current.pop();
    if (!next || !activePage) return;
    undoStack.current = [...undoStack.current, pagesRef.current];
    setPagesState(next);
    setDirty((d) => ({ ...d, [activePage.path]: true }));
    setUndoDepth(undoStack.current.length);
    setRedoDepth(redoStack.current.length);
  }
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!(e.ctrlKey || e.metaKey)) return;
      if (e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (e.key.toLowerCase() === "y" || (e.key.toLowerCase() === "z" && e.shiftKey)) {
        e.preventDefault();
        redo();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePage?.path]);

  // ---------- selection ----------
  // The edit mode decides WHERE the rail content lands: AI mode → the chat
  // (describe the change); manual mode → the Settings tab (schema-driven
  // direct editing). The tab never jumps to Tasks on its own.

  const onSelectRef = useCallback(
    (ref: SfRef, propPath?: string) => {
      setSelection(propPath ? { ...ref, propPath } : ref);
      setFocusProp(propPath && editMode === "manual" ? topFieldKey(propPath) : null);
      if (editMode === "ai") setTab("chat");
      else setTab("settings");
    },
    [editMode]
  );

  // Selecting a row in the Sections tab lands it in Settings — the SAME
  // selection model a canvas click produces, so the two tabs stay in sync.
  const onSelectSectionId = useCallback(
    (sectionId: string) => {
      const ref = refs.find((r) => r.sectionId === sectionId);
      setSelection(
        ref ?? {
          num: 0,
          kind: "section",
          pagePath: activePath,
          sectionId,
          label: sectionId,
        }
      );
      setFocusProp(null);
      setTab("settings");
    },
    [refs, activePath]
  );

  // Add-from-catalog (ported from the standalone Section Editor — the
  // sections tab is now its only home): default props + preselected option
  // fields, then the new section opens in Settings ready to be filled in.
  function addSection(type: string) {
    if (!activePage) return;
    if (locked) {
      toast({ title: t("common.error"), description: t("ve.pendingPlanNotice"), variant: "error" });
      return;
    }
    if (activePage.sections.length >= 20) {
      toast({ title: t("common.error"), description: t("sec.maxSections").replace("{n}", "20"), variant: "error" });
      return;
    }
    const entry = state.catalog.find((c) => c.type === type);
    if (!entry) return;
    const entryFields = entry.fields as CatalogFieldUI[];
    const section: EditorSectionUI = {
      id: `sec-${Math.random().toString(36).slice(2, 10)}`,
      type: entry.type,
      props: defaultProps(entryFields),
    };
    for (const field of entryFields) {
      if (field.options && field.options.length > 0 && !section.props[field.key]) {
        section.props[field.key] = field.options[0].value;
      }
    }
    mutateSections(activePage.path, [...activePage.sections, section]);
    setSelection({ num: 0, kind: "section", pagePath: activePage.path, sectionId: section.id, sectionType: entry.type, label: entry.label.en });
    setFocusProp(null);
    setTab("settings");
  }

  // Spec-canvas marker tool: numbered pin + note → straight into the queue.
  const onSpecMarker = useCallback(
    (note: string, ref: SfRef) => {
      setMarkers((prev) => [...prev, { num: prev.length + 1, note, ref: { sectionId: ref.sectionId, pagePath: ref.pagePath } }]);
      void (async () => {
        const res = await fetch(`/api/sites/${state.siteId}/editor-tasks`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ instruction: note, note, ref: refToTaskRef(ref) }),
        });
        const data = (await res.json().catch(() => ({}))) as { tasks?: EditorTask[]; error?: string };
        if (res.ok && data.tasks) {
          setState((s) => ({ ...s, tasks: data.tasks! }));
          toast({ title: t("common.success"), description: t("ve.taskQueued").replace("{n}", String(ref.num)), variant: "success" });
        } else {
          toast({ title: t("common.error"), description: data.error ?? t("auth.err.generic"), variant: "error" });
        }
      })();
    },
    [state.siteId, t, toast]
  );

  // ---------- iframe bridge ----------
  /** Resolve a bundle-iframe region against the CURRENT spec: a nav/footer
   *  label hit → the SHELL ref (shared chrome editing); a text hit → a REAL
   *  section ref; nothing → null (the caller keeps the plain region ref). */
  const resolveIframeSelection = useCallback(
    (sel: IframeSelection, preciseText?: string): SfRef | null => {
      const hit = matchRegionToSection(spec, activePath, sel.descriptor.textSnippet, preciseText);
      if (!hit) return null;
      if (hit.shellArea) {
        const shellRef = refs.find((r) => r.shellArea === hit.shellArea);
        if (shellRef) return { ...shellRef };
        return {
          num: 0,
          kind: hit.shellArea,
          pagePath: activePath,
          shellArea: hit.shellArea,
          label: sel.descriptor.textSnippet.slice(0, 60),
        };
      }
      if (!hit.sectionId) return null;
      const ref = refs.find((r) => r.sectionId === hit.sectionId) ?? null;
      return {
        num: ref?.num ?? 0,
        kind: "section",
        pagePath: activePath,
        sectionId: hit.sectionId,
        sectionType: ref?.sectionType,
        propPath: hit.propPath,
        label: ref?.label ?? sel.descriptor.textSnippet.slice(0, 60),
      };
    },
    [spec, activePath, refs]
  );

  const onIframeSelect = useCallback(
    (sel: IframeSelection) => {
      const resolved = resolveIframeSelection(sel);
      if (resolved) {
        setSelection(resolved);
      } else {
        const label = sel.descriptor.textSnippet.slice(0, 60) || sel.descriptor.tag;
        setSelection({
          num: 0,
          kind: "region",
          pagePath: activePath,
          label: `${sel.descriptor.tag} · ${label}`,
          propPath: undefined,
        });
      }
      setFocusProp(null);
      // Stay in the mode's surface: the chat in AI mode, Settings in manual.
      if (editMode === "ai") setTab("chat");
      else setTab("settings");
    },
    [resolveIframeSelection, activePath, editMode]
  );

  // Double-click = PRECISE selection (the exact clicked prop), never a
  // browser prompt — in manual mode the Settings rail opens with the owning
  // field highlighted; in AI mode the precise ref rides along to the chat.
  const onIframeDoubleClick = useCallback(
    (sel: IframeDoubleClick) => {
      const resolved = resolveIframeSelection(sel, sel.clickText);
      if (!resolved || resolved.kind === "region") {
        onIframeSelect(sel);
        return;
      }
      setSelection(resolved);
      setFocusProp(resolved.propPath && editMode === "manual" ? topFieldKey(resolved.propPath) : null);
      if (editMode === "ai") setTab("chat");
    },
    [resolveIframeSelection, onIframeSelect, editMode]
  );

  const onIframeMarker = useCallback(
    (num: number, note: string, sel: IframeSelection) => {
      void (async () => {
        const res = await fetch(`/api/sites/${state.siteId}/editor-tasks`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            instruction: note || t("ve.toolMarker") + " #" + num,
            note,
            ref: {
              kind: "region",
              pagePath: activePath,
              num,
              descriptor: sel.descriptor,
              label: sel.descriptor.textSnippet.slice(0, 60),
            },
          }),
        });
        const data = (await res.json().catch(() => ({}))) as { tasks?: EditorTask[]; error?: string };
        if (res.ok && data.tasks) {
          setState((s) => ({ ...s, tasks: data.tasks! }));
          setMarkersClearedAt((v) => v + 1);
          toast({ title: t("common.success"), description: t("ve.taskQueued").replace("{n}", String(num)), variant: "success" });
        } else {
          toast({ title: t("common.error"), description: data.error ?? t("ve.taskLimit").replace("{n}", "30"), variant: "error" });
        }
      })();
    },
    [activePath, state.siteId, t, toast]
  );

  // ---------- task batch ----------
  // Run control lives HERE (the shell): both the AI-chat chip and the Tasks
  // rail trigger the same loop. Starting a run swaps the rail to Tasks —
  // that is the ONLY automatic tab change (chat input never bounces the
  // user around; queued notes accumulate until Run is pressed).
  const [running, setRunning] = useState(false);

  async function runQueue() {
    if (running || locked) return;
    const queued = state.tasks.filter((task) => task.status === "QUEUED");
    if (queued.length === 0) return;
    setRunning(true);
    setTab("tasks");
    // Unsaved direct edits MUST land before the batch mutates the spec
    // server-side (refreshState would overwrite them). The batch queues its
    // own rebuild — skip ours.
    if (saveTimer.current) clearTimeout(saveTimer.current);
    await saveDirtyPages({ rebuild: false });
    setPreBatchVersion(state.versionNo);
    try {
      for (let i = 0; i < 40; i++) {
        const res = await fetch(`/api/sites/${state.siteId}/editor-tasks/run`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ locale }),
        });
        const data = (await res.json().catch(() => ({}))) as { ran?: EditorTask; remaining?: number; tasks?: EditorTask[]; buildQueued?: boolean; error?: string };
        if (!res.ok) {
          toast({ title: t("common.error"), description: data.error ?? t("auth.err.generic"), variant: "error" });
          break;
        }
        if (data.tasks) setState((s) => ({ ...s, tasks: data.tasks! }));
        if (data.ran) await refreshState();
        if (data.remaining === 0) {
          runFinished(data.buildQueued === true);
          break;
        }
      }
    } finally {
      setRunning(false);
    }
  }

  const runFinished = useCallback(
    (buildQueued: boolean) => {
      if (buildQueued) {
        setBuildQueuedNote(true);
        toast({ title: t("common.success"), description: t("ve.rebuildQueued"), variant: "success" });
        void pollBuildThenReload();
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.siteId, t]
  );

  async function pollBuildThenReload() {
    for (let i = 0; i < 60; i++) {
      await new Promise((r) => setTimeout(r, 4000));
      try {
        const res = await fetch(`/api/sites/${state.siteId}/job`);
        if (!res.ok) return;
        const data = (await res.json().catch(() => ({}))) as { job?: { status?: string } | null };
        const status = data.job?.status;
        if (status === "DONE") {
          setIframeKey((k) => k + 1);
          await refreshState();
          return;
        }
        if (status === "FAILED") return;
      } catch {
        return;
      }
    }
  }

  async function undoBatch() {
    if (preBatchVersion === null) return;
    const res = await fetch(`/api/sites/${state.siteId}/versions/${preBatchVersion}/restore`, { method: "POST" });
    if (res.ok) {
      toast({ title: t("common.success"), description: t("common.saved"), variant: "success" });
      setPreBatchVersion(null);
      await refreshState({ force: true });
      if (hasBundle) {
        await fetch(`/api/sites/${state.siteId}/build`, { method: "POST" });
        pollBuildThenReload();
      }
    } else {
      toast({ title: t("common.error"), description: t("auth.err.generic"), variant: "error" });
    }
  }

  async function discardPendingPlan() {
    if (!state.pendingPlan) return;
    const res = await fetch(`/api/sites/${state.siteId}/plans/${state.pendingPlan.id}/discard`, { method: "POST" });
    if (res.ok) {
      setPendingPlanDismissed(false);
      await refreshState();
    }
  }

  // ---------- render ----------
  const canvasSpec = useMemo<SiteSpec>(
    () => ({
      ...spec,
      pages: spec.pages.map((p) => {
        const live = pagesState.find((lp) => lp.path === p.slug);
        if (!live) return p;
        return { ...p, sections: live.sections.map((s) => ({ id: s.id, type: s.type, props: s.props, ...(s.variant ? { variant: s.variant } : {}) })) as SiteSpecSection[] };
      }),
    }),
    [spec, pagesState]
  );

  // The Tasks surface EXISTS only from the first run onward — a fresh editor
  // shows AI chat + Settings; pressing Run swaps the rail to Tasks.
  const tasksActive = running || state.tasks.some((task) => task.status !== "QUEUED");
  const activeTitle = state.pages.find((p) => p.path === activePath)?.title ?? activePath;
  const hasDirty = Object.values(dirty).some(Boolean);
  const previewBase = `/preview/${state.ownerId}/${state.siteSlug}`;

  const pickMedia = useCallback((set: (v: string) => void) => {
    setPicker({ set });
  }, []);

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* top bar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-line bg-surface/70 px-3 py-2">
        <Link href={`/dashboard/sites/${state.siteId}/content`} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-xs text-slate-300 hover:bg-white/[0.06]">
          <ChevronDown className="h-3.5 w-3.5 -rotate-90" />
          {t("ve.back")}
        </Link>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
          <PenLine className="h-3.5 w-3.5 text-indigo-300" />
          {t("ve.title")}
        </span>

        {/* page switcher */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setPageMenuOpen((v) => !v)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-xs text-slate-200 hover:bg-white/[0.06]"
          >
            <Eye className="h-3.5 w-3.5 text-slate-400" />
            {activeTitle}
            <ChevronDown className="h-3 w-3" />
          </button>
          {pageMenuOpen ? (
            <div className="absolute start-0 top-9 z-50 w-52 rounded-xl border border-line bg-[#0b0f19] p-1 shadow-2xl">
              {state.pages.map((p) => (
                <button
                  key={p.path}
                  type="button"
                  onClick={() => {
                    setPageMenuOpen(false);
                    setActivePath(p.path);
                    setSelection(null);
                  }}
                  className={cn("block w-full rounded-lg px-3 py-1.5 text-start text-xs", p.path === activePath ? "bg-indigo-500/15 text-indigo-100" : "text-slate-300 hover:bg-white/[0.06]")}
                >
                  {p.title}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* edit mode: AI chat vs manual editing — the click contract */}
        <div className="flex overflow-hidden rounded-lg border border-line" role="group" aria-label={t("ve.modeLabel")}>
          {(
            [
              { key: "ai", icon: Sparkles, label: t("ve.modeAI") },
              { key: "manual", icon: SlidersHorizontal, label: t("ve.modeManual") },
            ] as { key: EditMode; icon: typeof Sparkles; label: string }[]
          ).map(({ key, icon: Icon, label }) => (
            <button
              key={key}
              type="button"
              title={label}
              onClick={() => {
                setEditMode(key);
                if (key === "manual" && tool === "marker") setTool("select");
                // AI mode returns to the chat; manual mode opens the
                // Settings tab of the merged rail (Sections is one click
                // away — structure management without leaving the editor).
                if (key === "ai") setTab("chat");
                else setTab("settings");
              }}
              className={cn("inline-flex h-8 items-center gap-1 px-2 text-[11px]", editMode === key ? "bg-indigo-500/20 text-indigo-100" : "text-slate-400 hover:bg-white/[0.05]")}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">{label}</span>
            </button>
          ))}
        </div>

        {/* tools — marker is an AI-annotation tool; manual mode only selects */}
        {editMode === "ai" ? (
          <div className="flex overflow-hidden rounded-lg border border-line">
            {(
              [
                { key: "select", icon: MousePointer2, label: t("ve.toolSelect") },
                { key: "marker", icon: PenLine, label: t("ve.toolMarker") },
                { key: "off", icon: Eye, label: t("ve.toolOff") },
              ] as { key: Tool; icon: typeof Eye; label: string }[]
            ).map(({ key, icon: Icon, label }) => (
              <button
                key={key}
                type="button"
                title={label}
                onClick={() => setTool(key)}
                className={cn("inline-flex h-8 items-center gap-1 px-2 text-[11px]", tool === key ? "bg-indigo-500/20 text-indigo-100" : "text-slate-400 hover:bg-white/[0.05]")}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">{label}</span>
              </button>
            ))}
          </div>
        ) : null}

        {/* width */}
        <div className="flex overflow-hidden rounded-lg border border-line">
          <button type="button" onClick={() => setWidth("desktop")} className={cn("inline-flex h-8 items-center px-2", width === "desktop" ? "bg-white/[0.08] text-white" : "text-slate-400")} aria-label={t("sec.widthDesktop")}>
            <Monitor className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => setWidth("mobile")} className={cn("inline-flex h-8 items-center px-2", width === "mobile" ? "bg-white/[0.08] text-white" : "text-slate-400")} aria-label={t("sec.widthMobile")}>
            <Smartphone className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* undo/redo */}
        <button type="button" title={t("ve.undo")} onClick={undo} disabled={undoDepth === 0} className="grid h-8 w-8 place-items-center rounded-lg border border-line text-slate-300 hover:bg-white/[0.06] disabled:opacity-30">
          <Undo2 className="h-3.5 w-3.5" />
        </button>
        <button type="button" title={t("ve.redo")} onClick={redo} disabled={redoDepth === 0} className="grid h-8 w-8 place-items-center rounded-lg border border-line text-slate-300 hover:bg-white/[0.06] disabled:opacity-30">
          <Redo2 className="h-3.5 w-3.5" />
        </button>

        <div className="ms-auto flex items-center gap-2">
          {saving ? (
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
              <Loader2 className="h-3 w-3 animate-spin" />
              {t("sec.saving")}
            </span>
          ) : hasDirty ? (
            <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-300">{t("ve.dirty")}</span>
          ) : null}
          <span className="rounded-full bg-white/[0.05] px-2 py-0.5 text-[10px] text-slate-400">v{state.versionNo ?? "—"}</span>
          <Link href={`/dashboard/sites/${state.siteId}/versions`} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-xs text-slate-300 hover:bg-white/[0.06]">
            <History className="h-3.5 w-3.5" />
            {t("ver.title")}
          </Link>
          <a href={previewBase} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-xs text-slate-300 hover:bg-white/[0.06]">
            {t("ve.openPreview")}
          </a>
        </div>
      </div>

      {locked ? (
        <div className="border-b border-amber-500/25 bg-amber-500/[0.07] px-4 py-1.5 text-center text-[11px] text-amber-200">{t("ve.pendingPlanNotice")}</div>
      ) : null}

      {/* main: canvas + rail */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* canvas */}
        <div className="min-h-0 flex-1 overflow-auto bg-[#0a0a12] p-3">
          <div className={cn("mx-auto h-full transition-[max-width]", width === "mobile" ? "max-w-[420px]" : "max-w-full")}>
            <div className="h-full overflow-hidden rounded-2xl border border-line bg-white/[0.02]">
              {hasBundle ? (
                <div className="h-full">
                  <IframeCanvas
                    src={`${previewBase}/${encodeURIComponent(activePath)}?sfedit=1`}
                    tool={tool}
                    reloadKey={iframeKey}
                    markersClearedAt={markersClearedAt}
                    onSelect={onIframeSelect}
                    onDoubleClick={onIframeDoubleClick}
                    onMarker={onIframeMarker}
                  />
                </div>
              ) : (
                <div className="min-h-full overflow-y-auto" style={{ maxHeight: "calc(100vh - 96px)" }}>
                  <SpecCanvas
                    spec={canvasSpec}
                    pages={pagesState}
                    activePath={activePath}
                    refs={refs}
                    selectedNum={selection?.num ?? null}
                    markers={markers}
                    tool={tool}
                    editMode={editMode}
                    locale={locale}
                    onNavigate={(path) => {
                      setActivePath(path);
                      setSelection(null);
                    }}
                    onSelect={onSelectRef}
                    onMarker={onSpecMarker}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* right rail */}
        <div className="flex min-h-0 w-full shrink-0 flex-col border-s border-line bg-surface/60 lg:w-[380px]">
          {editMode === "manual" ? (
            /* Manual mode: the rail becomes Settings | Sections — the merged
               editing environment. Settings = the selected element's fields;
               Sections = the page structure (the former standalone Section
               Editor). One environment, two facets, no duplicate controls. */
            <>
              <div className="flex shrink-0 border-b border-line">
                {(
                  [
                    { key: "settings" as Tab, label: t("ve.inspectorTab") },
                    { key: "sections" as Tab, label: t("sec.sections"), badge: dirty[activePath] ? 1 : 0 },
                  ] as { key: Tab; label: string; badge: number }[]
                ).map(({ key, label, badge }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTab(key)}
                    className={cn(
                      "relative flex-1 px-2 py-2.5 text-xs font-semibold transition-colors",
                      tab === key ? "border-b-2 border-indigo-400 text-white" : "text-slate-400 hover:text-slate-200"
                    )}
                  >
                    {label}
                    {badge > 0 && key === "sections" ? (
                      <span className="ms-1 inline-block h-1.5 w-1.5 rounded-full bg-amber-400 align-middle" aria-label={t("sec.dirty")} />
                    ) : null}
                  </button>
                ))}
              </div>
              <div className="min-h-0 flex-1 overflow-hidden">
                {tab === "sections" ? (
                  <EditorSections
                    locale={locale}
                    sections={activePage?.sections ?? []}
                    catalog={state.catalog}
                    selectedSectionId={selection?.sectionId ?? null}
                    dirty={!!dirty[activePath]}
                    locked={locked}
                    onSelect={onSelectSectionId}
                    onSectionAction={sectionAction}
                    onAddSection={addSection}
                  />
                ) : null}
                {tab !== "sections" ? (
                  <div className="scroll-slim h-full overflow-y-auto">
                    <EditorInspector
                      siteId={state.siteId}
                      locale={locale}
                      selection={selection}
                      section={selectedSection}
                      catalogEntry={selectedCatalog}
                      shell={state.shell}
                      shellPages={state.shellPages}
                      widgetLink={`/dashboard/sites/${state.siteId}/widgets`}
                      focusProp={focusProp}
                      onPickMedia={pickMedia}
                      onSectionProps={applyProp}
                      onSectionVariant={(sectionId, variant) => {
                        if (!activePage) return;
                        mutateSections(
                          activePage.path,
                          activePage.sections.map((s) => {
                            if (s.id !== sectionId) return s;
                            const next = { ...s };
                            if (variant) next.variant = variant;
                            else delete next.variant;
                            return next;
                          })
                        );
                      }}
                      onShellSaved={async () => {
                        await refreshState();
                        if (hasBundle) setIframeKey((k) => k + 1);
                      }}
                      locked={locked}
                    />
                  </div>
                ) : null}
              </div>
            </>
          ) : (
            <>
              <div className="flex shrink-0 border-b border-line">
                {(
                  [
                    { key: "chat", label: t("ve.chatTab"), badge: 0 },
                    ...(tasksActive ? [{ key: "tasks" as Tab, label: t("ve.tasksTab"), badge: queuedCount }] : []),
                  ] as { key: Tab; label: string; badge: number }[]
                ).map(({ key, label, badge }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTab(key)}
                    className={cn(
                      "relative flex-1 px-2 py-2.5 text-xs font-semibold transition-colors",
                      tab === key ? "border-b-2 border-indigo-400 text-white" : "text-slate-400 hover:text-slate-200"
                    )}
                  >
                    {label}
                    {badge > 0 ? <span className="ms-1 rounded-full bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-200">{badge}</span> : null}
                  </button>
                ))}
              </div>
              <div className="min-h-0 flex-1 overflow-hidden">
                {tab === "chat" ? (
                  <EditorChat
                    siteId={state.siteId}
                    locale={locale}
                    siteName={state.siteName}
                    messages={state.messages}
                    activePageTitle={activeTitle}
                    selection={selection}
                    tasks={state.tasks}
                    running={running}
                    queuedCount={queuedCount}
                    pendingPlan={locked && state.pendingPlan ? { id: state.pendingPlan.id, summary: state.pendingPlan.summary } : null}
                    canManage={canManage}
                    onTasksChanged={(tasks) => setState((s) => ({ ...s, tasks: tasks as EditorTask[] }))}
                    onMessagesChanged={(messages) => setState((s) => ({ ...s, messages: messages.map((m) => ({ ...m, createdAt: new Date() })) }))}
                    onRunQueue={() => runQueue()}
                    onPlanCreated={async () => {
                      // New pending plan on the server — resync the shell state.
                      await refreshState();
                      setPendingPlanDismissed(false);
                    }}
                    onPlanApplied={async () => {
                      // Plan applied server-side — resync + materialize bundle
                      // engines with ONE rebuild (chat-apply parity).
                      await refreshState({ force: true });
                      setPendingPlanDismissed(false);
                      if (hasBundle) {
                        await fetch(`/api/sites/${state.siteId}/build`, { method: "POST" }).catch(() => undefined);
                        void pollBuildThenReload();
                      }
                    }}
                    onPlanDiscarded={async () => {
                      await refreshState();
                      setPendingPlanDismissed(false);
                    }}
                  />
                ) : null}
                {tab === "tasks" ? (
                  <EditorTasks
                    siteId={state.siteId}
                    locale={locale}
                    tasks={state.tasks}
                    hasPendingPlan={!!state.pendingPlan}
                    buildQueuedNote={buildQueuedNote}
                    canUndoBatch={preBatchVersion !== null}
                    preBatchVersion={preBatchVersion}
                    running={running}
                    onRun={() => runQueue()}
                    onTasksChanged={(tasks) => setState((s) => ({ ...s, tasks }))}
                    onUndoBatch={undoBatch}
                    onDiscardPendingPlan={discardPendingPlan}
                  />
                ) : null}
              </div>
            </>
          )}
        </div>
      </div>

      {picker.set ? <MediaPicker siteId={state.siteId} locale={locale} onClose={() => setPicker({ set: null })} onPick={(ref) => { picker.set?.(ref); setPicker({ set: null }); }} /> : null}
    </div>
  );
}
