"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export function SignOutButton({ label }: { label?: string }) {
  const router = useRouter();

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    // Tell sibling tabs immediately: any tab still showing pages rendered for
    // this account must hard-navigate away (SessionGuard also covers the case
    // where this broadcast is missed, via focus/visibility revalidation).
    try {
      new BroadcastChannel("sf-session").postMessage({ type: "logout" });
    } catch {
      // BroadcastChannel unavailable — SessionGuard polling covers it.
    }
    router.push("/");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={signOut}
      title={label ?? "Sign out"}
      className="inline-flex h-9 items-center gap-2 rounded-full border border-line px-3.5 text-[12.5px] font-bold text-slate-400 transition-colors hover:text-white"
    >
      <LogOut className="h-4 w-4 rtl:-scale-x-100" />
      {label ? <span>{label}</span> : null}
    </button>
  );
}
