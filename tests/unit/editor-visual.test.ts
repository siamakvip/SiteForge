// Visual Editor (roadmap V8) — refs, task sanitizer, ref-aware planning.

import { test } from "node:test";
import assert from "node:assert/strict";
import { sanitizeSpec } from "@/modules/ai-gateway/spec";
import { rawSpecFixture } from "./fixtures";
import { buildPageRefs, resolveTaskRef, refByNum, summarizeRefsForPrompt, matchRegionToSection, collectTextProps, getPropByPath } from "@/modules/editor/refs";
import { sanitizeEditorTasks, sanitizeTaskRef, parseEditorTasks, MAX_EDITOR_TASKS } from "@/modules/editor/tasks";
import { planRevision } from "@/modules/ai-gateway/mock/plan-revision";
import { bridgeScriptHtml, bridgeConfigFor } from "@/modules/editor/bridge";

function spec() {
  return sanitizeSpec(rawSpecFixture())!;
}

test("editor refs: numbered sections + widgets + shared nav/footer per page", () => {
  const s = spec();
  const widgets = [{ id: "wid-1234abcd", widget: "contact-form", pagePath: "contact" }];
  const homeRefs = buildPageRefs(s, widgets, "home", "en");
  assert.equal(homeRefs.length, 4); // 2 sections + nav + footer
  assert.deepEqual(homeRefs.map((r) => r.num), [1, 2, 3, 4]);
  assert.equal(homeRefs[0].kind, "section");
  assert.equal(homeRefs[0].sectionId, "hero-1");
  assert.equal(homeRefs[2].kind, "nav");
  assert.equal(homeRefs[3].kind, "footer");
  assert.ok(homeRefs[3].label.includes("shared") || homeRefs[3].label.includes("Footer") || homeRefs[3].label.length > 0);

  const contactRefs = buildPageRefs(s, widgets, "contact", "en");
  assert.equal(contactRefs.length, 4); // 1 section + 1 widget + nav + footer
  const widgetRef = contactRefs.find((r) => r.kind === "widget");
  assert.ok(widgetRef);
  assert.equal(widgetRef!.widgetId, "wid-1234abcd");

  // Deterministic + locale-aware labels
  const faRefs = buildPageRefs(s, widgets, "home", "fa");
  assert.equal(faRefs[0].num, homeRefs[0].num);
  assert.equal(faRefs[2].shellArea, "nav");
});

test("editor refs: refByNum + prompt summary marks the selection", () => {
  const s = spec();
  const refs = buildPageRefs(s, [], "home", "en");
  assert.equal(refByNum(refs, 2)?.sectionId, "feat-1");
  assert.equal(refByNum(refs, 99), null);
  assert.equal(refByNum(refs, undefined), null);
  const summary = summarizeRefsForPrompt(refs, [2]);
  assert.ok(summary.includes("1."));
  assert.ok(summary.includes("[SELECTED]"));
});

test("editor refs: resolveTaskRef validates ids against the CURRENT spec, never guesses", () => {
  const s = spec();
  const okRef = { kind: "section" as const, pagePath: "home", sectionId: "hero-1" };
  assert.deepEqual(resolveTaskRef(s, okRef)?.sectionId, "hero-1");

  // Stale id → null (no silent retarget)
  assert.equal(resolveTaskRef(s, { kind: "section", pagePath: "home", sectionId: "gone-1" }), null);
  // Unknown page → null
  assert.equal(resolveTaskRef(s, { kind: "section", pagePath: "nope", sectionId: "hero-1" }), null);
  // Region descriptor: text match maps to the closest section
  const region = resolveTaskRef(s, { kind: "region", pagePath: "home", descriptor: { tag: "h2", textSnippet: "great coffee" } });
  assert.equal(region?.sectionId, "hero-1");
  // Region with no match keeps the page-level ref (planner decides)
  const regionMiss = resolveTaskRef(s, { kind: "region", pagePath: "home", descriptor: { tag: "div", textSnippet: "zzz unfindable zzz" } });
  assert.ok(regionMiss && !regionMiss.sectionId);
  // Shared areas pass through
  assert.equal(resolveTaskRef(s, { kind: "footer", pagePath: "home" })?.shellArea, "footer");
});

test("task sanitizer: shape-only ref checks + bounded queue", () => {
  const ref = sanitizeTaskRef({
    kind: "section",
    pagePath: "home",
    sectionId: "hero-1;DROP TABLE", // rejected by charset rule
    propPath: "props.__proto__", // rejected: charset
    num: 3,
    label: "Hero — Hello world",
  });
  assert.ok(ref);
  assert.equal(ref!.sectionId, undefined);
  assert.equal(ref!.propPath, undefined);
  assert.equal(ref!.num, 3);

  const bad = sanitizeTaskRef({ kind: " coordinates ", pagePath: "home" });
  assert.equal(bad, undefined);

  const tasks = Array.from({ length: MAX_EDITOR_TASKS + 5 }, (_, i) => ({
    id: `task-a${i}bcd`,
    instruction: `do thing ${i}`,
    status: "QUEUED",
  }));
  const sanitized = sanitizeEditorTasks(tasks);
  assert.equal(sanitized.length, MAX_EDITOR_TASKS);
  // Junk rows drop; instructions < 2 chars drop
  assert.equal(sanitizeEditorTasks([{ instruction: "x" }, null, "junk", { id: "task-abcdefgh", instruction: "ok task" }]).length, 1);
  assert.deepEqual(parseEditorTasks(null), []);
});

test("ref-aware planner: selected element title patch beats keyword guessing", () => {
  const s = spec();
  const refs = buildPageRefs(s, [], "home", "en").map((r) => ({ num: r.num, kind: r.kind, sectionId: r.sectionId, label: r.label }));
  const diff = planRevision(s, "make this element better", {
    editorContext: { pagePath: "home", refs, selectionNums: [2] },
  });
  assert.equal(diff.ops.length, 1);
  assert.equal(diff.ops[0].type, "patchSectionProps");
  assert.equal((diff.ops[0].params as { sectionId?: string }).sectionId, "feat-1");
});

test("ref-aware planner: explicit quoted value + element number", () => {
  const s = spec();
  const refs = buildPageRefs(s, [], "home", "en").map((r) => ({ num: r.num, kind: r.kind, sectionId: r.sectionId, label: r.label }));
  const diff = planRevision(s, 'عنوان عنصر 1 را بگذار «قهوه تازه هر روز»', {
    editorContext: { pagePath: "home", refs, selectionNums: [] },
  });
  assert.equal(diff.ops[0].type, "patchSectionProps");
  assert.equal((diff.ops[0].params as { props?: Record<string, unknown> }).props!.title, "قهوه تازه هر روز");
});

test("ref-aware planner: footer selection → updateShell (shared definition)", () => {
  const s = spec();
  const refs = buildPageRefs(s, [], "home", "en").map((r) => ({ num: r.num, kind: r.kind, shellArea: r.shellArea, label: r.label }));
  const diff = planRevision(s, 'footer note: © 2027 Test Cafe', {
    editorContext: { pagePath: "home", refs, selectionNums: [refs.length] }, // last ref = footer
  });
  assert.equal(diff.ops[0].type, "updateShell");
  const footer = (diff.ops[0].params as { footer?: { copyright?: string } }).footer;
  assert.equal(footer!.copyright, "© 2027 Test Cafe");
});

test("editor refs: matchRegionToSection upgrades bundle regions to real sections + props", () => {
  const s = spec();
  // Snippet word-overlap → hero section (no exact prop containment → no propPath)
  const hit = matchRegionToSection(s, "home", "coffee brewing guide");
  assert.equal(hit?.sectionId, "hero-1");
  assert.equal(hit?.propPath, undefined);
  // Precise double-click text → exact prop path (inline edit)
  const precise = matchRegionToSection(s, "home", "Hello world", "Hello world");
  assert.equal(precise?.sectionId, "hero-1");
  assert.equal(precise?.propPath, "props.title");
  assert.equal(precise?.propValue, "Hello world");
  // List item props resolve to their indexed path
  const listHit = matchRegionToSection(s, "home", "Fast", "Fast");
  assert.equal(listHit?.sectionId, "feat-1");
  assert.equal(listHit?.propPath, "props.items[0].title");
  // No match / unknown page → null (caller keeps the plain region ref)
  assert.equal(matchRegionToSection(s, "home", "zzz unfindable zzz"), null);
  assert.equal(matchRegionToSection(s, "nope", "Hello world"), null);
  assert.equal(matchRegionToSection(s, "home", "ab"), null); // needle too short
});

test("editor refs: matchRegionToSection resolves shared chrome (nav/footer labels)", () => {
  const s = spec();
  // Clicking a menu item ("Contact" in the nav) → the SHELL nav editor,
  // never a guessed page section.
  const navHit = matchRegionToSection(s, "home", "Contact");
  assert.deepEqual(navHit, { shellArea: "nav" });
  // Footer copyright text → the footer shell editor.
  const footerHit = matchRegionToSection(s, "home", "© 2026 Test Cafe");
  assert.deepEqual(footerHit, { shellArea: "footer" });
  // Section text still wins over chrome when it is clearly section copy.
  const sectionHit = matchRegionToSection(s, "home", "Great coffee brewing guide");
  assert.equal(sectionHit?.sectionId, "hero-1");
});

test("editor refs: collectTextProps + getPropByPath round-trip indexed list paths", () => {
  const props = { title: "Menu", items: [{ q: "First", a: "Answer" }, { q: "Second" }] };
  const paths = collectTextProps(props).map((c) => c.path);
  assert.ok(paths.includes("props.items[1].q"));
  assert.equal(getPropByPath(props, "props.title"), "Menu");
  assert.equal(getPropByPath(props, "props.items[0].a"), "Answer");
  assert.equal(getPropByPath(props, "props.items[1].q"), "Second");
  assert.equal(getPropByPath(props, "props.items[5].q"), undefined);
  assert.equal(getPropByPath(props, "nonsense"), undefined);
});

test("bridge script: owner-only payload is breakout-safe and mode-aware", () => {
  const cfg = bridgeConfigFor("home", "fa", {
    markerPlaceholder: "یادداشت…</script><script>alert(1)</script>",
    markerSave: "ذخیره",
    markerCancel: "لغو",
    selected: "انتخاب",
  });
  const html = bridgeScriptHtml(cfg);
  // PURE JS: no <script> wrapper inside the payload — the injection point
  // renders <script dangerouslySetInnerHTML>, so a literal "<script>" in the
  // body is a SyntaxError that silently kills the whole bridge (the actual
  // production bug behind "bundle selections never work").
  assert.ok(!html.includes("</script>"), "bridge payload must not contain </script>");
  assert.ok(!html.trimStart().startsWith("<script>"));
  assert.ok(html.trimStart().startsWith("(function"));
  assert.ok(html.trimEnd().endsWith("})();"));
  // The hostile label cannot break out of the script context.
  assert.ok(!html.includes("</script><script>"));
  assert.ok(html.includes("sf:mode"));
  assert.ok(html.includes("sf:select"));
  assert.ok(html.includes("sf:marker"));
  assert.ok(html.includes("sf:dblclick")); // bundle double-click → Settings/inline edit
  // Persian label survives verbatim (no HTML-entity double-escaping)
  assert.ok(html.includes("یادداشت"));
});
