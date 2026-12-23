// Unit tests for extractJson — tolerant LLM-output parsing (roadmap Phase 0,
// "basic tests": unit coverage for extractJson).

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { extractJson, firstBalancedObject } from "../../src/modules/ai-gateway/extract-json";

describe("extractJson", () => {
  it("parses a plain JSON object", () => {
    assert.deepEqual(extractJson('{"a":1}'), { a: 1 });
  });

  it("parses JSON inside a ```json fence", () => {
    const text = 'Sure! Here is your plan:\n\n```json\n{"summary":"x","ops":[]}\n```\n\nHope that helps.';
    assert.deepEqual(extractJson(text), { summary: "x", ops: [] });
  });

  it("parses JSON inside a bare ``` fence", () => {
    const text = '```\n{"ok":true}\n```';
    assert.deepEqual(extractJson(text), { ok: true });
  });

  it("parses an unterminated trailing fence", () => {
    const text = '```json\n{"truncated":1}';
    assert.deepEqual(extractJson(text), { truncated: 1 });
  });

  it("extracts the first balanced object embedded in prose with nested braces", () => {
    const text = 'Here you go: {"a":{"b":"c { not a brace }"},"d":2} — thanks!';
    assert.deepEqual(extractJson(text), { a: { b: "c { not a brace }" }, d: 2 });
  });

  it("ignores braces inside double-quoted strings", () => {
    const text = '{"quote":"has \\" and { braces }"}';
    assert.deepEqual(extractJson(text), { quote: 'has " and { braces }' });
  });

  it("prefers the fence over an embedded lookalike later in the text", () => {
    const text = '```json\n{"real":true}\n``` and here is {"fake":1}';
    assert.deepEqual(extractJson(text), { real: true });
  });

  it("returns null for garbage without any JSON object", () => {
    assert.equal(extractJson("no json here at all"), null);
  });

  it("returns null for empty / non-string input", () => {
    assert.equal(extractJson(""), null);
    assert.equal(extractJson("   "), null);
    assert.equal(extractJson(undefined as unknown as string), null);
    assert.equal(extractJson(42 as unknown as string), null);
  });

  it("returns null for scalar JSON (useless for specs/diffs)", () => {
    assert.equal(extractJson("42"), null);
    assert.equal(extractJson('"just a string"'), null);
    assert.equal(extractJson("null"), null);
  });
});

describe("firstBalancedObject", () => {
  it("returns the full balanced block", () => {
    assert.equal(firstBalancedObject('x {"a":{"b":1}} y'), '{"a":{"b":1}}');
  });

  it("returns null when no balanced block exists", () => {
    assert.equal(firstBalancedObject('{"unbalanced":1'), null);
    assert.equal(firstBalancedObject("no braces"), null);
  });
});
