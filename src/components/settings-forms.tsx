"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { makeT, type TranslationKey } from "@/i18n/client";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export function SettingsForms({
  locale,
  user,
}: {
  locale: string;
  user: { name: string; email: string };
}) {
  const t = makeT(locale);
  const router = useRouter();
  const { toast } = useToast();

  // ----- profile -----
  const [name, setName] = useState(user.name);
  const [savingProfile, setSavingProfile] = useState(false);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return;
    setSavingProfile(true);
    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });
      if (res.ok) {
        toast({ title: t("common.success"), description: t("set.profileSaved"), variant: "success" });
        router.refresh();
      } else {
        toast({ title: t("common.error"), description: t("auth.err.generic"), variant: "error" });
      }
    } finally {
      setSavingProfile(false);
    }
  }

  // ----- password -----
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  async function savePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPw.length < 8) {
      toast({ title: t("common.error"), description: t("set.pwLen"), variant: "error" });
      return;
    }
    setSavingPw(true);
    try {
      const res = await fetch("/api/user/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: currentPw, newPassword: newPw }),
      });
      if (res.ok) {
        toast({ title: t("common.success"), description: t("set.pwSaved"), variant: "success" });
        setCurrentPw("");
        setNewPw("");
      } else if (res.status === 400) {
        toast({ title: t("common.error"), description: t("set.pwWrong"), variant: "error" });
      } else {
        toast({ title: t("common.error"), description: t("auth.err.generic"), variant: "error" });
      }
    } finally {
      setSavingPw(false);
    }
  }

  // ----- language -----
  function setLang(next: "en" | "fa") {
    document.cookie = `sf_locale=${next}; path=/; max-age=31536000; samesite=lax`;
    void fetch("/api/user/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locale: next }),
    });
    toast({ title: t("common.success"), description: t("common.saved"), variant: "success" });
    router.refresh();
  }

  const pwLabels: Record<string, TranslationKey> = {
    card: "set.passwordCard",
    current: "set.currentPw",
    next: "set.newPw",
    submit: "set.changePw",
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Profile */}
      <form onSubmit={saveProfile} className="rounded-2xl border border-line bg-surface/60 p-6">
        <h2 className="text-base font-semibold text-white">{t("set.profile")}</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="name">{t("set.nameLabel")}</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="email">{t("set.emailLabel")}</Label>
            <Input id="email" value={user.email} disabled />
          </div>
        </div>
        <div className="mt-5">
          <Button type="submit" disabled={savingProfile}>
            {savingProfile ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {savingProfile ? t("common.saving") : t("set.saveProfile")}
          </Button>
        </div>
      </form>

      {/* Password */}
      <form onSubmit={savePassword} className="rounded-2xl border border-line bg-surface/60 p-6">
        <h2 className="text-base font-semibold text-white">{t(pwLabels.card)}</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="currentPw">{t(pwLabels.current)}</Label>
            <Input id="currentPw" type="password" autoComplete="current-password" value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="newPw">{t(pwLabels.next)}</Label>
            <Input id="newPw" type="password" autoComplete="new-password" value={newPw} onChange={(e) => setNewPw(e.target.value)} />
          </div>
        </div>
        <div className="mt-5">
          <Button type="submit" variant="outline" disabled={savingPw}>
            {savingPw ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {savingPw ? t("common.saving") : t(pwLabels.submit)}
          </Button>
        </div>
      </form>

      {/* Language */}
      <div className="rounded-2xl border border-line bg-surface/60 p-6">
        <h2 className="text-base font-semibold text-white">{t("set.language")}</h2>
        <p className="mt-1.5 text-sm text-slate-400">{t("set.languageDesc")}</p>
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => setLang("en")}
            aria-pressed={locale === "en"}
            className={cn(
              "rounded-xl border px-5 py-2.5 text-sm font-medium transition-colors",
              locale === "en"
                ? "border-accent/50 bg-accent/15 text-indigo-200"
                : "border-line bg-white/[0.03] text-slate-400 hover:text-white"
            )}
          >
            {t("set.langEn")}
          </button>
          <button
            type="button"
            onClick={() => setLang("fa")}
            aria-pressed={locale === "fa"}
            className={cn(
              "rounded-xl border px-5 py-2.5 text-sm font-medium transition-colors",
              locale === "fa"
                ? "border-accent/50 bg-accent/15 text-indigo-200"
                : "border-line bg-white/[0.03] text-slate-400 hover:text-white"
            )}
          >
            {t("set.langFa")}
          </button>
        </div>
      </div>
    </div>
  );
}
