/* eslint-disable no-console */
// Verifies the SQLite→PG transfer result: shapes (jsonb objects, arrays,
// booleans, dates) and the bootstrapped version ledger.
import { createPgClient } from "../src/lib/pg-client";
const db = createPgClient();

let failed = 0;

function check(label: string, cond: boolean, detail?: string) {
  console.log(`${cond ? "PASS" : "FAIL"} — ${label}${detail ? ` (${detail})` : ""}`);
  if (!cond) failed += 1;
}

async function main() {
  const site = await db.site.findUniqueOrThrow({ where: { id: "legacy-site-1" }, include: { versions: true } });
  check("site.specJson is a jsonb object", !!site.specJson && typeof site.specJson === "object" && !Array.isArray(site.specJson));
  check("spec title preserved", (site.specJson as { pages?: { sections?: { props?: { title?: string } }[] }[] })?.pages?.[0]?.sections?.[0]?.props?.title === "Welcome to Legacy Site");
  check("site.intakeJson object", !!site.intakeJson && typeof site.intakeJson === "object");
  check("site.published is boolean true", site.published === true);
  check("site.status enum READY", site.status === "READY");
  check("ledger bootstrapped v1 BUILD/migrated", site.versions.length === 1 && site.versions[0].versionNo === 1 && site.versions[0].source === "BUILD" && site.versions[0].label === "migrated");

  const job = await db.buildJob.findUniqueOrThrow({ where: { id: "legacy-job-1" } });
  check("phasesJson is array of 2", Array.isArray(job.phasesJson) && job.phasesJson.length === 2);
  check("resultJson object with pages", typeof job.resultJson === "object" && (job.resultJson as { pages?: unknown }).pages === 1);
  check("logJson array", Array.isArray(job.logJson) && job.logJson.length === 1);
  check("job type enum BUILD", job.type === "BUILD");

  const plan = await db.plan.findUniqueOrThrow({ where: { id: "legacy-plan-starter" } });
  check("featuresJson is string array", Array.isArray(plan.featuresJson) && plan.featuresJson[0] === "feat.subdomain");

  const cp = await db.changePlan.findUniqueOrThrow({ where: { id: "legacy-plan-1" } });
  check("diffJson ops array", Array.isArray((cp.diffJson as { ops?: unknown[] }).ops) && ((cp.diffJson as { ops: unknown[] }).ops).length === 1);
  check("changePlan status enum APPLIED", cp.status === "APPLIED");

  const msg = await db.message.findUniqueOrThrow({ where: { id: "legacy-msg-1" } });
  check("message role enum user", msg.role === "user");

  const ticket = await db.supportTicket.findUniqueOrThrow({ where: { id: "legacy-ticket-1" } });
  check("contextJson object", typeof ticket.contextJson === "object" && ticket.contextJson !== null);

  const ai = await db.aiCall.findUniqueOrThrow({ where: { id: "legacy-aicall-1" } });
  check("aiCall token ints preserved", ai.inputTokens === 120 && ai.outputTokens === 340);

  const dates = [site.createdAt, job.createdAt, ai.createdAt];
  check("dates are valid Date objects", dates.every((d) => d instanceof Date && !Number.isNaN(d.getTime())));
  const yearOk = site.createdAt.getUTCFullYear() >= 2026;
  check("dates parsed in the right era", yearOk, String(site.createdAt.toISOString()));

  if (failed > 0) {
    console.log(`\n${failed} check(s) FAILED`);
    process.exit(1);
  }
  console.log("\nAll transfer checks passed.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
