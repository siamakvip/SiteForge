import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { Tabs } from "@/lib/ui";
import { toFa } from "@/lib/fa";
import { brand, feeTable, services } from "@/sites/haft-aseman/content";
import { SiteFooter, SiteNav } from "@/sites/haft-aseman/components";

export const metadata: Metadata = pageMeta({
  site: brand.name,
  title: "خدمات",
  description:
    "خرید و فروش، رهن و اجارهٔ کامل، ارزیابی کتبی و مدیریت املاک در شمال تهران؛ همراه با جدول کارمزد شفاف.",
  lang: "fa",
});

export default function KhadamatPage() {
  return (
    <>
      <SiteNav />
      <main>
        <div className="u-container page-head">
          <p className="kick">خدمات</p>
          <h1>چهار خدمت، چهار فرآیند مکتوب</h1>
          <p className="lead" style={{ marginTop: 10 }}>
            برای هر خدمت، مراحل کار و کارمزدش را از ابتدا می‌نویسیم. هیچ هزینهٔ پیش‌پرداختی نداریم؛ پرداخت فقط
            پس از ثبت معامله یا امضای قرارداد.
          </p>
        </div>

        <section className="u-container sec-tight">
          <Tabs
            label="خدمات هفت‌آسمان"
            listClass="tabs-list"
            tabClass="tab-btn"
            panelClass="svc-panel"
            items={services.map((s) => ({
              id: s.id,
              label: s.title,
              content: (
                <div>
                  <p style={{ color: "var(--muted)", fontSize: 15 }}>{s.intro}</p>
                  <div className="steps">
                    {s.steps.map((st, j) => (
                      <div key={st.t} className="step">
                        <p className="step-num">{toFa(j + 1)}</p>
                        <h4>{st.t}</h4>
                        <p>{st.d}</p>
                      </div>
                    ))}
                  </div>
                  <div className="ok-note" style={{ marginTop: 20 }}>
                    <p>{s.note}</p>
                  </div>
                </div>
              ),
            }))}
          />
        </section>

        <section className="u-container sec-tight" style={{ paddingBottom: 64 }}>
          <div className="sec-head">
            <div>
              <p className="kick">کارمزد</p>
              <h2>جدول کارمزد شفاف</h2>
            </div>
          </div>
          <table className="fee-table">
            <tbody>
              {feeTable.map(([k, v]) => (
                <tr key={k}>
                  <td>{k}</td>
                  <td>{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="form-hint" style={{ marginTop: 10 }}>
            کارمزد ارزیابی به معامله گره نمی‌خورد؛ اگر ارزیابی ما مبنای معامله شد، مبلغش از کارمزد فروش کسر
            می‌شود.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
