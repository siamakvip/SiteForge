import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/raahedad/theme.css";

export const metadata: Metadata = {
  title: "Raah-e Dad Law Institute — Real Estate & Commercial Contracts, Tehran",
  description:
    "Real estate and commercial contract counsel in Tehran; the first meeting comes with a written estimate of your case-package cost.",
};

export default function RaahedadEnRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body>
        <div className="s-rd">
          <a href="#rd-main" className="u-skip">
            Skip to content
          </a>
          {children}
        </div>
      </body>
    </html>
  );
}
