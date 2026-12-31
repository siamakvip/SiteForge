import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/noor/theme.css";

export const metadata: Metadata = {
  title: "استودیو معماری نُه",
  description: "بازسازی خانه‌های قدیمی و طراحی فضاهای کوچک در تهران.",
};

export default function NoorRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <div className="s-noor">{children}</div>
      </body>
    </html>
  );
}
