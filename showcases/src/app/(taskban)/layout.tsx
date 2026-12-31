import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/taskban/theme.css";

export const metadata: Metadata = {
  title: "تسک‌بان — مدیریت کار تیمی به فارسی، راه‌اندازی در ۴ دقیقه",
  description:
    "تسک‌بان ابزار مدیریت کار تیمی برای گروه‌های ۵ تا ۵۰ نفره است؛ لیست، کانبان و گزارش در یک صفحه، با قیمت به تومان و درگاه ایرانی.",
};

export default function TaskbanRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <div className="s-tsk">{children}</div>
      </body>
    </html>
  );
}
