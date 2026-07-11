import { describe, expect, it } from "vitest";

import generatedCompetitions from "../data/competitions.generated.json";
import {
  canonicalCompetitionFormats,
  deriveDeadlineState,
  evaluateEligibility,
  rankCompetitionFamilies,
  rankCompetitions,
  scoreCompetition,
} from "./matching";
import type { Competition, CompetitionFacets, MatchProfile } from "./types";

const competitionData = generatedCompetitions as unknown as Competition[];

type CompetitionOverrides = Omit<
  Partial<Competition>,
  "category" | "facets" | "nextDeadline" | "prize" | "trust"
> & {
  category?: Partial<Competition["category"]>;
  facets?: Partial<CompetitionFacets>;
  nextDeadline?: Partial<Competition["nextDeadline"]>;
  prize?: Partial<Competition["prize"]>;
  trust?: Partial<Competition["trust"]>;
};

function makeCompetition(overrides: CompetitionOverrides = {}): Competition {
  const base: Competition = {
    id: "example",
    name: "Beispielwettbewerb",
    acronym: null,
    org: "Beispiel e. V.",
    cat: "technik",
    category: {
      id: "technik",
      label: "Technik & Robotik",
      short: "Technik",
      color: "#000000",
      tint: "#ffffff",
    },
    blurb: "Ein Testwettbewerb.",
    tags: ["technik"],
    fitTags: [],
    fitWeights: {},
    kind: "projekt",
    effort: 2,
    effortLabel: "Mittel",
    region: "de",
    regionLabel: "Bundesweit",
    modus: ["solo", "team"],
    modusLabel: "Solo / Team",
    audience: ["schueler"],
    audienceLabel: "Schüler:innen",
    gradeLabel: "Klasse 5–13",
    deadlineLabel: "Termin offen",
    nextDeadline: {
      iso: null,
      daysLeft: null,
      status: "unbekannt",
      label: "Termin offen",
    },
    prize: { label: "Urkunde", types: ["sachpreis"] },
    format: "Projektwettbewerb",
    url: "https://example.org",
    website: "example.org",
    facets: {
      klasseVon: 5,
      klasseBis: 13,
      alterVon: null,
      alterBis: null,
      aufwandStufe: 2,
      bundesland: null,
      formate: ["projekt"],
      kosten: "kostenlos",
      praesenz: ["hybrid"],
      regionScope: "bundesweit",
      reifegrad: ["idee", "konzept", "prototyp", "pilot"],
      themen: ["technik"],
      zielgruppe: ["sek1", "sek2", "oberstufe"],
    },
    funnel: [{ name: "Einreichung" }, { name: "Finale" }],
    participantsTotal: null,
    participantsFinal: null,
    verified: true,
    isVariant: false,
    variantOf: null,
    trust: { geprueft: "2026-06", hatDeadlineDatum: false },
  };

  return {
    ...base,
    ...overrides,
    category: { ...base.category, ...overrides.category },
    facets: { ...base.facets, ...overrides.facets },
    nextDeadline: { ...base.nextDeadline, ...overrides.nextDeadline },
    prize: { ...base.prize, ...overrides.prize },
    trust: { ...base.trust, ...overrides.trust },
  };
}

function makeProfile(overrides: Partial<MatchProfile> = {}): MatchProfile {
  return {
    path: "project",
    interests: [],
    projectTypes: [],
    outcomes: [],
    formats: [],
    ...overrides,
  };
}

describe("eligibility gates", () => {
  it("keeps selection stages out of direct matching and names their route", () => {
    const aimo = competitionData.find(
      (competition) => competition.id === "imo-auswahl",
    )!;
    const result = evaluateEligibility(
      aimo,
      makeProfile({ role: "schueler", grade: 12, interests: ["mathematik"] }),
    );

    expect(result.eligible).toBe(false);
    expect(result.gateReasons.join(" ")).toMatch(/Nur über Qualifikation/);
    expect(result.gateReasons.join(" ")).toMatch(/Mathematik-Olympiade/);
  });

  it("does not confuse an open first round with its later national-team stage", () => {
    const ibo = competitionData.find(
      (competition) => competition.id === "ibo",
    )!;
    const result = evaluateEligibility(
      ibo,
      makeProfile({ role: "schueler", grade: 11, interests: ["biologie"] }),
    );

    expect(result.gateReasons.join(" ")).not.toMatch(
      /Qualifikation|Nationalteam|Nominierung/,
    );
  });

  it("excludes only when a valid class range proves the mismatch", () => {
    const competition = makeCompetition({
      facets: { klasseVon: 9, klasseBis: 13 },
    });
    const result = evaluateEligibility(
      competition,
      makeProfile({ role: "schueler", grade: 5 }),
    );

    expect(result.eligible).toBe(false);
    expect(result.gateReasons.join(" ")).toMatch(/Klasse 9/);
  });

  it("does not hard-gate a contradictory class range", () => {
    const juniorIngShape = makeCompetition({
      facets: { klasseVon: 9, klasseBis: 8, alterVon: null, alterBis: null },
    });

    expect(
      evaluateEligibility(juniorIngShape, makeProfile({ grade: 5 })).eligible,
    ).toBe(true);
  });

  it("allows an alternative age/class track when the two ranges conflict", () => {
    const youthResearchShape = makeCompetition({
      facets: { klasseVon: 1, klasseBis: null, alterVon: 15, alterBis: 21 },
    });

    expect(
      evaluateEligibility(youthResearchShape, makeProfile({ age: 10 }))
        .eligible,
    ).toBe(true);
  });

  it("treats Bundesland as stronger evidence than a mis-derived nationwide scope", () => {
    const nrwCompetition = makeCompetition({
      facets: {
        bundesland: "NRW",
        regionScope: "bundesweit",
      },
    });

    const result = evaluateEligibility(
      nrwCompetition,
      makeProfile({ bundesland: "Bayern" }),
    );
    expect(result.eligible).toBe(false);
    expect(result.gateReasons).toContain(
      "Teilnahme nur in Nordrhein-Westfalen",
    );
  });

  it("uses exact Azubi targeting and blocks confirmed non-free entries", () => {
    const schoolOnlyPaid = makeCompetition({
      audience: ["schueler"],
      facets: { zielgruppe: ["sek1", "sek2"], kosten: "gering" },
    });
    const result = evaluateEligibility(
      schoolOnlyPaid,
      makeProfile({ role: "azubi", cost: "kostenlos" }),
    );

    expect(result.eligible).toBe(false);
    expect(result.gateReasons).toHaveLength(2);
  });

  it("treats reach as a cumulative practical limit", () => {
    const european = makeCompetition({ region: "eu", regionLabel: "EU-weit" });
    expect(
      evaluateEligibility(european, makeProfile({ region: "de" })).eligible,
    ).toBe(false);
    expect(
      evaluateEligibility(european, makeProfile({ region: "eu" })).eligible,
    ).toBe(true);
    expect(
      evaluateEligibility(european, makeProfile({ region: "international" }))
        .eligible,
    ).toBe(true);
  });

  it("keeps unknown cost eligible instead of treating missing data as a no", () => {
    const unknownCost = makeCompetition({ facets: { kosten: "unbekannt" } });
    expect(
      evaluateEligibility(unknownCost, makeProfile({ cost: "kostenlos" }))
        .eligible,
    ).toBe(true);
  });
});

describe("format and semantic scoring", () => {
  it("derives project/task format from kind and facets, not corrupted fit weights", () => {
    const exportedProject = makeCompetition({
      kind: "projekt",
      facets: { formate: ["projekt", "praesentation"] },
      fitTags: ["task_challenge", "logic"],
      fitWeights: { task_challenge: 5, logic: 2 },
    });

    expect(canonicalCompetitionFormats(exportedProject)).toContain(
      "own_project",
    );
    expect(canonicalCompetitionFormats(exportedProject)).not.toContain("tasks");

    const projectResult = scoreCompetition(
      exportedProject,
      makeProfile({ formats: ["own_project"] }),
    );
    const taskResult = scoreCompetition(
      exportedProject,
      makeProfile({ formats: ["tasks"] }),
    );

    expect(
      projectResult.dimensions.find((dimension) => dimension.key === "format")
        ?.score,
    ).toBe(1);
    expect(
      taskResult.dimensions.find((dimension) => dimension.key === "format")
        ?.score,
    ).toBe(0);
  });

  it("ignores the synthetic logic=2 fallback on project records", () => {
    const creativeProject = makeCompetition({
      cat: "kunst",
      category: { id: "kunst", label: "Kunst", short: "Kunst" },
      tags: ["kunst"],
      facets: { themen: ["kunst"] },
      fitTags: ["logic", "task_challenge"],
      fitWeights: { logic: 2, task_challenge: 5 },
    });
    const result = scoreCompetition(
      creativeProject,
      makeProfile({ interests: ["logik"] }),
    );

    expect(
      result.dimensions.find((dimension) => dimension.key === "theme")?.score,
    ).toBe(0);
    expect(result.reasons).toEqual([]);
  });

  it("rewards a multi-axis hardware startup over an unrelated task contest", () => {
    const hardwareStartup = makeCompetition({
      id: "hardware-startup",
      name: "Hardware Startup",
      cat: "technik",
      kind: "projekt",
      tags: ["hardware", "startup"],
      fitTags: [
        "hardware",
        "engineering",
        "prototype",
        "startup",
        "business_model",
        "pitch",
      ],
      fitWeights: {
        hardware: 5,
        engineering: 5,
        prototype: 5,
        startup: 5,
        business_model: 5,
        pitch: 4,
      },
      facets: {
        formate: ["projekt", "pitch", "prototyp"],
        themen: ["technik", "hardware", "startup"],
      },
    });
    const mathTasks = makeCompetition({
      id: "math-tasks",
      name: "Mathe-Aufgaben",
      cat: "mathematik",
      category: { id: "mathematik", label: "Mathematik", short: "Mathematik" },
      kind: "aufgabe",
      tags: ["mathe"],
      fitTags: ["math", "logic", "task_challenge"],
      fitWeights: { math: 5, logic: 4, task_challenge: 5 },
      facets: { formate: ["aufgaben"], themen: ["mathe"] },
    });
    const profile = makeProfile({
      interests: ["technik", "wirtschaft"],
      projectTypes: ["hardware", "startup"],
      outcomes: ["build", "market"],
      formats: ["own_project", "pitch"],
      stage: "prototyp",
      effort: 3,
      mode: "team",
    });

    const ranked = rankCompetitions([mathTasks, hardwareStartup], profile);
    expect(ranked[0].competition.id).toBe("hardware-startup");
    expect((ranked[0].fit ?? 0) - (ranked[1].fit ?? 0)).toBeGreaterThan(0.4);
  });

  it("keeps absolute fit independent of the comparison set", () => {
    const competition = makeCompetition();
    const distractor = makeCompetition({
      id: "distractor",
      cat: "kunst",
      facets: { themen: ["kunst"] },
    });
    const profile = makeProfile({
      interests: ["technik"],
      formats: ["own_project"],
    });

    const direct = scoreCompetition(competition, profile).fit;
    const inList = rankCompetitions([competition, distractor], profile).find(
      (result) => result.competition.id === competition.id,
    )?.fit;
    expect(inList).toBe(direct);
  });
});

describe("explanations and sparse profiles", () => {
  it("derives every reason from a positive scored dimension", () => {
    const result = scoreCompetition(
      makeCompetition({ fitWeights: { hardware: 5, prototype: 4 } }),
      makeProfile({
        interests: ["technik"],
        projectTypes: ["hardware"],
        formats: ["own_project"],
        stage: "prototyp",
        effort: 2,
        mode: "team",
        cost: "kostenlos",
      }),
    );

    expect(result.reasons.length).toBeGreaterThan(0);
    for (const reason of result.reasons) {
      expect(
        result.dimensions.some(
          (dimension) =>
            dimension.detail === reason &&
            dimension.known &&
            dimension.score >= 0.64 &&
            dimension.impact > 0,
        ),
      ).toBe(true);
    }
  });

  it("returns browse mode and no invented percentage when nothing was answered", () => {
    const result = scoreCompetition(
      makeCompetition(),
      makeProfile({ path: "discover" }),
    );
    expect(result.fit).toBeNull();
    expect(result.percent).toBeNull();
    expect(result.tier).toBe("browse");
    expect(result.reasons).toEqual([]);
  });

  it("reports evidence coverage separately for unknown soft fields", () => {
    const result = scoreCompetition(
      makeCompetition({ facets: { kosten: "unbekannt" } }),
      makeProfile({ interests: ["technik"], cost: "kostenlos" }),
    );
    const cost = result.dimensions.find(
      (dimension) => dimension.key === "cost",
    );
    expect(cost?.known).toBe(false);
    expect(cost?.score).toBe(0.5);
    expect(result.coverage).toBeLessThan(1);
    expect(result.reasons).not.toContain("Die Teilnahme ist kostenlos");
  });
});

describe("deadline isolation", () => {
  const now = new Date("2026-07-10T12:00:00Z");

  it("recomputes calendar days from ISO and ignores stored daysLeft", () => {
    const deadline = deriveDeadlineState(
      makeCompetition({
        nextDeadline: { iso: "2026-07-12", daysLeft: 999, status: "bald" },
      }),
      now,
    );

    expect(deadline.daysLeft).toBe(2);
    expect(deadline.status).toBe("soon");
    expect(deadline.urgency).toBeGreaterThan(0.8);
  });

  it("marks past ISO dates closed and never adds deadline urgency to fit", () => {
    const open = makeCompetition({
      nextDeadline: { iso: "2026-07-12", daysLeft: 999, status: "bald" },
    });
    const closed = makeCompetition({
      id: "closed",
      nextDeadline: { iso: "2026-07-01", daysLeft: 2, status: "bald" },
    });
    const profile = makeProfile({
      interests: ["technik"],
      formats: ["own_project"],
    });
    const openResult = scoreCompetition(open, profile, now);
    const closedResult = scoreCompetition(closed, profile, now);

    expect(closedResult.deadlineStatus).toBe("closed");
    expect(closedResult.daysLeft).toBe(-9);
    expect(closedResult.urgency).toBe(-1);
    expect(closedResult.fit).toBe(openResult.fit);
  });

  it("keeps a closed entry behind an actionable result from the same tier", () => {
    const closedPerfect = makeCompetition({
      id: "closed-perfect",
      nextDeadline: { iso: "2026-07-01", status: "bald" },
    });
    const openCrossCategory = makeCompetition({
      id: "open-cross-category",
      cat: "forschung",
      category: { id: "forschung", label: "Forschung", short: "Forschung" },
      fitWeights: { engineering: 5 },
      facets: { themen: ["technik"], formate: ["projekt"] },
      nextDeadline: { iso: "2026-08-01", status: "offen" },
    });
    const profile = makeProfile({
      interests: ["technik"],
      formats: ["own_project"],
    });
    const ranked = rankCompetitions(
      [closedPerfect, openCrossCategory],
      profile,
      now,
    );

    expect(ranked.every((result) => result.tier === "top")).toBe(true);
    expect(scoreCompetition(closedPerfect, profile, now).fit).toBeGreaterThan(
      scoreCompetition(openCrossCategory, profile, now).fit ?? 0,
    );
    expect(ranked[0].competition.id).toBe("open-cross-category");
  });
});

describe("variants and data regressions", () => {
  it("keeps the strongest variant but only one card per family", () => {
    const parent = makeCompetition({
      id: "family",
      name: "Familie",
      kind: "aufgabe",
      facets: { formate: ["aufgaben"] },
    });
    const variant = makeCompetition({
      id: "family-project",
      name: "Familie Projekt",
      variantOf: "family",
      isVariant: true,
      kind: "projekt",
      facets: { formate: ["projekt"] },
    });
    const results = rankCompetitionFamilies(
      [parent, variant],
      makeProfile({ formats: ["own_project"] }),
    );

    expect(results).toHaveLength(1);
    expect(results[0].competition.id).toBe("family-project");
  });

  it("holds the real class-five mathematics gate regression", () => {
    const data = generatedCompetitions as unknown as Competition[];
    const olympiad = data.find(
      (competition) => competition.id === "mathematik-olympiade",
    );
    const bundeswettbewerb = data.find(
      (competition) => competition.id === "bundeswettbewerb-mathematik",
    );
    expect(olympiad).toBeDefined();
    expect(bundeswettbewerb).toBeDefined();

    const profile = makeProfile({
      role: "schueler",
      grade: 5,
      interests: ["mathematik"],
      formats: ["tasks", "quiz"],
      effort: 2,
      mode: "solo",
    });

    expect(scoreCompetition(olympiad as Competition, profile).eligible).toBe(
      true,
    );
    const gated = scoreCompetition(bundeswettbewerb as Competition, profile);
    expect(gated.eligible).toBe(false);
    expect(gated.gateReasons.join(" ")).toMatch(/Klasse 9/);
  });

  it("recognizes a real project despite its exported task_challenge=5", () => {
    const youthResearch = (
      generatedCompetitions as unknown as Competition[]
    ).find((competition) => competition.id === "jugend-forscht");
    expect(youthResearch).toBeDefined();
    expect(youthResearch?.fitWeights.task_challenge).toBe(5);

    const project = scoreCompetition(
      youthResearch as Competition,
      makeProfile({ formats: ["own_project"], interests: ["forschung"] }),
    );
    const tasks = scoreCompetition(
      youthResearch as Competition,
      makeProfile({ formats: ["tasks"], interests: ["forschung"] }),
    );
    expect(
      project.dimensions.find((dimension) => dimension.key === "format")?.score,
    ).toBe(1);
    expect(
      tasks.dimensions.find((dimension) => dimension.key === "format")?.score,
    ).toBe(0);
  });
});

describe("five-profile dataset calibration", () => {
  const data = generatedCompetitions as unknown as Competition[];
  const now = new Date("2026-07-10T12:00:00Z");

  function resultById(
    ranked: ReturnType<typeof rankCompetitionFamilies>,
    id: string,
  ) {
    const index = ranked.findIndex((result) => result.competition.id === id);
    expect(
      index,
      `${id} should be represented after family collapsing`,
    ).toBeGreaterThanOrEqual(0);
    return { result: ranked[index], rank: index + 1 };
  }

  it("P1 keeps suitable class-five math contests high and applies real numeric gates", () => {
    const profile = makeProfile({
      path: "discover",
      role: "schueler",
      grade: 5,
      interests: ["mathe"],
      formats: ["quiz", "tasks"],
    });
    const ranked = rankCompetitionFamilies(data, profile, now);
    const eligible = ranked.filter((result) => result.eligible);

    expect(
      eligible.slice(0, 10).map((result) => result.competition.id),
    ).toContain("kaenguru-der-mathematik");
    const biber = resultById(ranked, "informatik-biber");
    expect(biber.rank).toBeLessThan(25);
    expect(["top", "strong"]).toContain(biber.result.tier);

    for (const gatedId of ["bundeswettbewerb-mathematik", "diercke-wissen"]) {
      const gated = resultById(ranked, gatedId).result;
      expect(gated.eligible).toBe(false);
      expect(gated.gateReasons.join(" ")).toMatch(/Klasse/);
    }
  });

  it("P2 rewards multi-axis hardware/startup entries and suppresses pure math", () => {
    const profile = makeProfile({
      role: "schueler",
      grade: 12,
      interests: ["technik", "wirtschaft"],
      projectTypes: ["sensorik", "wearable", "startup"],
      stage: "prototyp",
      outcomes: ["build", "market"],
      formats: ["own_project", "pitch"],
    });
    const ranked = rankCompetitionFamilies(data, profile, now);

    for (const expectedId of [
      "jugend-forscht",
      "jugend-gruendet",
      "startup-teens-challenge",
      "invent-a-chip",
      "deutscher-cansat-wettbewerb",
    ]) {
      const expected = resultById(ranked, expectedId);
      expect(expected.result.eligible).toBe(true);
      expect(["top", "strong"]).toContain(expected.result.tier);
      expect(expected.rank).toBeLessThan(50);
    }

    expect(
      ranked
        .filter((result) => result.eligible)
        .slice(0, 15)
        .some((result) => result.competition.cat === "mathematik"),
    ).toBe(false);
    for (const mathId of [
      "kaenguru-der-mathematik",
      "bundeswettbewerb-mathematik",
    ]) {
      const math = resultById(ranked, mathId).result;
      expect(math.fit ?? 1).toBeLessThan(0.2);
      expect(math.tier).toBe("weak");
    }

    const climate = resultById(ranked, "climatescience-olympiad");
    const canSat = resultById(ranked, "deutscher-cansat-wettbewerb");
    expect(climate.rank).toBeGreaterThan(canSat.rank);
  });

  it("P3 surfaces accessible research competitions and gates nomination-only stages", () => {
    const profile = makeProfile({
      path: "discover",
      role: "studis",
      interests: ["naturwissenschaft"],
      effort: 3,
      region: "international",
    });
    const ranked = rankCompetitionFamilies(data, profile, now);
    const eligible = ranked.filter((result) => result.eligible);

    expect(
      eligible
        .slice(0, 4)
        .every((result) => result.competition.cat === "forschung"),
    ).toBe(true);
    expect(
      eligible.slice(0, 10).every((result) => (result.fit ?? 0) >= 0.8),
    ).toBe(true);
    for (const expectedId of [
      "international-astronomy-astrophysics-competition",
      "international-chemistry-tournament",
      "international-physics-tournament",
    ]) {
      const expected = resultById(ranked, expectedId);
      expect(expected.result.eligible).toBe(true);
      expect(expected.rank).toBeLessThan(10);
    }
    const eucys = resultById(ranked, "eucys").result;
    expect(eucys.eligible).toBe(false);
    expect(eucys.gateReasons.join(" ")).toMatch(/Nominierung/);
    for (const schoolQuiz of ["kaenguru-der-mathematik", "informatik-biber"]) {
      expect(resultById(ranked, schoolQuiz).result.eligible).toBe(false);
    }
  });

  it("P4 prioritizes core team-language families and leaves MINT contests peripheral", () => {
    const profile = makeProfile({
      path: "discover",
      role: "schueler",
      interests: ["sprache"],
      effort: 2,
      mode: "team",
    });
    const ranked = rankCompetitionFamilies(data, profile, now);
    const firstFive = ranked.filter((result) => result.eligible).slice(0, 5);
    const firstFiveIds = firstFive.map((result) => result.competition.id);

    expect(firstFiveIds).toContain("bundescup-spielend-russisch-lernen");
    expect(firstFiveIds).toContain("team-schule-sprachenfest");
    expect(
      firstFive
        .slice(0, 4)
        .every(
          (result) =>
            result.dimensions.find((dimension) => dimension.key === "theme")
              ?.score === 1,
        ),
    ).toBe(true);

    const debate = resultById(ranked, "jugend-debattiert");
    expect(debate.result.eligible).toBe(true);
    expect(debate.rank).toBeLessThan(40);
    expect(debate.result.fit ?? 0).toBeGreaterThan(0.8);

    for (const mintId of [
      "kaenguru-der-mathematik",
      "bundeswettbewerb-informatik",
    ]) {
      const mint = resultById(ranked, mintId).result;
      expect(mint.fit ?? 1).toBeLessThan(0.5);
      expect(["possible", "weak"]).toContain(mint.tier);
    }
  });

  it("P5 stays score-free and gives current, lower-effort browse options priority", () => {
    const ranked = rankCompetitionFamilies(
      data,
      makeProfile({ path: "discover" }),
      now,
    );
    const firstTen = ranked.filter((result) => result.eligible).slice(0, 10);

    expect(firstTen.every((result) => result.tier === "browse")).toBe(true);
    expect(
      firstTen.every((result) => result.fit == null && result.percent == null),
    ).toBe(true);
    expect(firstTen.every((result) => result.deadlineStatus !== "closed")).toBe(
      true,
    );
    expect(
      firstTen.filter(
        (result) =>
          (result.competition.facets.aufwandStufe ??
            result.competition.effort) === 1,
      ).length,
    ).toBeGreaterThanOrEqual(2);
  });
});
