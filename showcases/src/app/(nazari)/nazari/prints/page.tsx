import type { Metadata } from "next";
import Link from "next/link";
import { PrintsForm, SiteFooter, SiteNav } from "@/sites/nazari/components";
import { pageMetaMap, prints, printsCopy } from "@/sites/nazari/content";

export const metadata: Metadata = pageMetaMap.prints;

export default function PrintsPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <header className="u-container page-head">
          <h1>Prints</h1>
          <p className="lead" style={{ marginTop: 16 }}>
            {printsCopy.lead}
          </p>
        </header>

        <section className="u-container" aria-label="Edition table">
          <table className="ed-table">
            <thead>
              <tr>
                <th scope="col">Title</th>
                <th scope="col">Size</th>
                <th scope="col">Edition</th>
                <th scope="col" style={{ textAlign: "right" }}>
                  Price
                </th>
              </tr>
            </thead>
            <tbody>
              {prints.map((p) => (
                <tr key={p.title}>
                  <td className="ed-title">{p.title}</td>
                  <td>{p.size}</td>
                  <td className="ed-dim">{p.edition}</td>
                  <td className="ed-price">{p.price}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ marginTop: 22 }}>
            {printsCopy.notes.map((n, i) => (
              <p className="fine" key={i} style={{ marginBottom: 6 }}>
                {n}
              </p>
            ))}
          </div>
        </section>

        <section className="u-container sec" aria-label="Print inquiry">
          <div className="sec-head">
            <h2>Inquiry</h2>
          </div>
          <p className="sec-lead" style={{ marginBottom: 24 }}>
            Name the photograph and the size, and the studio replies with availability, payment, and
            shipping.
          </p>
          <PrintsForm />
        </section>

        <section className="u-container" style={{ paddingBottom: 64 }}>
          <div className="cta-row" style={{ marginTop: 0 }}>
            <Link href="/nazari/series/salt-roads/" className="btn">
              Salt Roads
            </Link>
            <Link href="/nazari/series/night-ferries/" className="btn">
              Night Ferries
            </Link>
            <Link href="/nazari/contact/" className="btn">
              Contact
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
