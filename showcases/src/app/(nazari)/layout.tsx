import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/nazari/theme.css";

export const metadata: Metadata = {
  title: "Nazari — photographs of roads, water, and night crossings",
  description:
    "Nazari is the studio of Sohrab Nazari, a photographer working in long exposure in Rotterdam. Series, exhibitions, and print editions.",
};

export default function NazariRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body>
        <div className="s-naz">
          <a href="#main" className="u-skip">
            Skip to content
          </a>
          {children}
        </div>
      </body>
    </html>
  );
}
