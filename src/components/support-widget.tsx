"use client";

// Floating support chat widget (dashboard-wide). A FAB pinned to the inline
// end corner opens a panel hosting the SAME SupportChat the support page
// uses — one shared conversation, so the user's support history is a single
// thread no matter where they chat from.
//
// Mount conditions are decided server-side (dashboard layout): the widget is
// rendered ONLY when the admin enabled the support agent, and it hides
// itself on /dashboard/support where the full-size chat already lives.

import { useEffect, useRef, useState } from "react";
import { MessageCircleQuestion, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { makeT } from "@/i18n/client";
import { SupportChat } from "@/components/support-chat";
import { cn } from "@/lib/utils";

export function SupportWidget({ locale }: { locale: string }) {
  const t = makeT(locale);
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  // The support page hosts the full-size chat — no widget there.
  const onSupportPage = pathname?.includes("/dashboard/support") ?? false;

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    function onClick(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  if (onSupportPage) return null;

  return (
    <>
      {/* panel — height-capped so it never overflows the viewport top */}
      {open ? (
        <div
          ref={panelRef}
          className="fixed bottom-24 end-5 z-[70] flex max-h-[calc(100vh-8.5rem)] w-[min(24rem,calc(100vw-2.5rem))] flex-col overflow-y-auto"
          role="dialog"
          aria-label={t("sc.title")}
        >
          <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
              <p className="text-sm font-semibold text-white">{t("sc.title")}</p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-3">
              {open ? <SupportChat locale={locale} variant="panel" /> : null}
            </div>
          </div>
        </div>
      ) : null}

      {/* FAB */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={t("sc.title")}
        className={cn(
          "fixed bottom-5 end-5 z-[70] flex h-13 w-13 items-center justify-center rounded-full border shadow-xl transition-all",
          open
            ? "border-line bg-surface text-slate-300"
            : "border-accent/40 bg-accent text-white hover:brightness-110"
        )}
        style={{ height: "3.25rem", width: "3.25rem" }}
      >
        {open ? <X className="h-5 w-5" /> : <MessageCircleQuestion className="h-5 w-5" />}
      </button>
    </>
  );
}
