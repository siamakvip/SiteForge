import Link from "next/link";
import type { ShowcaseEntry } from "@/lib/registry";
import { ALT_TREES, altTreeOf } from "@/lib/alt-trees";
import { toFa } from "@/lib/fa";

/** Minimal dark catalog shown at "/" of the showcase deployment.
 * Since 0.20.0 every demo is bilingual: each card links the native tree and
 * the translated one (fa sites → /en/<id>/, en sites → /fa/<id>/). */
export function SiteIndex({ items }: { items: ShowcaseEntry[] }) {
  const pageCount = items.reduce((a, s) => a + s.pages.length, 0);
  const altCount = ALT_TREES.reduce((a, t) => a + t.pages.length, 0);
  return (
    <div className="s-index">
      <div className="u-container">
        <header>
          <p className="kick">
            Showcase Factory · {toFa(items.length)} سایت دوزبانه · {toFa(pageCount + altCount)} صفحه در دو زبان
          </p>
          <h1>نمونه‌سایت‌های ساخته‌شده با SiteForge</h1>
          <p className="lead">
            هر سایت، یک کسب‌وکار فرضی کامل است با سلیتِ صفحات، تعامل‌های واقعی و هویت بصری مستقل —
            به فارسی و انگلیسی. برای دیدن هر نمونه روی کارت بزنید؛ برای سفارش سایت مشابه به{" "}
            <a href="https://burya.ir">burya.ir</a> بروید.
          </p>
        </header>
        <main>
          <nav className="grid" aria-label="فهرست نمونه‌سایت‌ها">
            {items.map((s) => {
              const alt = altTreeOf(s.id);
              return (
                <div key={s.id} className="card" style={{ display: "flex", flexDirection: "column" }}>
                  <Link href={s.pages[0] + "/"} style={{ display: "contents" }}>
                    <span className="meta">
                      <span className="dot" style={{ background: s.accent }} /> {s.industry} ·{" "}
                      {s.lang === "fa" ? "فارسی" : "English"}
                    </span>
                    <span className="name">{s.brand}</span>
                    <span className="meta">{toFa(s.pages.length)} صفحه</span>
                  </Link>
                  {alt ? (
                    <Link
                      href={alt.pages[0] + "/"}
                      className="meta"
                      style={{
                        marginTop: 10,
                        borderTop: "1px solid rgba(255,255,255,.14)",
                        paddingTop: 10,
                        color: "rgba(255,255,255,.72)",
                      }}
                    >
                      {alt.lang === "en" ? "English version ↗" : "نسخهٔ فارسی ↗"}
                    </Link>
                  ) : null}
                </div>
              );
            })}
          </nav>
        </main>
        <footer>
          <p>
            سایت‌های نمایشی — همهٔ نام‌ها و اعداد فرضی‌اند. ساخته‌شده با{" "}
            <a href="https://burya.ir">SiteForge</a>.
          </p>
        </footer>
      </div>
    </div>
  );
}
