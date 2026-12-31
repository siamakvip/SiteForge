import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/rokh-studio/theme.css";

export const metadata: Metadata = {
  title: "استودیو طراحی «رُخ»",
  description: "برندینگ و دیجیتال‌پروداکت به روش ایندکس — تهران.",
};

export default function RokhRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <div className="s-rokh">
          <div className="gridlines" aria-hidden="true">
            {Array.from({ length: 12 }, (_, i) => (
              <span key={i} />
            ))}
          </div>
          <a className="u-skip" href="#rokh-main">
            پرش به محتوا
          </a>
          {children}
        </div>
      </body>
    </html>
  );
}
