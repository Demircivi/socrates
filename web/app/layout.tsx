import type { Metadata } from "next";
import { Barlow, Barlow_Semi_Condensed } from "next/font/google";
import type { ReactNode } from "react";
import { Navigation } from "../components/navigation";
import "./globals.css";

const text = Barlow({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  variable: "--font-text",
});
const label = Barlow_Semi_Condensed({
  subsets: ["latin"],
  weight: "600",
  variable: "--font-label",
});

export const metadata: Metadata = {
  title: "socrates",
  description: "Answers from Siemens security advisories, with their sources",
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${text.variable} ${label.variable}`}>
      <body>
        <header>
          <div className="bar">
            <span className="name">socrates</span>
            <Navigation />
          </div>
        </header>
        <main>{children}</main>
        <footer>
          White cards come only from Siemens security advisories. This site is
          not affiliated with Siemens.
        </footer>
      </body>
    </html>
  );
}
