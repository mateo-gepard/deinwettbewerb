import type { Metadata } from "next";
import { RegisterClient } from "@/components/register-client";
import { categories, primaryCompetitions } from "@/lib/data";

export const metadata: Metadata = {
  title: "Wettbewerbsregister",
  description: "Alle Wettbewerbe nach Thema, Aufwand und Arbeitsweise filtern und vergleichen.",
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ thema?: string }>;
}) {
  const { thema } = await searchParams;
  return (
    <main id="main-content" className="page-shell page-shell--wide register-page">
      <header className="register-intro">
        <div>
          <p className="eyebrow">Alle Wettbewerbe</p>
          <h1>Das Wettbewerbs&shy;register.</h1>
        </div>
        <p className="lede">
          Filtere 300 Wettbewerbe nach Thema, Aufwand und Arbeitsweise. Mit deinem Suchpass kannst du zusätzlich
          prüfen, welche davon zu deinen Teilnahmebedingungen und Zielen passen.
        </p>
      </header>
      <RegisterClient competitions={primaryCompetitions} categories={categories} initialCategory={thema} />
    </main>
  );
}
