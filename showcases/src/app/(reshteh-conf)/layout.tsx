import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/reshteh-conf/theme.css";

export const metadata: Metadata = {
  title: "کنفرانس رَشته — نسخهٔ چهارم، سخت‌افزار مصرفی، تهران",
  description:
    "کنفرانس حضوری فناوری در تهران؛ ۳۲ جلسه در ۳ سالن و ۸ کارگاه با محور سخت‌افزار مصرفی ایرانی.",
};

export default function ReshtehRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <div className="s-rsh">{children}</div>
      </body>
    </html>
  );
}
