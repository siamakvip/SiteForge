import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/kajestan/theme.css";

export const metadata: Metadata = {
  title: "اقامتگاه بوتیک کاج‌ستان",
  description: "دوازده اتاق چوبی در دل جنگل کاج، سه کیلومتر تا دریا؛ نمک‌آبرود، مازندران.",
};

export default function KajestanRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <div className="s-kaj">
          <a href="#main" className="u-skip">
            پرش به محتوا
          </a>
          {children}
        </div>
      </body>
    </html>
  );
}
