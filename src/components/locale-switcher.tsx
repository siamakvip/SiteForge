"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import { localeUrl, matchLocalePath } from "@/i18n/url";

/**
 * Locale switcher — two skins:
 *  - "dark" (default): app-shell pill (dashboard / admin headers)
 *  - "pub": the approved .lang-sw pill for the light public area
 *
 * Two modes (0.19.0 — URL-based locales):
 *  - "cookie" (default): app areas have no locale in the URL — switch the
 *    sf_locale cookie and refresh the server components, like before.
 *  - "url": public pages have their own /{locale}/… address — remember the
 *    choice in the cookie (so /login and /dashboard follow it) and navigate
 *    to the same page under the other locale prefix. A full location.assign
 *    keeps <html lang/dir> and the RSC tree exactly in sync.
 */
export function LocaleSwitcher({
  locale,
  tone = "dark",
  mode = "cookie",
}: {
  locale: string;
  tone?: "dark" | "pub";
  mode?: "cookie" | "url";
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function set(next: "en" | "fa") {
    if (next === locale) return;
    document.cookie = `sf_locale=${next}; path=/; max-age=31536000; samesite=lax`;
    if (mode === "url") {
      // The path may arrive already rewritten (/showcase/…) or prefixed
      // (/fa/showcase/…) — both normalize to the same locale-relative rest.
      const m = matchLocalePath(pathname ?? "/");
      const rest = m ? m.rest : (pathname ?? "/").replace(/^\//, "").replace(/\/+$/, "");
      const qs = searchParams?.toString();
      window.location.assign(`${localeUrl(next, rest)}${qs ? `?${qs}` : ""}`);
      return;
    }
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
