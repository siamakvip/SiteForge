// Analytics module — operational health checks for the admin panel.
// Purely read-only; safe to call from a server component.

import { mkdirSync, writeFileSync, unlinkSync } from "fs";
import path from "path";
import { db } from "@/lib/db";
import { getSystemSettings } from "@/modules/ai-gateway/config";
import { getQueueMetrics } from "@/modules/jobs/queue";

export type HealthStatus = "ok" | "warn" | "fail";
export type HealthCheck = {
  key: string;
  label: string;
  status: HealthStatus;
  detail: string;
};

export async function runHealthChecks(): Promise<HealthCheck[]> {
  const checks: HealthCheck[] = [];

  // 1. Database reachable
  try {
    await db.$queryRaw`SELECT 1`;
    checks.push({ key: "db", label: "Database", status: "ok", detail: "PostgreSQL reachable" });
  } catch {
    checks.push({ key: "db", label: "Database", status: "fail", detail: "Database is not reachable" });
  }

  // 2. AI API reachable (only if configured)
  const settings = await getSystemSettings();
  if (settings?.aiBaseUrl) {
    try {
      const res = await fetch(`${settings.aiBaseUrl.replace(/\/$/, "")}/models`, {
        headers: settings.aiApiKey
          ? { Authorization: `Bearer ${settings.aiApiKey}` }
          : undefined,
        signal: AbortSignal.timeout(3000),
      });
      checks.push({
        key: "ai",
        label: "AI API",
        status: res.ok ? "ok" : "warn",
        // Incident 2026-12-25: /models answered 200 while POST /chat/completions
        // failed with 503 on every plan — this probe alone is NOT proof that
        // generation works. The definitive test is admin Settings →
        // "Test connection (real completion)".
        detail: `GET ${settings.aiBaseUrl}/models → HTTP ${res.status} · model: ${settings.aiModel} (models endpoint only — use Settings → Test connection to probe a real completion)`,
      });
    } catch {
      checks.push({
        key: "ai",
        label: "AI API",
        status: "warn",
        detail: `No response from ${settings.aiBaseUrl} (timeout or network error)`,
      });
    }
  } else {
    checks.push({
      key: "ai",
      label: "AI API",
      status: "warn",
      detail: "AI API base URL is not configured (Settings)",
    });
  }

  // 3. Job queue (Phase 3): depth is normal while jobs are flowing; STUCK
  // rows (worker lost heartbeat) are what matters — the sweep settles them.
  try {
    const m = await getQueueMetrics();
    if (m.staleRunning > 0) {
      checks.push({
        key: "queue",
        label: "Job queue",
        status: "warn",
        detail: `${m.staleRunning} stuck job(s) lost worker heartbeat — run the orphan sweep`,
      });
    } else {
      checks.push({
        key: "queue",
        label: "Job queue",
        status: "ok",
        detail: `mode ${m.mode} · queued ${m.queued} · running ${m.running} · done ${m.done24h}/failed ${m.failed24h} (24h)`,
      });
    }
  } catch {
    checks.push({ key: "queue", label: "Job queue", status: "fail", detail: "Query failed" });
  }

  // 4. Storage directory writable
  const storageDir = path.join(process.cwd(), "uploads");
  try {
    mkdirSync(storageDir, { recursive: true });
    const probe = path.join(storageDir, ".health-probe");
    writeFileSync(probe, "ok");
    unlinkSync(probe);
    checks.push({ key: "storage", label: "Storage", status: "ok", detail: `${storageDir} is writable` });
  } catch {
    checks.push({ key: "storage", label: "Storage", status: "fail", detail: `${storageDir} is not writable` });
  }

  return checks;
}
