// Standalone queue worker (Phase 3, roadmap) — external mode.
//
//   npx tsx scripts/worker.ts
//   (or: npm run worker)
//
// Use when the deployment environment CAN host a long-lived process (VPS,
// container, systemd). On shared Plesk/Passenger hosting keep the default
// inline mode (JOB_WORKER=inline in the web process) — see docs/RUNBOOK.md.
//
// The web process with JOB_WORKER=external still sweeps orphans at boot, so
// a crashed worker's jobs are recovered by the next web request cycle too.
//
// Graceful shutdown: SIGTERM/SIGINT stop claiming new jobs and wait (max 10s)
// for in-flight jobs; anything still running is swept + retried on next boot.

import { readFileSync } from "node:fs";

// Minimal .env loader (worker runs outside Next, so .env is not auto-loaded).
function loadEnvFile(): void {
  try {
    const text = readFileSync(".env", "utf8");
    for (const m of text.matchAll(/^[ \t]*(?:export[ \t]+)?([A-Za-z_][A-Za-z0-9_]*)=(.*)$/gm)) {
      const key = m[1];
      let value = m[2].trim();
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      if (process.env[key] === undefined) process.env[key] = value.replace(/\r$/, "");
    }
  } catch {
    /* no .env — rely on the environment */
  }
}
loadEnvFile();

async function main(): Promise<void> {
  // Register executors first — claiming without executors would bounce jobs.
  await import("../src/modules/builder/runner");
  await import("../src/modules/builder/plan-runner");
  const { startWorker, sweepOrphans, purgeOldAiCalls } = await import("../src/modules/jobs/queue");

  const swept = await sweepOrphans();
  console.log(`[worker] boot sweep: ${swept.scanned} running scanned, ${swept.retried} requeued, ${swept.failed} failed`);
  await purgeOldAiCalls().catch(() => undefined);

  const handle = startWorker({ label: "external" });

  const shutdown = (signal: string) => {
    console.log(`[worker] ${signal} received — draining in-flight jobs (max 10s)…`);
    void handle.stop().then(() => process.exit(0));
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

void main().catch((e) => {
  console.error("[worker] fatal:", e instanceof Error ? e.message : e);
  process.exit(1);
});
