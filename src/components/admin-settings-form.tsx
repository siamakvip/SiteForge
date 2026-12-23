"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

type SettingsPayload = {
  aiBaseUrl: string;
  aiApiKey: string;
  aiModel: string;
  aiMaxTokensPerJob: number;
  aiTimeoutMs: number;
  umamiUrl: string;
  umamiSiteId: string;
  mockPayment: boolean;
  aiMockDisabled: boolean;
  imageProvider: string;
  imageModel: string;
  maxImagesPerBuild: number;
};

const empty: SettingsPayload = {
  aiBaseUrl: "",
  aiApiKey: "",
  aiModel: "",
  aiMaxTokensPerJob: 200000,
  aiTimeoutMs: 120000,
  umamiUrl: "",
  umamiSiteId: "",
  mockPayment: true,
  aiMockDisabled: false,
  imageProvider: "local",
  imageModel: "",
  maxImagesPerBuild: 24,
};

export function AdminSettingsForm() {
  const { toast } = useToast();
  const [form, setForm] = useState<SettingsPayload>(empty);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);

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
          aiTimeoutMs: Number(form.aiTimeoutMs) || 120000,
          umamiUrl: form.umamiUrl || null,
          umamiSiteId: form.umamiSiteId || null,
          mockPayment: form.mockPayment,
          aiMockDisabled: form.aiMockDisabled,
          imageProvider: form.imageProvider === "openai" ? "openai" : "local",
          imageModel: form.imageModel || null,
          maxImagesPerBuild: Number(form.maxImagesPerBuild) || 24,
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

      {/* Payments */}
      <div className="rounded-2xl border border-line bg-surface/60 p-6">
        <h2 className="text-base font-semibold text-white">Payments</h2>
        <label className="mt-4 flex cursor-pointer items-center gap-3">
          <button
            type="button"
            role="switch"
            aria-checked={form.mockPayment}
            onClick={() => set("mockPayment", !form.mockPayment)}
            className={cn(
              "relative h-6 w-11 rounded-full transition-colors",
              form.mockPayment ? "bg-emerald-500/70" : "bg-white/10"
            )}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${
                form.mockPayment ? "start-[22px]" : "start-0.5"
              }`}
            />
          </button>
          <span className="text-sm text-slate-300">
            Mock payments (checkout creates PAID payments without a real gateway)
          </span>
        </label>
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
