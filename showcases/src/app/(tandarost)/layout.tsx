import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/tandarost/theme.css";

export const metadata: Metadata = {
  title: "کلینیک تندرست",
  description: "کلینیک چندتخصصی در غرب تهران؛ نوبت بدون صف، هزینهٔ شفاف.",
};

export default function TandarostRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <div className="s-tnd">
          <a className="u-skip" href="#tnd-main">
            پرش به محتوای اصلی
          </a>
          {children}
        </div>
      </body>
    </html>
  );
}
