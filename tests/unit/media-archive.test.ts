// Advanced media archive (roadmap V7) — pure-logic locks:
//  - tag/alt sanitization (clamps, dedupe, lowercase, non-string tolerance)
//  - the dual media-ref contract ("sf-media:<id>" spec / "/api/media/<id>"
//    props) with prefix-collision safety
//  - JSON usage scanning (paths, raw-hit fallback for unparseable columns)
//  - the archive query builder (READY-only, enum-exact kind, exact tag)
//  - stats reduction and the gated deletion policy
import { test } from "node:test";
import assert from "node:assert/strict";

import {
  MAX_ALT_LEN,
  MAX_TAGS,
  archiveWhere,
  canDeleteAsset,
  reduceStats,
  sanitizeAlt,
  sanitizeTags,
  scanJsonColumn,
  scanJsonForRef,
  textMatchesMediaRef,
} from "../../src/modules/media/archive";
import { en } from "../../src/i18n/en";
import { fa } from "../../src/i18n/fa";
import { interpolate } from "../../src/i18n/interpolate";
import { makeT, makeTf } from "../../src/i18n/client";

// ---------- sanitizeTags ----------
test("sanitizeTags: trims, lowercases, dedupes and clamps", () => {
  assert.deepEqual(sanitizeTags([" Hero ", "hero", "GALLERY", "", 42, "hero"]), ["hero", "gallery"]);
  const many = Array.from({ length: 20 }, (_, i) => `tag${i}`);
  assert.equal(sanitizeTags(many).length, MAX_TAGS);
  assert.deepEqual(sanitizeTags("not-an-array"), []);
  const long = "x".repeat(100);
  assert.equal(sanitizeTags([long])[0].length, 24);
});

// ---------- sanitizeAlt ----------
test("sanitizeAlt: trims, clamps to the limit, tolerates non-strings", () => {
  assert.equal(sanitizeAlt("  لگو فروشگاه  "), "لگو فروشگاه");
  assert.equal(sanitizeAlt("y".repeat(500)).length, MAX_ALT_LEN);
  assert.equal(sanitizeAlt(123), "");
  assert.equal(sanitizeAlt(null), "");
});

// ---------- dual ref contract ----------
test("media refs: both contract shapes match, id prefixes do not collide", () => {
  const id = "cmg9x2ab";
  assert.equal(textMatchesMediaRef(`sf-media:${id}`, id), true);
  assert.equal(textMatchesMediaRef(`/api/media/${id}`, id), true);
  assert.equal(textMatchesMediaRef(`src="/api/media/${id}" alt="x"`, id), true);
  // prefix collisions must not match
  assert.equal(textMatchesMediaRef(`sf-media:${id}xx`, id), false);
  assert.equal(textMatchesMediaRef(`/api/media/${id}9`, id), false);
  assert.equal(textMatchesMediaRef(`sf-media:other${id}`, id), false);
  assert.equal(textMatchesMediaRef("nothing here", id), false);
});

// ---------- usage scanning ----------
test("scanJsonForRef: reports exact JSON paths for both shapes", () => {
  const spec = {
    pages: [
      { slug: "home", sections: [{ type: "hero", props: { image: `sf-media:abc123` } }] },
      { slug: "shop", sections: [{ type: "gallery", props: { images: [`sf-media:zzz999`, "/api/media/abc123"] } }] },
    ],
    widgets: [{ props: { image: "no match" } }],
  };
  const paths = scanJsonForRef(spec, "abc123");
  assert.deepEqual(paths, ["$.pages[0].sections[0].props.image", "$.pages[1].sections[0].props.images[1]"]);
  assert.deepEqual(scanJsonForRef(spec, "nomatch"), []);
});

test("scanJsonColumn: string columns, parsed columns and parse-failure fallback", () => {
  const id = "qm3ab99x";
  // string column with a hit → paths from the parsed JSON
  const asString = JSON.stringify({ a: { b: `sf-media:${id}` } });
  assert.deepEqual(scanJsonColumn(asString, id), { paths: ["$.a.b"], rawHit: true });
  // string column without a hit → fast zero
  assert.deepEqual(scanJsonColumn(JSON.stringify({ a: 1 }), id), { paths: [], rawHit: false });
  // parsed (Prisma JSON) column
  assert.deepEqual(scanJsonColumn({ x: [`/api/media/${id}`] }, id), { paths: ["$.x[0]"], rawHit: true });
  // unparseable string with a raw hit → rawHit true, no paths
  assert.deepEqual(scanJsonColumn(`<html>sf-media:${id}</html`, id), { paths: [], rawHit: true });
  // null column
  assert.deepEqual(scanJsonColumn(null, id), { paths: [], rawHit: false });
});

// ---------- archive query ----------
test("archiveWhere: READY-only, enum-exact kind, exact tag, unknown filters ignored", () => {
  const base = archiveWhere({ siteId: "s1" });
  assert.equal(base.status, "READY");
  assert.equal(base.siteId, "s1");
  assert.equal("kind" in base, false);
  assert.equal("OR" in base, false);

  const full = archiveWhere({ siteId: "s1", query: "logo", kind: "GENERATED", tag: "Hero" });
  assert.equal(full.kind, "GENERATED");
  assert.deepEqual(full.tags, { has: "hero" });
  assert.ok(Array.isArray(full.OR));

  // a bogus kind must never leak into the query
  assert.equal("kind" in archiveWhere({ siteId: "s1", kind: "DROP TABLE" }), false);
});

// ---------- stats ----------
test("reduceStats: aggregates counts and bytes per kind/status", () => {
  const stats = reduceStats([
    { kind: "GENERATED", status: "READY", _count: { kind: 3 }, _sum: { size: 300 } },
    { kind: "UPLOADED", status: "READY", _count: { kind: 2 }, _sum: { size: 2000 } },
    { kind: "GENERATED", status: "FAILED", _count: { kind: 1 }, _sum: { size: 0 } },
    { kind: "UPLOADED", status: "READY", _count: { kind: 1 }, _sum: { size: null } },
  ]);
  assert.deepEqual(stats, { ready: 6, failed: 1, generated: 3, uploaded: 3, bytes: 2300 });
});

// ---------- deletion policy ----------
test("canDeleteAsset: only READY + unreferenced is deletable, codes are distinct", () => {
  assert.deepEqual(canDeleteAsset({ status: "READY" }, [], false), { ok: true });
  assert.deepEqual(canDeleteAsset({ status: "READY" }, ["$.pages[0].image"], false), { ok: false, code: "MEDIA_IN_USE" });
  assert.deepEqual(canDeleteAsset({ status: "READY" }, [], true), { ok: false, code: "MEDIA_IN_USE" });
  assert.deepEqual(canDeleteAsset({ status: "FAILED" }, [], false), { ok: false, code: "MEDIA_NOT_DELETABLE" });
});

// ---------- i18n interpolation (roadmap V7 completion) ----------
test("interpolate: fills placeholders, keeps unknown ones, stringifies numbers", () => {
  assert.equal(
    interpolate("chat.rejectedHead template", {}),
    "chat.rejectedHead template"
  );
  const tpl = en["chat.rejectedHead"];
  assert.equal(interpolate(tpl, { applied: 2, rejected: 1 }), "2 change(s) applied, 1 rejected:");
  assert.equal(interpolate("{a} + {missing} + {a}", { a: 7 }), "7 + {missing} + 7");
});

test("makeTf: locale-aware interpolation from both dictionaries", () => {
  const faTf = makeTf("fa");
  assert.equal(
    faTf("chat.rejectedHead", { applied: 0, rejected: 3 }),
    "0 تغییر اعمال شد، 3 مورد رد شد:"
  );
  const enT = makeT("en");
  assert.equal(enT("plan.themeLabel"), "Theme");
  assert.equal(makeT("fa")("plan.themeLabel"), "تم");
});

test("dictionary parity after V7 additions: en and fa expose the same key sets", () => {
  const ek = Object.keys(en).sort();
  const fk = Object.keys(fa).sort();
  assert.deepEqual(ek, fk);
  for (const key of ["nf.title", "chat.rejectedHead", "plan.themeLabel", "med.title", "med.deleteBlocked", "med.usage.bundle"]) {
    assert.ok(key in en && key in fa, `${key} must exist in both dictionaries`);
  }
});
