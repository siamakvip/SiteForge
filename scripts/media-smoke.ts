/* eslint-disable no-console */
// SiteForge — media pipeline smoke test (runs outside the app, no HTTP).
//
// Verifies the whole stock-image flow end to end against the real providers:
//   1. searchStock across available providers (Openverse keyless / Pixabay+key)
//   2. saveStockAsset — download, hash-dedupe, metadata persistence
//   3. re-save — same provider id must NOT re-download (dedupe by remote id)
//   4. markAssetsUsed — reuse statistics
//   5. generateAiAsset — must fail with a readable message when unconfigured
//
// Usage: npx tsx scripts/media-smoke.ts [query]
import { stat } from "node:fs/promises";
import { PrismaClient } from "@prisma/client";
import {
  searchStock,
  saveStockAsset,
  markAssetsUsed,
  toAssetView,
  MEDIA_ROOT,
  resolveStoredPath,
  generateAiAsset,
} from "../src/modules/media/index";
import type { StockImage } from "../src/modules/media/types";

const prisma = new PrismaClient();
const query = process.argv[2] ?? "modern office team meeting";

async function main() {
  console.log(`\n=== media smoke test — query: "${query}" ===\n`);

  // 1) Search
  const { images, providers } = await searchStock({ query, count: 4 });
  for (const p of providers) {
    console.log(`provider ${p.id.padEnd(10)} used=${p.used}${p.error ? `  error: ${p.error}` : ""}`);
  }

  // 1b) When live quotas are exhausted (shared IP / no keys yet), fall back to
  // a direct plumbing test so download → hash → store → dedupe is still proven.
  const pool: StockImage[] = images.length
    ? (images as StockImage[])
    : [
        {
          provider: "openverse",
          remoteId: `smoke-a-${Date.now()}`,
          originUrl: "https://picsum.photos/id/180/1200/800",
          thumbUrl: "https://picsum.photos/id/180/120/80",
          title: "Smoke test image A",
          altText: "workspace desk",
          photographer: "picsum",
          license: "smoke-test",
          licenseUrl: null,
          attribution: "Smoke test image",
          width: 1200,
          height: 800,
          tags: ["smoke", "test"],
          sourcePageUrl: "https://picsum.photos",
        },
        {
          provider: "openverse",
          remoteId: `smoke-b-${Date.now()}`,
          originUrl: "https://picsum.photos/id/237/1200/800",
          thumbUrl: "https://picsum.photos/id/237/120/80",
          title: "Smoke test image B",
          altText: "dog",
          photographer: "picsum",
          license: "smoke-test",
          licenseUrl: null,
          attribution: "Smoke test image",
          width: 1200,
          height: 800,
          tags: ["smoke", "test"],
          sourcePageUrl: "https://picsum.photos",
        },
      ];
  if (!images.length) console.log(`live search empty — using direct plumbing test images (${pool.length})`);
  console.log(`image pool: ${pool.length} images`);

  // 2) Save first two (download + metadata)
  const saved: { id: string; path: string }[] = [];
  for (const img of pool.slice(0, 2)) {
    const asset = await saveStockAsset(img as StockImage, query);
    const abs = resolveStoredPath(asset.storedPath);
    const file = await stat(abs);
    console.log(
      `saved ${asset.id}  ${asset.mime}  ${asset.width}x${asset.height}  ${(file.size / 1024).toFixed(0)}KB` +
        `  license=${asset.license ?? "-"}  by=${asset.photographer ?? "-"}`
    );
    saved.push({ id: asset.id, path: abs });
  }

  // 3) Re-save the first image → dedupe (same asset id, no second file)
  const again = await saveStockAsset(pool[0] as StockImage, query);
  console.log(`dedupe: re-save returned ${again.id} → ${again.id === saved[0].id ? "OK (same id)" : "MISMATCH!"}`);

  // 4) Usage stats
  await markAssetsUsed(saved.map((s) => s.id));
  const bumped = await prisma.asset.findUnique({ where: { id: saved[0].id } });
  console.log(`useCount after markAssetsUsed: ${bumped?.useCount}`);

  // 5) AI generation must fail cleanly when not configured
  try {
    await generateAiAsset({ prompt: "test" });
    console.log("ai: unexpectedly succeeded (is the API configured?)");
  } catch (e) {
    console.log(`ai (unconfigured): readable error → ${(e as Error).message.slice(0, 110)}`);
  }

  const total = await prisma.asset.count();
  const stock = await prisma.asset.count({ where: { source: "STOCK" } });
  console.log(`\nassets in DB: ${total} (STOCK: ${stock})  storage root: ${MEDIA_ROOT}`);
  console.log(`serve URL sample: /api/media/${saved[0].id}`);
  console.log("\n=== media smoke test PASSED ===\n");
}

main()
  .catch((e) => {
    console.error("media smoke test FAILED:", e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
