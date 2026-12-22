import Link from "next/link";
import { getT } from "@/i18n";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/footer";
import { PreviewMock } from "@/components/preview-mock";
import { PricingCards } from "@/components/pricing-cards";
import {
  Braces,
  Gauge,
  Globe,
  Languages,
  LayoutGrid,
  Sparkles,
  ArrowRight,
} from "lucide-react";

export default async function LandingPage() {
  const { t } = await getT();
  const session = await getSession();
  const ctaHref = session ? "/dashboard/new" : "/register";

  const [showcases, plans] = await Promise.all([
    db.showcase.findMany({ orderBy: [{ featured: "desc" }, { createdAt: "desc" }], take: 3 }),
    db.plan.findMany({ where: { active: true }, orderBy: { priceUsd: "asc" } }),
  ]);

  const steps = [
    { t: t("steps.s1t"), d: t("steps.s1d") },
    { t: t("steps.s2t"), d: t("steps.s2d") },
    { t: t("steps.s3t"), d: t("steps.s3d") },
    { t: t("steps.s4t"), d: t("steps.s4d") },
  ];

  const features = [
    { icon: Sparkles, t: t("f.aiPlan.t"), d: t("f.aiPlan.d") },
    { icon: Braces, t: t("f.engine.t"), d: t("f.engine.d") },
    { icon: Gauge, t: t("f.quotas.t"), d: t("f.quotas.d") },
    { icon: Globe, t: t("f.domain.t"), d: t("f.domain.d") },
    { icon: Languages, t: t("f.bilingual.t"), d: t("f.bilingual.d") },
    { icon: LayoutGrid, t: t("f.showcase.t"), d: t("f.showcase.d") },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <SiteNav />

      <main className="flex-1">
        {/* ---------- Hero ---------- */}
        <section className="noise hero-mesh overflow-hidden">
          <div className="mx-auto max-w-7xl px-4 pb-24 pt-16 sm:px-6 sm:pt-24">
            <div className="mx-auto max-w-3xl text-center">
              <span className="animate-fade-up glass inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium text-slate-300">
                <Sparkles className="h-3.5 w-3.5 text-accent-3" />
                {t("hero.badge")}
              </span>
              <h1 className="animate-fade-up mt-6 text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-6xl">
                {t("hero.titleA")}
                <br />
                <span className="text-grad">{t("hero.titleB")}</span>
              </h1>
              <p className="animate-fade-up mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-400 sm:text-lg">
                {t("hero.sub")}
              </p>
              <div className="animate-fade-up mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href={ctaHref}
                  className="btn-grad inline-flex h-12 items-center gap-2 rounded-xl px-7 text-sm font-semibold text-white"
                >
                  {t("hero.ctaPrimary")}
                  <ArrowRight className="h-4 w-4 rtl:-scale-x-100" />
                </Link>
                <Link
                  href="/showcase"
                  className="inline-flex h-12 items-center rounded-xl border border-line bg-white/[0.03] px-7 text-sm font-medium text-slate-200 transition-colors hover:bg-white/[0.07]"
                >
                  {t("hero.ctaSecondary")}
                </Link>
              </div>
              <p className="mt-4 text-xs text-slate-500">{t("hero.trust")}</p>
            </div>

            <div className="animate-fade-up mt-16 sm:mt-20">
              <PreviewMock />
            </div>
          </div>
        </section>

        {/* ---------- How it works ---------- */}
        <section id="how" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-24 sm:px-6">
          <SectionHeading title={t("steps.title")} sub={t("steps.sub")} />
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s, i) => (
              <div key={s.t} className="glass card-hover relative rounded-2xl p-6">
                <span className="grid h-10 w-10 place-items-center rounded-xl border border-accent/40 bg-accent/10 text-sm font-bold text-indigo-300">
                  {i + 1}
                </span>
                <h3 className="mt-4 text-base font-semibold text-white">{s.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{s.d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ---------- Features ---------- */}
        <section id="features" className="scroll-mt-20 border-y border-line bg-surface/30">
          <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
            <SectionHeading title={t("features.title")} sub={t("features.sub")} />
            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((f) => (
                <div key={f.t} className="glass card-hover rounded-2xl p-6">
                  <span className="grid h-11 w-11 place-items-center rounded-xl border border-accent/40 bg-accent/10 text-indigo-300">
                    <f.icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-white">{f.t}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">{f.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- Showcase teaser ---------- */}
        {showcases.length > 0 ? (
          <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <SectionHeading title={t("show.title")} sub={t("show.sub")} />
              <Link
                href="/showcase"
                className="mb-1 inline-flex items-center gap-1.5 text-sm font-medium text-indigo-300 hover:text-indigo-200"
              >
                {t("show.viewAll")}
                <ArrowRight className="h-4 w-4 rtl:-scale-x-100" />
              </Link>
            </div>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {showcases.map((s) => (
                <Link key={s.id} href="/showcase" className="card-hover group block rounded-2xl border border-line bg-surface/60 p-3">
                  <div
                    className="h-44 rounded-xl"
                    style={{ background: s.coverGradient }}
                    aria-hidden="true"
                  />
                  <div className="p-3">
                    <h3 className="text-base font-semibold text-white group-hover:text-indigo-200">
                      {s.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-sm text-slate-400">{s.description}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {s.tags.split(",").map((tag) => (
                        <span key={tag} className="rounded-full border border-line bg-white/5 px-2 py-0.5 text-[11px] text-slate-400">
                          {tag.trim()}
                        </span>
                      ))}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {/* ---------- Pricing ---------- */}
        <section id="pricing" className="scroll-mt-20 border-y border-line bg-surface/30">
          <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
            <SectionHeading title={t("pricing.title")} sub={t("pricing.sub")} />
            <div className="mt-12">
              <PricingCards plans={plans} ctaFixed="/register" />
            </div>
          </div>
        </section>

        {/* ---------- CTA band ---------- */}
        <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
          <div className="noise hero-mesh relative overflow-hidden rounded-3xl border border-line px-6 py-16 text-center">
            <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              {t("hero.titleA")} <span className="text-grad">{t("hero.titleB")}</span>
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm text-slate-400 sm:text-base">{t("hero.sub")}</p>
            <Link
              href={ctaHref}
              className="btn-grad mt-8 inline-flex h-12 items-center gap-2 rounded-xl px-8 text-sm font-semibold text-white"
            >
              {t("hero.ctaPrimary")}
              <ArrowRight className="h-4 w-4 rtl:-scale-x-100" />
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

function SectionHeading({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{title}</h2>
      <p className="mt-4 text-base text-slate-400">{sub}</p>
    </div>
  );
}
