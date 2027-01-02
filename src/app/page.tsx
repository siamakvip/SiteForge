import Link from "next/link";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getT } from "@/i18n";
import { defaultLocale } from "@/i18n/default-locale";
import { publicPageMetadata } from "@/i18n/public-page";
import {
  ENABLED_LOCALE_CODES,
  type SiteLocale,
} from "@/i18n/locales";
import {
  LOCALE_HEADER,
  localeFromAcceptLanguage,
  localeUrl,
} from "@/i18n/url";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { formatNumber } from "@/lib/utils";
import { PubNav } from "@/components/pub-nav";
import { SiteFooter } from "@/components/footer";
import { HeroStage } from "@/components/landing/hero-stage";
import { FilmPlayer } from "@/components/landing/film-player";
import { PubPlans } from "@/components/pub-plans";
import { getAllShowcaseDetails, getShowcaseDetailSlugs, localizeShowcaseDetail } from "@/lib/showcase-content";

// Landing page. Under URL-based locales (0.19.0) it renders ONLY at
// /en and /fa (middleware stamps x-sf-locale there). The bare "/" is the
// language resolver: cookie → Accept-Language → admin-configured default
// (Setting.defaultLocale), each step falling through to the next.
export default async function LandingPage() {
  const h = await headers();
  const urlLocale = h.get(LOCALE_HEADER);
  if (!urlLocale || !ENABLED_LOCALE_CODES.includes(urlLocale as SiteLocale)) {
    redirect(await initialLocaleTarget());
  }

  const { t, locale } = await getT();
  const session = await getSession();
  const ctaHref = session ? "/dashboard/new" : "/register";
  const numLocale = locale === "fa" ? "fa-IR" : "en-US";
  const platformRoot = (process.env.PLATFORM_ROOT_HOST ?? "").trim() || null;

  // 0.19.1: same rule as /showcase — internal wizard industry templates
  // (kind:"template" without intro JSON) never appear as public demo teasers;
  // the landing teaser shows Factory demos + community samples only.
  // 0.19.3: same per-language rule as the grid — a demo teaser shows on the
  // locale the demo was BUILT in (intro-JSON lang; unknown → shown anywhere).
  const publicDetailSlugs = Array.from(getShowcaseDetailSlugs());
  const [showcaseRowsAll, plans] = await Promise.all([
    db.showcase.findMany({
      where: { OR: [{ kind: { not: "template" } }, { slug: { in: publicDetailSlugs } }] },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
    }),
    db.plan.findMany({ where: { active: true }, orderBy: { priceUsd: "asc" } }),
  ]);

  // Bilingual teaser titles: Showcase Factory rows show their localized brand
  // (intro JSON), community rows keep the DB title.
  const detailBySlug = new Map(getAllShowcaseDetails().map((d) => [d.id, d]));
  const showcaseRows = showcaseRowsAll
    .filter((s) => {
      const lang = detailBySlug.get(s.slug)?.lang ?? (s.locale === "fa" || s.locale === "en" ? s.locale : null);
      return lang === null || lang === locale;
    })
    .slice(0, 3);
  const showcaseCards = showcaseRows.map((s) => {
    const base = detailBySlug.get(s.slug);
    const title = base ? localizeShowcaseDetail(base, locale).brand : s.title;
    return { ...s, title };
  });

  const steps = [
    { t: t("how.s1t"), d: t("how.s1p") },
    { t: t("how.s2t"), d: t("how.s2p") },
    { t: t("how.s3t"), d: t("how.s3p") },
    { t: t("how.s4t"), d: t("how.s4p") },
  ];

  const features = [
    { t: t("feat.f1t"), d: t("feat.f1p"), icon: FeatureIcon.chat },
    { t: t("feat.f2t"), d: t("feat.f2p"), icon: FeatureIcon.edit },
    { t: t("feat.f3t"), d: t("feat.f3p"), icon: FeatureIcon.publish },
    { t: t("feat.f4t"), d: t("feat.f4p"), icon: FeatureIcon.domain },
    { t: t("feat.f5t"), d: t("feat.f5p"), icon: FeatureIcon.chart },
    { t: t("feat.f6t"), d: t("feat.f6p"), icon: FeatureIcon.versions },
  ];

  return (
    <div className="pub flex min-h-screen flex-col">
      {/* ═══ hero — charcoal frame, exactly 30px from every edge ═══ */}
      <div className="hero-wrap">
        <PubNav floating />
        <div className="hero">
          <div className="hero-inner">
            <div className="hero-stage">
              <HeroStage locale={locale} ctaHref={ctaHref} />
              <div className="stage-dots" aria-hidden="true">
                <i></i>
                <i></i>
              </div>
            </div>
          </div>
        </div>
      </div>

      <main className="flex-1">
        {/* ═══ film ═══ */}
        <section className="film-wrap" id="film" aria-labelledby="film-h2">
          <div className="film">
            <div className="film-head">
              <span className="kicker">
                <i></i>
                <span>{t("film.kicker")}</span>
              </span>
              <h2 id="film-h2">{t("film.h2")}</h2>
              <p>{t("film.p")}</p>
            </div>
            <FilmPlayer locale={locale} />
          </div>
        </section>

        {/* ═══ how it works ═══ */}
        <section className="section" id="how">
          <div className="container">
            <div className="sec-head">
              <span className="kicker">
                <i></i>
                <span>{t("how.kicker")}</span>
              </span>
              <h2>{t("how.h2")}</h2>
              <p>{t("how.p")}</p>
            </div>
            <div className="steps">
              {steps.map((s, i) => (
                <div className="step" key={s.t}>
                  <div className="n">{formatNumber(i + 1, numLocale)}</div>
                  <h3>{s.t}</h3>
                  <p>{s.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ═══ features ═══ */}
        <section className="section" id="features">
          <div className="container">
            <div className="sec-head">
              <span className="kicker">
                <i></i>
                <span>{t("feat.kicker")}</span>
              </span>
              <h2>{t("feat.h2")}</h2>
              <p>{t("feat.p")}</p>
            </div>
            <div className="feats">
              {features.map((f) => (
                <div className="feat" key={f.t}>
                  <div className="ic">{f.icon}</div>
                  <h3>{f.t}</h3>
                  <p>{f.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ═══ showcase — real data ═══ */}
        {showcaseRows.length > 0 ? (
          <section className="section" id="showcase">
            <div className="container">
              <div className="sec-head">
                <span className="kicker">
                  <i></i>
                  <span>{t("show.kicker")}</span>
                </span>
                <h2>{t("show.h2")}</h2>
                <p>{t("show.p")}</p>
              </div>
              <div className="shows">
                {showcaseCards.map((s) => (
                  <Link className="show" href={localeUrl(locale, "showcase")} key={s.id}>
                    <div className="th" aria-hidden="true">
                      <div className="bar">
                        <i style={{ background: s.coverGradient }}></i>
                        <em></em>
                        <em style={{ marginInlineStart: "auto", width: "14%" }}></em>
                      </div>
                      <div className="hh">
                        <b></b>
                        <s></s>
                      </div>
                      <div className="bb" style={{ background: s.coverGradient }}></div>
                      <div className="img" style={{ background: "rgba(131,197,242,.35)" }}></div>
                    </div>
                    <div className="meta">
                      <b>{s.title}</b>
                      {platformRoot ? <code>{s.slug}.{platformRoot}</code> : <code>{s.slug}</code>}
                    </div>
                  </Link>
                ))}
              </div>
              <div style={{ textAlign: "center", marginTop: 26 }}>
                <Link href={localeUrl(locale, "showcase")} className="btn btn-sky" style={{ display: "inline-flex" }}>
                  <span>{t("show.viewAll")}</span>
                </Link>
              </div>
            </div>
          </section>
        ) : null}

        {/* ═══ pricing — real data ═══ */}
        <section className="section" id="pricing">
          <div className="container">
            <div className="sec-head">
              <span className="kicker">
                <i></i>
                <span>{t("pr.kicker")}</span>
              </span>
              <h2>{t("pr.h2")}</h2>
              <p>{t("pr.p")}</p>
            </div>
            <PubPlans plans={plans} ctaFixed={session ? "/dashboard/billing" : "/register"} />
          </div>
        </section>

        {/* ═══ CTA band ═══ */}
        <div className="band-wrap">
          <div className="band">
            <div>
              <h2>
                <span>{t("band.h2a")}</span>
                <br />
                <span className="sky">{t("band.h2b")}</span>
              </h2>
              <p>{t("band.p")}</p>
            </div>
            <div>
              <Link href={ctaHref} className="btn btn-sky">
                <span>{t("band.cta")}</span>
              </Link>
              <span className="quiet">{t("band.quiet")}</span>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}

/**
 * Language resolution for the bare "/": remembered cookie → browser languages
 * → admin-configured default (Setting.defaultLocale). 307 via redirect() —
 * Google's guidance for language negotiation redirects.
 */
async function initialLocaleTarget(): Promise<string> {
  const store = await cookies();
  const cookie = store.get("sf_locale")?.value;
  if (cookie && ENABLED_LOCALE_CODES.includes(cookie as SiteLocale)) {
    return localeUrl(cookie, "");
  }
  const h = await headers();
  const fromAccept = localeFromAcceptLanguage(h.get("accept-language"));
  if (fromAccept) return localeUrl(fromAccept, "");
  return localeUrl(await defaultLocale(), "");
}

export async function generateMetadata(): Promise<Metadata> {
  const { t, locale } = await getT();
  return publicPageMetadata({
    locale,
    path: "",
    title: t("seo.home.title"),
    description: t("seo.home.desc"),
  });
}
/* Feature icons — the approved étude's inline SVGs, verbatim. */
const FeatureIcon = {
  chat: (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M3 4.5C3 3.7 3.7 3 4.5 3H15.5C16.3 3 17 3.7 17 4.5V12C17 12.8 16.3 13.5 15.5 13.5H8L4.5 17V13.5H4.5C3.7 13.5 3 12.8 3 12V4.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M6.5 7H13.5M6.5 9.8H10.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
  edit: (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M11.5 3.5L16.5 8.5L8.5 16.5H3.5V11.5L11.5 3.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M9.5 5.5L14.5 10.5" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  ),
  publish: (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M10 3V12M10 3L6.5 6.5M10 3L13.5 6.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path
        d="M4 12.5V15C4 16.1 4.9 17 6 17H14C15.1 17 16 16.1 16 15V12.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  ),
  domain: (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M3 10H17M10 3C12.5 5.5 12.5 14.5 10 17M10 3C7.5 5.5 7.5 14.5 10 17"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  ),
  chart: (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M3.5 16.5V9M8.5 16.5V4.5M13.5 16.5V7.5M16.5 16.5H2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
  versions: (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M4 6C4 4.9 4.9 4 6 4H14C15.1 4 16 4.9 16 6V14C16 15.1 15.1 16 14 16H6C4.9 16 4 15.1 4 14V6Z"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path d="M4 8H16M8 8V16" stroke="currentColor" strokeWidth="1.5" />
      <path d="M10.5 11.5L12 10L10.5 8.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
};
