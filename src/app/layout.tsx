import type { Metadata } from "next";
import { Bricolage_Grotesque, Inter } from "next/font/google";
import { AppShell } from "@/components/app-shell";
import "./globals.css";

const display = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  display: "swap",
});

const text = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://deinwettbewerb.de"),
  title: {
    default: "DeinWettbewerb — Finde, was zu dir passt",
    template: "%s — DeinWettbewerb",
  },
  description:
    "300 Wettbewerbe für Schüler:innen, Studierende, Azubis und junge Erwachsene — verständlich, transparent und passend zu dir.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="de" className={`${display.variable} ${text.variable}`}>
      <body>
        <a className="skip-link" href="#main-content">
          Zum Inhalt springen
        </a>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
