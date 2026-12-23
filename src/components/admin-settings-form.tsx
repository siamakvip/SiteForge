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
  aiImageUrl: string;
  aiImageModel: string;
  aiMaxTokensPerJob: number;
  pixabayApiKey: string;
  openverseClientId: string;
  openverseClientSecret: string;
  umamiUrl: string;
  umamiSiteId: string;
  mockPayment: boolean;
};

const empty: SettingsPayload = {
  aiBaseUrl: "",
  aiApiKey: "",
  aiModel: "",
  aiImageUrl: "",
  aiImageModel: "",
  aiMaxTokensPerJob: 200000,
  pixabayApiKey: "",
  openverseClientId: "",
  openverseClientSecret: "",
  umamiUrl: "",
  umamiSiteId: "",
  mockPayment: true,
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
          aiImageUrl: form.aiImageUrl || null,
          aiImageModel: form.aiImageModel || null,
          aiMaxTokensPerJob: Number(form.aiMaxTokensPerJob) || 200000,
          pixabayApiKey: form.pixabayApiKey || null,
          openverseClientId: form.openverseClientId || null,
          openverseClientSecret: form.openverseClientSecret || null,
          umamiUrl: form.umamiUrl || null,
          umamiSiteId: form.umamiSiteId || null,
          mockPayment: form.mockPayment,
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
          </div>
          <div>
            <Label htmlFor="aiImageUrl">Image endpoint (optional)</Label>
            <Input id="aiImageUrl" value={form.aiImageUrl ?? ""} onChange={(e) => set("aiImageUrl", e.target.value)} placeholder="https://api.z.ai/api/paas/v4/images/generations" />
            <p className="mt-1 text-[11px] text-slate-500">Defaults to base URL + /images/generations</p>
          </div>
          <div>
            <Label htmlFor="aiImageModel">Image model</Label>
            <Input id="aiImageModel" value={form.aiImageModel ?? ""} onChange={(e) => set("aiImageModel", e.target.value)} placeholder="glm-image" />
          </div>
        </div>
      </div>

      {/* Stock images */}
      <div className="rounded-2xl border border-line bg-surface/60 p-6">
        <h2 className="text-base font-semibold text-white">Stock images</h2>
        <p className="mt-1 text-xs text-slate-500">
          Openverse works without any key, but its anonymous quota is tiny —
          register free credentials (instant, self-service) for reliable
          limits. A free Pixabay key adds a second, higher-quality photo
          source (pixabay.com/api/docs — key issuance is still open there,
          unlike Pexels). Every image is downloaded once and cached in the
          media library with its metadata.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="pixabayApiKey">Pixabay API key (optional)</Label>
            <Input id="pixabayApiKey" type="password" value={form.pixabayApiKey ?? ""} onChange={(e) => set("pixabayApiKey", e.target.value)} placeholder="leave empty to use Openverse only" />
          </div>
          <div />
          <div>
            <Label htmlFor="openverseClientId">Openverse client ID (optional)</Label>
            <Input id="openverseClientId" value={form.openverseClientId ?? ""} onChange={(e) => set("openverseClientId", e.target.value)} placeholder="api.openverse.org/v1/auth_tokens/register/" />
          </div>
          <div>
            <Label htmlFor="openverseClientSecret">Openverse client secret</Label>
            <Input id="openverseClientSecret" type="password" value={form.openverseClientSecret ?? ""} onChange={(e) => set("openverseClientSecret", e.target.value)} placeholder="…" />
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
