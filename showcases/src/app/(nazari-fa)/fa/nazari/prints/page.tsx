import type { Metadata } from "next";
import Link from "next/link";
import { PrintsForm, SiteFooter, SiteNav } from "@/sites/nazari/components.fa";
import { pageMetaMap, prints, printsCopy, sizeFa, tomanFa } from "@/sites/nazari/content.fa";
import { toFa } from "@/lib/fa";

export const metadata: Metadata = pageMetaMap.prints;

export default function PrintsPage() {
  return (
    <>
      <SiteNav />
      <main id="main">
        <header className="u-container page-head">
          <h1>چاپ‌ها</h1>
          <p className="lead" style={{ marginTop: 16 }}>
            {printsCopy.lead}
          </p>
        </header>

        <section className="u-container" aria-label="جدول تیراژ">
          <table className="ed-table">
            <thead>
              <tr>
                <th scope="col">عنوان</th>
                <th scope="col">اندازه</th>
                <th scope="col">تیراژ</th>
                <th scope="col" style={{ textAlign: "right" }}>
                  قیمت
                </th>
              </tr>
            </thead>
            <tbody>
              {prints.map((p) => (
                <tr key={p.title}>
                  <td className="ed-title">{p.title}</td>
                  <td>{sizeFa(p.size)}</td>
                  <td className="ed-dim">{`${toFa(p.edition)} نسخه`}</td>
                  <td className="ed-price">{tomanFa(p.price)}</td>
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

        <section className="u-container sec" aria-label="استعلام چاپ">
          <div className="sec-head">
            <h2>استعلام</h2>
          </div>
          <p className="sec-lead" style={{ marginBottom: 24 }}>
            عکس و اندازه را انتخاب کنید؛ استودیو دربارهٔ موجودی، پرداخت و ارسال پاسخ می‌دهد.
          </p>
          <PrintsForm />
        </section>

        <section className="u-container" style={{ paddingBottom: 64 }}>
          <div className="cta-row" style={{ marginTop: 0 }}>
            <Link href="/fa/nazari/series/salt-roads/" className="btn">
              جاده‌های نمک
            </Link>
            <Link href="/fa/nazari/series/night-ferries/" className="btn">
              کشتی‌های شبانه
            </Link>
            <Link href="/fa/nazari/contact/" className="btn">
              تماس
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
