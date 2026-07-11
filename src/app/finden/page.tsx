import type { Metadata } from "next";
import { FindingClient } from "@/components/finding-client";
import { primaryCompetitions } from "@/lib/data";

export const metadata: Metadata = {
  title: "Passenden Wettbewerb finden",
  description: "Erstelle deinen transparenten Suchpass für passende Wettbewerbe.",
};

export default async function FindenPage({
  searchParams,
}: {
  searchParams: Promise<{ weg?: string }>;
}) {
  const { weg } = await searchParams;
  const initialPath = weg === "projekt" ? "project" : "discover";
  return (
    <main id="main-content" className="finder-page">
      <FindingClient initialPath={initialPath} competitions={primaryCompetitions} />
    </main>
  );
}
