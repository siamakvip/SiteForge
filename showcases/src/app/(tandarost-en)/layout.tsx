import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/tandarost/theme.css";

export const metadata: Metadata = {
  title: "Tandarost Clinic",
  description:
    "A multi-specialty clinic in west Tehran; appointments without queues, transparent fees.",
};

export default function TandarostEnRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body>
        <div className="s-tnd">
          <a className="u-skip" href="#tnd-main">
            Skip to main content
          </a>
          {children}
        </div>
      </body>
    </html>
  );
}
