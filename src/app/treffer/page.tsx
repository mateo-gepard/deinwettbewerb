import type { Metadata } from "next";
import { ResultsClient } from "@/components/results-client";
import { competitions } from "@/lib/data";

export const metadata: Metadata = {
  title: "Deine Treffer",
  description: "Teilnahmebedingungen prüfen und Wettbewerbe nach Interessen, Format, Ziel und Aufwand sortieren.",
};

export default function TrefferPage() {
  return (
    <main id="main-content" className="page-shell page-shell--wide results-page">
      <ResultsClient competitions={competitions} />
    </main>
  );
}
