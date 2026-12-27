// Structured logger (Phase 3, roadmap — observability).
//
// One line per event: JSON when LOG_FORMAT=json (default in production),
// human-readable "ts LEVEL module — msg {json}" otherwise. Job/gateway events
// go through this so `log/` under Passenger and CI output stay greppable and
// machine-processable (alerting can key on `"level":"error"` + `"module"`).
//
// Scope policy: never log credentials, tokens, DATABASE_URL, or full prompt
// bodies — callers pass ids, codes, durations and counts only.

type Level = "debug" | "info" | "warn" | "error";

const LEVELS: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40 };

function minLevel(): number {
  const raw = (process.env.LOG_LEVEL ?? "info").toLowerCase();
  return LEVELS[raw as Level] ?? LEVELS.info;
}

function jsonFormat(): boolean {
  const fmt = (process.env.LOG_FORMAT ?? "").toLowerCase();
  if (fmt === "json") return true;
  if (fmt === "text") return false;
  return process.env.NODE_ENV === "production";
}

function emit(level: Level, module: string, msg: string, extra?: Record<string, unknown>): void {
  if (LEVELS[level] < minLevel()) return;
  if (jsonFormat()) {
    const line = JSON.stringify({ ts: new Date().toISOString(), level, module, msg, ...(extra ?? {}) });
    (level === "error" ? console.error : level === "warn" ? console.warn : console.log)(line);
    return;
  }
  const head = `${new Date().toISOString()} ${level.toUpperCase().padEnd(5)} ${module} — ${msg}`;
  const tail = extra && Object.keys(extra).length > 0 ? ` ${JSON.stringify(extra)}` : "";
  (level === "error" ? console.error : level === "warn" ? console.warn : console.log)(head + tail);
}

export const log = {
  debug: (module: string, msg: string, extra?: Record<string, unknown>) => emit("debug", module, msg, extra),
  info: (module: string, msg: string, extra?: Record<string, unknown>) => emit("info", module, msg, extra),
  warn: (module: string, msg: string, extra?: Record<string, unknown>) => emit("warn", module, msg, extra),
  error: (module: string, msg: string, extra?: Record<string, unknown>) => emit("error", module, msg, extra),
};
