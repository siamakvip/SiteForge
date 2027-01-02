import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/lib/ui";
import {
  brand,
  contact,
  doctors,
  hero,
  pageMetaMap,
  specialties,
  stepsPath,
  tomanEn,
} from "@/sites/tandarost/content.en";
import { DoctorCard, HomeFaq, SiteFooter, SiteNav } from "@/sites/tandarost/components.en";

export const metadata: Metadata = pageMetaMap.home;

export default function HomePage() {
  const previewDocs = [doctors[0], doctors[2], doctors[4], doctors[6]];

  return (
    <>
      <SiteNav />
      <main id="tnd-main">
        {/* Two-column hero: copy + quick booking card */}
        <div className="u-container hero">
          <div className="hero-copy">
            <span className="kicker">{hero.kicker}</span>
            <h1>
              {hero.titleA}
              <br />
              {hero.titleB}
            </h1>
            <p className="lead">{hero.lead}</p>
            <div className="hero-meta">
              {hero.meta.map((m) => (
                <span key={m}>{m}</span>
              ))}
            </div>
            <div className="hero-actions">
              <Link href="/en/tandarost/nobat/" className="btn btn-solid">
                Book an appointment
              </Link>
              <Link href="/en/tandarost/doctors/" className="btn btn-line">
                Meet the doctors
              </Link>
            </div>
          </div>

          <aside className="quick-card" aria-label="Quick booking">
            <h2>Quick booking</h2>
            <p className="qc-sub">Three steps: specialty, doctor, day and time.</p>
            <ul className="quick-list">
              {brand.promises.map((p) => (
                <li key={p.title}>
                  <span className="p-dot" aria-hidden="true" />
                  <span>
                    <b>{p.title}</b>
                    <br />
                    {p.text}
                  </span>
                </li>
              ))}
            </ul>
            <Link href="/en/tandarost/nobat/" className="btn btn-solid">
              Start booking
            </Link>
            <p className="qc-phone">
              Reception phone: {contact.phone} — Thursdays until 1 pm; closed on Fridays.
            </p>
          </aside>
        </div>

        {/* Hero image */}
        <div className="u-container">
          <figure className="hero-figure">
            <img
              src={hero.image.src}
              alt={hero.image.alt}
              width={1344}
              height={768}
              fetchPriority="high"
            />
            <figcaption>{hero.caption}</figcaption>
          </figure>
        </div>

        {/* Three brand promises */}
        <section className="band">
          <div className="u-container">
            <div className="sec-head">
              <h2>Three rules that have not changed since 2015</h2>
            </div>
            <div className="promises">
              {brand.promises.map((p, i) => (
                <Reveal key={p.title} delay={i * 60}>
                  <div className="promise">
                    <h3>{p.title}</h3>
                    <p>{p.text}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* The three-step path to an appointment */}
        <section className="u-container">
          <div className="sec-head">
            <h2>Three steps to an appointment</h2>
            <p className="lead" style={{ marginTop: 10 }}>
              No phone call and no queue; the whole path takes less than two minutes.
            </p>
          </div>
          <div className="path">
            {stepsPath.map((s, i) => (
              <Reveal key={s.num} delay={i * 60}>
                <div className="path-step">
                  <span className="path-num">{s.num}</span>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Specialties + fee transparency row */}
        <section className="band">
          <div className="u-container spec-split">
            <div>
              <h2>Five specialties under one roof</h2>
              <p className="lead" style={{ marginTop: 12 }}>
                From an internal-medicine visit to a psychotherapy session or fasting sampling; all
                in one building, in one electronic record. Each service&rsquo;s fee is written right
                here, so you know what you pay before your appointment.
              </p>
              <div style={{ display: "flex", gap: 12, marginTop: 22, flexWrap: "wrap" }}>
                <Link href="/en/tandarost/services/" className="btn btn-solid">
                  Services &amp; specialties
                </Link>
                <Link href="/en/tandarost/services/checkup-salaneh/" className="btn btn-line">
                  Annual check-up packages
                </Link>
              </div>
            </div>
            <ul className="fee-rows">
              {specialties.map((s, i) => (
                <li key={s.id}>
                  <span className="fee-n">{i + 1}</span>
                  <span className="fee-t">{s.title}</span>
                  <span className={s.fee ? "fee-p" : "fee-p fee-p-note"}>
                    {s.fee ? tomanEn(s.fee) : "Per the laboratory fee list"}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Doctors */}
        <section className="u-container">
          <div className="sec-head">
            <h2>The clinic&rsquo;s doctors</h2>
            <p className="lead" style={{ marginTop: 10 }}>
              Every doctor&rsquo;s clinic days and consultation fee are known in advance.
            </p>
          </div>
          <div className="docs">
            {previewDocs.map((d, i) => (
              <Reveal key={d.id} delay={i * 50}>
                <DoctorCard d={d} />
              </Reveal>
            ))}
          </div>
          <div style={{ marginTop: 24 }}>
            <Link href="/en/tandarost/doctors/" className="btn btn-ghost">
              All doctors and clinic days
            </Link>
          </div>
        </section>

        {/* Frequently asked questions */}
        <section className="band">
          <div className="u-container">
            <div className="sec-head">
              <h2>Frequently asked questions</h2>
              <p className="lead" style={{ marginTop: 10 }}>
                Fuller answers, together with the fee table, are on the FAQ page.
              </p>
            </div>
            <HomeFaq />
            <div style={{ marginTop: 20 }}>
              <Link href="/en/tandarost/faq-tarife/" className="btn btn-ghost">
                All questions and fees
              </Link>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="cta-band">
          <div className="u-container cta-in">
            <div>
              <h2>This week, or the next?</h2>
              <p className="lead" style={{ marginTop: 8 }}>
                The booking calendar for the next two weeks is open; taken slots are already
                closed.
              </p>
            </div>
            <Link href="/en/tandarost/nobat/" className="btn btn-inverse">
              Book an appointment
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
