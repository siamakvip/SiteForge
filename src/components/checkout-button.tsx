"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { makeT } from "@/i18n/client";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";

export function CheckoutButton({ planSlug, locale }: { planSlug: string; locale: string }) {
  const t = makeT(locale);
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  async function pay() {
    setLoading(true);
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planSlug }),
      });
      if (res.ok) {
        toast({ title: t("common.success"), description: t("bill.successMsg"), variant: "success" });
        router.push("/dashboard/billing");
        router.refresh();
      } else {
        toast({ title: t("common.error"), description: t("auth.err.generic"), variant: "error" });
        setLoading(false);
      }
    } catch {
      toast({ title: t("common.error"), description: t("auth.err.generic"), variant: "error" });
      setLoading(false);
    }
  }

  return (
    <Button onClick={pay} disabled={loading} size="lg" className="w-full">
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
      {loading ? t("bill.paying") : t("bill.payMock")}
    </Button>
  );
}
