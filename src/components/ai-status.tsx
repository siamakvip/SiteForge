// AI status badge — server component (no interactivity needed).
// compact  = one-line strip for /admin/settings.
// full     = detail card body for /admin/health (breakdown + fallback warning).

import type { AiStatus } from "@/modules/ai-gateway/status";

const MODE_BADGE: Record<AiStatus["mode"], string> = {
  REAL: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  PARTIAL: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  MOCK: "bg-slate-500/15 text-slate-300 border-slate-500/30",
};

const MODE_LABEL: Record<AiStatus["mode"], string> = {
  REAL: "REAL",
  PARTIAL: "PARTIAL — mock in use",
  MOCK: "MOCK",
};

function fmtTokens(n: number): string {
  return n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);
}

function fmtTime(d: Date): string {
  return d.toISOString().replace("T", " ").slice(0, 16) + " UTC";
}

export function AiStatusBadge({ status }: { status: AiStatus }) {
  const real = status.mode === "REAL";
  const label = real ? `REAL${status.model ? ` · ${status.model}` : ""}` : MODE_LABEL[status.mode];
  return (
    <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${MODE_BADGE[status.mode]}`}>
      <span className={`h-2 w-2 rounded-full ${real ? "bg-emerald-400" : status.mode === "PARTIAL" ? "bg-amber-400" : "bg-slate-400"}`} />
      {label}
    </span>
  );
}

export function AiStatusStrip({ status }: { status: AiStatus }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-line bg-surface/60 px-5 py-3.5">
      <AiStatusBadge status={status} />
      <span className="text-xs text-slate-400">
        {status.lastCallAt
          ? `Last call: ${status.lastCallProvider ?? "?"} · ${fmtTime(status.lastCallAt)}`
          : "No AI calls yet."}
      </span>
      {status.fallbackSuspected && (
        <span className="text-xs font-medium text-amber-300">
          Fallback detected: configured API failed, recent jobs used mock — check the AI base URL / key.
        </span>
      )}
    </div>
  );
}

export function AiStatusCard({ status }: { status: AiStatus }) {
  return (
    <div className="rounded-2xl border border-line bg-surface/60 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-white">AI generation status</p>
          <p className="mt-0.5 text-xs text-slate-400">
            {status.mode === "REAL"
              ? `Live calls go to ${status.baseUrl ?? "the configured API"} with model ${status.model ?? "?"}.`
              : status.mode === "PARTIAL"
                ? "AI settings are incomplete — every generation uses the deterministic mock. Fill Base URL, API key and Model in Settings."
                : "No AI API configured — generation uses the deterministic mock (instant, no cost)."}
          </p>
        </div>
        <AiStatusBadge status={status} />
      </div>

      {status.last24h.length > 0 && (
        <div className="mt-4 space-y-1.5 border-t border-line pt-4">
          <p className="text-xs text-slate-400">Last 24 hours:</p>
          {status.last24h.map((r) => (
            <div key={r.provider} className="flex items-center justify-between text-xs">
              <span className={r.provider === "mock" ? "text-amber-300" : "text-white"}>
                {r.provider === "mock" ? "mock (fallback or no API)" : r.provider}
              </span>
              <span className="text-slate-400">
                {r.calls} call{r.calls > 1 ? "s" : ""} · {fmtTokens(r.tokens)} tokens
              </span>
            </div>
          ))}
        </div>
      )}

      {status.fallbackSuspected && (
        <p className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-300">
          Warning: a real API is configured, but mock calls happened in the last 24h. That means the
          transport-level fallback fired (dead API, wrong key/URL, HTTP errors). The jobs still
          &quot;succeed&quot; — with mock content. See server logs for
          &quot;real API call failed — using mock fallback&quot;.
        </p>
      )}
    </div>
  );
}
