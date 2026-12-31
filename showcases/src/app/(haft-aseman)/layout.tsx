import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/haft-aseman/theme.css";

export const metadata: Metadata = {
  title: "املاک هفت‌آسمان",
  description: "خرید، فروش و اجارهٔ ملک در پنج محلهٔ شمال تهران؛ با قیمت شفاف روی میز.",
};

export default function HaftAsemanRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <div className="s-haft">{children}</div>
      </body>
    </html>
  );
}
