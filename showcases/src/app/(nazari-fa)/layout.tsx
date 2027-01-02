import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/nazari/theme.css";
import "@/sites/nazari/theme.alt.css";

export const metadata: Metadata = {
  title: "Nazari — عکس‌های جاده، آب و گذرهای شبانه",
  description:
    "نظری استودیوی سهراب نظری است؛ عکاس نوردهی بلند در رتردام. سری‌ها، نمایش‌ها و ادیشن‌های چاپ.",
};

export default function NazariFaRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <div className="s-naz">
          <a href="#main" className="u-skip">
            رفتن به محتوا
          </a>
          {children}
        </div>
      </body>
    </html>
  );
}
