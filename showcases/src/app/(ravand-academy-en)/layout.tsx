import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/ravand-academy/theme.css";

export const metadata: Metadata = {
  title: "Ravand Academy",
  description: "Three tracks, a transparent syllabus, real feedback; eight-week online courses.",
};

export default function RavandEnRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body>
        <div className="s-rav">{children}</div>
      </body>
    </html>
  );
}
