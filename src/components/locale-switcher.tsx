"use client";

import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

/**
 * Locale switcher — two skins:
 *  - "dark" (default): app-shell pill (dashboard / admin headers)
 *  - "pub": the approved .lang-sw pill for the light public area
 * Both switch the sf_locale cookie and refresh the server components.
 */
export function LocaleSwitcher({ locale, tone = "dark" }: { locale: string; tone?: "dark" | "pub" }) {
  const router = useRouter();

  function set(next: "en" | "fa") {
    if (next === locale) return;
    document.cookie = `sf_locale=${next}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  }

  if (tone === "pub") {
    return (
      <div className="lang-sw" role="group" aria-label="Language / زبان">
        <button type="button" data-lang="en" onClick={() => set("en")} aria-pressed={locale === "en"} className={cn(locale === "en" && "on")}>
          EN
        </button>
        <button type="button" data-lang="fa" onClick={() => set("fa")} aria-pressed={locale === "fa"} className={cn(locale === "fa" && "on")}>
          فا
        </button>
      </div>
    );
  }

  const base =
    "rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50";

  return (
    <div
      role="group"
      aria-label="Language / زبان"
      className="flex items-center gap-0.5 rounded-full border border-line bg-white/[0.04] p-0.5"
    >
      <button
        type="button"
        onClick={() => set("en")}
        aria-pressed={locale === "en"}
        className={cn(base, locale === "en" ? "bg-accent text-charcoal" : "text-slate-400 hover:text-white")}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => set("fa")}
        aria-pressed={locale === "fa"}
        className={cn(base, locale === "fa" ? "bg-accent text-charcoal" : "text-slate-400 hover:text-white")}
      >
        فا
      </button>
    </div>
  );
}
