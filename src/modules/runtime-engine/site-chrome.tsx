"use client";

import { useState } from "react";
import { Menu, X } from "lucide-react";
import type { SiteSpec } from "@/modules/ai-gateway/spec";
import { hexAlpha } from "./helpers";

export function SiteNav({ spec, activeSlug }: { spec: SiteSpec; activeSlug: string }) {
  const [open, setOpen] = useState(false);
  const colors = spec.brand.colors;

  return (
    <header className="sticky top-0 z-40 backdrop-blur-md"
      style={{ background: hexAlpha(colors.bg, 0.8), borderBottom: `1px solid ${hexAlpha(colors.muted, 0.15)}` }}>
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <a href={`/${spec.pages[0]?.slug ?? ""}`} className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg text-sm font-bold text-white"
            style={{ background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})` }}>
            {spec.brand.logoText}
          </span>
          <span className="text-base font-bold tracking-tight" style={{ color: colors.text }}>
            {spec.brand.name}
          </span>
        </a>
        <div className="hidden items-center gap-1 md:flex">
          {spec.nav.map((n) => {
            const active = n.pageSlug === activeSlug;
            return (
              <a key={n.pageSlug} href={n.pageSlug.startsWith("/") ? n.pageSlug : `/${n.pageSlug}`}
                className="rounded-lg px-3 py-2 text-sm transition-colors"
                style={{
                  color: active ? colors.text : colors.muted,
                  background: active ? hexAlpha(colors.primary, 0.12) : "transparent",
                  fontWeight: active ? 600 : 400,
                }}>
                {n.label}
              </a>
            );
          })}
        </div>
        <button
          type="button"
          aria-label={spec.locale === "fa" ? "منو" : "Menu"}
          onClick={() => setOpen((v) => !v)}
          className="grid h-9 w-9 place-items-center rounded-lg md:hidden"
          style={{ border: `1px solid ${hexAlpha(colors.muted, 0.25)}`, color: colors.text }}
        >
          {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </nav>
      {open ? (
        <div className="px-4 pb-3 md:hidden">
          {spec.nav.map((n) => (
            <a key={n.pageSlug} href={n.pageSlug.startsWith("/") ? n.pageSlug : `/${n.pageSlug}`} onClick={() => setOpen(false)}
              className="block rounded-lg px-3 py-2.5 text-sm"
              style={{ color: n.pageSlug === activeSlug ? colors.text : colors.muted }}>
              {n.label}
            </a>
          ))}
        </div>
      ) : null}
    </header>
  );
}

export function SiteFooter({ spec }: { spec: SiteSpec }) {
  const colors = spec.brand.colors;
  return (
    <footer style={{ borderTop: `1px solid ${hexAlpha(colors.muted, 0.15)}` }}>
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg text-sm font-bold text-white"
              style={{ background: `linear-gradient(135deg, ${colors.primary}, ${colors.secondary})` }}>
              {spec.brand.logoText}
            </span>
            <span className="text-base font-bold" style={{ color: colors.text }}>{spec.brand.name}</span>
          </div>
          <p className="mt-4 max-w-xs text-sm leading-relaxed" style={{ color: colors.muted }}>
            {spec.brand.tagline}
          </p>
        </div>
        {spec.footer.columns.map((col, i) => (
          <div key={i}>
            <p className="text-sm font-semibold" style={{ color: colors.text }}>{col.title}</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {col.links.map((l, j) => (
                <li key={j}>
                  <a href={l.href} style={{ color: colors.muted }} className="transition-colors hover:opacity-80">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="px-4 py-5 text-center text-xs" style={{ borderTop: `1px solid ${hexAlpha(colors.muted, 0.12)}`, color: colors.muted }}>
        {spec.footer.copyright}
      </div>
    </footer>
  );
}
