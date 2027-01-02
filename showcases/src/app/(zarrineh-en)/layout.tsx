import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/zarrineh/theme.css";

export const metadata: Metadata = {
  title: "Zarrineh Jewelry",
  description:
    "A three-generation jewelry workshop in Tehran's gold bazaar; every piece with a serial number and a certified dossier.",
};

export default function ZarrinehEnRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body>
        <div className="s-zar">{children}</div>
      </body>
    </html>
  );
}
