/* eslint-disable no-console */
// SiteForge — media pipeline smoke test (runs outside the app, no HTTP, no
// network calls at all).
//
// Focus since the Dec 2026 pivot (stock APIs retired): the AI-first Asset
// library plumbing.
//   1. saveAiAsset — persist + metadata (prompt / model / license) + file on disk
//   2. content dedupe — identical bytes → same asset id (no second file)
//   3. saveUploadAsset — UPLOAD source + reuse on identical re-upload
//   4. markAssetsUsed — reuse statistics
//   5. endpoint/config helpers — resolveImageEndpoint / isAiImageConfigured
//
// Usage: npx tsx scripts/media-smoke.ts
import { stat } from "node:fs/promises";
import { deflateSync } from "node:zlib";
import { PrismaClient } from "@prisma/client";
import {
  saveAiAsset,
  saveUploadAsset,
  markAssetsUsed,
  toAssetView,
  MEDIA_ROOT,
  resolveStoredPath,
  isAiImageConfigured,
  resolveImageEndpoint,
} from "../src/modules/media/index";

const prisma = new PrismaClient();

// ---------- minimal valid PNG encoder (true 1xN pixel images) ---------------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

/** One-row RGB PNG of the given solid color — small, valid, and unique per color. */
function makePng(r: number, g: number, b: number): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(1, 0); // width
  ihdr.writeUInt32BE(1, 1); // height
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type: RGB
  const row = Buffer.from([0, r, g, b]); // filter byte + pixel
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(row)),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

async function main() {
  console.log("\n=== media smoke test (AI-first, offline) ===\n");

  // 1) AI asset — persist + metadata
  const pngA = makePng(12, 34, 56);
  const assetA = await saveAiAsset({
    buffer: pngA,
    mime: "image/png",
    prompt: "smoke: neon hero banner for a coffee brand",
    model: "glm-image",
  });
  const absA = resolveStoredPath(assetA.storedPath);
  const fileA = await stat(absA);
  const viewA = toAssetView(assetA);
  const metaOk =
    assetA.source === "AI" &&
    assetA.provider === "glm-image" &&
    assetA.model === "glm-image" &&
    assetA.license === "generated" &&
    assetA.prompt?.startsWith("smoke:") &&
    viewA.url === `/api/media/${assetA.id}` &&
    viewA.tags.includes("ai-generated");
  console.log(
    `AI asset   ${assetA.id}  ${assetA.mime}  ${fileA.size}B  metadata=${metaOk ? "OK" : "MISMATCH!"}`
  );
  console.log(`           prompt="${assetA.prompt}"  file=${assetA.storedPath}`);

  // 2) Content dedupe — identical bytes, different prompt → same asset id
  const deduped = await saveAiAsset({
    buffer: pngA,
    mime: "image/png",
    prompt: "smoke: SECOND prompt, same bytes",
    model: "glm-image",
  });
  console.log(
    `dedupe     re-save identical bytes → ${deduped.id} → ${deduped.id === assetA.id ? "OK (same id, no second file)" : "MISMATCH!"}`
  );

  // 3) UPLOAD asset + reuse on identical upload
  const upload = await saveUploadAsset({
    buffer: makePng(250, 120, 40),
    mime: "image/png",
    ownerId: "smoke-test",
    title: "Smoke upload",
    altText: "orange pixel",
  });
  const uploadAgain = await saveUploadAsset({
    buffer: makePng(250, 120, 40),
    mime: "image/png",
    ownerId: "smoke-test",
  });
  console.log(
    `upload     ${upload.id}  source=${upload.source}  re-upload → ${uploadAgain.id === upload.id ? "OK (reused)" : "MISMATCH!"}`
  );

  // 4) Usage statistics
  await markAssetsUsed([assetA.id, upload.id]);
  const bumped = await prisma.asset.findUnique({ where: { id: assetA.id } });
  console.log(`usage      useCount after markAssetsUsed: ${bumped?.useCount}`);

  // 5) Endpoint/config helpers (pure functions — no network)
  const ep1 = resolveImageEndpoint({ aiBaseUrl: "https://api.z.ai/api/paas/v4", aiImageUrl: null });
  const ep2 = resolveImageEndpoint({
    aiBaseUrl: "https://api.z.ai/api/paas/v4",
    aiImageUrl: "https://gw.example.com/img",
  });
  const cfg1 = isAiImageConfigured({ aiBaseUrl: "https://x", aiApiKey: null, aiImageUrl: null });
  const cfg2 = isAiImageConfigured({ aiBaseUrl: "https://x", aiApiKey: "sk-…", aiImageUrl: null });
  const epOk = ep1 === "https://api.z.ai/api/paas/v4/images/generations" && ep2 === "https://gw.example.com/img";
  console.log(
    `helpers    endpoint derivation ${epOk ? "OK" : `MISMATCH! (${ep1} / ${ep2})`},  configured: no-key=${cfg1} (want false), with-key=${cfg2} (want true)`
  );

  // 6) Library census — legacy STOCK rows stay valid and served
  const [ai, uploads, stock, total] = await Promise.all([
    prisma.asset.count({ where: { source: "AI" } }),
    prisma.asset.count({ where: { source: "UPLOAD" } }),
    prisma.asset.count({ where: { source: "STOCK" } }),
    prisma.asset.count(),
  ]);
  console.log(
    `\nlibrary    ${total} assets (AI: ${ai}, UPLOAD: ${uploads}, STOCK legacy: ${stock})\nstorage    ${MEDIA_ROOT}`
  );

  const hardFail = !metaOk || deduped.id !== assetA.id || uploadAgain.id !== upload.id || !epOk;
  console.log(hardFail ? "\n=== media smoke test FAILED ===\n" : "\n=== media smoke test PASSED ===\n");
  if (hardFail) process.exitCode = 1;
}

main()
  .catch((e) => {
    console.error("media smoke test FAILED:", e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
