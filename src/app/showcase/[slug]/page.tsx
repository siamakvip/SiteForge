import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, ArrowRight, ExternalLink, LayoutTemplate } from "lucide-react";
import { getT } from "@/i18n";
import { requireLocalePrefix, publicPageMetadata } from "@/i18n/public-page";
import { localeUrl } from "@/i18n/url";
import { PubShell } from "@/components/pub-shell";
import { getShowcaseDetail, getAllShowcaseDetails, localizeShowcaseDetail, showcaseLangs } from "@/lib/showcase-content";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const base = getShowcaseDetail(slug);
  if (!base) return { title: "Showcase" };
  const { t, locale } = await getT();
  const detail = localizeShowcaseDetail(base, locale);
  return await publicPageMetadata({
    locale,
    path: `showcase/${slug}`,
    title: `${detail.brand} — ${t("show.detail.detailFor")}`,
    description: `${detail.tagline} — ${detail.story}`.slice(0, 180),
    images: detail.shots?.home ? [detail.shots.home] : undefined,
  });
}

export default async function ShowcaseDetailPage({ params }: Params) {
  const { slug } = await params;
  const base = getShowcaseDetail(slug);
  if (!base) notFound();
  // Legacy unprefixed URL → permanent redirect to the default locale.
  await requireLocalePrefix(`showcase/${slug}`);

  const { t, locale } = await getT();
  const detail = localizeShowcaseDetail(base, locale);
  // 0.19.1: the "more demos" strip resolves per locale too — raw base
  // details leaked Persian brand/industry copy onto the English page (and
  // English copy onto the Persian page for the en-language demo sites).
  // 0.20.0: every Factory demo is bilingual, so the strip suggests demos
  // that are BUILT in the current locale (bilingual → all of them).
  const others = getAllShowcaseDetails()
    .filter((d) => d.id !== detail.id && showcaseLangs(d).includes(locale as "fa" | "en"))
    .slice(0, 4)
    .map((o) => localizeShowcaseDetail(o, locale));
  const buildHref = "/register";

  return (
    <PubShell>
      <div className="page-head">
        <nav aria-label="breadcrumb" className="mb-3 text-sm">
          <Link href={localeUrl(locale, "showcase")} className="inline-flex items-center gap-1.5 text-muted hover:text-ink">
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            {t("show.detail.back")}
          </Link>
        </nav>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-rule bg-soft px-3 py-1 text-xs font-medium text-muted">
            <span className="h-2 w-2 rounded-full" style={{ background: detail.accent }} aria-hidden="true" />
            {detail.industry}
          </span>
          <span className="rounded-full border border-rule bg-soft px-3 py-1 text-xs font-medium text-muted">
            {showcaseLangs(base).length > 1
              ? t("show.detail.langBoth")
              : t(base.lang === "en" ? "show.detail.langEn" : "show.detail.langFa")}
          </span>
          <span className="rounded-full border border-rule bg-soft px-3 py-1 text-xs font-medium text-muted">
            {detail.pages.length} {t("show.detail.pagesUnit")}
          </span>
        </div>
        <h1 className="mt-3">{detail.brand}</h1>
        <p className="text-ink/80">{detail.tagline}</p>
        <p className="max-w-2xl">{detail.story}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          {detail.demoUrl ? (
            <a
              href={detail.demoUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-sky inline-flex items-center gap-2"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              {t("show.detail.demo")}
            </a>
          ) : null}
          <Link href={buildHref} className="btn btn-line inline-flex items-center gap-2">
            <LayoutTemplate className="h-4 w-4" aria-hidden="true" />
            {t("show.detail.buildSimilar")}
          </Link>
        </div>
      </div>

      {/* 0.19.3: the WHAT comes first — design direction and the implemented
          features, then the screenshots that show them. */}
      <section className="mt-2 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-rule bg-paper p-6">
          <h2 className="text-base font-bold text-ink">{t("show.detail.design")}</h2>
          <p className="mt-3 text-sm leading-7 text-muted">{detail.designDirection}</p>
          {detail.tech.length > 0 ? (
            <>
              <h3 className="mt-5 text-sm font-bold text-ink">{t("show.detail.tech")}</h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {detail.tech.map((x) => (
                  <span key={x} className="rounded-full border border-rule bg-soft px-2.5 py-0.5 text-xs text-muted">
                    {x}
                  </span>
                ))}
              </div>
            </>
          ) : null}
        </div>
        <div className="rounded-2xl border border-rule bg-paper p-6">
          <h2 className="text-base font-bold text-ink">{t("show.detail.features")}</h2>
          <ul className="mt-3 space-y-2.5">
            {detail.features.map((f) => (
              <li key={f} className="flex items-start gap-2 text-sm text-muted">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-link" aria-hidden="true" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {detail.shots ? (
        <section className="mt-10">
          <h2 className="text-base font-bold text-ink">{t("show.detail.shots")}</h2>
          <figure className="mt-4 overflow-hidden rounded-2xl border border-rule bg-paper">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={detail.shots.home}
              alt={`${detail.brand} — ${t("show.detail.homeShotAlt")}`}
              className="w-full"
              loading="eager"
            />
          </figure>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {[detail.shots.shot1, detail.shots.shot2].filter(Boolean).map((src, i) => (
              <figure key={src} className="overflow-hidden rounded-2xl border border-rule bg-paper">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={`${detail.brand} — ${t("show.detail.shots")} ${i + 1}`} className="w-full" loading="lazy" />
              </figure>
            ))}
          </div>
          {/* 0.19.3: the full-page mobile screenshot used to render as a very
              long, page-breaking image. It now lives inside a phone frame the
              size of a real phone: scroll it by hand, or hover on desktop and
              it auto-scrolls (reduced-motion users keep manual scroll only). */}
          {detail.shots.mobile ? (
            <figure className="pub-phone mt-6">
              <div className="phone-chassis">
                <span className="phone-notch" aria-hidden="true"></span>
                <div className="phone-screen" tabIndex={0} aria-label={t("show.detail.shotsMobile")}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={detail.shots.mobile}
                    alt={`${detail.brand} — ${t("show.detail.shotsMobile")}`}
                    loading="lazy"
                  />
                </div>
              </div>
              <figcaption className="mt-3 text-center text-xs text-muted">
                {t("show.detail.shotsMobile")} · {t("show.detail.mobileHint")}
              </figcaption>
            </figure>
          ) : null}
        </section>
      ) : null}

      {detail.demoUrl ? (
        <section className="mt-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-ink">{t("show.detail.preview")}</h2>
            <a
              href={detail.demoUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-link hover:underline"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              {t("show.detail.openNewTab")}
            </a>
          </div>
          <div className="mt-4 overflow-hidden rounded-2xl border border-rule bg-white">
            <iframe
              src={detail.demoUrl}
              title={`${detail.brand} — ${t("show.detail.preview")}`}
              className="h-[560px] w-full"
              loading="lazy"
              sandbox="allow-scripts allow-same-origin allow-popups"
            />
          </div>
          <p className="mt-2 text-xs text-muted">{t("show.detail.previewNote")}</p>
        </section>
      ) : null}

      {detail.pages.length > 0 ? (
        <section className="mt-10 rounded-2xl border border-rule bg-paper p-6">
          <h2 className="text-base font-bold text-ink">
            {t("show.detail.pages")} · <span className="text-muted">{detail.pages.length}</span>
          </h2>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {detail.pages.map((p) => (
              <code key={p} dir="ltr" className="rounded-md border border-rule bg-soft px-2 py-1 text-xs text-muted">
                {p}
              </code>
            ))}
          </div>
        </section>
      ) : null}

      <section className="mt-10 rounded-2xl bg-charcoal px-6 py-10 text-center sm:px-10">
        <h2 className="text-xl font-extrabold text-white sm:text-2xl">{t("show.detail.buildSimilar")}</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-white/70">
          {detail.brand} · SiteForge
        </p>
        <Link href={buildHref} className="btn btn-sky mt-5 inline-flex">
          {t("show.detail.buildCta")}
        </Link>
      </section>

      {others.length > 0 ? (
        <section className="mt-10">
          <h2 className="text-base font-bold text-ink">{t("show.detail.more")}</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {others.map((o) => (
              <Link
                key={o.id}
                href={localeUrl(locale, `showcase/${o.id}`)}
                className="card-hover overflow-hidden rounded-2xl border border-rule bg-paper"
              >
                {o.shots?.home ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={o.shots.home} alt={o.brand} className="h-32 w-full object-cover object-top" loading="lazy" />
                ) : null}
                <div className="p-4">
                  <p className="text-sm font-bold text-ink">{o.brand}</p>
                  <p className="mt-1 text-xs text-muted">{o.industry}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </PubShell>
  );
}
