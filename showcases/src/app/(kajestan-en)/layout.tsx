import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/kajestan/theme.css";

export const metadata: Metadata = {
  title: "Kajestan Boutique Lodge",
  description:
    "Twelve wooden rooms in the heart of a pine forest, three kilometres from the sea; Namak Abrud, Mazandaran.",
};

export default function KajestanEnRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body>
        <div className="s-kaj">
          <a href="#main" className="u-skip">
            Skip to content
          </a>
          {children}
        </div>
      </body>
    </html>
  );
}
