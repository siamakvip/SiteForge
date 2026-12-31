import type { Metadata } from "next";
import { pageMetaMap, tarife, tarifeNote } from "@/sites/raahedad/content";
import {
  MoshavereForm,
  SiteFooter,
  SiteNav,
  TarifeNote,
} from "@/sites/raahedad/components";

export const metadata: Metadata = pageMetaMap.moshavere;

export default function MoshaverePage() {
  return (
    <>
      <SiteNav />
      <main id="rd-main">
        <div className="u-container page-head">
          <p className="kicker">
            <b>جلسهٔ نخست</b>
            <span>با برآورد مکتوب هزینهٔ بستهٔ دعوی</span>
          </p>
          <h1>رزرو جلسهٔ نخست</h1>
          <p className="lead">
            جلسهٔ نخست جایی است که روایت شما شنیده می‌شود و مسیر، با هزینه و زمانش، مکتوب تحویل
            می‌گیرید. برای رزرو همین فرم را پر کنید؛ تا یک روز کاری برای تأیید وقت تماس می‌گیریم.
          </p>
        </div>

        <section style={{ borderTop: 0, paddingTop: "clamp(24px,4vw,44px)" }}>
          <div className="u-container mosh-grid">
            <div>
              <figure style={{ margin: "0 0 24px" }}>
                <img
                  src="/img/raahedad/meeting.webp"
                  alt="میز جلسات مؤسسه با چند صندلی و مدارک بازشده"
                  width={900}
                  height={675}
                  loading="lazy"
                />
                <figcaption
                  style={{
                    borderTop: "1px solid var(--line)",
                    marginTop: 10,
                    paddingTop: 8,
                    fontSize: 12.5,
                    color: "var(--muted)",
                  }}
                >
                  اتاق جلسات مؤسسه، کریم‌خان زند
                </figcaption>
              </figure>

              <div className="sec-head" style={{ marginBottom: 18 }}>
                <span className="sec-index">۰۱</span>
                <h2>تعرفهٔ جلسات و خدمات</h2>
              </div>
              <div className="table-wrap">
                <table>
                  <caption className="u-visually-hidden">جدول تعرفهٔ جلسات و خدمات مؤسسه</caption>
                  <thead>
                    <tr>
                      <th scope="col">خدمت</th>
                      <th scope="col">مدت</th>
                      <th scope="col">هزینه</th>
                      <th scope="col">توضیح</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tarife.map((t) => (
                      <tr key={t.service}>
                        <td>{t.service}</td>
                        <td>{t.dur}</td>
                        <td>{t.price}</td>
                        <td style={{ color: "var(--muted)", fontSize: 13.5 }}>{t.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <TarifeNote />
            </div>

            <MoshavereForm />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
