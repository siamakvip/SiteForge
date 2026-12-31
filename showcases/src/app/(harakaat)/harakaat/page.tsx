import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import { toFa } from "@/lib/fa";
import { Reveal } from "@/lib/ui";
import {
  classes,
  contactInfo,
  levelOrder,
  rules,
  slotCountFor,
  slotsByDay,
  stats,
} from "@/sites/harakaat/content";
import { Hero, SiteFooter, SiteNav } from "@/sites/harakaat/components";

export const metadata: Metadata = pageMeta({
  site: "استودیو حرکت",
  title: "کلاس‌های ۴۵ دقیقه‌ای قوت، هوازی و موبیلیتی",
  description:
    "استودیو حرکت؛ دو سالن در سعادت‌آباد تهران، کلاس‌های گروهی حداکثر ۱۲ نفره، هفت روز در هفته از ۶:۳۰ تا ۲۱:۰۰.",
  lang: "fa",
  ogImage: "/img/harakaat/hero-class.webp",
});

export default function HomePage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <Hero />

        <div className="u-container" style={{ marginTop: "clamp(28px, 4vw, 48px)" }}>
          <div className="stats">
            {stats.map((s) => (
              <div className="stat" key={s.label}>
                <b>{s.n}</b>
                <span>{s.label}</span>
              </div>
            ))}
          </div>
        </div>

        <section className="u-container no-line">
          <div className="sec-head">
            <h2>برنامهٔ هفتگی</h2>
            <Link href="/harakaat/schedule/" className="sec-link">
              همهٔ روزها و رزرو آنلاین
            </Link>
          </div>
          <div className="tbl-wrap">
            <table className="sched-table">
              <thead>
                <tr>
                  <th scope="col">ساعت</th>
                  <th scope="col">کلاس</th>
                  <th scope="col">مربی</th>
                  <th scope="col">سالن</th>
                </tr>
              </thead>
              <tbody>
                {slotsByDay[0].map((s) => (
                  <tr key={s.key}>
                    <td className="t-time">{s.time}</td>
                    <td>{s.className}</td>
                    <td className="t-muted">{s.coach}</td>
                    <td className="t-muted">{s.room}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="tbl-note">
            نمونهٔ روز شنبه؛ ظرفیت هر کلاس ۱۲ نفر و رزرو تا دو ساعت قبل از شروع است. برنامهٔ روزهای
            دیگر و رزرو آنلاین در صفحهٔ برنامه.
          </p>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>کلاس‌ها</h2>
            <Link href="/harakaat/classes/" className="sec-link">
              همهٔ کلاس‌ها و فیلتر سطح
            </Link>
          </div>
          <div>
            {classes.map((c, i) => (
              <Reveal key={c.id} delay={i * 30}>
                <div className="crow">
                  <span className="crow-idx">{toFa(String(i + 1).padStart(2, "0"))}</span>
                  <div>
                    <p className="crow-name">{c.name}</p>
                    <p className="crow-focus">{c.focus}</p>
                  </div>
                  <div className="crow-meta">
                    <span>
                      {c.type} — مربی {c.coach}
                    </span>
                    <span className="dots">
                      <span className="dotset" role="img" aria-label={`سطح ${c.level}`}>
                        {levelOrder.map((l, li) => (
                          <i
                            key={l}
                            className={li <= levelOrder.indexOf(c.level) ? "dot on" : "dot"}
                          />
                        ))}
                      </span>
                      {c.level} · {toFa(slotCountFor(c.name))} شیفته در هفته
                    </span>
                  </div>
                  <div className="crow-action">
                    {c.detailHref ? (
                      <Link href={c.detailHref} className="crow-link">
                        ساختار جلسه
                      </Link>
                    ) : (
                      <span className="t-muted">روزهای برگزاری در برنامه</span>
                    )}
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="u-container">
          <div className="sec-head">
            <h2>فضا و قواعد سالن</h2>
          </div>
          <div className="splits">
            <figure className="fig">
              <img
                src={contactInfo.image.src}
                alt={contactInfo.image.alt}
                loading="lazy"
                width={900}
                height={675}
              />
              <figcaption>{contactInfo.image.caption}</figcaption>
            </figure>
            <div>
              <p className="lead" style={{ marginBottom: 22 }}>
                سالن یک برای وزنهٔ آزاد و روئر است و سالن دو برای موبیلیتی و کشش؛ کفپوش لاستیکی،
                سقف بلند و صدای جدا برای هر سالن. همین قواعد ساده، نظم کلاس‌ها را نگه می‌دارد.
              </p>
              {rules.map((r) => (
                <div className="rule" key={r.n}>
                  <span className="rule-n">{r.n}</span>
                  <div>
                    <h3>{r.title}</h3>
                    <p>{r.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="cta-band">
          <div className="u-container">
            <h2>جلسهٔ آزمایشی، یک بار برای هر نفر</h2>
            <p className="lead" style={{ marginTop: 10 }}>
              ۴۵ دقیقه یکی از کلاس‌ها را با مربی همان شیفته تمرین کنید و بعد دربارهٔ پلن تصمیم
              بگیرید.
            </p>
            <div className="hero-cta">
              <Link href="/harakaat/contact/" className="btn btn-solid">
                ثبت جلسهٔ آزمایشی
              </Link>
              <Link href="/harakaat/plans/" className="btn btn-line">
                مقایسهٔ پلن‌ها
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
