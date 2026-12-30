// Ad-hoc DB inspection helper (read-only unless told otherwise).
// Usage: DATABASE_URL=... npx tsx scripts/db-query.ts "SELECT ..."
import { ensureDatabaseUrl } from "../src/lib/pg-client";
import pg from "pg";

async function main() {
  const sql = process.argv[2];
  if (!sql) {
    console.error("usage: tsx scripts/db-query.ts \"<sql>\"");
    process.exit(1);
  }
  const client = new pg.Client({ connectionString: ensureDatabaseUrl() });
  await client.connect();
  try {
    const res = await client.query(sql);
    console.log(JSON.stringify(res.rows, (_k, v) => (typeof v === "bigint" ? v.toString() : v), 2));
  } finally {
    await client.end();
  }
}
main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
