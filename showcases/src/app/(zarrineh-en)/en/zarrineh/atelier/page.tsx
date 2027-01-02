import type { Metadata } from "next";
import { Reveal } from "@/lib/ui";
import { atelierImages, atelierSteps, designForm, pageMetaMap } from "@/sites/zarrineh/content.en";
import { DesignOrderForm, SiteFooter, SiteNav } from "@/sites/zarrineh/components.en";

export const metadata: Metadata = pageMetaMap.atelier;

export default function AtelierPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container" style={{ padding: "clamp(40px,7vw,80px) 0 24px" }}>
          <h1>The Atelier</h1>
          <p className="lead" style={{ marginTop: 12 }}>
            From your sketch to a numbered piece, in four stages. The first stage takes the most
            time — the stage where nothing has been made yet.
          </p>
        </div>

        {/* CAD → wax → gold */}
        <section style={{ borderTop: "none" }}>
          <div className="u-container">
            <div className="sec-head">
              <h2>How a bespoke piece is made</h2>
              <p>Every commission gets its own mould; no piece is ever cast again from another client's mould.</p>
            </div>
            {atelierSteps.map((s, i) => (
              <Reveal key={s.num} delay={i * 40}>
                <div className="astep">
                  <span className="anum">{s.num}</span>
                  <div>
                    <h3>{s.title}</h3>
                    <p>{s.text}</p>
                    {s.num === "02" ? (
                      <figure className="afigure">
                        <img src={atelierImages.cad.src} alt={atelierImages.cad.alt} loading="lazy" width={900} height={675} />
                        <figcaption>A 3D model of a bespoke ring, before the wax is printed</figcaption>
                      </figure>
                    ) : null}
                    {s.num === "04" ? (
                      <figure className="afigure">
                        <img src={atelierImages.workshop.src} alt={atelierImages.workshop.alt} loading="lazy" width={900} height={675} />
                        <figcaption>The finishing bench; the last check before the serial number is engraved</figcaption>
                      </figure>
                    ) : null}
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Design order form */}
        <section>
          <div className="u-container two-col">
            <div>
              <h2>Bespoke design</h2>
              <p style={{ color: "var(--muted)", marginTop: 12 }}>
                Fill in the form and we will book a sketch session with you. If you have a photo of
                a design you love, or the size of a ring you like, bring it along; the paper and
                pencils are on us.
              </p>
              <p style={{ color: "var(--muted)", marginTop: 10 }}>{designForm.note}</p>
              <p style={{ color: "var(--muted)", marginTop: 10 }}>
                For wedding commissions, place your order more than three weeks before the
                ceremony; the CAD model and its revisions take time.
              </p>
            </div>
            <DesignOrderForm />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
