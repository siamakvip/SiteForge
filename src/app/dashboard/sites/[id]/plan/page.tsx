import { notFound } from "next/navigation";
import { requirePageUser } from "@/lib/auth";
import { getT } from "@/i18n";
import { getSiteForOwnerOrAdmin, parseSpec } from "@/modules/builder/site-service";
import { sanitizeBlueprint } from "@/modules/ai-gateway/blueprint";
import { PlanActions } from "@/components/plan-actions";
import { formatNumber } from "@/lib/utils";
import { hexAlpha } from "@/modules/runtime-engine/helpers";
import { Sparkles } from "lucide-react";

export default async function PlanPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requirePageUser();
  const { t, locale } = await getT();

  const site = await getSiteForOwnerOrAdmin(id, user);
  if (!site) notFound();
  const spec = await parseSpec(site);
  if (!spec) notFound();
  // Blueprint (ENGINE-PIVOT P1): engine/tokens/brief/widgets. Older plans
  // (pre-pivot) have no blueprintJson — the section simply stays hidden.
  const blueprint = site.blueprintJson ? sanitizeBlueprint(site.blueprintJson) : null;

  const intake = (site.intakeJson && typeof site.intakeJson === "object" && !Array.isArray(site.intakeJson)
    ? site.intakeJson
    : null) as Record<string, unknown> | null;
  const numLocale = locale === "fa" ? "fa-IR" : "en-US";
  const estimatedTokens = Math.round(JSON.stringify(site.specJson ?? "").length / 4);

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <div className="flex items-center gap-2 text-xs font-medium text-indigo-300">
          <Sparkles className="h-3.5 w-3.5" />
          {t("plan.proposedBy")}
        </div>
        <h1 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
          {t("plan.title")} — {site.name}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">{spec.brand.tagline}</p>
      </div>

      {/* Brand card */}
      <div className="glass rounded-2xl p-6">
        <div className="flex flex-wrap items-center gap-6">
          <span className="grid h-12 w-12 place-items-center rounded-xl text-sm font-bold text-white"
            style={{ background: `linear-gradient(135deg, ${spec.brand.colors.primary}, ${spec.brand.colors.secondary})` }}>
            {spec.brand.logoText}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-lg font-bold text-white">{spec.brand.name}</p>
            <p className="text-sm text-slate-400">
              {spec.locale === "fa" ? "تم" : "Theme"}: {spec.brand.theme} · {spec.brand.font}
            </p>
          </div>
          <div className="flex gap-2" aria-label={t("plan.palette")}>
            {(["primary", "secondary", "bg", "surface", "text", "muted"] as const).map((k) => (
              <span
                key={k}
                title={`${k}: ${spec.brand.colors[k]}`}
                className="h-8 w-8 rounded-lg border"
                style={{ background: spec.brand.colors[k], borderColor: hexAlpha(spec.brand.colors.muted, 0.4) }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Blueprint: engine choice + creative brief + widget refs */}
      {blueprint ? (
        <div className="rounded-2xl border border-line bg-surface/60">
          <h2 className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4 text-sm font-semibold text-white">
            {t("plan.engine")}
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                blueprint.engine === "react"
                  ? "bg-amber-400/15 text-amber-300"
                  : "bg-emerald-400/15 text-emerald-300"
              }`}
            >
              {blueprint.engine === "react" ? t("plan.engineReact") : t("plan.engineStatic")}
            </span>
          </h2>
          <div className="space-y-4 p-5">
            <div>
              <p className="text-xs font-medium text-slate-500">{t("plan.brief")}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{blueprint.brief}</p>
            </div>
            {blueprint.widgets.length > 0 ? (
              <div>
                <p className="text-xs font-medium text-slate-500">{t("plan.widgets")}</p>
                <ul className="mt-1.5 flex flex-wrap gap-2">
                  {blueprint.widgets.map((w) => {
                    // Closed widget list — map to typed translation keys.
                    const widgetLabel = {
                      "contact-form": t("plan.widgetNames.contact-form"),
                      "newsletter-form": t("plan.widgetNames.newsletter-form"),
                      slider: t("plan.widgetNames.slider"),
                      "faq-accordion": t("plan.widgetNames.faq-accordion"),
                    }[w.widget];
                    return (
                      <li
                        key={w.id}
                        className="rounded-full border border-line bg-white/5 px-3 py-1 text-xs text-slate-300"
                      >
                        {widgetLabel}
                        <span className="ms-1.5 text-slate-500">/{w.pagePath}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Sitemap tree */}
      <div className="rounded-2xl border border-line bg-surface/60">
        <h2 className="border-b border-line px-5 py-4 text-sm font-semibold text-white">{t("plan.sitemap")}</h2>
        <div className="space-y-5 p-5">
          {spec.pages.map((page) => (
            <div key={page.slug}>
              <p className="flex items-center gap-2 text-sm font-semibold text-white">
                <span className="h-2 w-2 rounded-full" style={{ background: spec.brand.colors.primary }} />
                {page.title}
                <span className="text-xs font-normal text-slate-500">/{page.slug}</span>
              </p>
              <ul className="mt-2 ms-4 space-y-1.5 border-s border-line ps-4">
                {page.sections.map((s) => (
                  <li key={s.id} className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-600" />
                    <span className="font-medium text-slate-300">{s.type}</span>
                    {typeof s.props.title === "string" ? <span className="truncate">— {s.props.title}</span> : null}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Wizard summary */}
      {intake ? (
        <div className="rounded-2xl border border-line bg-surface/60">
          <h2 className="border-b border-line px-5 py-4 text-sm font-semibold text-white">{t("plan.summary")}</h2>
          <dl className="divide-y divide-line/60">
            {([
              [t("wiz.bizType"), typeof intake.businessType === "string" ? intake.businessType : "—"],
              [t("wiz.description"), typeof intake.description === "string" && intake.description ? intake.description : "—"],
              [t("wiz.pages"), Array.isArray(intake.pages) ? intake.pages.join(" · ") : "—"],
              [t("wiz.lang"), Array.isArray(intake.contentLocales) ? intake.contentLocales.join(" · ") : "—"],
              [t("wiz.domainTitle"), intake.domainMode === "CUSTOM" ? String(intake.customDomain ?? "—") : t("wiz.noDomain")],
              [t("wiz.theme"), typeof intake.theme === "string" ? intake.theme : "dark"],
              [t("wiz.inspiration"), typeof intake.showcaseSlug === "string" ? intake.showcaseSlug : "—"],
            ] as const).map(([label, value], i) => (
              <div key={i} className="grid gap-1 px-5 py-3 sm:grid-cols-[180px_1fr]">
                <dt className="text-xs font-medium text-slate-500">{label}</dt>
                <dd className="text-sm text-slate-300">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}

      {/* Tokens + actions */}
      <div className="rounded-2xl border border-line bg-surface/60 p-6">
        <p className="text-sm text-slate-400">
          <span className="font-semibold text-white">{t("plan.estimatedTokens")}:</span>{" "}
          ≈ {formatNumber(estimatedTokens, numLocale)}
        </p>
        <p className="mt-1 text-xs text-slate-500">{t("plan.noBuildYet")}</p>
        <div className="mt-5">
          <PlanActions siteId={site.id} locale={locale} accentReady />
        </div>
      </div>
    </div>
  );
}
