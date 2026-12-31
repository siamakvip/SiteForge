import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/sabalan-industry/theme.css";

export const metadata: Metadata = {
  title: "صنعت‌گستر سبلان",
  description: "سازندهٔ ماشین‌آلات بسته‌بندی و نوار نقاله در شهرک صنعتی سبلان؛ از ۱۳۷۸.",
};

export default function SabalanRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <div className="s-sab">
          <a href="#main" className="u-skip">
            پرش به محتوا
          </a>
          {children}
        </div>
      </body>
    </html>
  );
}
