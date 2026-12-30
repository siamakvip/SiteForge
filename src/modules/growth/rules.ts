// Rule evaluation engine (spec §4). Deliberately minimal: AND/OR/NOT over
// field conditions with a fixed operator set. Deterministic conflict handling:
// the pipeline in eligibility.ts applies DENY rules AFTER audience rules, so
// exclusion always wins (predictable outcome for contradictory rules).

import type { RuleCond, RuleNode, RuleOp, GrowthContext, GrowthCustomerProfile } from "./types";

export const RULE_OPS: RuleOp[] = [
  "eq", "ne", "gt", "gte", "lt", "lte",
  "in", "not_in", "contains", "not_contains",
  "exists", "not_exists", "is_empty", "not_empty",
];

export const RULES_MAX_DEPTH = 5;
export const RULES_MAX_CONDS = 30;

/** Dotted-path getter over {profile, context} — context wins its namespace. */
export function getRuleField(
  profile: GrowthCustomerProfile,
  context: GrowthContext,
  field: string
): unknown {
  if (field.startsWith("context.")) {
    return (context as unknown as Record<string, unknown>)[field.slice("context.".length)];
  }
  let cur: unknown = profile;
  for (const part of field.split(".")) {
    if (cur === null || cur === undefined || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

/** Loose-but-safe equality: numbers coerce across number/string, rest strict. */
function looseEquals(a: unknown, b: unknown): boolean {
  if (a === null || a === undefined) return b === null || b === undefined;
  if (b === null || b === undefined) return false;
  if (typeof a === "number" || typeof b === "number") {
    const na = Number(a);
    const nb = Number(b);
    if (!Number.isNaN(na) && !Number.isNaN(nb)) return na === nb;
  }
  if (typeof a === "boolean" || typeof b === "boolean") {
    if (typeof a === "boolean" && typeof b === "boolean") return a === b;
    const ba = a === true || a === "true" ? true : a === false || a === "false" ? false : null;
    const bb = b === true || b === "true" ? true : b === false || b === "false" ? false : null;
    if (ba !== null && bb !== null) return ba === bb;
  }
  return String(a) === String(b);
}

function toNumber(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

export function evalCond(
  cond: RuleCond,
  profile: GrowthCustomerProfile,
  context: GrowthContext
): boolean {
  const value = getRuleField(profile, context, cond.field);
  const expected = cond.value;
  switch (cond.op) {
    case "exists":
      return value !== undefined && value !== null;
    case "not_exists":
      return value === undefined || value === null;
    case "is_empty":
      if (Array.isArray(value)) return value.length === 0;
      if (typeof value === "string") return value.length === 0;
      return value === undefined || value === null;
    case "not_empty":
      if (Array.isArray(value)) return value.length > 0;
      if (typeof value === "string") return value.length > 0;
      return false;
    case "in":
      return Array.isArray(expected) && expected.some((v) => looseEquals(value, v));
    case "not_in":
      return !(Array.isArray(expected) && expected.some((v) => looseEquals(value, v)));
    case "contains":
      if (Array.isArray(value)) return value.some((v) => looseEquals(v, expected));
      if (typeof value === "string") return value.includes(String(expected));
      return false;
    case "not_contains":
      if (Array.isArray(value)) return !value.some((v) => looseEquals(v, expected));
      if (typeof value === "string") return !value.includes(String(expected));
      return true;
    case "eq":
      return looseEquals(value, expected);
    case "ne":
      return !looseEquals(value, expected);
    case "gt":
    case "gte":
    case "lt":
    case "lte": {
      const a = toNumber(value);
      const b = toNumber(expected);
      if (a === null || b === null) return false;
      if (cond.op === "gt") return a > b;
      if (cond.op === "gte") return a >= b;
      if (cond.op === "lt") return a < b;
      return a <= b;
    }
    default:
      return false;
  }
}

export type RuleEvalResult = { ok: boolean; contextMatched: boolean };

/**
 * Evaluate a rule tree. `contextMatched` reports whether any condition on a
 * `context.*` field passed — ranking boosts context-relevant offers (spec §8).
 */
export function evaluateRules(
  node: RuleNode | null | undefined,
  profile: GrowthCustomerProfile,
  context: GrowthContext
): RuleEvalResult {
  if (!node) return { ok: true, contextMatched: false };
  return evalNode(node, profile, context);
}

function evalNode(
  node: RuleNode,
  profile: GrowthCustomerProfile,
  context: GrowthContext
): RuleEvalResult {
  if (node.cond) {
    const ok = evalCond(node.cond, profile, context);
    const isCtx = node.cond.field.startsWith("context.");
    return { ok, contextMatched: ok && isCtx };
  }
  if (node.all) {
    let ctx = false;
    for (const child of node.all) {
      const r = evalNode(child, profile, context);
      if (r.contextMatched) ctx = true;
      if (!r.ok) return { ok: false, contextMatched: ctx };
    }
    return { ok: true, contextMatched: ctx };
  }
  if (node.any) {
    let ctx = false;
    for (const child of node.any) {
      const r = evalNode(child, profile, context);
      if (r.contextMatched) ctx = true;
      if (r.ok) return { ok: true, contextMatched: ctx };
    }
    return { ok: false, contextMatched: ctx };
  }
  if (node.not) {
    const r = evalNode(node.not, profile, context);
    // A negated context condition is treated as NOT context-relevant — boosts
    // must come from positively-matched context rules only.
    return { ok: !r.ok, contextMatched: false };
  }
  // Empty node (no cond/all/any/not) matches everything.
  return { ok: true, contextMatched: false };
}

// ─── Validation ──────────────────────────────────────────────────────────────

export type RulesValidation = { ok: true } | { ok: false; error: string };

function countConds(node: RuleNode, counter: { n: number; depth: number; path: string }): RulesValidation {
  if (counter.depth > RULES_MAX_DEPTH) {
    return { ok: false, error: `rule tree deeper than ${RULES_MAX_DEPTH} at ${counter.path}` };
  }
  const keys = ["cond", "all", "any", "not"].filter((k) => (node as Record<string, unknown>)[k] !== undefined);
  if (keys.length === 0) return { ok: false, error: `empty rule node at ${counter.path}` };
  if (keys.length > 1) {
    return { ok: false, error: `rule node must use exactly one of cond/all/any/not at ${counter.path}` };
  }
  if (node.cond) return validateCond(node.cond, counter.path);
  if (node.not) {
    counter.depth += 1;
    return countConds(node.not, { ...counter, path: `${counter.path}.not` });
  }
  const list = node.all ?? node.any;
  const kind = node.all ? "all" : "any";
  if (!Array.isArray(list) || list.length === 0) {
    return { ok: false, error: `${kind} must be a non-empty array at ${counter.path}` };
  }
  counter.depth += 1;
  for (let i = 0; i < list.length; i++) {
    const r = countConds(list[i], { ...counter, path: `${counter.path}.${kind}[${i}]` });
    if (!r.ok) return r;
    if (counter.n > RULES_MAX_CONDS) {
      return { ok: false, error: `more than ${RULES_MAX_CONDS} conditions` };
    }
  }
  return { ok: true };
}

function validateCond(cond: RuleCond, path: string): RulesValidation {
  if (!RULE_OPS.includes(cond.op)) return { ok: false, error: `unknown op "${cond.op}" at ${path}` };
  if (typeof cond.field !== "string" || cond.field.trim() === "") {
    return { ok: false, error: `missing field at ${path}` };
  }
  const needsValue = !["exists", "not_exists", "is_empty", "not_empty"].includes(cond.op);
  if (!needsValue) return { ok: true };
  if (cond.value === undefined) return { ok: false, error: `op "${cond.op}" requires a value at ${path}` };
  if ((cond.op === "in" || cond.op === "not_in") && !Array.isArray(cond.value)) {
    return { ok: false, error: `op "${cond.op}" requires an array value at ${path}` };
  }
  if (["gt", "gte", "lt", "lte"].includes(cond.op) && toNumber(cond.value) === null) {
    return { ok: false, error: `op "${cond.op}" requires a numeric value at ${path}` };
  }
  return { ok: true };
}

/** Structural validation for admin-supplied rule JSON. */
export function validateRules(raw: unknown): RulesValidation {
  if (raw === null || raw === undefined) return { ok: true }; // absent = always true
  if (typeof raw !== "object" || Array.isArray(raw)) return { ok: false, error: "rules must be a JSON object" };
  const counter = { n: 0, depth: 1, path: "$" };
  const result = countConds(raw as RuleNode, counter);
  if (!result.ok) return result;
  return { ok: true };
}
