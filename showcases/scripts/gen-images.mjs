// Generates site images via the z-ai CLI from a JSON manifest:
// [{ out: "public/img/noor/hero-atelier", prompt: "...", size: "1344x768" }, ...]
// Writes <out>.png (CLI), then scripts/optimize.py converts to WebP.
// NOTE: the image API accepts ONLY ONE concurrent request — always run manifests sequentially.
// Allowed sizes: 1024x1024, 768x1344, 864x1152, 1344x768, 1152x864.
// Usage: node scripts/gen-images.mjs scripts/images/<site>.json [--only prefix]
import { execFileSync } from "node:child_process";
import { readFileSync, existsSync, statSync } from "node:fs";
import path from "node:path";

const manifestPath = process.argv[2];
const only = process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1] : null;
if (!manifestPath || !existsSync(manifestPath)) {
  console.error("usage: node scripts/gen-images.mjs <manifest.json> [--only dir]");
  process.exit(1);
}

const items = JSON.parse(readFileSync(manifestPath, "utf8"));
let ok = 0;
let fail = 0;

for (const it of items) {
  if (only && !it.out.startsWith(only)) continue;
  const out = it.out + ".png";
  if (existsSync(out) && statSync(out).size > 50_000) {
    console.log(`skip (exists) ${out}`);
    ok++;
    continue;
  }
  process.stdout.write(`gen ${out} ... `);
  let done = false;
  for (let attempt = 1; attempt <= 2 && !done; attempt++) {
    try {
      execFileSync("z-ai", ["image", "-p", it.prompt, "-o", out, "-s", it.size || "1344x768"], {
        stdio: ["ignore", "ignore", "pipe"],
        timeout: 150_000,
      });
      const size = statSync(out).size;
      if (size < 20_000) throw new Error(`file too small (${size}B)`);
      console.log(`ok (${Math.round(size / 1024)}KB)`);
      done = true;
    } catch (e) {
      if (attempt === 2) {
        console.log(`FAIL ${String(e.message).slice(0, 100)}`);
        fail++;
      } else {
        console.log("retry...");
      }
    }
  }
  if (done) ok++;
}

console.log(`done: ${ok} ok, ${fail} failed`);
process.exit(fail > 0 && ok === 0 ? 1 : 0);
