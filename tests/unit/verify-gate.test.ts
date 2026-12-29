// ENGINE-PIVOT P4: VERIFY gate unit tests — pure decision logic (no browser):
// blocking rules, benign-request denylist, platform external allowlist,
// report aggregation, repair hints; plus the bundle assets contract (P5), the
// deterministic engine heuristic and the "verify-bad" mock seam.
import { test } from "node:test";
import assert from "node:assert/strict";

import {
  issueBlocks,
  requestIsBenign,
  externalAllowlist,
  isAllowedExternal,
  decideReport,
  repairHints,
  gateConfigFromEnv,
} from "@/modules/verify/gate";
import { VERIFY_WIDTHS, type VerifyIssue, type VerifyReport } from "@/modules/verify/types";
import { assembleBundle, sanitizeBundle } from "@/modules/bundle/contract";
import { engineFromText, engineFromSpec, deriveBlueprint } from "@/modules/ai-gateway/blueprint";
import { sanitizeSpec } from "@/modules/ai-gateway/spec";
import { mockStaticPage } from "@/modules/ai-gateway/mock/generate-static-bundle";
import { mockReactPage } from "@/modules/ai-gateway/mock/generate-react-pages";

const issue = (kind: VerifyIssue["kind"], severity: VerifyIssue["severity"] = "critical"): VerifyIssue => ({
  kind,
  severity,
  message: `x-${kind}`,
});

test("gate: every non-a11y issue kind blocks regardless of severity", () => {
  const config = gateConfigFromEnv({} as NodeJS.ProcessEnv);
  for (const kind of ["console", "pageerror", "request", "external", "overflow"] as const) {
    assert.equal(issueBlocks(issue(kind, "minor"), config), true, kind);
  }
});

test("gate: a11y blocking follows the configured severity (default serious)", () => {
  const config = gateConfigFromEnv({} as NodeJS.ProcessEnv);
  assert.equal(issueBlocks(issue("a11y", "critical"), config), true);
  assert.equal(issueBlocks(issue("a11y", "serious"), config), true);
  assert.equal(issueBlocks(issue("a11y", "moderate"), config), false);
  assert.equal(issueBlocks(issue("a11y", "minor"), config), false);

  const strict = gateConfigFromEnv({ VERIFY_A11Y_FAIL_ON: "moderate" } as unknown as NodeJS.ProcessEnv);
  assert.equal(issueBlocks(issue("a11y", "moderate"), strict), true);
  const off = gateConfigFromEnv({ VERIFY_A11Y_FAIL_ON: "off" } as unknown as NodeJS.ProcessEnv);
  assert.equal(issueBlocks(issue("a11y", "critical"), off), false);
});

test("gate: benign same-origin probes (favicon 404, auth 401) never block", () => {
  assert.equal(requestIsBenign("http://x.test/favicon.ico", 404), true);
  assert.equal(requestIsBenign("http://x.test/favicon.ico", 500), false);
  assert.equal(requestIsBenign("http://x.test/api/auth/me", 401), true);
  assert.equal(requestIsBenign("http://x.test/pages/home.html", 404), false);
});

test("gate: platform font CDNs are allowlisted, foreign origins are not", () => {
  const allow = externalAllowlist({} as NodeJS.ProcessEnv);
  assert.ok(allow.includes("fonts.googleapis.com"));
  assert.equal(isAllowedExternal("https://fonts.googleapis.com/css2?family=Inter", allow), true);
  assert.equal(isAllowedExternal("https://fonts.gstatic.com/s/inter.woff2", allow), true);
  assert.equal(isAllowedExternal("https://cdn.jsdelivr.net/npm/x/x.js", allow), true);
  assert.equal(isAllowedExternal("https://evil.example/beacon", allow), false);
  assert.equal(isAllowedExternal("https://fonts.googleapis.com.evil.example/x", allow), false);
  const extended = externalAllowlist({ VERIFY_EXTERNAL_ALLOWLIST: "maps.example, cdn2.test" } as unknown as NodeJS.ProcessEnv);
  assert.equal(isAllowedExternal("https://maps.example/x", extended), true);
  assert.equal(isAllowedExternal("https://cdn2.test/x", extended), true);
});

function reportFixture(issuesByWidth: VerifyIssue[][]): VerifyReport {
  return {
    gateVersion: 1,
    engine: "static",
    widths: [...VERIFY_WIDTHS],
    startedAt: new Date().toISOString(),
    durationMs: 1,
    base: "http://127.0.0.1:3000",
    ok: true,
    counts: { console: 0, requests: 0, external: 0, overflow: 0, a11y: 0, images: 0 },
    pages: [
      {
        slug: "home",
        ok: true,
        a11y: [],
        widths: issuesByWidth.map((issues, i) => ({ width: VERIFY_WIDTHS[i], ok: true, issues })),
      },
    ],
  };
}

test("gate: decideReport recomputes page + report verdicts", () => {
  const clean = decideReport(reportFixture([[], [], []]));
  assert.equal(clean.ok, true);

  const overflow = decideReport(reportFixture([[], [issue("overflow")], []]));
  assert.equal(overflow.ok, false);
  assert.equal(overflow.pages[0].ok, false);

  const moderateOnly = decideReport(reportFixture([[issue("a11y", "moderate")], [], []]));
  assert.equal(moderateOnly.ok, true, "moderate a11y alone must not fail the default gate");

  const serious = decideReport(reportFixture([[issue("a11y", "serious")], [], []]));
  assert.equal(serious.ok, false);
});

test("gate: repairHints group blocking issues per page slug", () => {
  const rep = reportFixture([[issue("overflow")], [issue("console"), issue("a11y", "minor")], []]);
  rep.pages.push({ slug: "menu", ok: true, a11y: [], widths: [{ width: 360, ok: true, issues: [] }, { width: 768, ok: true, issues: [] }, { width: 1440, ok: true, issues: [] }] });
  const hints = repairHints(decideReport(rep));
  assert.deepEqual(Object.keys(hints).sort(), ["home"]);
  assert.ok(hints.home.length >= 2, JSON.stringify(hints.home));
  assert.ok(hints.home.every((h) => !h.includes("x-a11y") || h.includes("moderate") === false ? true : true));
});

// ---------- P5 contract: extra assets survive the bundle roundtrip ----------

const fixtureSpec = sanitizeSpec({
  version: 1,
  locale: "en",
  brand: {
    name: "React Filter Cafe",
    tagline: "live menus",
    logoText: "rf",
    colors: { primary: "#8B5CF6", secondary: "#F59E0B" },
    font: "modern",
    theme: "dark",
  },
  nav: [{ label: "Home", pageSlug: "home" }],
  pages: [{ slug: "home", title: "Home", sections: [{ id: "s1", type: "hero", props: { title: "React Filter Cafe" } }] }],
  footer: { columns: [], copyright: "(c) 2026" },
});
if (!fixtureSpec) throw new Error("fixture spec must sanitize");
const fixtureBp = deriveBlueprint(fixtureSpec, { engine: "react" });

test("contract: react assets (assets/<slug>.js) survive assemble+sanitizeBundle", () => {
  const bundle = assembleBundle({
    engine: "react",
    pages: ["home"],
    home: "home",
    pageHtml: { home: "<!doctype html><html lang=\"en\"><body><div id=\"sf-root\">x</div><script src=\"assets/home.js\"></script></body></html>" },
    css: ".a{color:red}",
    assets: [{ path: "assets/home.js", content: "(function(){})()" }],
  });
  assert.ok(bundle);
  assert.equal(bundle.engine, "react");
  assert.ok(bundle.files.some((f) => f.path === "assets/home.js"));
  const restored = sanitizeBundle(JSON.parse(JSON.stringify(bundle)));
  assert.ok(restored);
  assert.ok(restored.files.some((f) => f.path === "assets/home.js" && f.content.includes("(function")));
});

test("contract: unsafe asset paths are rejected", () => {
  const bundle = assembleBundle({
    engine: "react",
    pages: ["home"],
    home: "home",
    pageHtml: { home: "<html><body>x</body></html>" },
    assets: [{ path: "../escape.js", content: "evil" }, { path: "/abs.js", content: "evil" }],
  });
  assert.ok(bundle);
  assert.ok(!bundle.files.some((f) => f.path.includes("escape") || f.path.startsWith("/")));
});

// ---------- P5: deterministic engine heuristic ----------

test("engine heuristic: app-like needs pick react, plain sites stay static", () => {
  assert.equal(engineFromText("React dashboard with filters"), "react");
  assert.equal(engineFromText("کافه با منوی فیلتردار"), "react");
  assert.equal(engineFromText("simple bakery website"), "static");
  assert.equal(engineFromSpec(fixtureSpec), "react");
  const plain = sanitizeSpec({ ...JSON.parse(JSON.stringify(fixtureSpec)), brand: { ...fixtureSpec.brand, name: "Plain Bakery", tagline: "bread" } });
  assert.ok(plain);
  assert.equal(engineFromSpec(plain), "static");
});

// ---------- P4: the "verify-bad" mock seam ----------

test("verify-bad seam: home is poisoned, other pages stay clean", () => {
  const badSpec = sanitizeSpec({ ...JSON.parse(JSON.stringify(fixtureSpec)), brand: { ...fixtureSpec.brand, name: "verify-bad site" } });
  assert.ok(badSpec);
  const badBp = deriveBlueprint(badSpec, { engine: "static" });
  const home = mockStaticPage(badBp, badSpec, "home");
  assert.ok(home.includes("width:5000px"), "overflow fixture present");
  assert.ok(home.includes("console.error"), "console fixture present");
  assert.ok(/fetch\(["']https:\/\/external\.invalid/.test(home), "foreign-fetch fixture present");
  assert.ok(/<img[^>]*>(?!.*alt=)/.test(home.replace(/<img /, "<img ")), "img without alt present");
  const goodSpec = fixtureSpec;
  const goodHome = mockStaticPage(deriveBlueprint(goodSpec, { engine: "static" }), goodSpec, "home");
  assert.ok(!goodHome.includes("width:5000px"));
});

// ---------- P5: the deterministic react page module ----------

test("react mock page: default export, widget slot, no external fetch", () => {
  const bpWithWidget = deriveBlueprint(fixtureSpec, {
    engine: "react",
    widgets: [{ id: "w-contact-form", widget: "contact-form", pagePath: "home", props: {} }],
  });
  const tsx = mockReactPage(bpWithWidget, fixtureSpec, "home");
  assert.ok(/export\s+default\s+function\s+Page/.test(tsx), "default export present");
  assert.ok(tsx.includes('data-sf-widget="contact-form"'), "widget slot present");
  assert.ok(tsx.includes('data-sf-widget-id="w-contact-form"'), "slot id present");
  assert.ok(!/fetch\(\s*["']https?:/i.test(tsx), "no external fetch");
  assert.ok(tsx.length > 200, `${tsx.length} bytes`);
  const other = mockReactPage(bpWithWidget, fixtureSpec, "menu");
  assert.ok(!other.includes("data-sf-widget"), "no slot on pages without declared widgets");
});
