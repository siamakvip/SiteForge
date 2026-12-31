import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/mehr-namak/theme.css";

export const metadata: Metadata = {
  title: "رستوران مِهر و نمک",
  description: "خانهٔ قدیمی سرچشمه، منوی ۱۸ غذایی از دفترچهٔ مادربزرگ؛ رستوران سنتی‌ومدرن با دو شعبه در تهران.",
};

export default function MehrNamakLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <div className="s-mehrn">{children}</div>
      </body>
    </html>
  );
}
