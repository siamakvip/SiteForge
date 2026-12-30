import pg from "pg";
const c = new pg.Client({ connectionString: "postgresql://siteforge@127.0.0.1:5433/postgres" });
await c.connect();
const r = await c.query("SELECT 1 FROM pg_database WHERE datname='siteforge'");
if (r.rowCount === 0) { await c.query("CREATE DATABASE siteforge"); console.log("created"); } else console.log("exists");
await c.end();
