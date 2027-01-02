// Relocates the Next.js static export (out/) into the main SiteForge app's
// public/demos/ directory so every showcase demo is served from OUR domain
// (nginx serves the docroot public/ directly on Plesk — zero runtime cost).
//
// Why the rewrite: the export is built without basePath, so every internal
// reference is root-absolute ("/_next/…", "/img/…", "/shots/…", "/fonts/…"
// and every site route "/<id>/…"). Under burya.ir those root paths belong to
// the main app — hosting demos under /demos/<id>/ therefore rewrites every
// root-absolute reference to its /demos counterpart, in HTML, CSS, JS chunks
// and RSC payload .txt files alike.
//
// Usage: node scripts/relocate.mjs    (run from showcases/ after npm run build)
import { cpSync, rmSync, readdirSync, readFileSync, writeFileSync, existsSync, statSync } from "node:fs";
import path from "node:path";

const HERE = path.resolve(import.meta.dirname, "..");          // showcases/
const OUT = path.join(HERE, "out");
const SF = path.resolve(HERE, "..");                            // main app root
const DEST = path.join(SF, "public", "demos");

// Site ids come from the registry (single source of truth) — used to rewrite
// site route strings ("/<id>/…", "/<id>") to their /demos counterpart.
const regSrc = readFileSync(path.join(HERE, "src", "lib", "registry.ts"), "utf8");
const SITE_IDS = [...regSrc.matchAll(/id:\s*"([^"]+)"/g)].map((m) => m[1]);
if (SITE_IDS.length === 0) throw new Error("registry.ts yielded no site ids");

// Bilingual alt trees (0.20.0): "src/lib/alt-trees.ts" lists every translated
// tree — fa sites live under "/en/<id>/…", en sites under "/fa/<id>/…". Their
// route strings get the same /demos relocation as the native ones.
const altSrc = readFileSync(path.join(HERE, "src", "lib", "alt-trees.ts"), "utf8");
const ALT_TREES = [...altSrc.matchAll(/altId:\s*"([^"]+)"[\s\S]*?lang:\s*"([^"]+)"/g)].map((m) => ({ id: m[1], lang: m[2] }));
if (ALT_TREES.length === 0) throw new Error("alt-trees.ts yielded no alt trees");
for (const t of ALT_TREES) {
  if (!SITE_IDS.includes(t.id)) throw new Error(`alt tree ${t.id} has no native site in registry.ts`);
}

if (!existsSync(OUT)) throw new Error("showcases/out/ missing — run `npm run build` first");

// ── 1. fresh copy out/ → public/demos/ ─────────────────────────────────────
rmSync(DEST, { recursive: true, force: true });
cpSync(OUT, DEST, { recursive: true });

// A second copy of robots/sitemap under /demos would fight the main app's
// canonical ones — drop them; the export ships none today, but stay safe.
for (const f of ["robots.txt", "sitemap.xml"]) {
  const p = path.join(DEST, f);
  if (existsSync(p)) rmSync(p);
}

// ── 2. rewrite root-absolute references inside text artifacts ──────────────
const TEXT_EXT = new Set([".html", ".css", ".js", ".txt", ".json", ".map"]);

// Static asset dirs of the export (shared at the export root, one copy).
const ASSET_DIRS = ["/_next/", "/img/", "/shots/", "/fonts/"];
// Quoted site-route strings: "/<id>/…" (subpages) and "/<id>" (home), for
// native trees and for the bilingual alt trees ("/en/<id>/…", "/fa/<id>/…").
const ROUTE_PATTERNS = SITE_IDS.flatMap((id) => [
  [`"/${id}/`, `"/demos/${id}/`],
  [`"/${id}"`, `"/demos/${id}"`],
]).concat(
  ALT_TREES.flatMap(({ id, lang }) => [
    [`"/${lang}/${id}/`, `"/demos/${lang}/${id}/`],
    [`"/${lang}/${id}"`, `"/demos/${lang}/${id}"`],
  ]),
);

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) yield* walk(p);
    else yield p;
  }
}

let files = 0;
let edits = 0;
for (const file of walk(DEST)) {
  const ext = path.extname(file);
  if (!TEXT_EXT.has(ext)) continue;
  const raw = readFileSync(file, "utf8");
  let out = raw;
  for (const [from, to] of [
    ...ASSET_DIRS.map((d) => [`"${d}`, `"${"/demos"}${d}`]),
    ...ASSET_DIRS.map((d) => [`(${d}`, `(${"/demos"}${d}`]), // css url(/fonts/…)
    ...ASSET_DIRS.map((d) => [` ${d}`, ` ${"/demos"}${d}`]),  // srcSet="/img/… 2x"
    ...ROUTE_PATTERNS,
  ]) {
    if (out.includes(from)) {
      edits += out.split(from).length - 1;
      out = out.split(from).join(to);
    }
  }
  if (out !== raw) {
    writeFileSync(file, out);
    files++;
  }
}

// ── 3. verify: no un-prefixed root-absolute references may remain ──────────
const ID_OR_ALT = SITE_IDS.join("|");
const ALT_PREFIX = ALT_TREES.map((t) => `${t.lang}/${t.id}`).join("|");
const leftovers = [];
// Native roots (/_next, /img, /<id>), alt roots (/en/<id>, /fa/<id>) — all
// must have been prefixed with /demos in every text artifact.
const rx = new RegExp(`"(?:/(_next|img|shots|fonts)|/(${ID_OR_ALT})|/(${ALT_PREFIX}))[/"]`, "");
for (const file of walk(DEST)) {
  if (!TEXT_EXT.has(path.extname(file))) continue;
  const raw = readFileSync(file, "utf8");
  if (rx.test(raw)) leftovers.push(path.relative(DEST, file));
}

if (leftovers.length > 0) {
  console.error("!! un-rewritten root-absolute references in:", leftovers.slice(0, 10));
  process.exit(1);
}

console.log(`relocate: out/ → public/demos/ ok — ${files} files rewritten, ${edits} references prefixed with /demos`);
console.log("sites:", SITE_IDS.length);
