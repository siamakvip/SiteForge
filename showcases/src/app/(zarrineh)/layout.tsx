import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/zarrineh/theme.css";

export const metadata: Metadata = {
  title: "جواهرات زرینه",
  description: "کارگاه جواهرات سه‌نسلی در بازار طلای تهران؛ هر قطعه با سری‌نمبر و شناسنامهٔ ماتری.",
};

export default function ZarrinehLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <div className="s-zar">{children}</div>
      </body>
    </html>
  );
}
