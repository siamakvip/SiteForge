// Node-only instrumentation boot path — imported exclusively from
// instrumentation.ts inside the NEXT_RUNTIME==="nodejs" guard. Never bundled
// for the edge runtime (this file uses Prisma + node modules freely).

export async function bootInstrumentation(): Promise<void> {
  // Register executors first — a claim without an executor bounces the job.
  await import("@/modules/builder/runner"); // registers BUILD + REVISION
  await import("@/modules/builder/plan-runner"); // registers PLAN
  await import("@/modules/domains/runner"); // registers DOMAIN executor + daily sweep
  await import("@/modules/finance/runner"); // registers FINANCE executor + sweep
  const { bootQueue } = await import("@/modules/jobs/queue");
  await bootQueue();
}
