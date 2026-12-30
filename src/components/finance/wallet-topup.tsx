"use client";

// Wallet top-up — preset amounts from the catalog product `wallet.topup`
// (admin-managed prices). Creates an order, starts checkout, redirects to the
// provider (mock in dev). Credit lands ONLY after verified settlement.

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { makeT } from "@/i18n/client";
import { captureGrowthAttributionFromUrl, getGrowthAttributionEventId } from "@/lib/growth-attribution";

type Preset = { priceId: string; currency: string; unitAmountMinor: string; label: string };

export function WalletTopup({ presets, allowMock, locale }: { presets: Preset[]; allowMock: boolean; locale: string }) {
  const router = useRouter();
  const t = makeT(locale);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Capture `?growth=<eventId>` once (offer CTA landing) for this tab.
  useEffect(() => {
    captureGrowthAttributionFromUrl();
  }, []);

  async function topup(preset: Preset) {
    setBusy(preset.priceId);
    setError(null);
    try {
      const create = await fetch("/api/billing/v2/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: [{ sku: "wallet.topup", quantity: 1, priceId: preset.priceId }],
          idempotencyKey: `topup-${preset.priceId}-${Date.now()}`,
          growthEventId: getGrowthAttributionEventId(),
        }),
      });
      const created = await create.json();
      if (!create.ok) {
        setError(created.error ?? "order failed");
        return;
      }
      const checkout = await fetch(`/api/billing/v2/orders/${created.id}/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(allowMock ? { method: "provider", providerKey: "mock" } : { method: "provider" }),
      });
      const outcome = await checkout.json();
      if (!checkout.ok) {
        setError(outcome.error ?? "checkout failed");
        return;
      }
      if (outcome.mode === "redirect" && outcome.redirectUrl) {
        window.location.href = outcome.redirectUrl;
        return;
      }
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-2">
      {error ? <p className="text-sm text-red-400">{error}</p> : null}
      <div className="flex flex-wrap gap-2">
        {presets.map((p) => (
          <Button key={p.priceId} variant="outline" size="sm" onClick={() => void topup(p)} disabled={busy !== null}>
            {busy === p.priceId ? "…" : p.label}
          </Button>
        ))}
        {presets.length === 0 ? <p className="text-sm text-slate-400">{t("fin.wallet.noPresets")}</p> : null}
      </div>
    </div>
  );
}
