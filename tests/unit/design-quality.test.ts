// Visual-quality layer (design skills research: nutlope/hallmark MIT +
// heydamir/unslop CC BY 4.0) — tests for the four deterministic pieces:
//   1. DESIGN FLOOR + craft rules ride in EVERY engine prompt
//   2. locale-aware RTL/Persian typography contract
//   3. blueprint design direction (character/world/moments/signature)
//   4. VARIETY DEAL anti-convergence + the static slop lint
// The slop lint is additionally held to a "the mock is clean" invariant:
// the deterministic fallback output must not trigger the audit it enforces.

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  DESIGN_FLOOR,
  PLAN_SYSTEM,
  REACT_PAGE_SYSTEM,
  STATIC_DESIGN_SYSTEM,
  STATIC_PAGE_SYSTEM,
  directionBlock,
  localeCraftBlock,
  planUserPrompt,
  staticDesignUserPrompt,
  staticPageUserPrompt,
  reactPageUserPrompt,
} from "../../src/modules/ai-gateway/prompts";
import {
  deriveBlueprint,
  sanitizeBlueprint,
  sanitizeDirection,
  type SiteBlueprint,
} from "../../src/modules/ai-gateway/blueprint";
import { sanitizeSpec } from "../../src/modules/ai-gateway/spec";
import {
  dealGuidance,
  fingerprintOfSpec,
} from "../../src/modules/ai-gateway/variety";
import {
  cssHintsForPages,
  lintCss,
  lintHtml,
  lintSite,
  slopRepairHints,
} from "../../src/modules/bundle/sloplint";
import { mockDesignCss, mockAppJs } from "../../src/modules/bundle/tokens-css";
import { rawSpecFixture } from "./fixtures";

// ---------- prompt floor ----------

describe("DESIGN FLOOR rides in every engine prompt", () => {
  for (const [name, prompt] of [
    ["STATIC_DESIGN_SYSTEM", STATIC_DESIGN_SYSTEM],
    ["STATIC_PAGE_SYSTEM", STATIC_PAGE_SYSTEM],
    ["REACT_PAGE_SYSTEM", REACT_PAGE_SYSTEM],
  ] as const) {
    it(`${name} carries the floor`, () => {
      assert.ok(prompt.includes("DESIGN FLOOR"), `${name} must embed the floor`);
      for (const marker of [
        "purple-to-blue",
        "background-clip:text",
        "transition:all",
        "prefers-reduced-motion",
        ":focus-visible",
        "1280×800",
        "minmax(0,1fr)",
        "Trusted by 10,000+",
        "tabular-nums",
      ]) {
        assert.ok(prompt.includes(marker), `${name} must mention "${marker}"`);
      }
      // Craft rules travel with the floor (one shared constant).
      assert.equal(STATIC_DESIGN_SYSTEM.includes(DESIGN_FLOOR), true);
    });
  }

  it("PLAN_SYSTEM documents the direction contract and bans template words", () => {
    assert.ok(PLAN_SYSTEM.includes('"direction"'));
    assert.ok(PLAN_SYSTEM.includes("DIRECTION RULES"));
    assert.ok(PLAN_SYSTEM.includes("FORBIDDEN"));
    assert.ok(PLAN_SYSTEM.includes("Persian digits"));
  });
});

// ---------- locale craft (RTL) ----------

describe("localeCraftBlock (RTL typography contract)", () => {
  it("fa gets the Persian contract", () => {
    const block = localeCraftBlock("fa");
    assert.ok(block.includes("RTL TYPOGRAPHY CONTRACT"));
    assert.ok(block.includes("letter-spacing: 0"));
    assert.ok(block.includes("«؟»") || block.includes("؟"));
    assert.ok(block.includes("۰۱۲۳۴۵۶۷۸۹"));
    assert.ok(block.includes("<bdi>"));
    assert.ok(block.includes("No italic"));
  });

  it("latin locales stay untouched", () => {
    assert.equal(localeCraftBlock("en"), "");
  });

  it("the RTL contract rides in the locale-aware user prompts only for fa", () => {
    const base = {
      blueprintJson: "{}",
      brand: {},
      brief: "b",
      pageList: "home",
      locale: "fa",
      mediaUrls: [],
    };
    assert.ok(staticDesignUserPrompt(base).includes("RTL TYPOGRAPHY CONTRACT"));
    assert.ok(
      !staticDesignUserPrompt({ ...base, locale: "en" }).includes("RTL TYPOGRAPHY CONTRACT")
    );
    const page = staticPageUserPrompt({
      pageSlug: "home",
      pageTitle: "Home",
      nav: "home",
      brand: {},
      brief: "b",
      locale: "fa",
      contentOutline: {},
      mediaUrls: [],
      imageSlots: [],
      siblingPages: ["home"],
      cssSummary: "s",
      widgetSlots: "w",
    });
    assert.ok(page.includes("RTL TYPOGRAPHY CONTRACT"));
    const react = reactPageUserPrompt({
      pageSlug: "home",
      pageTitle: "Home",
      nav: "home",
      brand: {},
      brief: "b",
      locale: "fa",
      contentOutline: {},
      siblingPages: ["home"],
      cssSummary: "s",
      widgetSlots: "w",
    });
    assert.ok(react.includes("RTL TYPOGRAPHY CONTRACT"));
  });
});

// ---------- design direction ----------

describe("design direction (character/world/moments/signature)", () => {
  it("sanitizeDirection keeps valid fields, trims and caps", () => {
    const d = sanitizeDirection({
      character: "  calm, exact,  a little warm ",
      world: "x".repeat(400),
      moments: 42,
      signature: "hand-drawn underlines",
    });
    assert.ok(d);
    assert.equal(d.character, "calm, exact, a little warm");
    assert.equal(d.world.length, 300);
    assert.equal(d.moments, "");
    assert.equal(d.signature, "hand-drawn underlines");
  });

  it("sanitizeDirection drops junk entirely", () => {
    assert.equal(sanitizeDirection(null), null);
    assert.equal(sanitizeDirection("nope"), null);
    assert.equal(sanitizeDirection({ character: 7, world: null }), null);
  });

  it("deriveBlueprint carries a valid direction and sanitizeBlueprint round-trips it", () => {
    const spec = sanitizeSpec(rawSpecFixture())!;
    const direction = { character: "warm, craft-first", world: "flour and wood ovens", moments: "the menu board", signature: "a stamp motif" };
    const bp = deriveBlueprint(spec, { direction });
    assert.deepEqual(bp.direction, direction);
    const round = sanitizeBlueprint(JSON.parse(JSON.stringify(bp)));
    assert.ok(round?.direction);
    assert.equal(round!.direction!.signature, "a stamp motif");
  });

  it("old blueprints without direction stay valid (backward compatible)", () => {
    const spec = sanitizeSpec(rawSpecFixture())!;
    const bp = deriveBlueprint(spec);
    assert.equal(bp.direction, undefined);
    const round = sanitizeBlueprint(JSON.parse(JSON.stringify(bp)));
    assert.ok(round);
    assert.equal(round!.direction, undefined);
  });

  it("directionBlock renders for the build agents and vanishes when absent", () => {
    const bp = { direction: { character: "calm", world: "w", moments: "m", signature: "s" } } as SiteBlueprint;
    const withBlock = staticDesignUserPrompt({
      blueprintJson: "{}",
      brand: {},
      brief: "b",
      pageList: "home",
      locale: "en",
      mediaUrls: [],
      direction: bp.direction,
    });
    assert.ok(withBlock.includes("DESIGN DIRECTION"));
    assert.ok(withBlock.includes("calm"));
    const without = staticDesignUserPrompt({
      blueprintJson: "{}",
      brand: {},
      brief: "b",
      pageList: "home",
      locale: "en",
      mediaUrls: [],
    });
    assert.ok(!without.includes("DESIGN DIRECTION"));
    assert.equal(directionBlock(null), "");
  });
});

// ---------- variety deal ----------

describe("VARIETY DEAL (anti-convergence)", () => {
  it("no recent sites → no block (prompt keeps the pre-feature shape)", () => {
    assert.equal(dealGuidance([]), null);
    assert.equal(dealGuidance([{}, {}]), null);
  });

  it("repeated axes are named and the planner is told to differ", () => {
    const recent = [
      { theme: "dark", font: "modern", align: "center", buttonStyle: "gradient", density: "regular" },
      { theme: "dark", font: "modern", align: "center", buttonStyle: "solid", density: "airy" },
      { theme: "dark", font: "modern", align: "center", buttonStyle: "outline", density: "compact" },
    ];
    const block = dealGuidance(recent);
    assert.ok(block);
    assert.ok(block.includes("VARIETY DEAL"));
    assert.ok(block.includes('theme "dark"'));
    assert.ok(block.includes('align "center"'));
    assert.ok(block.includes("at least TWO"));
    assert.ok(block.includes("brandNotes"));
  });

  it("diverse recent sites produce a softer deal", () => {
    const block = dealGuidance([
      { theme: "dark", font: "modern", radius: "sharp" },
      { theme: "light", font: "classic", radius: "rounded" },
    ]);
    assert.ok(block);
    assert.ok(!block.includes('theme "dark"'), "no dominant axis should be called out");
  });

  it("fingerprintOfSpec reads tokens + hero variant leniently", () => {
    const spec = sanitizeSpec(rawSpecFixture())!;
    const fp = fingerprintOfSpec(JSON.parse(JSON.stringify(spec)));
    assert.ok(fp);
    assert.ok(fp.theme);
    assert.ok(fp.font);
    assert.equal(fingerprintOfSpec("junk"), null);
    assert.equal(fingerprintOfSpec(null), null);
  });

  it("planUserPrompt embeds the variety block and the direction return shape", () => {
    const p = planUserPrompt('{"siteName":"X","pages":["home"]}', null, null, "VARIETY DEAL — differ");
    assert.ok(p.includes("VARIETY DEAL — differ"));
    assert.ok(p.includes("brief, direction, widgets"), "plan return shape must include direction");
    const plain = planUserPrompt('{"siteName":"X","pages":["home"]}', null);
    assert.ok(!plain.includes("VARIETY DEAL — differ"));
  });
});

// ---------- slop lint ----------

describe("slop lint (static AI-tell audit)", () => {
  it("catches the canonical CSS tells", () => {
    const css = [
      ":root{--sf-primary:#8b5cf6}",
      ".a{background:linear-gradient(90deg,#8b5cf6,#3b82f6)}",
      ".b{background:linear-gradient(90deg,#8b5cf6,#ec4899);-webkit-background-clip:text;color:transparent}",
      ".c{transition:all .2s}",
      ".d{transition:width .2s}",
      ".e{box-shadow:0 0 24px rgba(139,92,246,.5)}",
      ".f{text-transform:uppercase;letter-spacing:.12em}",
      ".g{width:100vw}",
      ".h{min-height:100vh}",
      "@keyframes slide{from{margin-left:-10px}to{margin-left:0}}",
    ].join("\n");
    const codes = lintCss(css).map((f) => f.code);
    for (const expected of [
      "purple-gradient",
      "gradient-text",
      "transition-all",
      "animate-layout-props",
      "glow-shadow",
      "tracked-caps-label",
      "vw-usage",
      "vh-hero",
      "keyframe-layout-props",
    ]) {
      assert.ok(codes.includes(expected), `must flag ${expected} (got ${codes.join(",")})`);
    }
  });

  it("catches the HTML tells", () => {
    const html = [
      "<h2>✨ Features</h2>",
      "<button>Supercharge your team!</button>",
      "<p>Trusted by 10,000+ teams</p>",
      '<div class="animate-pulse">x</div>',
      '<span style="background:linear-gradient(...);-webkit-background-clip:text">g</span>',
    ].join(" ");
    const codes = lintHtml(html).map((f) => f.code);
    for (const expected of ["emoji-icon", "hype-copy", "shouty-cta", "invented-proof", "looping-motion", "gradient-text"]) {
      assert.ok(codes.includes(expected), `must flag ${expected} (got ${codes.join(",")})`);
    }
  });

  it("the deterministic mock output is CLEAN (the fallback obeys its own floor)", () => {
    const spec = sanitizeSpec(rawSpecFixture())!;
    const bp = deriveBlueprint(spec);
    const css = mockDesignCss(bp);
    const cssFindings = lintCss(css);
    assert.deepEqual(cssFindings, [], `mock css must lint clean, got: ${JSON.stringify(cssFindings)}`);
    assert.equal(mockAppJs("subtle").includes("animate-pulse"), false);
  });

  it("repair hints carry message + fix, css hints are page-safe", () => {
    const findings = lintHtml("<h1>🚀 Launch</h1>");
    const hints = slopRepairHints(findings);
    assert.ok(hints.length >= 1);
    assert.ok(hints[0].includes("→"));
    const cssHints = cssHintsForPages(lintCss("a{transition:all .2s}"));
    assert.equal(cssHints.length, 1);
    assert.ok(cssHints[0].includes("shared stylesheet"));
  });

  it("lintSite groups findings per page and counts totals", () => {
    const report = lintSite("a{transition:all .2s}", {
      home: "<h2>🔥 Hot</h2>",
      about: "<p>fine</p>",
    });
    assert.equal(report.css.length, 1);
    assert.deepEqual(report.flaggedPages, ["home"]);
    assert.equal(report.total, 2);
    assert.ok(report.pages["home"][0].code.startsWith("emoji"));
  });
});
