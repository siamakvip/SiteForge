import Link from "next/link";
import type { ShowcaseEntry } from "@/lib/registry";
import { toFa } from "@/lib/fa";

/** Minimal dark catalog shown at "/" of the showcase deployment. */
export function SiteIndex({ items }: { items: ShowcaseEntry[] }) {
  const pageCount = items.reduce((a, s) => a + s.pages.length, 0);
  return (
    <div className="s-index">
      <div className="u-container">
        <header>
          <p className="kick">
            Showcase Factory · {toFa(items.length)} سایت · {toFa(pageCount)} صفحه
          </p>
          <h1>نمونه‌سایت‌های ساخته‌شده با SiteForge</h1>
          <p className="lead">
            هر سایت، یک کسب‌وکار فرضی کامل است با سلیتِ صفحات، تعامل‌های واقعی و هویت بصری مستقل.
            برای دیدن هر نمونه روی کارت بزنید؛ برای سفارش سایت مشابه به <a href="https://burya.ir">burya.ir</a> بروید.
          </p>
        </header>
        <main>
          <nav className="grid" aria-label="فهرست نمونه‌سایت‌ها">
            {items.map((s) => (
              <Link key={s.id} href={s.pages[0] + "/"} className="card">
                <span className="meta">
                  <span className="dot" style={{ background: s.accent }} /> {s.industry} ·{" "}
                  {s.lang === "fa" ? "فارسی" : "English"}
                </span>
                <span className="name">{s.brand}</span>
                <span className="meta">{toFa(s.pages.length)} صفحه</span>
              </Link>
            ))}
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
