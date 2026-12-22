"use client";

import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

export function LocaleSwitcher({ locale }: { locale: string }) {
  const router = useRouter();

  function set(next: "en" | "fa") {
    if (next === locale) return;
    document.cookie = `sf_locale=${next}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  }

  const base =
    "rounded-md px-2 py-1 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50";

  return (
    <div
      role="group"
      aria-label="Language / زبان"
      className="flex items-center gap-0.5 rounded-lg border border-line bg-white/[0.03] p-0.5"
    >
      <button
        type="button"
        onClick={() => set("en")}
        aria-pressed={locale === "en"}
        className={cn(base, locale === "en" ? "bg-white/10 text-white" : "text-slate-400 hover:text-white")}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => set("fa")}
        aria-pressed={locale === "fa"}
        className={cn(base, locale === "fa" ? "bg-white/10 text-white" : "text-slate-400 hover:text-white")}
      >
        فا
      </button>
    </div>
  );
}
