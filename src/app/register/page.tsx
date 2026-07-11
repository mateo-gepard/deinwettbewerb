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
          <h1>Wettbewerbs&shy;register</h1>
        </div>
        <p className="lede">
          Filtere nach Thema, Aufwand und Arbeitsweise oder öffne eine Wettbewerbsakte direkt in der Karte.
        </p>
      </header>
      <RegisterClient competitions={primaryCompetitions} categories={categories} initialCategory={thema} />
    </main>
  );
}
