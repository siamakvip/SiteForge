import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/afaq-university/theme.css";

export const metadata: Metadata = {
  title: "Afaq University",
  description: "Four faculties, small research done deeply; a non-profit university in Isfahan.",
};

export default function AfaqEnRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body>
        <div className="s-afaq">
          <a className="u-skip" href="#main">
            Skip to content
          </a>
          <div className="mast-rule" aria-hidden="true" />
          {children}
        </div>
      </body>
    </html>
  );
}
