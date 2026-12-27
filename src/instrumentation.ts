// Next.js instrumentation (Phase 3, roadmap) — runs once per server process
// start, before the first request is served.
//
// The node-only boot path lives in ./instrumentation-node.ts and is imported
// ONLY inside the NEXT_RUNTIME==="nodejs" guard (documented pattern) so the
// edge-runtime compilation never pulls node modules into its bundle.
//
// Boot sequence (acceptance criterion 1):
//   1. Import the runner modules so every job type has a registered executor.
//   2. Sweep orphaned RUNNING jobs left behind by a previous process
//      (kill/deploy/crash) — requeued or FAILED transparently.
//   3. Start the queue worker loop unless JOB_WORKER says otherwise:
//      inline (default, Passenger-friendly) / external (scripts/worker.ts) /
//      off (CI boot).

export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { bootInstrumentation } = await import("./instrumentation-node");
    await bootInstrumentation();
  }
}
