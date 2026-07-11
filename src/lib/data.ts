import competitionsJson from "@/data/competitions.generated.json";
import type { Competition } from "@/lib/types";

export const competitions = competitionsJson as unknown as Competition[];

export const primaryCompetitions = competitions.filter((competition) => !competition.isVariant);

export const categories = Array.from(
  new Map(primaryCompetitions.map((competition) => [competition.category.id, competition.category])).values(),
);

export function getCompetition(id: string) {
  return competitions.find((competition) => competition.id === id);
}
