import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "./index.css";

export const metadata: Metadata = {
  title: "Showcase Factory — نمونه‌سایت‌های SiteForge",
  description:
    "فهرست همهٔ سایت‌های نمایشی ساخته‌شده با SiteForge: ۲۰ کسب‌وکار کامل با صفحات متعدد و تعامل‌های واقعی.",
};

export default function IndexLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
