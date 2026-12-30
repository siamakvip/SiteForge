"use client";

// Customer order actions — start/resume checkout (provider / wallet / split),
// cancel while unpaid. All money paths go through /api/billing/v2; the client
// only renders outcomes. Split payment exposes the wallet portion picker.

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { makeT } from "@/i18n/client";

type Props = {
  orderId: string;
  canPayWallet: boolean;
  walletSpendableMinor: string | null;
  outstandingMinor: string;
  currency: string;
  allowMock?: boolean; // dev-only mock gateway availability flag from the server
  locale: string;
};

export function OrderActions({ orderId, canPayWallet, walletSpendableMinor, outstandingMinor, currency, allowMock, locale }: Props) {
  const router = useRouter();
  const t = makeT(locale);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [split, setSplit] = useState(false);
  const [portion, setPortion] = useState<string>("");

  async function checkout(body: Record<string, unknown>, tag: string) {
    setBusy(tag);
    setError(null);
    try {
      const res = await fetch(`/api/billing/v2/orders/${orderId}/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? `checkout failed (${res.status})`);
        return;
      }
      if (json.mode === "redirect" && json.redirectUrl) {
        window.location.href = json.redirectUrl;
        return;
      }
      if (json.mode === "paid") {
        router.refresh();
        return;
      }
    } finally {
      setBusy(null);
    }
  }

  async function cancelOrder() {
    setBusy("cancel");
    try {
      const res = await fetch(`/api/billing/v2/orders/${orderId}/cancel`, { method: "POST" });
      if (!res.ok) setError((await res.json()).error ?? "cancel failed");
      else router.refresh();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-3">
      {error ? <p className="text-sm text-red-400">{error}</p> : null}
      <div className="flex flex-wrap gap-2">
        {allowMock ? (
          <Button onClick={() => void checkout({ method: "provider", providerKey: "mock" }, "mock")} disabled={busy !== null}>
            {busy === "mock" ? "…" : t("fin.order.mockPay")}
          </Button>
        ) : (
          <Button onClick={() => void checkout({ method: "provider" }, "provider")} disabled={busy !== null}>
            {busy === "provider" ? "…" : t("fin.order.payProvider")}
          </Button>
        )}
        {canPayWallet ? (
          <Button variant="outline" onClick={() => void checkout({ method: "wallet" }, "wallet")} disabled={busy !== null}>
            {busy === "wallet" ? "…" : t("fin.order.payWallet")}
          </Button>
        ) : null}
        {canPayWallet ? (
          <Button variant="outline" onClick={() => setSplit((s) => !s)}>
            {split ? t("fin.order.hideSplit") : t("fin.order.split")}
          </Button>
        ) : null}
        <Button variant="ghost" onClick={() => void cancelOrder()} disabled={busy !== null}>
          {t("fin.order.cancel")}
        </Button>
      </div>
      {split && canPayWallet ? (
        <div className="rounded-xl border border-line p-3">
          <Label>
            {t("fin.order.splitLabel")} {walletSpendableMinor ?? "0"} {currency}, {t("fin.order.outstanding")} {outstandingMinor}
          </Label>
          <div className="mt-1 flex gap-2">
            <Input value={portion} onChange={(e) => setPortion(e.target.value)} placeholder="e.g. 500" className="max-w-48" />
            <Button
              size="sm"
              disabled={busy !== null || !/^\d+$/.test(portion) || BigInt(portion || "0") <= 0n}
              onClick={() => void checkout({ method: "split", providerKey: allowMock ? "mock" : undefined, walletPortionMinor: portion }, "split")}
            >
              {busy === "split" ? "…" : t("fin.order.reserveAndPay")}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
