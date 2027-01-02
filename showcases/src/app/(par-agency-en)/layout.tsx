import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/par-agency/theme.css";

export const metadata: Metadata = {
  title: "Par Creative Agency",
  description: "Two-week campaigns, one idea, executed everywhere — Tehran.",
};

export default function ParEnRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body>
        <div className="s-par">
          <a href="#main" className="u-skip">
            Skip to main content
          </a>
          {children}
        </div>
      </body>
    </html>
  );
}
