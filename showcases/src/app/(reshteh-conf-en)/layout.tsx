import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/reshteh-conf/theme.css";

export const metadata: Metadata = {
  title: "Reshteh Conference — Fourth Edition, consumer hardware, Tehran",
  description:
    "An in-person tech conference in Tehran; 32 sessions in 3 halls and 8 workshops on Iranian consumer hardware.",
};

export default function ReshtehEnRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body>
        <div className="s-rsh">{children}</div>
      </body>
    </html>
  );
}
