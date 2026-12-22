"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { makeT } from "@/i18n/client";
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

  // ----- email change -----
  const [emailOpen, setEmailOpen] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [emailPw, setEmailPw] = useState("");
  const [savingEmail, setSavingEmail] = useState(false);

  async function saveEmail(e: React.FormEvent) {
    e.preventDefault();
    const email = newEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast({ title: t("common.error"), description: t("set.emailInvalid"), variant: "error" });
      return;
    }
    if (emailPw.length === 0) return;
    setSavingEmail(true);
    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, currentPassword: emailPw }),
      });
      if (res.ok) {
        toast({ title: t("common.success"), description: t("set.emailSaved"), variant: "success" });
        setEmailOpen(false);
        setNewEmail("");
        setEmailPw("");
        router.refresh();
      } else {
        const data = (await res.json().catch(() => null)) as { code?: string } | null;
        const desc =
          data?.code === "WRONG_PASSWORD"
            ? t("set.pwWrong")
            : data?.code === "EMAIL_TAKEN"
              ? t("set.emailTaken")
              : data?.code === "EMAIL_INVALID"
                ? t("set.emailInvalid")
                : t("auth.err.generic");
        toast({ title: t("common.error"), description: desc, variant: "error" });
      }
    } finally {
      setSavingEmail(false);
    }
  }

  // ----- password -----
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  async function savePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPw.length < 8) {
      toast({ title: t("common.error"), description: t("set.pwLen"), variant: "error" });
      return;
    }
    if (newPw !== confirmPw) {
      toast({ title: t("common.error"), description: t("set.pwMismatch"), variant: "error" });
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
        setConfirmPw("");
      } else {
        const data = (await res.json().catch(() => null)) as { code?: string } | null;
        const desc =
          data?.code === "WRONG_PASSWORD"
            ? t("set.pwWrong")
            : data?.code === undefined && res.status === 400
              ? t("set.pwLen")
              : t("auth.err.generic");
        toast({ title: t("common.error"), description: desc, variant: "error" });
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

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Profile (name) + email change — sibling forms inside one card */}
      <div className="rounded-2xl border border-line bg-surface/60 p-6">
        <h2 className="text-base font-semibold text-white">{t("set.profile")}</h2>
        <form onSubmit={saveProfile}>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="name">{t("set.nameLabel")}</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="email">{t("set.emailLabel")}</Label>
              <div className="flex gap-2">
                <Input id="email" value={user.email} disabled className="flex-1" />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEmailOpen((v) => !v)}
                  aria-expanded={emailOpen}
                >
                  {t("set.changeEmail")}
                </Button>
              </div>
            </div>
          </div>
          <div className="mt-5">
            <Button type="submit" disabled={savingProfile}>
              {savingProfile ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {savingProfile ? t("common.saving") : t("set.saveProfile")}
            </Button>
          </div>
        </form>

        {/* Email change form */}
        {emailOpen ? (
          <form onSubmit={saveEmail} className="mt-5 rounded-xl border border-line bg-white/[0.02] p-4">
            <p className="text-sm text-slate-400">{t("set.emailPwDesc")}</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="newEmail">{t("set.newEmail")}</Label>
                <Input
                  id="newEmail"
                  type="email"
                  autoComplete="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="emailPw">{t("set.currentPw")}</Label>
                <Input
                  id="emailPw"
                  type="password"
                  autoComplete="current-password"
                  value={emailPw}
                  onChange={(e) => setEmailPw(e.target.value)}
                />
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <Button type="submit" disabled={savingEmail || newEmail.trim().length === 0 || emailPw.length === 0}>
                {savingEmail ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {savingEmail ? t("common.saving") : t("set.emailSave")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setEmailOpen(false);
                  setNewEmail("");
                  setEmailPw("");
                }}
              >
                {t("common.cancel")}
              </Button>
            </div>
          </form>
        ) : null}
      </div>

      {/* Password */}
      <form onSubmit={savePassword} className="rounded-2xl border border-line bg-surface/60 p-6">
        <h2 className="text-base font-semibold text-white">{t("set.passwordCard")}</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="currentPw">{t("set.currentPw")}</Label>
            <Input id="currentPw" type="password" autoComplete="current-password" value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="newPw">{t("set.newPw")}</Label>
            <Input id="newPw" type="password" autoComplete="new-password" value={newPw} onChange={(e) => setNewPw(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="confirmPw">{t("set.confirmPw")}</Label>
            <Input id="confirmPw" type="password" autoComplete="new-password" value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} />
          </div>
        </div>
        <div className="mt-5">
          <Button type="submit" variant="outline" disabled={savingPw}>
            {savingPw ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {savingPw ? t("common.saving") : t("set.changePw")}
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
