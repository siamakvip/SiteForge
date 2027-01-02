import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/rokh-studio/theme.css";

export const metadata: Metadata = {
  title: "Rokh Studio",
  description: "Branding and digital product, index-first — Tehran.",
};

export default function RokhEnRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body>
        <div className="s-rokh">
          <div className="gridlines" aria-hidden="true">
            {Array.from({ length: 12 }, (_, i) => (
              <span key={i} />
            ))}
          </div>
          <a className="u-skip" href="#rokh-main">
            Skip to content
          </a>
          {children}
        </div>
      </body>
    </html>
  );
}
