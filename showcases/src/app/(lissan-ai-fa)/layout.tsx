import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/lissan-ai/theme.css";
import "@/sites/lissan-ai/theme.alt.css";

export const metadata: Metadata = {
  title: "Lissan AI — پاسخ‌های مستند به اسناد خودتان",
  description:
    "Lissan AI جعبه‌ابزار بازیابی‌ای است که از اسناد شما با استناد در سطح صفحه پاسخ می‌دهد و وقتی بازیابی به نتیجه نمی‌رسد، امتناع می‌کند.",
};

export default function LissanFaRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <div className="s-lissan">{children}</div>
      </body>
    </html>
  );
}
