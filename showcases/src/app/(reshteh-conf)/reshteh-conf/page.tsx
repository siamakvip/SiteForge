import type { Metadata } from "next";
import Link from "next/link";
import { toFa } from "@/lib/fa";
import { brand, days, halls, hero, pageMetaMap, sessionsByDay, speakers } from "@/sites/reshteh-conf/content";
import { Countdown, SiteFooter, SiteNav } from "@/sites/reshteh-conf/components";

export const metadata: Metadata = pageMetaMap.home;

export default function HomePage() {
  return (
    <>
      <SiteNav />
      <main>
        {/* Hero — پوستر کنفرانس */}
        <div className="hero">
          <div className="u-container">
            <div className="hero-in">
              <div className="hero-num" aria-hidden="true">
                {toFa("04")}
              </div>
              <div>
                <span className="hero-kicker">{brand.edition} — {brand.focus}</span>
                <h1>
                  {hero.titleA}
                  <br />
                  <span className="t-accent">{hero.titleB}</span>
                </h1>
                <p className="lead hero-lead">{hero.lead}</p>
                <div className="hero-meta">
                  <span>{brand.dates}</span>
                  <span>{brand.place}</span>
                  {brand.stats.map((s) => (
                    <span key={s}>{s}</span>
                  ))}
                </div>
                <div className="hero-cta">
                  <Link href={hero.cta.href} className="btn btn-accent">
                    {hero.cta.label}
                  </Link>
                  <Link href={hero.secondary.href} className="btn btn-line">
                    {hero.secondary.label}
                  </Link>
                </div>
              </div>
            </div>
            <Countdown />
          </div>
        </div>

        {/* نوار صحنه */}
        <figure className="stage-band">
          <img
            src={hero.image.src}
            alt={hero.image.alt}
            width={1344}
            height={768}
            fetchPriority="high"
          />
          <figcaption className="stage-caption">{hero.caption}</figcaption>
        </figure>

        {/* برنامه در یک نگاه */}
        <section className="u-container" style={{ borderBottom: "none" }}>
          <div className="sec-head">
            <h2>برنامه در یک نگاه</h2>
            <Link href="/reshteh-conf/schedule/" className="sec-link">
              تقویم کامل جلسات
            </Link>
          </div>
          <div className="day-grid">
            {days.map((d, i) => {
              const list = sessionsByDay(i as 0 | 1 | 2).slice(0, 3);
              return (
                <div key={d.key} className={i === 0 ? "day-col hot" : "day-col"}>
                  <div className="day-col-head">
                    <h3>
                      {d.label} — {d.date}
                    </h3>
                    <span className="day-hours">{d.hours}</span>
                  </div>
                  {list.map((s) => (
                    <div className="day-row" key={s.id}>
                      <span className="t-time">{s.time}</span>
                      <span>
                        <span className="day-row-title">{s.title}</span>
                        <span className="day-row-sp">{s.speaker}</span>
                      </span>
                    </div>
                  ))}
                  <div className="day-foot">
                    <Link href="/reshteh-conf/schedule/" className="sec-link">
                      {`ادامهٔ ${d.label} در تقویم`}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* سخنران‌های شاخص */}
        <section className="u-container" style={{ borderBottom: "none" }}>
          <div className="sec-head">
            <h2>سخنران‌های شاخص</h2>
            <Link href="/reshteh-conf/speakers/" className="sec-link">
              همهٔ {toFa(12)} سخنران
            </Link>
          </div>
          <div className="sp-list" style={{ marginTop: 0 }}>
            {speakers.slice(0, 4).map((sp) => (
              <div key={sp.name} className={sp.photo ? "sp-row" : "sp-row no-photo"}>
                {sp.photo ? (
                  <img
                    className="sp-photo"
                    src={sp.photo.src}
                    alt={sp.photo.alt}
                    loading="lazy"
                    width={84}
                    height={84}
                  />
                ) : null}
                <div>
                  <span className="sp-name">{sp.name}</span>
                  <br />
                  <span className="sp-track">{sp.track}</span>
                </div>
                <div>
                  <span className="sp-role">{sp.role}</span>
                </div>
                <div className="sp-sessions">
                  <span>{sp.bio}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* سالن‌ها */}
        <section className="u-container" style={{ borderBottom: "none" }}>
          <div className="sec-head">
            <h2>سه سالن، سه حال‌وهوا</h2>
            <Link href="/reshteh-conf/mahal/" className="sec-link">
              مکان و دسترسی
            </Link>
          </div>
          <div className="venue-grid">
            <table className="hall-table">
              <tbody>
                {halls.map((h) => (
                  <tr key={h.id}>
                    <td>
                      <strong style={{ fontWeight: 600 }}>{h.name}</strong>
                      <span style={{ display: "block", color: "var(--muted)", fontSize: 13 }}>
                        {h.cap}
                      </span>
                    </td>
                    <td>{h.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div>
              <p className="lead" style={{ fontSize: "1rem" }}>
                {brand.place}؛ سه سالن با فاصلهٔ سه دقیقه پیاده از هم، تا جابه‌جایی میان جلسات
                برنامه را به‌هم نزند. کارگاه‌های سالن بافت با ثبت‌نام جداگانه و ظرفیت محدود
                برگزار می‌شوند.
              </p>
              <p style={{ marginTop: 12 }}>۱٬۲۰۰ صندلی در سه روز؛ همان ظرفیت واقعی سالن‌ها.</p>
            </div>
          </div>
        </section>

        {/* CTA پایانی */}
        <section className="cta-band" style={{ borderBottom: "none" }}>
          <div className="u-container">
            <h2>صندلی سه‌روزهٔ خود را رزرو کنید</h2>
            <p className="lead">
              سه ردیف بلیت با قیمت شفاف؛ بورسیهٔ دانشجویی هم برای هشتاد نفر با حمایت حامیان.
            </p>
            <div className="hero-cta">
              <Link href="/reshteh-conf/ticket/" className="btn btn-accent">
                دیدن ردیف‌های تیکت
              </Link>
              <Link href="/reshteh-conf/contact/" className="btn btn-line">
                تماس با دبیرخانه
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
