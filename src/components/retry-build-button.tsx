"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function RetryBuildButton({ siteId, label }: { siteId: string; label: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function retry() {
    setBusy(true);
    try {
      const res = await fetch(`/api/sites/${siteId}/build`, { method: "POST" });
      if (res.ok) router.push(`/dashboard/sites/${siteId}/building`);
      else setBusy(false);
    } catch {
      setBusy(false);
    }
  }

  return (
    <Button onClick={retry} disabled={busy} className="btn-grad">
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
      {label}
    </Button>
  );
}
