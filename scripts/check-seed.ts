// Quick shape verification after the PG migration + seed.
import { createPgClient } from "../src/lib/pg-client";
const db = createPgClient();


async function main() {
  const sites = await db.site.findMany({ include: { versions: true } });
  for (const s of sites) {
    const okObject = typeof s.specJson === "object" && s.specJson !== null && !Array.isArray(s.specJson);
    const versions = s.versions.map((v) => `${v.versionNo}:${v.source}`).join(",") || "none";
    console.log(`${s.slug} | spec object: ${okObject} | versions: ${versions}`);
  }
  const p = await db.plan.findFirstOrThrow({ where: { slug: "free" } });
  console.log("free plan features array:", Array.isArray(p.featuresJson));
  // 0.19.1: pre-Factory placeholder rows are gone; check a Showcase Factory
  // template row instead (kind:"template", real spec).
  const sc = await db.showcase.findFirstOrThrow({ where: { slug: "noor-atelier" } });
  console.log("showcase spec object:", typeof sc.specJson === "object");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
