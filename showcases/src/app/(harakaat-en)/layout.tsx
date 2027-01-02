import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/harakaat/theme.css";

export const metadata: Metadata = {
  title: "Harakaat Studio",
  description:
    "45-minute strength, cardio and mobility classes for working professionals, in Saadat Abad, Tehran; a maximum of 12 people per class.",
};

export default function HarakaatEnRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body>
        <div className="s-hrk">
          <a href="#main" className="u-skip">
            Skip to content
          </a>
          {children}
        </div>
      </body>
    </html>
  );
}
