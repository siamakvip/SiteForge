import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/arian-motors/theme.css";

export const metadata: Metadata = {
  title: "گالری خودرو آریان",
  description: "نمایشگاه خودروهای دست‌دوم و وارداتی در اتوبان تهران–کرج؛ هر خودرو با برگهٔ تست ۱۸۰ نقطه.",
};

export default function ArianRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <div className="s-arian">{children}</div>
      </body>
    </html>
  );
}
