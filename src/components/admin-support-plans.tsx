"use client";

// Per-plan support quotas editor (admin settings page).
// The admin decides WHICH plans get the AI support chat and with what budget:
// - messages/month: empty = chat DISABLED for that plan; a number = budget.
// - tokens/month:   empty = follow the platform default (Setting.supportMonthlyTokens).
// Per-user overrides (more/less for one user) live in the users admin.

import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toast";

type PlanRow = {
  id: string;
  name: string;
  slug: string;
  priceUsd: number;
  supportQuota: number | null;
  supportTokenQuota: number | null;
};

export function AdminSupportPlans() {
  const { toast } = useToast();
  const [plans, setPlans] = useState<PlanRow[]>([]);
  const [loading, setLoading] = useState(true);
  // Draft strings per plan id (empty string = null → disabled / default).
  const [messagesDraft, setMessagesDraft] = useState<Record<string, string>>({});
  const [tokensDraft, setTokensDraft] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/plans");
      const data = (await res.json().catch(() => null)) as { plans?: PlanRow[] } | null;
      if (res.ok && data?.plans) {
        setPlans(data.plans);
        setMessagesDraft(Object.fromEntries(data.plans.map((p) => [p.id, p.supportQuota?.toString() ?? ""])));
        setTokensDraft(Object.fromEntries(data.plans.map((p) => [p.id, p.supportTokenQuota?.toString() ?? ""])));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function save(p: PlanRow) {
    setSavingId(p.id);
    try {
      const messagesRaw = messagesDraft[p.id]?.trim() ?? "";
      const tokensRaw = tokensDraft[p.id]?.trim() ?? "";
      const res = await fetch("/api/admin/plans", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: p.id,
          supportQuota: messagesRaw === "" ? null : Number(messagesRaw),
          supportTokenQuota: tokensRaw === "" ? null : Number(tokensRaw),
        }),
      });
      if (res.ok) {
        toast({ title: "Success", description: `Support quotas updated for ${p.name}.`, variant: "success" });
        await load();
      } else {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        toast({ title: "Error", description: data?.error || `Could not update ${p.name}.`, variant: "error" });
      }
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="rounded-2xl border border-line bg-surface/60 p-6">
      <h2 className="text-base font-semibold text-white">Support quotas per plan</h2>
      <p className="mt-1 text-xs text-slate-500">
        Decides which plans can use the AI support chat and with what monthly budget. Leave
        messages empty to DISABLE the chat for that plan; leave tokens empty to follow the
        platform default above. Individual users can be granted different budgets in the users admin.
      </p>
      {loading ? (
        <p className="mt-5 flex items-center gap-2 text-sm text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading plans…
        </p>
      ) : (
        <div className="mt-5 space-y-4">
          {plans.map((p) => (
            <div key={p.id} className="grid items-end gap-3 rounded-xl border border-line bg-white/[0.02] p-4 sm:grid-cols-[1fr_auto_auto_auto]">
              <div>
                <p className="text-sm font-medium text-white">{p.name}</p>
                <p className="text-xs text-slate-500">
                  ${(p.priceUsd / 100).toFixed(2)}/mo
                </p>
              </div>
              <div>
                <Label htmlFor={`sq-${p.id}`}>Messages / month</Label>
                <Input
                  id={`sq-${p.id}`}
                  type="number"
                  min={0}
                  value={messagesDraft[p.id] ?? ""}
                  onChange={(e) => setMessagesDraft((d) => ({ ...d, [p.id]: e.target.value }))}
                  placeholder="disabled"
                  className="w-36"
                />
              </div>
              <div>
                <Label htmlFor={`st-${p.id}`}>Tokens / month</Label>
                <Input
                  id={`st-${p.id}`}
                  type="number"
                  min={0}
                  step={1000}
                  value={tokensDraft[p.id] ?? ""}
                  onChange={(e) => setTokensDraft((d) => ({ ...d, [p.id]: e.target.value }))}
                  placeholder="default"
                  className="w-36"
                />
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={savingId === p.id}
                onClick={() => void save(p)}
              >
                {savingId === p.id ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Save
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
