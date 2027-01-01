"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { LOCALES } from "@/i18n/locales";

type SettingsPayload = {
  aiBaseUrl: string;
  aiApiKey: string;
  aiModel: string;
  aiMaxTokensPerJob: number;
  aiTimeoutMs: number;
  umamiUrl: string;
  umamiSiteId: string;
  aiMockDisabled: boolean;
  quotaOverdraftTokens: number;
  imageProvider: string;
  imageModel: string;
  maxImagesPerBuild: number;
  paymentProvider: string;
  zarinpalMerchantId: string;
  zarinpalSandbox: boolean;
  rialPerUsd: string; // kept as a string in the form; parsed on save
  smtpHost: string;
  smtpPort: string; // string in the form; parsed on save
  smtpUser: string;
  smtpPass: string;
  smtpFrom: string;
  smtpSecure: boolean;
  supportEnabled: boolean;
  supportModel: string;
  supportSystemPrompt: string;
  supportKnowledgeExtra: string;
  supportHourlyLimit: number;
  supportMonthlyTokens: number;
  supportMaxReplyTokens: number;
  supportHistoryTurns: number;
  supportMaxMsgChars: number;
  defaultLocale: string;
};

type AiProbeResult = {
  ok_probe?: boolean;
  baseUrl?: string;
  host?: string;
  model?: string;
  models?: { ok: boolean; httpStatus?: number; latencyMs?: number; bodyHead?: string; error?: string };
  chat?: { ok: boolean; httpStatus?: number; latencyMs?: number; bodyHead?: string; error?: string };
  supportModel?: string | null;
  support?: { ok: boolean; httpStatus?: number; latencyMs?: number; bodyHead?: string; error?: string } | null;
  error?: string;
};

/** Short hint for the most common completion-probe failure shapes. */
function probeHint(chat: NonNullable<AiProbeResult["chat"]>): string | null {
  const s = chat.httpStatus ?? 0;
  if (chat.error) return "The endpoint was unreachable at the network level (DNS / connection refused / timeout).";
  if (s === 401 || s === 403) return "Authentication rejected — check the API key (and whether the provider needs a different key scope).";
  if (s === 404) return "Endpoint not found — the base URL is probably missing the /v1 segment (OpenAI-compatible APIs expect https://host/v1).";
  if (s === 400 || s === 422) return "The request was rejected — the model name is likely not available on this provider.";
  if (s === 402 || s === 429) return "Quota / rate limit at the provider — check credit balance and plan limits.";
  if (s >= 500) return "The provider's completion backend is failing (its own outage/overload) — the error body above is from the provider itself. /models can still work while completions fail.";
  return null;
}

const empty: SettingsPayload = {
  aiBaseUrl: "",
  aiApiKey: "",
  aiModel: "",
  aiMaxTokensPerJob: 200000,
  // Generation-scale calls (plan/build) need minutes, not seconds — Kimi-class
  // models spend 90–200 s on a full stylesheet. 120000 was the legacy default
  // and aborted those calls mid-generation (incident 2026-12-25).
  aiTimeoutMs: 300000,
  umamiUrl: "",
  umamiSiteId: "",
  aiMockDisabled: false,
  quotaOverdraftTokens: 500000,
  imageProvider: "local",
  imageModel: "",
  maxImagesPerBuild: 24,
  paymentProvider: "mock",
  zarinpalMerchantId: "",
  zarinpalSandbox: true,
  rialPerUsd: "",
  smtpHost: "",
  smtpPort: "587",
  smtpUser: "",
  smtpPass: "",
  smtpFrom: "",
  smtpSecure: false,
  supportEnabled: false,
  supportModel: "",
  supportSystemPrompt: "",
  supportKnowledgeExtra: "",
  supportHourlyLimit: 10,
  supportMonthlyTokens: 100000,
  supportMaxReplyTokens: 900,
  supportHistoryTurns: 12,
  supportMaxMsgChars: 2000,
  defaultLocale: "en",
};

export function AdminSettingsForm() {
  const { toast } = useToast();
  const [form, setForm] = useState<SettingsPayload>(empty);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [probe, setProbe] = useState<AiProbeResult | null>(null);

  async function testAi() {
    setTesting(true);
    setProbe(null);
    try {
      // Tests the SAVED values (server-side) — save first if the admin just
      // edited fields; the button label says so.
      const res = await fetch("/api/admin/settings/test-ai", { method: "POST" });
      const data = (await res.json().catch(() => null)) as (AiProbeResult & { error?: string }) | null;
      if (res.ok && data) {
        setProbe(data);
      } else {
        setProbe({ error: data?.error || `Probe failed (HTTP ${res.status}).` });
      }
    } catch {
      setProbe({ error: "Probe request failed — network error." });
    } finally {
      setTesting(false);
    }
  }

  const load = useCallback(async () => {
    setLoadError(false);
    try {
      const res = await fetch("/api/admin/settings");
      const data = (await res.json().catch(() => null)) as { settings: Partial<SettingsPayload> } | null;
      if (res.ok && data?.settings) {
        setForm({ ...empty, ...data.settings });
      } else {
        setLoadError(true);
      }
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function set<K extends keyof SettingsPayload>(key: K, value: SettingsPayload[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          aiBaseUrl: form.aiBaseUrl || null,
          aiApiKey: form.aiApiKey || null,
          aiModel: form.aiModel || null,
          aiMaxTokensPerJob: Number(form.aiMaxTokensPerJob) || 200000,
          aiTimeoutMs: Number(form.aiTimeoutMs) || 300000,
          umamiUrl: form.umamiUrl || null,
          umamiSiteId: form.umamiSiteId || null,
          aiMockDisabled: form.aiMockDisabled,
          quotaOverdraftTokens: Number(form.quotaOverdraftTokens) || 0,
          imageProvider: form.imageProvider === "openai" ? "openai" : "local",
          imageModel: form.imageModel || null,
          maxImagesPerBuild: Number(form.maxImagesPerBuild) || 24,
          paymentProvider: form.paymentProvider === "zarinpal" ? "zarinpal" : "mock",
          zarinpalMerchantId: form.zarinpalMerchantId || null,
          zarinpalSandbox: form.zarinpalSandbox,
          rialPerUsd: form.rialPerUsd ? Number(form.rialPerUsd) : null,
          smtpHost: form.smtpHost || null,
          smtpPort: form.smtpPort ? Number(form.smtpPort) : null,
          smtpUser: form.smtpUser || null,
          smtpPass: form.smtpPass || null,
          smtpFrom: form.smtpFrom || null,
          smtpSecure: form.smtpSecure,
          supportEnabled: form.supportEnabled,
          supportModel: form.supportModel || null,
          supportSystemPrompt: form.supportSystemPrompt || null,
          supportKnowledgeExtra: form.supportKnowledgeExtra || null,
          supportHourlyLimit: Number(form.supportHourlyLimit) || 10,
          supportMonthlyTokens: Number(form.supportMonthlyTokens) || 100000,
          supportMaxReplyTokens: Number(form.supportMaxReplyTokens) || 900,
          supportHistoryTurns: Number(form.supportHistoryTurns) || 12,
          supportMaxMsgChars: Number(form.supportMaxMsgChars) || 2000,
          defaultLocale: form.defaultLocale,
        }),
      });
      if (res.ok) {
        toast({ title: "Success", description: "Settings saved.", variant: "success" });
      } else {
        // Surface the real server-side cause (e.g. DB permission errors).
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        toast({
          title: "Error",
          description: data?.error || `Could not save settings (HTTP ${res.status}).`,
          variant: "error",
        });
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <p className="flex items-center gap-2 px-5 py-12 text-sm text-slate-400">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading settings…
      </p>
    );
  }

  if (loadError) {
    return (
      <div className="rounded-2xl border border-red-500/25 bg-red-500/10 px-5 py-10 text-center">
        <p className="text-sm text-red-300">Could not load settings. Please try again.</p>
        <Button variant="outline" size="sm" className="mt-4" onClick={() => void load()}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={save} className="space-y-6">
      {/* AI */}
      <div className="rounded-2xl border border-line bg-surface/60 p-6">
        <h2 className="text-base font-semibold text-white">AI Gateway</h2>
        <p className="mt-1 text-xs text-slate-500">
          Used by later phases (planning / build agent). Base URL should be an
          OpenAI-compatible endpoint.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="aiBaseUrl">AI base URL</Label>
            <Input id="aiBaseUrl" value={form.aiBaseUrl ?? ""} onChange={(e) => set("aiBaseUrl", e.target.value)} placeholder="https://api.openai.com/v1" />
          </div>
          <div>
            <Label htmlFor="aiApiKey">API key</Label>
            <Input id="aiApiKey" type="password" value={form.aiApiKey ?? ""} onChange={(e) => set("aiApiKey", e.target.value)} placeholder="sk-…" />
            <p className="mt-1 text-xs text-slate-500">
              Stored value is hidden for security — type a new key to replace it, leave untouched to keep.
            </p>
          </div>
          <div>
            <Label htmlFor="aiModel">Model</Label>
            <Input id="aiModel" value={form.aiModel ?? ""} onChange={(e) => set("aiModel", e.target.value)} placeholder="glm-4.6" />
          </div>
          <div>
            <Label htmlFor="aiMaxTokensPerJob">Max tokens per job</Label>
            <Input
              id="aiMaxTokensPerJob"
              type="number"
              min={1000}
              value={form.aiMaxTokensPerJob}
              onChange={(e) => set("aiMaxTokensPerJob", Number(e.target.value))}
            />
            <p className="mt-1 text-xs text-slate-500">
              Baseline only — plan/build calls are clamped to 12K–32K so a low value can never truncate multi-page sites.
            </p>
          </div>
          <div>
            <Label htmlFor="aiTimeoutMs">Per-call timeout (ms)</Label>
            <Input
              id="aiTimeoutMs"
              type="number"
              min={2000}
              step={1000}
              value={form.aiTimeoutMs}
              onChange={(e) => set("aiTimeoutMs", Number(e.target.value))}
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Phase 3: after this long without a response the call counts as a
              transport failure — the job falls back to mock / retries.
            </p>
          </div>
        </div>
        <div className="mt-5">
          <Label htmlFor="quotaOverdraftTokens">Quota overage grace (tokens)</Label>
          <Input
            id="quotaOverdraftTokens"
            type="number"
            min={0}
            step={50000}
            value={form.quotaOverdraftTokens}
            onChange={(e) => set("quotaOverdraftTokens", Number(e.target.value))}
          />
          <p className="mt-1 text-[11px] text-slate-500">
            Soft quota: when a user passes their monthly quota, running jobs are
            NOT killed — AI calls keep working until usage passes quota + this
            grace. Every over-quota token is metered (AiCall.overdraft), so you
            can size per-user quotas from real data. 0 = hard stop at the quota.
          </p>
        </div>
        <label className="mt-5 flex cursor-pointer items-start gap-3">
          <button
            type="button"
            role="switch"
            aria-checked={form.aiMockDisabled}
            onClick={() => set("aiMockDisabled", !form.aiMockDisabled)}
            className={cn(
              "relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors",
              form.aiMockDisabled ? "bg-red-500/70" : "bg-white/10"
            )}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${
                form.aiMockDisabled ? "start-[22px]" : "start-0.5"
              }`}
            />
          </button>
          <span className="text-sm text-slate-300">
            Disable the built-in sample generator (mock kill-switch).
            <span className="mt-1 block text-xs text-slate-500">
              When on, AI jobs fail with a transparent error instead of producing demo content while no real AI provider is configured. Mock calls never consume user quota either way.
            </span>
          </span>
        </label>

        {/* Live provider probe — runs BOTH GET /models (what the Health page
            checks) and a minimal POST /chat/completions (what plan/build
            actually call) against the SAVED settings and shows the provider's
            own response bodies. */}
        <div className="mt-5 border-t border-line pt-5">
          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" variant="outline" size="sm" onClick={() => void testAi()} disabled={testing}>
              {testing ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {testing ? "Testing…" : "Test connection (real completion)"}
            </Button>
            <span className="text-xs text-slate-500">
              Probes the saved provider with a real 8-token completion — shows the provider&apos;s own error body when it fails.
            </span>
          </div>

          {probe ? (
            <div className="mt-4 space-y-3">
              {probe.error ? (
                <div className="rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm text-red-300">{probe.error}</div>
              ) : (
                <>
                  <div
                    className={cn(
                      "rounded-xl border px-4 py-3 text-sm",
                      probe.chat?.ok
                        ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-200"
                        : "border-red-500/25 bg-red-500/10 text-red-300"
                    )}
                  >
                    <p className="flex items-center gap-2 font-semibold">
                      {probe.chat?.ok ? <Check className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                      POST /chat/completions — {probe.chat?.ok ? "OK" : "FAILED"}
                      {typeof probe.chat?.httpStatus === "number" ? ` · HTTP ${probe.chat.httpStatus}` : ""}
                      {typeof probe.chat?.latencyMs === "number" ? ` · ${probe.chat.latencyMs} ms` : ""}
                    </p>
                    {probe.chat?.bodyHead ? (
                      <p className="mt-2 break-words font-mono text-xs text-slate-300">{probe.chat.bodyHead}</p>
                    ) : null}
                    {probe.chat && !probe.chat.ok && probeHint(probe.chat) ? (
                      <p className="mt-2 text-xs text-amber-200/90">Hint: {probeHint(probe.chat)}</p>
                    ) : null}
                  </div>
                  <div className="rounded-xl border border-line px-4 py-3 text-xs text-slate-400">
                    <p className="flex items-center gap-2">
                      GET /models —{" "}
                      {probe.models?.ok ? (
                        <span className="text-emerald-300">OK · HTTP {probe.models.httpStatus} · {probe.models.latencyMs} ms</span>
                      ) : (
                        <span className="text-amber-300">
                          FAILED · {probe.models?.httpStatus ? `HTTP ${probe.models.httpStatus}` : probe.models?.error || "no response"}
                        </span>
                      )}
                    </p>
                    <p className="mt-1 text-slate-500">
                      This is the endpoint the admin Health page probes — it can answer 200 while completions still fail.
                    </p>
                  </div>
                  {probe.support ? (
                    <div
                      className={cn(
                        "rounded-xl border px-4 py-3 text-sm",
                        probe.support.ok
                          ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-200"
                          : "border-red-500/25 bg-red-500/10 text-red-300"
                      )}
                    >
                      <p className="flex items-center gap-2 font-semibold">
                        {probe.support.ok ? <Check className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                        Support model — {probe.supportModel} · {probe.support.ok ? "OK" : "FAILED"}
                        {typeof probe.support.httpStatus === "number" ? ` · HTTP ${probe.support.httpStatus}` : ""}
                        {typeof probe.support.latencyMs === "number" ? ` · ${probe.support.latencyMs} ms` : ""}
                      </p>
                      {probe.support.bodyHead ? (
                        <p className="mt-2 break-words font-mono text-xs text-slate-300">{probe.support.bodyHead}</p>
                      ) : null}
                      {probe.support.ok ? (
                        <p className="mt-2 text-xs text-slate-400">
                          Probed with the exact request shape the AI support chat sends (JSON response mode included).
                        </p>
                      ) : (
                        <p className="mt-2 text-xs text-amber-200/90">
                          The AI support chat fails on EVERY message with this model — the gateway will fall back to the
                          builder model above, but fix the name (or pick a model this provider serves) to stop the fallback.
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-line px-4 py-3 text-xs text-slate-400">
                      <p className="flex items-center gap-2">
                        Support model — {probe.supportModel ? probe.supportModel : "not set"}
                      </p>
                      <p className="mt-1 text-slate-500">
                        Set a support model below and save to probe it — the AI support chat only works when the provider
                        serves that exact model name.
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          ) : null}
        </div>
      </div>

      {/* Support agent — AI customer support chat */}
      <div className="rounded-2xl border border-line bg-surface/60 p-6">
        <h2 className="text-base font-semibold text-white">Support agent (AI)</h2>
        <p className="mt-1 text-xs text-slate-500">
          A dedicated chat model that answers customer questions in the dashboard. Shares the
          base URL and API key above — only the model name differs. There is no mock fallback:
          when the provider is down users see a transparent &quot;temporarily unavailable&quot;
          message and can file a regular ticket instead. Escalations land in
          &quot;Support tickets&quot; tagged <span className="font-medium text-indigo-300">AI</span>.
        </p>

        <label className="mt-5 flex cursor-pointer items-start gap-3">
          <button
            type="button"
            role="switch"
            aria-checked={form.supportEnabled}
            onClick={() => set("supportEnabled", !form.supportEnabled)}
            className={cn(
              "relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors",
              form.supportEnabled ? "bg-emerald-500/70" : "bg-white/10"
            )}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${
                form.supportEnabled ? "start-[22px]" : "start-0.5"
              }`}
            />
          </button>
          <span className="text-sm text-slate-300">
            Enable the AI support chat
            <span className="mt-1 block text-xs text-slate-500">
              Requires the base URL + API key above AND a model name here. Per-plan access and
              budgets are configured in the &quot;Support quotas per plan&quot; card below.
            </span>
          </span>
        </label>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="supportModel">Support model</Label>
            <Input
              id="supportModel"
              value={form.supportModel ?? ""}
              onChange={(e) => set("supportModel", e.target.value)}
              placeholder="glm-4.5-air (Z.ai) / gpt-4o-mini (OpenAI)"
              disabled={!form.supportEnabled}
            />
            <p className="mt-1 text-xs text-slate-500">
              A small, fast chat model is enough — support answers are short and structured.
            </p>
          </div>
          <div>
            <Label htmlFor="supportHourlyLimit">Messages per user per hour</Label>
            <Input
              id="supportHourlyLimit"
              type="number"
              min={1}
              value={form.supportHourlyLimit}
              onChange={(e) => set("supportHourlyLimit", Number(e.target.value))}
              disabled={!form.supportEnabled}
            />
            <p className="mt-1 text-xs text-slate-500">Rolling 1-hour window — the abuse damper.</p>
          </div>
          <div>
            <Label htmlFor="supportMonthlyTokens">Default tokens per user per month</Label>
            <Input
              id="supportMonthlyTokens"
              type="number"
              min={1000}
              step={1000}
              value={form.supportMonthlyTokens}
              onChange={(e) => set("supportMonthlyTokens", Number(e.target.value))}
              disabled={!form.supportEnabled}
            />
            <p className="mt-1 text-xs text-slate-500">
              Used when a plan does not define its own token budget. Support tokens never touch
              the builder token quota.
            </p>
          </div>
          <div>
            <Label htmlFor="supportMaxReplyTokens">Max tokens per answer</Label>
            <Input
              id="supportMaxReplyTokens"
              type="number"
              min={100}
              step={50}
              value={form.supportMaxReplyTokens}
              onChange={(e) => set("supportMaxReplyTokens", Number(e.target.value))}
              disabled={!form.supportEnabled}
            />
            <p className="mt-1 text-xs text-slate-500">Hard cap — one support answer is never a novel.</p>
          </div>
          <div>
            <Label htmlFor="supportHistoryTurns">Conversation window (turns)</Label>
            <Input
              id="supportHistoryTurns"
              type="number"
              min={1}
              value={form.supportHistoryTurns}
              onChange={(e) => set("supportHistoryTurns", Number(e.target.value))}
              disabled={!form.supportEnabled}
            />
            <p className="mt-1 text-xs text-slate-500">
              How many recent user+assistant pairs are sent back to the model (context + cost control).
            </p>
          </div>
          <div>
            <Label htmlFor="supportMaxMsgChars">Max message length (chars)</Label>
            <Input
              id="supportMaxMsgChars"
              type="number"
              min={100}
              step={100}
              value={form.supportMaxMsgChars}
              onChange={(e) => set("supportMaxMsgChars", Number(e.target.value))}
              disabled={!form.supportEnabled}
            />
          </div>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <Label htmlFor="supportSystemPrompt">System prompt override (optional)</Label>
            <textarea
              id="supportSystemPrompt"
              value={form.supportSystemPrompt ?? ""}
              onChange={(e) => set("supportSystemPrompt", e.target.value)}
              rows={4}
              disabled={!form.supportEnabled}
              placeholder="Leave empty to use the built-in hardened persona. A custom prompt REPLACES it — the JSON output contract and the injection defenses always stay active."
              className="w-full rounded-xl border border-line bg-white/[0.03] px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-accent/25 disabled:opacity-50"
            />
          </div>
          <div>
            <Label htmlFor="supportKnowledgeExtra">Extra knowledge for the agent (optional)</Label>
            <textarea
              id="supportKnowledgeExtra"
              value={form.supportKnowledgeExtra ?? ""}
              onChange={(e) => set("supportKnowledgeExtra", e.target.value)}
              rows={4}
              disabled={!form.supportEnabled}
              placeholder="Platform-specific facts the agent should know: your SLA, refund policy, known incidents, special rules… Plans and prices are injected live from the database — never write them here."
              className="w-full rounded-xl border border-line bg-white/[0.03] px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-accent/25 disabled:opacity-50"
            />
            <p className="mt-1 text-xs text-slate-500">
              The seed of the knowledge base — a dedicated KB page can replace this later.
            </p>
          </div>
        </div>
      </div>

      {/* Images (Phase 2) */}
      <div className="rounded-2xl border border-line bg-surface/60 p-6">
        <h2 className="text-base font-semibold text-white">Image pipeline</h2>
        <p className="mt-1 text-xs text-slate-500">
          Fills hero/gallery/content-list slots during every build. The built-in
          generator is deterministic and offline (decorative, content-derived
          SVG). The OpenAI-compatible provider calls the images endpoint and
          falls back to the built-in generator per slot on failure.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="imageProvider">Provider</Label>
            <select
              id="imageProvider"
              value={form.imageProvider}
              onChange={(e) => set("imageProvider", e.target.value)}
              className="h-10 w-full rounded-xl border border-line bg-white/[0.03] px-3 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-accent/25"
            >
              <option value="local">Built-in generator (offline)</option>
              <option value="openai">OpenAI-compatible images API</option>
            </select>
          </div>
          <div>
            <Label htmlFor="imageModel">Images API model</Label>
            <Input
              id="imageModel"
              value={form.imageModel ?? ""}
              onChange={(e) => set("imageModel", e.target.value)}
              placeholder="glm-image (Z.ai) / gpt-image-1 (OpenAI)"
              disabled={form.imageProvider !== "openai"}
            />
            <p className="mt-1 text-xs text-slate-500">
              Z.ai models (glm-image, cogview-*) automatically get the Z.ai request shape.
            </p>
          </div>
          <div>
            <Label htmlFor="maxImagesPerBuild">Max images per build</Label>
            <Input
              id="maxImagesPerBuild"
              type="number"
              min={1}
              max={200}
              value={form.maxImagesPerBuild}
              onChange={(e) => set("maxImagesPerBuild", Number(e.target.value))}
            />
          </div>
        </div>
      </div>

      {/* Localization (0.19.0 — URL-based locales) */}
      <div className="rounded-2xl border border-line bg-surface/60 p-6">
        <h2 className="text-base font-semibold text-white">Localization</h2>
        <p className="mt-1 text-xs text-slate-500">
          Default language of this deployment. Visitors without a remembered
          language or a matching browser language land on the default locale
          path (e.g. /en or /fa), and legacy unprefixed URLs (e.g. /pricing)
          redirect there. Public pages are always available under /en and /fa;
          the dashboard and admin keep the per-user cookie preference.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="defaultLocale">Default language</Label>
            <select
              id="defaultLocale"
              value={form.defaultLocale}
              onChange={(e) => set("defaultLocale", e.target.value)}
              className="h-10 w-full rounded-xl border border-line bg-white/[0.03] px-3 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-accent/25"
            >
              {Object.values(LOCALES)
                .filter((l) => l.enabled)
                .map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.name} ({l.code.toUpperCase()})
                  </option>
                ))}
            </select>
          </div>
        </div>
      </div>

      {/* Umami */}
      <div className="rounded-2xl border border-line bg-surface/60 p-6">
        <h2 className="text-base font-semibold text-white">Umami analytics</h2>
        <p className="mt-1 text-xs text-slate-500">
          When the URL is set, the tracking script is injected into every page.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="umamiUrl">Umami URL</Label>
            <Input id="umamiUrl" value={form.umamiUrl ?? ""} onChange={(e) => set("umamiUrl", e.target.value)} placeholder="https://analytics.example.com" />
          </div>
          <div>
            <Label htmlFor="umamiSiteId">Website ID</Label>
            <Input id="umamiSiteId" value={form.umamiSiteId ?? ""} onChange={(e) => set("umamiSiteId", e.target.value)} placeholder="00000000-0000-…" />
          </div>
        </div>
      </div>

      {/* Payments (Phase 4) */}
      <div className="rounded-2xl border border-line bg-surface/60 p-6">
        <h2 className="text-base font-semibold text-white">Payments</h2>
        <p className="mt-1 text-xs text-slate-500">
          Mock checkout activates plans instantly for testing. Zarinpal is the
          real Iranian gateway (v4 REST) — a merchant ID and the Rial-per-USD
          rate are required, and checkout fails with a clear error when either
          is missing (the platform never invents an exchange rate).
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="paymentProvider">Provider</Label>
            <select
              id="paymentProvider"
              value={form.paymentProvider}
              onChange={(e) => set("paymentProvider", e.target.value)}
              className="h-10 w-full rounded-xl border border-line bg-white/[0.03] px-3 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-accent/25"
            >
              <option value="mock">Mock (instant fake checkout)</option>
              <option value="zarinpal">Zarinpal (real gateway)</option>
            </select>
          </div>
          <div>
            <Label htmlFor="zarinpalMerchantId">Zarinpal merchant ID</Label>
            <Input
              id="zarinpalMerchantId"
              value={form.zarinpalMerchantId ?? ""}
              onChange={(e) => set("zarinpalMerchantId", e.target.value)}
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
              disabled={form.paymentProvider !== "zarinpal"}
            />
          </div>
          <div>
            <Label htmlFor="rialPerUsd">Rials per 1 USD</Label>
            <Input
              id="rialPerUsd"
              type="number"
              min={1}
              value={form.rialPerUsd ?? ""}
              onChange={(e) => set("rialPerUsd", e.target.value)}
              placeholder="600000"
              disabled={form.paymentProvider !== "zarinpal"}
            />
            <p className="mt-1 text-xs text-slate-500">
              Plan prices are stored in USD — this rate converts them at checkout.
            </p>
          </div>
          <label className="flex cursor-pointer items-center gap-3 sm:pt-6">
            <button
              type="button"
              role="switch"
              aria-checked={form.zarinpalSandbox}
              disabled={form.paymentProvider !== "zarinpal"}
              onClick={() => set("zarinpalSandbox", !form.zarinpalSandbox)}
              className={cn(
                "relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50",
                form.zarinpalSandbox && form.paymentProvider === "zarinpal" ? "bg-amber-500/70" : "bg-white/10"
              )}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${
                  form.zarinpalSandbox && form.paymentProvider === "zarinpal" ? "start-[22px]" : "start-0.5"
                }`}
              />
            </button>
            <span className="text-sm text-slate-300">
              Sandbox mode
              <span className="mt-0.5 block text-xs text-slate-500">
                Use sandbox.zarinpal.com for safe testing. Turn off only with live credentials.
              </span>
            </span>
          </label>
        </div>
      </div>

      {/* Email delivery (Phase 5) */}
      <div className="rounded-2xl border border-line bg-surface/60 p-6">
        <h2 className="text-base font-semibold text-white">Email delivery (SMTP)</h2>
        <p className="mt-1 text-xs text-slate-500">
          Sends contact-form submissions to the site owner by email. Leave the
          host empty to disable — submissions are always stored and visible in
          the owner dashboard regardless.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="smtpHost">SMTP host</Label>
            <Input id="smtpHost" value={form.smtpHost ?? ""} onChange={(e) => set("smtpHost", e.target.value)} placeholder="smtp.example.com" />
          </div>
          <div>
            <Label htmlFor="smtpPort">SMTP port</Label>
            <Input id="smtpPort" type="number" min={1} max={65535} value={form.smtpPort ?? ""} onChange={(e) => set("smtpPort", e.target.value)} placeholder="587" />
          </div>
          <div>
            <Label htmlFor="smtpUser">SMTP user</Label>
            <Input id="smtpUser" value={form.smtpUser ?? ""} onChange={(e) => set("smtpUser", e.target.value)} placeholder="notifications@example.com" />
          </div>
          <div>
            <Label htmlFor="smtpPass">SMTP password</Label>
            <Input id="smtpPass" type="password" value={form.smtpPass ?? ""} onChange={(e) => set("smtpPass", e.target.value)} placeholder="••••••••" />
            <p className="mt-1 text-xs text-slate-500">
              Stored value is hidden for security — type a new password to replace it, leave untouched to keep.
            </p>
          </div>
          <div>
            <Label htmlFor="smtpFrom">From address</Label>
            <Input id="smtpFrom" value={form.smtpFrom ?? ""} onChange={(e) => set("smtpFrom", e.target.value)} placeholder="SiteForge <no-reply@example.com>" />
            <p className="mt-1 text-xs text-slate-500">Minimum config: host + from address. With no auth (relay mode) leave user empty.</p>
          </div>
          <label className="flex cursor-pointer items-center gap-3 sm:pt-6">
            <button
              type="button"
              role="switch"
              aria-checked={form.smtpSecure}
              onClick={() => set("smtpSecure", !form.smtpSecure)}
              className={cn(
                "relative h-6 w-11 shrink-0 rounded-full transition-colors",
                form.smtpSecure ? "bg-emerald-500/70" : "bg-white/10"
              )}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${
                  form.smtpSecure ? "start-[22px]" : "start-0.5"
                }`}
              />
            </button>
            <span className="text-sm text-slate-300">
              Use TLS (port 465)
              <span className="mt-0.5 block text-xs text-slate-500">
                On = implicit TLS (465). Off = STARTTLS/plain (587).
              </span>
            </span>
          </label>
        </div>
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={saving}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {saving ? "Saving…" : "Save settings"}
        </Button>
      </div>
    </form>
  );
}
