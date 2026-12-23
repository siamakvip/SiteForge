// Analytics module — operational health checks for the admin panel.
// Purely read-only; safe to call from a server component.

import { mkdirSync, writeFileSync, unlinkSync } from "fs";
import path from "path";
import { db } from "@/lib/db";
import { getSystemSettings, isRealAiConfigured } from "@/modules/ai-gateway/config";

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
    // Derive the engine name from DATABASE_URL so SQLite and PostgreSQL both
    // report correctly (provider is not exposed at runtime by Prisma).
    const url = process.env.DATABASE_URL ?? "";
    const kind = url.startsWith("file:")
      ? "SQLite"
      : url.startsWith("postgres")
        ? "PostgreSQL"
        : "Database";
    checks.push({ key: "db", label: "Database", status: "ok", detail: `${kind} reachable` });
  } catch {
    checks.push({ key: "db", label: "Database", status: "fail", detail: "Database is not reachable" });
  }

  // 2. AI API reachable (only if configured)
  const settings = await getSystemSettings();
  const aiConfigured = isRealAiConfigured(settings);
  if (aiConfigured) {
    try {
      const res = await fetch(`${settings!.aiBaseUrl!.replace(/\/$/, "")}/models`, {
        headers: settings!.aiApiKey
          ? { Authorization: `Bearer ${settings!.aiApiKey}` }
          : undefined,
        signal: AbortSignal.timeout(3000),
      });
      checks.push({
        key: "ai",
        label: "AI API",
        status: res.ok ? "ok" : "warn",
        detail: `GET ${settings!.aiBaseUrl}/models → HTTP ${res.status} · model: ${settings!.aiModel}`,
      });
    } catch {
      checks.push({
        key: "ai",
        label: "AI API",
        status: "warn",
        detail: `No response from ${settings!.aiBaseUrl} (timeout or network error)`,
      });
    }
  } else {
    const partial = Boolean(settings?.aiBaseUrl || settings?.aiApiKey || settings?.aiModel);
    checks.push({
      key: "ai",
      label: "AI API",
      status: "warn",
      detail: partial
        ? "AI settings incomplete (need Base URL + API key + Model) — generation falls back to the mock"
        : "AI API not configured — generation uses the deterministic mock (Settings)",
    });
  }

  // 3. Build queue depth
  try {
    const queueDepth = await db.buildJob.count({
      where: { status: { in: ["QUEUED", "RUNNING"] } },
    });
    checks.push({
      key: "queue",
      label: "Build queue",
      status: queueDepth > 0 ? "warn" : "ok",
      detail: `${queueDepth} job(s) queued/running`,
    });
  } catch {
    checks.push({ key: "queue", label: "Build queue", status: "fail", detail: "Query failed" });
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
