// Domain name suggestions — deterministic rule engine (no AI), spec §2-B.

import { test } from "node:test";
import assert from "node:assert/strict";
import { RuleBasedSuggester, transliterateFa, normalizeBrandToken } from "../../src/modules/domains/suggester";

test("transliterateFa maps Persian letters to latin", () => {
  assert.equal(transliterateFa("کافه"), "kafh");
  assert.equal(transliterateFa("آپ"), "ap");
});

test("normalizeBrandToken strips non-alphanumerics", () => {
  assert.equal(normalizeBrandToken("Nova Analytics"), "novaanalytics");
  assert.equal(normalizeBrandToken("کافه من", "fa"), "kafhmn");
});

test("suggester: deterministic output, deduped, valid shapes", () => {
  const s = new RuleBasedSuggester();
  const a = s.suggest({ brand: "Nova", industry: "tech", tlds: ["com", "io"] });
  const b = s.suggest({ brand: "Nova", industry: "tech", tlds: ["com", "io"] });
  assert.deepEqual(a, b, "same input → same output");
  assert.ok(a.length > 0);
  const seen = new Set<string>();
  for (const c of a) {
    assert.ok(!seen.has(c.name), `duplicate candidate ${c.name}`);
    seen.add(c.name);
    assert.match(c.name, /^[a-z0-9][a-z0-9]*\.(com|io)$/);
    assert.ok(c.name.length <= 253);
  }
  assert.ok(a.some((c) => c.name.endsWith(".com")));
  assert.ok(a.some((c) => c.name.includes("nova")));
});

test("suggester: brand keyword combos include industry dictionary terms", () => {
  const s = new RuleBasedSuggester();
  const out = s.suggest({ brand: "Nova", industry: "cafe", tlds: ["com"] });
  assert.ok(out.some((c) => /coffee|brew|cafe/.test(c.name)), "industry dictionary applied");
});

test("suggester: fa brand is transliterated", () => {
  const s = new RuleBasedSuggester();
  const out = s.suggest({ brand: "کافه", locale: "fa", tlds: ["com"] });
  assert.ok(out.length > 0);
  assert.ok(out.every((c) => /^[a-z0-9.]+$/.test(c.name)), "latin-only candidates");
});

test("suggester: garbage input → empty", () => {
  const s = new RuleBasedSuggester();
  assert.deepEqual(s.suggest({ brand: "" }), []);
  assert.deepEqual(s.suggest({ brand: "!!" }), []);
});
