import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/harakaat/theme.css";

export const metadata: Metadata = {
  title: "استودیو حرکت",
  description:
    "کلاس‌های ۴۵ دقیقه‌ای قوت، هوازی و موبیلیتی برای شاغلان، در تهران سعادت‌آباد؛ حداکثر ۱۲ نفر در هر کلاس.",
};

export default function HarakaatRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <div className="s-hrk">
          <a href="#main" className="u-skip">
            پرش به محتوا
          </a>
          {children}
        </div>
      </body>
    </html>
  );
}
