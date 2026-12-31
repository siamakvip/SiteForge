import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/ravand-academy/theme.css";

export const metadata: Metadata = {
  title: "آکادمی رَوَند",
  description: "سه مسیر، سیلابس شفاف، بازخورد واقعی؛ دوره‌های آنلاین هشت‌هفته‌ای.",
};

export default function RavandRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <div className="s-rav">{children}</div>
      </body>
    </html>
  );
}
