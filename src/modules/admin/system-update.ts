// Admin module — in-app system updater (SSH-less updates, designed for Plesk).
//
// Architecture:
// - `getUpdateStatus()` runs `git fetch origin` and compares local HEAD with
//   `origin/{UPDATE_BRANCH}` to report whether the deployment is up to date.
// - `startUpdate()` creates an in-memory job (QUEUED) and runs the update
//   pipeline fire-and-forget: reset the tracked schema patch → git pull
//   --ff-only → npm ci → prisma db push (schema auto-derived from
//   DATABASE_URL) → npm run build → touch tmp/restart.txt.
// - Job status and a ring-buffer log (last ~500 lines) live in module-level
//   state — acceptable for this single-process app; state resets on restart.
//
// Requirements in production: the deployment directory must be a git checkout
// of the public repo (no credentials needed for fetch/pull). The tree does
// NOT need to be manually clean: the pipeline itself resets the only file we
// ever expect to be locally patched (prisma/schema.prisma — the pre-deploy
// manual `provider` edit this module replaced with auto-derivation).
//
// Admin-only access is enforced by the API routes (requireApiAdmin) before
// calling into this module.

import { execFile } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

/** Deployment branch the updater pulls from. Change here if it ever moves. */
export const UPDATE_BRANCH = "dev";

const REMOTE = "origin";
const APP_ROOT = process.cwd();
/** Generated, gitignored — carries the server's provider, never committed. */
const DEPLOY_SCHEMA = "prisma/schema.deploy.prisma";
const MAX_LOG_LINES = 500;
const STEP_TIMEOUT_MS = 3 * 60 * 1000; // per-step default (git pull, npm ci, db push)
const BUILD_TIMEOUT_MS = 8 * 60 * 1000; // next build gets its own generous timeout
const OVERALL_TIMEOUT_MS = 10 * 60 * 1000;

export type UpdateJobStatus = "QUEUED" | "RUNNING" | "DONE" | "FAILED";
export type UpdateStepStatus = "PENDING" | "RUNNING" | "DONE" | "FAILED" | "SKIPPED";

export type UpdateStep = {
  name: string;
  status: UpdateStepStatus;
};

export type UpdateJob = {
  status: UpdateJobStatus;
  startedAt: string | null;
  finishedAt: null | string;
  error: string | null;
  steps: UpdateStep[];
};

export type UpdateStatus = {
  currentCommit: string | null;
  remoteCommit: string | null;
  upToDate: boolean | null;
  fetchError: string | null;
  job: UpdateJob | null;
};

// ---------- module-level state (in-memory, single process) ----------

let job: UpdateJob | null = null;
let logBuffer: string[] = [];

function log(line: string) {
  logBuffer.push(line);
  if (logBuffer.length > MAX_LOG_LINES) {
    logBuffer.splice(0, logBuffer.length - MAX_LOG_LINES);
  }
}

// ---------- command helpers ----------

function run(cmd: string, args: string[], timeoutMs: number) {
  return new Promise<{ stdout: string; stderr: string }>((resolve, reject) => {
    execFile(
      cmd,
      args,
      { cwd: APP_ROOT, timeout: timeoutMs, maxBuffer: 10 * 1024 * 1024 },
      (err, stdout, stderr) => {
        if (err) {
          const e = new Error(String((err as { message?: string }).message ?? err));
          (e as unknown as { stdout?: string }).stdout = String(stdout ?? "");
          (e as unknown as { stderr?: string }).stderr = String(stderr ?? "");
          reject(e);
        } else {
          resolve({ stdout: String(stdout ?? ""), stderr: String(stderr ?? "") });
        }
      }
    );
  });
}

async function gitShortRev(args: string[]): Promise<string | null> {
  try {
    const { stdout } = await run("git", args, 15_000);
    return stdout.trim() || null;
  } catch {
    return null;
  }
}

/** Run a command whose failure must not abort the pipeline (best effort). */
async function runTolerant(cmd: string, args: string[], timeoutMs: number) {
  try {
    return await run(cmd, args, timeoutMs);
  } catch (e) {
    const err = e as Error & { stdout?: string; stderr?: string };
    return { stdout: err.stdout ?? "", stderr: err.stderr ?? "" };
  }
}

// ---------- DATABASE_URL → Prisma schema derivation ----------

/** Read DATABASE_URL from .env without evaluating it. */
async function readDatabaseUrl(): Promise<string | null> {
  try {
    const raw = await readFile(path.join(APP_ROOT, ".env"), "utf8");
    const line = raw
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.startsWith("DATABASE_URL="))
      .pop();
    if (!line) return null;
    let value = line.slice("DATABASE_URL=".length).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    return value || null;
  } catch {
    return null;
  }
}

/**
 * Prisma does not support `provider = env("…")`, and a hand-edited schema
 * collides with every pull. So: when DATABASE_URL points at PostgreSQL, we
 * generate a gitignored prisma/schema.deploy.prisma from the committed
 * schema with only the provider swapped, and point db push at it. The
 * tracked file stays untouched; the generated file is rebuilt every deploy.
 */
async function resolvePrismaSchema(): Promise<string> {
  const url = await readDatabaseUrl();
  if (!url || !url.startsWith("postgres")) return "prisma/schema.prisma";

  const source = await readFile(path.join(APP_ROOT, "prisma/schema.prisma"), "utf8");
  if (!source.includes('provider = "sqlite"')) return "prisma/schema.prisma";
  const patched = source.replace('provider = "sqlite"', 'provider = "postgresql"');
  await writeFile(path.join(APP_ROOT, DEPLOY_SCHEMA), patched, "utf8");
  return DEPLOY_SCHEMA;
}

// ---------- update pipeline ----------

type StepDef = {
  name: string;
  run: () => Promise<{ stdout: string; stderr: string }>;
};

function stepDefs(): StepDef[] {
  return [
    {
      // A manual `provider = "postgresql"` patch (from before auto-derivation)
      // would make the pull below fail or get overwritten. Reset only this
      // tracked file — best effort, never aborts the pipeline.
      name: "git checkout -- prisma/schema.prisma (drop manual provider patch)",
      run: () => runTolerant("git", ["checkout", "--", "prisma/schema.prisma"], 15_000),
    },
    {
      name: `git pull --ff-only origin ${UPDATE_BRANCH}`,
      run: () => run("git", ["pull", "--ff-only", REMOTE, UPDATE_BRANCH], STEP_TIMEOUT_MS),
    },
    {
      name: "npm ci",
      run: () => run("npm", ["ci"], STEP_TIMEOUT_MS),
    },
    {
      name: "npx prisma db push (schema auto-derived from DATABASE_URL)",
      run: async () => {
        const schema = await resolvePrismaSchema();
        return run("npx", ["prisma", "db", "push", "--schema", schema], STEP_TIMEOUT_MS);
      },
    },
    {
      name: "npm run build",
      run: () => run("npm", ["run", "build"], BUILD_TIMEOUT_MS),
    },
    {
      name: "restart signal (tmp/restart.txt)",
      run: () => run("bash", ["-c", "mkdir -p tmp && touch tmp/restart.txt"], 15_000),
    },
  ];
}

async function runJob() {
  const startedAt = new Date().toISOString();
  const steps = stepDefs();
  job = {
    status: "RUNNING",
    startedAt,
    finishedAt: null,
    error: null,
    steps: steps.map((s) => ({ name: s.name, status: "PENDING" as UpdateStepStatus })),
  };
  logBuffer = [];
  log(`[update] started ${startedAt} — branch ${UPDATE_BRANCH}`);

  const deadline = Date.now() + OVERALL_TIMEOUT_MS;

  for (let i = 0; i < steps.length; i++) {
    const def = steps[i];

    if (Date.now() > deadline) {
      job.steps[i].status = "SKIPPED";
      job.status = "FAILED";
      job.error = "Overall update timeout exceeded (10 min).";
      job.finishedAt = new Date().toISOString();
      log(`[update] FAILED — ${job.error}`);
      return;
    }

    job.steps[i].status = "RUNNING";
    log(`[step] >>> ${def.name}`);
    try {
      const { stdout, stderr } = await def.run();
      for (const line of stdout.split("\n")) if (line.trim()) log(`[out] ${line}`);
      for (const line of stderr.split("\n")) if (line.trim()) log(`[err] ${line}`);
      job.steps[i].status = "DONE";
      log(`[step] <<< ${def.name} — done`);
    } catch (e) {
      const err = e as Error & { stdout?: string; stderr?: string };
      for (const line of (err.stdout ?? "").split("\n")) if (line.trim()) log(`[out] ${line}`);
      for (const line of (err.stderr ?? "").split("\n")) if (line.trim()) log(`[err] ${line}`);
      job.steps[i].status = "FAILED";
      job.status = "FAILED";
      job.error = `Step failed: ${def.name} — ${err.message.split("\n")[0]}`;
      job.finishedAt = new Date().toISOString();
      log(`[update] FAILED — ${job.error}`);
      for (let j = i + 1; j < job.steps.length; j++) job.steps[j].status = "SKIPPED";
      return;
    }
  }

  job.status = "DONE";
  job.finishedAt = new Date().toISOString();
  log("[update] DONE — restart requested via tmp/restart.txt (picked up by Passenger)");
}

// ---------- public API ----------

export async function getUpdateStatus(): Promise<UpdateStatus> {
  const currentCommit = await gitShortRev(["rev-parse", "--short", "HEAD"]);

  let remoteCommit: string | null = null;
  let fetchError: string | null = null;
  try {
    await run("git", ["fetch", REMOTE, UPDATE_BRANCH], 30_000);
    remoteCommit = await gitShortRev(["rev-parse", "--short", `${REMOTE}/${UPDATE_BRANCH}`]);
  } catch (e) {
    fetchError = e instanceof Error ? e.message.split("\n")[0] : "git fetch failed";
  }

  const upToDate =
    currentCommit && remoteCommit ? currentCommit === remoteCommit : null;

  return { currentCommit, remoteCommit, upToDate, fetchError, job };
}

/**
 * Start an update job. Caller must already be admin-guarded (route enforces).
 * Returns `{ started: false, error: "UPDATE_IN_PROGRESS" }` when a job is
 * QUEUED or RUNNING. The pipeline itself runs fire-and-forget.
 */
export function startUpdate(): {
  started: boolean;
  job: UpdateJob | null;
  error: string | null;
} {
  if (job && (job.status === "QUEUED" || job.status === "RUNNING")) {
    return { started: false, job, error: "UPDATE_IN_PROGRESS" };
  }
  // Pre-create the QUEUED job synchronously so concurrent POSTs see it.
  job = {
    status: "QUEUED",
    startedAt: null,
    finishedAt: null,
    error: null,
    steps: stepDefs().map((s) => ({ name: s.name, status: "PENDING" as UpdateStepStatus })),
  };
  void runJob();
  return { started: true, job, error: null };
}

/** Current job status + log lines (for the /log polling endpoint). */
export function getJobSnapshot(): { job: UpdateJob | null; log: string[] } {
  return { job, log: [...logBuffer] };
}
