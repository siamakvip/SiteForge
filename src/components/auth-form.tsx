"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { makeT } from "@/i18n/client";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthForm({
  mode,
  locale,
  stale = false,
}: {
  mode: "login" | "register";
  locale: string;
  /** ?stale=1 — the tab's session died or switched accounts elsewhere. */
  stale?: boolean;
}) {
  const t = makeT(locale);
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const isRegister = mode === "register";

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (isRegister && name.trim().length < 2) return setError(t("auth.err.name"));
    if (!EMAIL_RE.test(email)) return setError(t("auth.err.email"));
    if (password.length < 8) return setError(t("auth.err.pwlen"));
    if (isRegister && password !== confirm) return setError(t("auth.err.mismatch"));

    setLoading(true);
    try {
      const res = await fetch(`/api/auth/${isRegister ? "register" : "login"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isRegister ? { email, password, name: name.trim() } : { email, password }),
      });
      const data = (await res.json().catch(() => ({}))) as { redirect?: string };
      if (!res.ok) {
        if (res.status === 401) setError(t("auth.err.creds"));
        else if (res.status === 409) setError(t("auth.err.exists"));
        else setError(t("auth.err.generic"));
        setLoading(false);
        return;
      }
      router.push(data.redirect ?? "/dashboard");
      router.refresh();
    } catch {
      setError(t("auth.err.generic"));
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-2xl border border-rule bg-paper p-8 shadow-[0_18px_60px_rgba(36,29,23,.10)]">
      <div className="flex justify-center">
        <Logo />
      </div>
      <h1 className="mt-6 text-center text-2xl font-bold text-ink">
        {isRegister ? t("auth.signupTitle") : t("auth.signinTitle")}
      </h1>
      <p className="mt-2 text-center text-sm text-muted">
        {isRegister ? t("auth.signupSub") : t("auth.signinSub")}
      </p>

      {stale && !isRegister ? (
        <p role="alert" className="mt-4 rounded-lg border border-warn/30 bg-warn/15 px-3 py-2.5 text-sm text-ink">
          {t("auth.notice.stale")}
        </p>
      ) : null}

      <form onSubmit={onSubmit} className="mt-7 space-y-4" noValidate>
        {isRegister ? (
          <div>
            <Label htmlFor="name" className="text-ink">{t("auth.name")}</Label>
            <Input id="name" name="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ada Lovelace" className="border-rule bg-soft text-ink placeholder:text-muted" />
          </div>
        ) : null}
        <div>
          <Label htmlFor="email" className="text-ink">{t("auth.email")}</Label>
          <Input id="email" name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="border-rule bg-soft text-ink placeholder:text-muted" />
        </div>
        <div>
          <Label htmlFor="password" className="text-ink">{t("auth.password")}</Label>
          <Input id="password" name="password" type="password" autoComplete={isRegister ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="border-rule bg-soft text-ink placeholder:text-muted" />
        </div>
        {isRegister ? (
          <div>
            <Label htmlFor="confirm" className="text-ink">{t("auth.password")}</Label>
            <Input id="confirm" name="confirm" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="••••••••" className="border-rule bg-soft text-ink placeholder:text-muted" />
          </div>
        ) : null}

        {error ? (
          <p role="alert" className="rounded-lg border border-err/30 bg-err/15 px-3 py-2.5 text-sm text-ink">
            {error}
          </p>
        ) : null}

        <Button type="submit" size="lg" className="w-full" disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {isRegister ? t("auth.submitSignup") : t("auth.submitSignin")}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        {isRegister ? t("auth.haveAccount") : t("auth.noAccount")}{" "}
        <Link href={isRegister ? "/login" : "/register"} className="font-medium text-link hover:underline">
          {isRegister ? t("auth.submitSignin") : t("auth.submitSignup")}
        </Link>
      </p>
    </div>
  );
}
