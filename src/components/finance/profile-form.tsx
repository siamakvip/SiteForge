"use client";

// Customer billing profile form — billing identity is STRUCTURALLY separate
// from the auth account (spec §2). Invoices freeze snapshots, so edits never
// rewrite past documents.

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { makeT } from "@/i18n/client";

type Profile = {
  type?: string;
  fullName?: string | null;
  companyTaxId?: string | null;
  billingEmail?: string | null;
  phone?: string | null;
  country?: string | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  preferredCurrency?: string | null;
};

export function ProfileForm({ initial, defaultEmail, locale }: { initial: Profile | null; defaultEmail: string; locale: string }) {
  const t = makeT(locale);
  const [form, setForm] = useState<Profile>({
    type: initial?.type ?? "INDIVIDUAL",
    fullName: initial?.fullName ?? "",
    companyTaxId: initial?.companyTaxId ?? "",
    billingEmail: initial?.billingEmail ?? defaultEmail,
    phone: initial?.phone ?? "",
    country: initial?.country ?? "",
    addressLine1: initial?.addressLine1 ?? "",
    addressLine2: initial?.addressLine2 ?? "",
    city: initial?.city ?? "",
    state: initial?.state ?? "",
    postalCode: initial?.postalCode ?? "",
    preferredCurrency: initial?.preferredCurrency ?? "USD",
  });
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof Profile>(key: K, value: Profile[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function save() {
    setBusy(true);
    setError(null);
    setNote(null);
    try {
      const res = await fetch("/api/billing/v2/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) setError(json.error ?? "save failed");
      else setNote(t("fin.profile.saved"));
    } finally {
      setBusy(false);
    }
  }

  const field = (label: string, key: keyof Profile, opts?: { placeholder?: string; type?: string }) => (
    <div>
      <Label>{label}</Label>
      <Input value={(form[key] as string) ?? ""} onChange={(e) => set(key, e.target.value)} placeholder={opts?.placeholder} type={opts?.type ?? "text"} />
    </div>
  );

  return (
    <div className="space-y-4">
      {error ? <p className="text-sm text-red-400">{error}</p> : null}
      {note ? <p className="text-sm text-emerald-400">{note}</p> : null}
      <div className="grid gap-3 md:grid-cols-2">
        <div>
          <Label>{t("fin.profile.type")}</Label>
          <select
            className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm"
            value={form.type ?? "INDIVIDUAL"}
            onChange={(e) => set("type", e.target.value)}
          >
            <option value="INDIVIDUAL">{t("fin.profile.individual")}</option>
            <option value="BUSINESS">{t("fin.profile.business")}</option>
          </select>
        </div>
        {field(t("fin.profile.fullName"), "fullName")}
        {field(t("fin.profile.billingEmail"), "billingEmail", { type: "email" })}
        {field(t("fin.profile.phone"), "phone")}
        {field(t("fin.profile.country"), "country")}
        {form.type === "BUSINESS" ? field(t("fin.profile.taxId"), "companyTaxId") : null}
        {field(t("fin.profile.address1"), "addressLine1")}
        {field(t("fin.profile.address2"), "addressLine2")}
        {field(t("fin.profile.city"), "city")}
        {field(t("fin.profile.state"), "state")}
        {field(t("fin.profile.postal"), "postalCode")}
        {field(t("fin.profile.currency"), "preferredCurrency")}
      </div>
      <Button onClick={() => void save()} disabled={busy}>
        {busy ? t("fin.profile.saving") : t("fin.profile.save")}
      </Button>
    </div>
  );
}
