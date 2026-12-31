import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/sarmaye-negar/theme.css";

export const metadata: Metadata = {
  title: "سرمایه‌نگار",
  description: "مشاور مستقل سرمایه‌گذاری، دستمزدی، بدون فروش محصول.",
};

export default function SarmayeNegarRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <div className="s-sar">{children}</div>
      </body>
    </html>
  );
}
