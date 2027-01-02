import type { Metadata } from "next";
import "@/styles/fonts.css";
import "@/styles/base.css";
import "@/sites/taskban/theme.css";

export const metadata: Metadata = {
  title: "Taskban — team task management in Persian, live in 4 minutes",
  description:
    "Taskban is team task management for groups of 5 to 50: list, board and reporting on one screen — priced in tomans, with an Iranian payment gateway.",
};

export default function TaskbanEnRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body>
        <div className="s-tsk">{children}</div>
      </body>
    </html>
  );
}
