import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/arian-motors/theme.css";

export const metadata: Metadata = {
  title: "Arian Motors — used and imported cars with a 180-point inspection sheet",
  description:
    "A used and imported car gallery on the Tehran–Karaj expressway; every car comes with a 180-point inspection sheet and a listed price.",
};

export default function ArianEnRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body>
        <div className="s-arian">{children}</div>
      </body>
    </html>
  );
}
