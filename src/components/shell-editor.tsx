"use client";

// Shared Shell editor (roadmap V1) — zero-token management of the site-wide
// header/nav/footer, mirroring the widget instances engine (V4): every save
// is a pure blueprint data edit (PATCH /api/sites/[id]/shell) recorded as a
// MANUAL ledger version; the serve-time shell injection makes it live
// immediately on the preview and the published site.

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Plus, Trash2, X } from "lucide-react";
import { makeT } from "@/i18n/client";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MediaPicker } from "@/components/widgets-manager";

export type ShellNavLinkUI = { label: string; pagePath: string };
export type ShellFooterLinkUI = { label: string; href: string };
export type ShellFooterColumnUI = { title: string; links: ShellFooterLinkUI[] };
export type ShellUI = {
  brandText: string;
  logoUrl?: string;
  ctaLabel?: string;
  ctaPagePath?: string;
  nav: ShellNavLinkUI[];
  footer: { columns: ShellFooterColumnUI[]; copyright: string };
};

export type ShellEditorProps = {
  siteId: string;
  locale: string;
  pages: { path: string; title: string }[];
  shell: ShellUI;
  engine: "static" | "react";
  locked?: boolean;
};

export function ShellEditor({ siteId, locale, pages, shell, engine, locked = false }: ShellEditorProps) {
  const t = makeT(locale);
  const router = useRouter();
  const { toast } = useToast();

  const [brandText, setBrandText] = useState(shell.brandText);
  const [logoUrl, setLogoUrl] = useState(shell.logoUrl ?? "");
  const [ctaLabel, setCtaLabel] = useState(shell.ctaLabel ?? "");
  const [ctaPagePath, setCtaPagePath] = useState(shell.ctaPagePath ?? pages[0]?.path ?? "");
  const [nav, setNav] = useState<ShellNavLinkUI[]>(shell.nav);
  const [columns, setColumns] = useState<ShellFooterColumnUI[]>(shell.footer.columns);
  const [copyright, setCopyright] = useState(shell.footer.copyright);
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  function moveNav(i: number, dir: -1 | 1) {
    setNav((prev) => {
      const j = i + dir;
      if (j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  async function save() {
    if (locked) {
      toast({ title: t("common.error"), description: t("cm.lock.banner"), variant: "error" });
      return;
    }
    if (!brandText.trim()) {
      toast({ title: t("common.error"), description: t("sh.errBrand"), variant: "error" });
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/sites/${siteId}/shell`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandText,
          ...(logoUrl ? { logoUrl } : {}),
          ...(ctaLabel.trim() && ctaPagePath ? { ctaLabel, ctaPagePath } : {}),
          nav,
          footer: { columns, copyright },
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; code?: string; versionNo?: number };
      if (res.ok) {
        toast({
          title: t("common.success"),
          description: t("sh.saved").replace("{n}", String(data.versionNo ?? "")),
          variant: "success",
        });
        router.refresh();
      } else if (data.code === "PENDING_PLAN_LOCK") {
        toast({ title: t("common.error"), description: t("cm.lock.banner"), variant: "error" });
      } else {
        toast({ title: t("common.error"), description: data.error ?? t("auth.err.generic"), variant: "error" });
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {engine === "react" ? (
        <p className="rounded-xl border border-amber-400/25 bg-amber-500/[0.08] px-4 py-3 text-sm text-amber-200">
          {t("sh.reactNote")}
        </p>
      ) : null}
      {locked ? (
        <p className="rounded-xl border border-amber-400/25 bg-amber-500/[0.08] px-4 py-3 text-sm text-amber-200">
          {t("cm.lock.banner")}
        </p>
      ) : null}
      <p className="text-xs text-slate-500">{t("sh.zeroToken")}</p>

      {/* Header */}
      <section className="space-y-4 rounded-2xl border border-line bg-white/[0.02] p-5">
        <h2 className="text-sm font-semibold text-slate-100">{t("sh.header")}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="sh-brand">{t("sh.brand")}</Label>
            <Input id="sh-brand" value={brandText} onChange={(e) => setBrandText(e.target.value)} className="h-9 bg-white/[0.03]" maxLength={60} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sh-logo">{t("sh.logo")}</Label>
            <div className="flex gap-2">
              <Input id="sh-logo" value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} placeholder="/api/media/…" className="h-9 bg-white/[0.03]" />
              <Button type="button" variant="ghost" size="sm" onClick={() => setPickerOpen(true)} className="shrink-0">
                <ImagePlus className="h-4 w-4" />
                {t("wg.mediaPicker")}
              </Button>
              {logoUrl ? (
                <Button type="button" variant="ghost" size="sm" onClick={() => setLogoUrl("")} className="shrink-0">
                  <X className="h-4 w-4" />
                </Button>
              ) : null}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sh-cta">{t("sh.ctaLabel")}</Label>
            <Input id="sh-cta" value={ctaLabel} onChange={(e) => setCtaLabel(e.target.value)} className="h-9 bg-white/[0.03]" maxLength={40} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sh-cta-page">{t("sh.ctaPage")}</Label>
            <select
              id="sh-cta-page"
              value={ctaPagePath}
              onChange={(e) => setCtaPagePath(e.target.value)}
              className="h-9 w-full rounded-lg border border-line bg-white/[0.03] px-2 text-sm text-slate-200"
            >
              {pages.map((p) => (
                <option key={p.path} value={p.path}>
                  {p.title || p.path}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Nav */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>{t("sh.nav")}</Label>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={nav.length >= 12 || !pages.length}
              onClick={() => setNav((prev) => [...prev, { label: "", pagePath: pages[0]?.path ?? "" }])}
            >
              <Plus className="h-4 w-4" />
              {t("wg.addItem")}
            </Button>
          </div>
          {nav.length === 0 ? <p className="text-xs text-slate-500">{t("sh.navEmpty")}</p> : null}
          {nav.map((n, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <Input
                value={n.label}
                onChange={(e) => setNav((prev) => prev.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
                placeholder={t("sh.navLabel")}
                className="h-9 w-40 bg-white/[0.03]"
                maxLength={60}
              />
              <select
                value={n.pagePath}
                onChange={(e) => setNav((prev) => prev.map((x, j) => (j === i ? { ...x, pagePath: e.target.value } : x)))}
                className="h-9 rounded-lg border border-line bg-white/[0.03] px-2 text-sm text-slate-200"
              >
                {pages.map((p) => (
                  <option key={p.path} value={p.path}>
                    {p.title || p.path}
                  </option>
                ))}
              </select>
              <Button type="button" variant="ghost" size="sm" onClick={() => moveNav(i, -1)} title={t("wg.moveUp")} disabled={i === 0}>
                <ArrowUp className="h-4 w-4" />
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => moveNav(i, 1)} title={t("wg.moveDown")} disabled={i === nav.length - 1}>
                <ArrowDown className="h-4 w-4" />
              </Button>
              <Button type="button" variant="danger" size="sm" onClick={() => setNav((prev) => prev.filter((_, j) => j !== i))} title={t("wg.removeItem")}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <section className="space-y-4 rounded-2xl border border-line bg-white/[0.02] p-5">
        <h2 className="text-sm font-semibold text-slate-100">{t("sh.footer")}</h2>
        {columns.map((c, ci) => (
          <div key={ci} className="space-y-2 rounded-xl border border-line/70 p-3">
            <div className="flex items-center gap-2">
              <Input
                value={c.title}
                onChange={(e) => setColumns((prev) => prev.map((x, j) => (j === ci ? { ...x, title: e.target.value } : x)))}
                placeholder={t("sh.colTitle")}
                className="h-9 bg-white/[0.03]"
                maxLength={60}
              />
              <Button type="button" variant="danger" size="sm" onClick={() => setColumns((prev) => prev.filter((_, j) => j !== ci))} title={t("wg.removeItem")}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            {c.links.map((l, li) => (
              <div key={li} className="flex flex-wrap items-center gap-2">
                <Input
                  value={l.label}
                  onChange={(e) =>
                    setColumns((prev) =>
                      prev.map((x, j) => (j === ci ? { ...x, links: x.links.map((y, k) => (k === li ? { ...y, label: e.target.value } : y)) } : x))
                    )
                  }
                  placeholder={t("sh.linkLabel")}
                  className="h-9 w-40 bg-white/[0.03]"
                  maxLength={60}
                />
                <Input
                  value={l.href}
                  onChange={(e) =>
                    setColumns((prev) =>
                      prev.map((x, j) => (j === ci ? { ...x, links: x.links.map((y, k) => (k === li ? { ...y, href: e.target.value } : y)) } : x))
                    )
                  }
                  placeholder="about | https://…"
                  className="h-9 w-56 bg-white/[0.03]"
                  maxLength={200}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setColumns((prev) => prev.map((x, j) => (j === ci ? { ...x, links: x.links.filter((_, k) => k !== li) } : x)))}
                  title={t("wg.removeItem")}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={c.links.length >= 6}
              onClick={() => setColumns((prev) => prev.map((x, j) => (j === ci ? { ...x, links: [...x.links, { label: "", href: "" }] } : x)))}
            >
              <Plus className="h-4 w-4" />
              {t("wg.addItem")}
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={columns.length >= 4}
          onClick={() => setColumns((prev) => [...prev, { title: "", links: [] }])}
        >
          <Plus className="h-4 w-4" />
          {t("sh.addColumn")}
        </Button>
        <div className="space-y-1.5">
          <Label htmlFor="sh-copyright">{t("sh.copyright")}</Label>
          <Input id="sh-copyright" value={copyright} onChange={(e) => setCopyright(e.target.value)} className="h-9 bg-white/[0.03]" maxLength={120} />
        </div>
      </section>

      <div className="flex items-center gap-3">
        <Button type="button" onClick={save} disabled={saving || locked}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {t("sh.save")}
        </Button>
        <span className="text-xs text-slate-500">{t("sh.liveNote")}</span>
      </div>

      {pickerOpen ? (
        <MediaPicker
          siteId={siteId}
          locale={locale}
          onClose={() => setPickerOpen(false)}
          onPick={(ref) => setLogoUrl(ref)}
        />
      ) : null}
    </div>
  );
}
