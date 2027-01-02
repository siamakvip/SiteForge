import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/sabalan-industry/theme.css";

export const metadata: Metadata = {
  title: "Sabalan Industry",
  description: "Manufacturer of packaging and conveyor machinery at Sabalan Industrial Park; since 1999.",
};

export default function SabalanEnRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body>
        <div className="s-sab">
          <a href="#main" className="u-skip">
            Skip to content
          </a>
          {children}
        </div>
      </body>
    </html>
  );
}
