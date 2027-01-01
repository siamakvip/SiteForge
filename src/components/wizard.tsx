"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { localeUrl } from "@/i18n/url";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  Globe,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { makeT } from "@/i18n/client";
import type { TranslationKey } from "@/i18n/en";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

// ---------- types ----------

export type ShowcaseCard = { slug: string; title: string; tags: string; coverGradient: string };

// Phase 5: industry template summary (kind="template" Showcase rows).
export type TemplateCard = {
  slug: string;
  title: string;
  description: string;
  coverGradient: string;
  locale: string;
  bizType?: string | null;
  pages: string[];
};

const STEPS = ["domain", "business", "style", "files", "review"] as const;

const BIZ_TYPES = ["restaurant", "cafe", "portfolio", "agency", "saas", "store", "clinic", "education", "gym", "real-estate", "blog", "other"];

const PAGE_OPTIONS = ["home", "about", "services", "gallery", "blog", "contact", "pricing", "testimonials"];

const VIBES = [
  { key: "warm", color: "#C2410C" },
  { key: "cool", color: "#0D9488" },
  { key: "mono", color: "#334155" },
  { key: "vivid", color: "#DC2626" },
  { key: "earth", color: "#4D7C0F" },
];

// Must mirror the API allowlist (builder/uploads.ts ALLOWED_MIME):
// images + pdf + txt/md. .doc/.docx were removed — the backend cannot
// extract their text, so advertising them only produced failures.
const ACCEPTED = ".pdf,.png,.jpg,.jpeg,.webp,.gif,.txt,.md";

/** Upload API error code → i18n key (raw codes must never reach the user). */
function uploadErrorKey(code: string | undefined): TranslationKey {
  switch (code) {
    case "UPLOAD_TYPE_NOT_ALLOWED": return "wiz.err.uploadType";
    case "UPLOAD_TOO_LARGE": return "wiz.err.uploadSize";
    case "UPLOAD_LIMIT_REACHED": return "wiz.err.uploadLimit";
    default: return "auth.err.generic";
  }
}

export function Wizard({
  locale,
  showcases,
  quota,
  templates = [],
  initialDomainMode = "SUBDOMAIN",
  initialCustomDomain = "",
  initial = undefined,
}: {
  locale: string;
  showcases: ShowcaseCard[];
  quota: { used: number; quota: number; remaining: number };
  templates?: TemplateCard[];
  initialDomainMode?: "SUBDOMAIN" | "CUSTOM";
  initialCustomDomain?: string;
  initial?: Partial<WizardState>;
}) {
  const t = makeT(locale);
  const router = useRouter();

  const [stepIndex, setStepIndex] = useState(0);
  const [state, setState] = useState<WizardState>({
    domainMode: initialDomainMode,
    customDomain: initialCustomDomain,
    siteName: "",
    businessType: "",
    description: "",
    audience: "",
    pages: ["home", "about", "contact"],
    customPages: [],
    contentLocales: ["en"],
    showcaseSlug: null,
    vibe: null,
    theme: "dark",
    brandNotes: "",
    ...initial,
  });
  // Logo upload (single image, kind="logo") — kept separate from the generic
  // reference uploads so the planner + header both know the brand mark.
  const [logo, setLogo] = useState<{ id: string; filename: string; size: number; previewUrl: string } | null>(null);
  const [uploads, setUploads] = useState<{ id: string; filename: string; size: number }[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [customPageInput, setCustomPageInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const step = STEPS[stepIndex];
  const progress = Math.round(((stepIndex + 1) / STEPS.length) * 100);

  const update = useCallback((patch: Partial<WizardState>) => setState((s) => ({ ...s, ...patch })), []);

  const pages = useMemo(() => [...state.pages, ...state.customPages], [state.pages, state.customPages]);

  const intakePayload = useMemo(
    () => ({
      siteName: state.siteName.trim(),
      businessType: state.businessType || "other",
      description: state.description.trim(),
      audience: state.audience.trim(),
      pages,
      contentLocales: state.contentLocales,
      domainMode: state.domainMode,
      customDomain: state.domainMode === "CUSTOM" ? state.customDomain.trim() : undefined,
      theme: state.theme,
      vibe: state.vibe ?? undefined,
      showcaseSlug: state.showcaseSlug ?? undefined,
      fileNames: uploads.map((u) => ({ filename: u.filename, mime: "" })),
      brandNotes: state.brandNotes.trim() || undefined,
    }),
    [state, pages, uploads, logo]
  );

  // ---------- step validation ----------
  function validate(): string | null {
    if (step === "domain") {
      if (state.domainMode === "CUSTOM" && state.customDomain.trim().length < 4) return t("wiz.err.domain");
      return null;
    }
    if (step === "business") {
      if (state.siteName.trim().length < 2) return t("wiz.err.name");
      if (!state.businessType) return t("wiz.err.type");
      if (pages.length === 0) return t("wiz.err.pages");
      return null;
    }
    return null;
  }

  function next() {
    const err = validate();
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setStepIndex((i) => Math.min(i + 1, STEPS.length - 1));
  }

  function back() {
    setError(null);
    setStepIndex((i) => Math.max(i - 1, 0));
  }

  // ---------- uploads ----------
  async function uploadFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    setUploadError(null);
    try {
      for (const file of Array.from(files).slice(0, 5)) {
        const form = new FormData();
        form.append("file", file);
        const res = await fetch("/api/uploads", { method: "POST", body: form });
        const data = (await res.json().catch(() => ({}))) as { upload?: { id: string; filename: string; size: number }; error?: string; code?: string };
        if (res.ok && data.upload) {
          setUploads((u) => [...u, data.upload!]);
        } else {
          setUploadError(t(uploadErrorKey(data.code)));
        }
      }
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  // Logo: single image uploaded with kind="logo"; object URL gives an instant
  // local preview while the server stores the row.
  async function uploadLogo(file: File | null) {
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      if (logo) await fetch(`/api/uploads?id=${logo.id}`, { method: "DELETE" });
      const form = new FormData();
      form.append("file", file);
      form.append("kind", "logo");
      const res = await fetch("/api/uploads", { method: "POST", body: form });
      const data = (await res.json().catch(() => ({}))) as { upload?: { id: string; filename: string; size: number }; error?: string; code?: string };
      if (res.ok && data.upload) {
        setLogo({ ...data.upload, previewUrl: URL.createObjectURL(file) });
      } else {
        setUploadError(t(uploadErrorKey(data.code)));
      }
    } finally {
      setUploading(false);
      if (logoInputRef.current) logoInputRef.current.value = "";
    }
  }

  async function removeLogo() {
    if (!logo) return;
    await fetch(`/api/uploads?id=${logo.id}`, { method: "DELETE" });
    setLogo(null);
  }

  async function removeUpload(id: string) {
    await fetch(`/api/uploads?id=${id}`, { method: "DELETE" });
    setUploads((u) => u.filter((x) => x.id !== id));
  }

  // ---------- generate ----------
  async function generate() {
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch("/api/wizard/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          intake: intakePayload,
          uploadIds: uploads.map((u) => u.id),
          logoUploadId: logo?.id ?? null,
          brandNotes: state.brandNotes.trim() || null,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { siteId?: string; code?: string; error?: string };
      if (res.status === 402) {
        setError(t("quota.exhausted"));
        return;
      }
      if (res.status === 403) {
        setError(t("wiz.err.sitesLimit"));
        return;
      }
      if (!res.ok || !data.siteId) {
        setError(data.error ?? t("auth.err.generic"));
        return;
      }
      // Hand off to the live planning page — the PLAN job runs in the
      // background and this page polls it (plan-job flow).
      router.push(`/dashboard/sites/${data.siteId}/planning`);
    } catch {
      setError(t("auth.err.generic"));
    } finally {
      setGenerating(false);
    }
  }

  function togglePage(p: string) {
    setState((s) => ({
      ...s,
      pages: s.pages.includes(p) ? s.pages.filter((x) => x !== p) : [...s.pages, p],
    }));
  }

  function addCustomPage() {
    const name = customPageInput.trim();
    if (name.length < 2 || state.customPages.includes(name)) return;
    update({ customPages: [...state.customPages, name].slice(0, 4) });
    setCustomPageInput("");
  }

  return (
    <div className="mx-auto max-w-3xl">
      {/* Progress */}
      <div className="mb-8">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>{t("wiz.title")}</span>
          <span>{stepIndex + 1} / {STEPS.length}</span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
          <div className="h-full rounded-full btn-grad transition-all duration-300" style={{ width: `${progress}%` }} />
        </div>
        <div className="mt-2 flex justify-between text-[10px] text-slate-500">
          {STEPS.map((s, i) => (
            <span key={s} className={cn(i <= stepIndex && "text-indigo-300")}>{t(`wiz.step.${s}` as never)}</span>
          ))}
        </div>
      </div>

      <div className="glass rounded-2xl p-6 sm:p-8">
        {/* STEP 1: domain */}
        {step === "domain" ? (
          <div>
            <h2 className="text-xl font-bold text-white">{t("wiz.domainTitle")}</h2>
            <p className="mt-1.5 text-sm text-slate-400">{t("wiz.domainDesc")}</p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => update({ domainMode: "CUSTOM" })}
                className={cn(
                  "rounded-2xl border p-5 text-start transition-all",
                  state.domainMode === "CUSTOM" ? "border-accent/60 bg-accent/[0.08]" : "border-line bg-white/[0.02] hover:bg-white/[0.05]"
                )}
              >
                <Globe className="h-5 w-5 text-indigo-300" />
                <p className="mt-3 text-sm font-semibold text-white">{t("wiz.haveDomain")}</p>
                <p className="mt-1 text-xs text-slate-400">{t("wiz.haveDomainDesc")}</p>
              </button>
              <button
                type="button"
                onClick={() => update({ domainMode: "SUBDOMAIN" })}
                className={cn(
                  "rounded-2xl border p-5 text-start transition-all",
                  state.domainMode === "SUBDOMAIN" ? "border-accent/60 bg-accent/[0.08]" : "border-line bg-white/[0.02] hover:bg-white/[0.05]"
                )}
              >
                <Sparkles className="h-5 w-5 text-cyan-300" />
                <p className="mt-3 text-sm font-semibold text-white">{t("wiz.noDomain")}</p>
                <p className="mt-1 text-xs text-slate-400">{t("wiz.noDomainDesc")}</p>
              </button>
            </div>
            {state.domainMode === "CUSTOM" ? (
              <div className="mt-5">
                <Label htmlFor="wz-domain">{t("wiz.domainPlaceholder")}</Label>
                <Input id="wz-domain" value={state.customDomain} onChange={(e) => update({ customDomain: e.target.value })} placeholder="mybrand.com" />
              </div>
            ) : null}
          </div>
        ) : null}

        {/* STEP 2: business */}
        {step === "business" ? (
          <div>
            <h2 className="text-xl font-bold text-white">{t("wiz.bizTitle")}</h2>
            <p className="mt-1.5 text-sm text-slate-400">{t("wiz.bizDesc")}</p>

            <div className="mt-6 space-y-5">
              <div>
                <Label htmlFor="wz-name">{t("wiz.siteName")}</Label>
                <Input id="wz-name" value={state.siteName} onChange={(e) => update({ siteName: e.target.value })} placeholder="Aurora Café" />
              </div>

              {/* Phase 5: industry template library — one click prefills the
                  business type, page set, locale and style reference. */}
              {templates.length > 0 ? (
                <div className="rounded-2xl border border-line bg-white/[0.02] p-4">
                  <p className="text-sm font-semibold text-white">{t("wiz.templates")}</p>
                  <p className="mt-1 text-xs text-slate-400">{t("wiz.templatesDesc")}</p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    {templates.map((tpl) => {
                      const active = state.showcaseSlug === tpl.slug;
                      return (
                        <button
                          key={tpl.slug}
                          type="button"
                          onClick={() =>
                            active
                              ? update({ showcaseSlug: null })
                              : update({
                                  showcaseSlug: tpl.slug,
                                  businessType: tpl.bizType ?? state.businessType,
                                  pages: tpl.pages.filter((p) => PAGE_OPTIONS.includes(p)),
                                  customPages: [],
                                  contentLocales: [tpl.locale === "fa" ? "fa" : "en"],
                                })
                          }
                          className={cn(
                            "overflow-hidden rounded-xl border text-start transition-all",
                            active ? "border-accent ring-2 ring-accent/50" : "border-line hover:border-line-strong"
                          )}
                        >
                          <div className="h-10" style={{ background: tpl.coverGradient }} aria-hidden="true" />
                          <div className="p-2">
                            <p className="truncate text-xs font-semibold text-white">{tpl.title}</p>
                            <p className="mt-0.5 truncate text-[10px] text-slate-500">{tpl.description}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              <div>
                <Label>{t("wiz.bizType")}</Label>
                <div className="flex flex-wrap gap-2">
                  {BIZ_TYPES.map((bt) => (
                    <button
                      key={bt}
                      type="button"
                      onClick={() => update({ businessType: bt })}
                      className={cn(
                        "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                        state.businessType === bt
                          ? "border-accent/60 bg-accent/15 text-indigo-200"
                          : "border-line bg-white/[0.03] text-slate-400 hover:text-white"
                      )}
                    >
                      {t(`bt.${bt}` as never)}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <Label htmlFor="wz-desc">{t("wiz.description")}</Label>
                <textarea
                  id="wz-desc"
                  value={state.description}
                  onChange={(e) => update({ description: e.target.value })}
                  rows={3}
                  placeholder={t("wiz.descriptionPlaceholder")}
                  className="w-full rounded-xl border border-line bg-white/[0.03] p-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-accent/25"
                />
              </div>

              <div>
                <Label htmlFor="wz-audience">{t("wiz.audience")}</Label>
                <Input id="wz-audience" value={state.audience} onChange={(e) => update({ audience: e.target.value })} placeholder={t("wiz.audiencePlaceholder")} />
              </div>

              <div>
                <Label>{t("wiz.pages")}</Label>
                <div className="flex flex-wrap gap-2">
                  {PAGE_OPTIONS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => togglePage(p)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                        state.pages.includes(p)
                          ? "border-accent/60 bg-accent/15 text-indigo-200"
                          : "border-line bg-white/[0.03] text-slate-400 hover:text-white"
                      )}
                    >
                      {state.pages.includes(p) ? <Check className="h-3 w-3" /> : null}
                      {t(`pg.${p}` as never)}
                    </button>
                  ))}
                </div>
                <div className="mt-3 flex gap-2">
                  <Input
                    value={customPageInput}
                    onChange={(e) => setCustomPageInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addCustomPage();
                      }
                    }}
                    placeholder={t("wiz.pagesCustom")}
                    className="h-10 max-w-xs"
                  />
                  <Button type="button" variant="subtle" size="sm" onClick={addCustomPage} className="h-10">
                    {t("wiz.addCustomPage")}
                  </Button>
                </div>
                {state.customPages.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {state.customPages.map((p) => (
                      <span key={p} className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs text-indigo-200">
                        {p}
                        <button
                          type="button"
                          onClick={() => update({ customPages: state.customPages.filter((x) => x !== p) })}
                          aria-label={`remove ${p}`}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>

              <div>
                <Label>{t("wiz.lang")}</Label>
                <div className="flex flex-wrap gap-2">
                  {([
                    { key: ["en"], label: "wiz.langEn" },
                    { key: ["fa"], label: "wiz.langFa" },
                    { key: ["en", "fa"], label: "wiz.langBoth" },
                  ] as const).map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => update({ contentLocales: [...opt.key] })}
                      className={cn(
                        "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                        state.contentLocales.join() === opt.key.join()
                          ? "border-accent/60 bg-accent/15 text-indigo-200"
                          : "border-line bg-white/[0.03] text-slate-400 hover:text-white"
                      )}
                    >
                      {t(opt.label as never)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {/* STEP 3: style */}
        {step === "style" ? (
          <div>
            <h2 className="text-xl font-bold text-white">{t("wiz.styleTitle")}</h2>
            <p className="mt-1.5 text-sm text-slate-400">{t("wiz.styleDesc")}</p>

            <div className="mt-6 rounded-2xl border border-line bg-white/[0.02] p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-white">{t("wiz.inspiration")}</p>
                  <p className="mt-1 text-xs text-slate-400">{t("wiz.inspirationDesc")}</p>
                </div>
                <Link href={localeUrl(locale, "showcase")} className="shrink-0 text-xs font-medium text-indigo-300 hover:text-indigo-200">
                  {t("show.viewAll")} →
                </Link>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {showcases.map((s) => (
                  <button
                    key={s.slug}
                    type="button"
                    onClick={() => update({ showcaseSlug: state.showcaseSlug === s.slug ? null : s.slug })}
                    className={cn(
                      "overflow-hidden rounded-xl border text-start transition-all",
                      state.showcaseSlug === s.slug ? "border-accent ring-2 ring-accent/50" : "border-line hover:border-line-strong"
                    )}
                  >
                    <div className="h-16" style={{ background: s.coverGradient }} aria-hidden="true" />
                    <div className="p-2.5">
                      <p className="truncate text-xs font-semibold text-white">{s.title}</p>
                      <p className="mt-0.5 truncate text-[10px] text-slate-500">{s.tags}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6">
              <Label>{t("wiz.colorVibe")}</Label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => update({ vibe: null })}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                    state.vibe === null ? "border-accent/60 bg-accent/15 text-indigo-200" : "border-line bg-white/[0.03] text-slate-400"
                  )}
                >
                  {t("wiz.vibeAuto")}
                </button>
                {VIBES.map((v) => (
                  <button
                    key={v.key}
                    type="button"
                    onClick={() => update({ vibe: v.key })}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                      state.vibe === v.key ? "border-accent/60 bg-accent/15 text-indigo-200" : "border-line bg-white/[0.03] text-slate-400"
                    )}
                  >
                    <span className="h-3 w-3 rounded-full" style={{ background: v.color }} />
                    {t(`wiz.vibe.${v.key}` as never)}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6">
              <Label>{t("wiz.theme")}</Label>
              <div className="flex gap-2">
                {(["dark", "light"] as const).map((th) => (
                  <button
                    key={th}
                    type="button"
                    onClick={() => update({ theme: th })}
                    className={cn(
                      "flex-1 rounded-xl border px-4 py-3 text-sm font-medium transition-colors",
                      state.theme === th ? "border-accent/60 bg-accent/15 text-indigo-200" : "border-line bg-white/[0.03] text-slate-400"
                    )}
                  >
                    {th === "dark" ? t("wiz.themeDark") : t("wiz.themeLight")}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {/* STEP 4: files */}
        {step === "files" ? (
          <div>
            <h2 className="text-xl font-bold text-white">{t("wiz.filesTitle")}</h2>
            <p className="mt-1.5 text-sm text-slate-400">{t("wiz.filesDesc")}</p>

            {/* Brand: logo (production incident 2026-12-26 — the logo upload
                was stored but never used; it is now a first-class input). */}
            <div className="mt-6 rounded-2xl border border-line-strong bg-white/[0.02] p-5">
              <p className="text-sm font-semibold text-white">{t("wiz.logoTitle")}</p>
              <p className="mt-1 text-xs text-slate-400">{t("wiz.logoDesc")}</p>
              <input
                ref={logoInputRef}
                type="file"
                accept=".png,.jpg,.jpeg,.webp,.gif,image/*"
                className="hidden"
                onChange={(e) => void uploadLogo(e.target.files?.[0] ?? null)}
              />
              {logo ? (
                <div className="mt-4 flex items-center gap-4 rounded-xl border border-line bg-white/[0.03] px-4 py-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={logo.previewUrl} alt="logo preview" className="h-12 w-12 rounded-lg bg-white object-contain p-1" />
                  <span className="min-w-0 flex-1 truncate text-sm text-slate-200">{logo.filename}</span>
                  <span className="text-xs text-emerald-300">{t("wiz.logoSet")}</span>
                  <button type="button" onClick={() => void removeLogo()} aria-label="remove logo" className="text-slate-500 hover:text-red-300">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-line-strong bg-white/[0.02] px-4 py-6 transition-colors hover:bg-white/[0.05]"
                >
                  {uploading ? <Loader2 className="h-5 w-5 animate-spin text-indigo-300" /> : <Upload className="h-5 w-5 text-indigo-300" />}
                  <span className="text-sm text-white">{t("wiz.logoUpload")}</span>
                </button>
              )}
              <div className="mt-4">
                <Label htmlFor="wz-brandnotes" className="text-xs text-slate-400">{t("wiz.brandNotesLabel")}</Label>
                <textarea
                  id="wz-brandnotes"
                  value={state.brandNotes}
                  onChange={(e) => update({ brandNotes: e.target.value.slice(0, 500) })}
                  rows={2}
                  placeholder={t("wiz.brandNotesPlaceholder")}
                  className="mt-1.5 w-full rounded-xl border border-line bg-white/[0.03] px-3 py-2.5 text-sm text-white placeholder:text-slate-600 focus:border-indigo-400 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-6 flex w-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-line-strong bg-white/[0.02] px-6 py-12 transition-colors hover:bg-white/[0.05]"
            >
              {uploading ? <Loader2 className="h-6 w-6 animate-spin text-indigo-300" /> : <Upload className="h-6 w-6 text-indigo-300" />}
              <span className="text-sm font-medium text-white">{t("wiz.uploadArea")}</span>
              <span className="text-xs text-slate-500">{t("wiz.uploadHint")}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={ACCEPTED}
              className="hidden"
              onChange={(e) => void uploadFiles(e.target.files)}
            />
            {uploadError ? <p className="mt-3 text-xs text-red-300">{uploadError}</p> : null}

            {uploads.length > 0 ? (
              <ul className="mt-5 space-y-2">
                {uploads.map((u) => (
                  <li key={u.id} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white/[0.03] px-4 py-3">
                    <span className="flex min-w-0 items-center gap-2.5">
                      <FileText className="h-4 w-4 shrink-0 text-slate-400" />
                      <span className="truncate text-sm text-slate-200">{u.filename}</span>
                      <span className="shrink-0 text-xs text-slate-500">{Math.round(u.size / 1024)} KB</span>
                    </span>
                    <button type="button" onClick={() => void removeUpload(u.id)} aria-label="remove file" className="text-slate-500 hover:text-red-300">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}

            {uploads.length > 0 ? (
              <p className="mt-3 text-xs text-emerald-300">
                ✓ {t("wiz.filesAck").replace("{n}", String(uploads.length))}
              </p>
            ) : null}
          </div>
        ) : null}

        {/* STEP 5: review */}
        {step === "review" ? (
          <div>
            <h2 className="text-xl font-bold text-white">{t("wiz.reviewTitle")}</h2>
            <p className="mt-1.5 text-sm text-slate-400">{t("wiz.reviewDesc")}</p>

            <dl className="mt-6 divide-y divide-line/60 rounded-2xl border border-line bg-white/[0.02]">
              {([
                [t("wiz.siteName"), state.siteName],
                [t("wiz.bizType"), state.businessType ? t(`bt.${state.businessType}` as never) : "—"],
                [t("wiz.description"), state.description || "—"],
                [t("wiz.audience"), state.audience || "—"],
                [t("wiz.pages"), pages.map((p) => (PAGE_OPTIONS.includes(p) ? t(`pg.${p}` as never) : p)).join(" · ")],
                [t("wiz.lang"), state.contentLocales.length === 2 ? t("wiz.langBoth") : state.contentLocales[0] === "fa" ? t("wiz.langFa") : t("wiz.langEn")],
                [t("wiz.domainTitle"), state.domainMode === "CUSTOM" ? state.customDomain : t("wiz.noDomain")],
                [t("wiz.theme"), state.theme === "dark" ? t("wiz.themeDark") : t("wiz.themeLight")],
                [t("wiz.inspiration"), showcases.find((s) => s.slug === state.showcaseSlug)?.title ?? "—"],
                [t("wiz.filesTitle"), uploads.length > 0 ? `${uploads.length}` : "—"],
              ] as const).map(([label, value], i) => (
                <div key={i} className="grid gap-1 px-4 py-3 sm:grid-cols-[180px_1fr]">
                  <dt className="text-xs font-medium text-slate-500">{label}</dt>
                  <dd className="text-sm text-slate-200">{value}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-5 rounded-xl border border-line bg-white/[0.02] px-4 py-3 text-xs text-slate-400">
              {t("wiz.quotaNote")}: {quota.used.toLocaleString(locale === "fa" ? "fa-IR" : "en-US")} / {quota.quota.toLocaleString(locale === "fa" ? "fa-IR" : "en-US")} · {t("quota.remaining")}: {quota.remaining.toLocaleString(locale === "fa" ? "fa-IR" : "en-US")}
            </div>
          </div>
        ) : null}

        {error ? (
          <div className="mt-5 rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
            {error === t("quota.exhausted") ? (
              <Link href="/dashboard/billing" className="ms-2 font-semibold text-indigo-300 underline">
                {t("quota.upgradeNow")}
              </Link>
            ) : null}
          </div>
        ) : null}

        {/* Nav buttons */}
        <div className="mt-7 flex items-center justify-between">
          <Button variant="outline" onClick={back} disabled={stepIndex === 0 || generating}>
            <ArrowLeft className="h-4 w-4 rtl:-scale-x-100" />
            {t("wiz.back")}
          </Button>
          {stepIndex < STEPS.length - 1 ? (
            <Button onClick={next}>
              {t("wiz.next")}
              <ArrowRight className="h-4 w-4 rtl:-scale-x-100" />
            </Button>
          ) : (
            <Button onClick={generate} disabled={generating} size="lg" className="btn-grad">
              {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {generating ? t("wiz.generating") : t("wiz.generate")}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

type WizardState = {
  domainMode: "SUBDOMAIN" | "CUSTOM";
  customDomain: string;
  siteName: string;
  businessType: string;
  description: string;
  audience: string;
  pages: string[];
  customPages: string[];
  contentLocales: ("en" | "fa")[];
  showcaseSlug: string | null;
  vibe: string | null;
  theme: "dark" | "light";
  /** Free-text brand direction (colors/fonts/tone) from the brief. */
  brandNotes: string;
};
