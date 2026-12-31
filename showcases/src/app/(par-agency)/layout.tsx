import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/par-agency/theme.css";

export const metadata: Metadata = {
  title: "آژانس خلاقیت پَر",
  description: "کمپین‌های دو هفته‌ای، یک ایده، اجرای همه‌جا — تهران.",
};

export default function ParRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <div className="s-par">
          <a href="#main" className="u-skip">
            رفتن به محتوای اصلی
          </a>
          {children}
        </div>
      </body>
    </html>
  );
}
