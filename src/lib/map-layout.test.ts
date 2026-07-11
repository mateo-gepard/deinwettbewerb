import { describe, expect, it } from "vitest";

import generatedCompetitions from "../data/competitions.generated.json";
import {
  MAP_LAYOUT_MIN_GAP,
  MAP_LAYOUT_PREFERRED_GAP,
  deriveCompetitionMapSignals,
  layoutMapMarkers,
  type MapLayoutPosition,
} from "./map-layout";
import type { Competition } from "./types";

const primaryCompetitions = (generatedCompetitions as unknown as Competition[]).filter(
  (competition) => !competition.isVariant,
);
const sample = primaryCompetitions.slice(0, 90);

function sortedPositions(positions: MapLayoutPosition[]) {
  return [...positions].sort((first, second) => first.id.localeCompare(second.id));
}

function minimumDistance(positions: MapLayoutPosition[]) {
  let minimum = Number.POSITIVE_INFINITY;
  for (let first = 0; first < positions.length; first += 1) {
    for (let second = first + 1; second < positions.length; second += 1) {
      minimum = Math.min(
        minimum,
        Math.hypot(
          positions[first].x - positions[second].x,
          positions[first].y - positions[second].y,
        ),
      );
    }
  }
  return minimum;
}

function competitionWithWorkflow(
  id: string,
  kind: Competition["kind"],
  formate: string[],
  reifegrad: string[],
): Competition {
  const base = primaryCompetitions[0];
  return {
    ...base,
    id,
    kind,
    effort: 2,
    facets: {
      ...base.facets,
      aufwandStufe: 2,
      formate,
      reifegrad,
    },
    funnel: [{ name: "Start" }, { name: "Arbeit" }, { name: "Finale" }],
  };
}

describe("layoutMapMarkers", () => {
  it("is deterministic and independent of input ordering", () => {
    const first = sortedPositions(layoutMapMarkers(sample, 960, 700));
    const second = sortedPositions(layoutMapMarkers(sample, 960, 700));
    const reversed = sortedPositions(layoutMapMarkers([...sample].reverse(), 960, 700));

    expect(second).toEqual(first);
    expect(reversed).toEqual(first);
  });

  it("keeps every marker inside the plot bounds", () => {
    const width = 960;
    const height = 700;
    const positions = layoutMapMarkers(sample, width, height);

    expect(positions).toHaveLength(sample.length);
    for (const position of positions) {
      expect(Number.isFinite(position.x)).toBe(true);
      expect(Number.isFinite(position.y)).toBe(true);
      expect(position.x).toBeGreaterThanOrEqual(0);
      expect(position.x).toBeLessThanOrEqual(width);
      expect(position.y).toBeGreaterThanOrEqual(0);
      expect(position.y).toBeLessThanOrEqual(height);
    }
  });

  it("uses collision-free preferred and adaptive grid spacing", () => {
    const roomy = layoutMapMarkers(sample, 960, 700);
    const compact = layoutMapMarkers(sample, 360, 300);

    expect(minimumDistance(roomy)).toBeGreaterThanOrEqual(MAP_LAYOUT_PREFERRED_GAP - 1e-7);
    expect(minimumDistance(compact)).toBeGreaterThanOrEqual(MAP_LAYOUT_MIN_GAP - 1e-7);
    expect(minimumDistance(compact)).toBeLessThan(MAP_LAYOUT_PREFERRED_GAP);
  });

  it("places business and project workflows above prescribed tasks", () => {
    const task = competitionWithWorkflow(
      "task",
      "aufgabe",
      ["aufgaben", "quiz"],
      ["keine_idee", "idee"],
    );
    const project = competitionWithWorkflow(
      "project",
      "projekt",
      ["projekt", "kreativ", "praesentation"],
      ["idee", "konzept", "prototyp"],
    );
    const business = competitionWithWorkflow(
      "business",
      "business",
      ["projekt", "pitch", "praesentation"],
      ["konzept", "prototyp", "pilot"],
    );

    const taskSignals = deriveCompetitionMapSignals(task);
    const projectSignals = deriveCompetitionMapSignals(project);
    const businessSignals = deriveCompetitionMapSignals(business);
    expect(projectSignals.autonomy).toBeGreaterThan(taskSignals.autonomy);
    expect(businessSignals.autonomy).toBeGreaterThan(taskSignals.autonomy);

    const positions = new Map(
      layoutMapMarkers([task, project, business], 900, 600).map((position) => [
        position.id,
        position,
      ]),
    );
    expect(positions.get("project")?.y).toBeLessThan(positions.get("task")?.y ?? 0);
    expect(positions.get("business")?.y).toBeLessThan(positions.get("task")?.y ?? 0);
  });
});
