import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/afaq-university/theme.css";

export const metadata: Metadata = {
  title: "دانشگاه آفاق",
  description: "چهار دانشکده، پژوهش کوچک اما عمیق؛ دانشگاه غیرانتفاعی در اصفهان.",
};

export default function AfaqRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <div className="s-afaq">
          <a className="u-skip" href="#main">
            پرش به محتوا
          </a>
          <div className="mast-rule" aria-hidden="true" />
          {children}
        </div>
      </body>
    </html>
  );
}
