import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/haft-aseman/theme.css";

export const metadata: Metadata = {
  title: "Haft Aseman Realty",
  description:
    "Buying, selling and renting property in five north-Tehran districts; the price, on the table.",
};

export default function HaftAsemanEnRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body>
        <div className="s-haft">{children}</div>
      </body>
    </html>
  );
}
