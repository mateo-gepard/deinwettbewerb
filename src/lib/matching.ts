import {
  BUNDESLAND_ALIASES,
  BUNDESLAND_LABELS,
  CROSS_CATEGORY_INTEREST_CAP,
  DIMENSION_CONFIG,
  FIT_WEIGHT_STRENGTH,
  FORMAT_ADJACENCY,
  FORMAT_LABELS,
  FORMAT_TOKEN_GROUPS,
  GRADE_AGE_TOLERANCE,
  GRADE_TO_AGE_OFFSET,
  IGNORED_FIT_WEIGHT_TAGS,
  INTEREST_SIGNALS,
  MIN_RELIABLE_FIT_WEIGHT,
  MISSING_EVIDENCE_PENALTY,
  OUTCOME_SIGNALS,
  PROFILE_FORMAT_ALIASES,
  PROFILE_SIGNAL_LABELS,
  PROJECT_TYPE_SIGNALS,
  ROLE_LABELS,
  STAGE_LABELS,
  STAGE_ORDER,
  SUPPORTING_SIGNAL_CAP,
  TIER_THRESHOLDS,
  TOKEN_ALIASES,
  UNKNOWN_SIGNAL_SCORE,
  type FormatGroup,
  type SignalSpec,
} from "./match-config";
import { accessGateReason } from "./access";
import type {
  AudienceRole,
  Competition,
  DimensionKey,
  DimensionScore,
  MatchProfile,
  MatchResult,
  ProjectStage,
} from "./types";

const DAY_MS = 86_400_000;
const SCHOOL_TARGETS = new Set(["grundschule", "sek1", "sek2", "oberstufe"]);
const VALID_STAGES = new Set<ProjectStage>(STAGE_ORDER);

export type DeadlineStatus =
  "unknown" | "closed" | "today" | "soon" | "open" | "ongoing";

export type DeadlineState = {
  iso: string | null;
  daysLeft: number | null;
  urgency: number;
  status: DeadlineStatus;
};

export type EligibilityResult = {
  eligible: boolean;
  gateReasons: string[];
};

export type ExplainedDimensionScore = DimensionScore & {
  known: boolean;
  impact: number;
  matched: string[];
};

export type DetailedMatchResult = Omit<MatchResult, "dimensions"> & {
  dimensions: ExplainedDimensionScore[];
  coverage: number;
  rankingScore: number | null;
  activeDimensions: number;
  deadlineStatus: DeadlineStatus;
  familyId: string;
};

type NumericRange = { from: number | null; to: number | null };

type DimensionInput = {
  score: number;
  known: boolean;
  detail?: string;
  matched?: string[];
};

function clamp(value: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

function round(value: number, digits = 6) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

export function normalizeMatchToken(value: string) {
  const germanized = value
    .trim()
    .toLocaleLowerCase("de")
    .replaceAll("ä", "ae")
    .replaceAll("ö", "oe")
    .replaceAll("ü", "ue")
    .replaceAll("ß", "ss");

  return germanized
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function aliasedToken(value: string) {
  const normalized = normalizeMatchToken(value);
  return TOKEN_ALIASES[normalized] ?? normalized;
}

function displaySignal(value: string) {
  const raw = normalizeMatchToken(value);
  const canonical = TOKEN_ALIASES[raw] ?? raw;
  return (
    PROFILE_SIGNAL_LABELS[raw] ?? PROFILE_SIGNAL_LABELS[canonical] ?? value
  );
}

function fitWeightStrength(tag: string, rawWeight: number | undefined) {
  const normalizedTag = normalizeMatchToken(tag);
  if (IGNORED_FIT_WEIGHT_TAGS.has(normalizedTag) || rawWeight == null) return 0;

  const minimum = MIN_RELIABLE_FIT_WEIGHT[normalizedTag];
  if (minimum != null && rawWeight < minimum) return 0;

  if (rawWeight >= 5) return FIT_WEIGHT_STRENGTH[5];
  if (rawWeight >= 4) return FIT_WEIGHT_STRENGTH[4];
  if (rawWeight >= 3) return FIT_WEIGHT_STRENGTH[3];
  if (rawWeight >= 2) return FIT_WEIGHT_STRENGTH[2];
  if (rawWeight > 0) return FIT_WEIGHT_STRENGTH[1];
  return 0;
}

function normalizedFitWeights(competition: Competition) {
  return new Map(
    Object.entries(competition.fitWeights ?? {}).map(([tag, weight]) => [
      normalizeMatchToken(tag),
      weight,
    ]),
  );
}

function strengthForSpec(
  competition: Competition,
  spec: SignalSpec,
  options: { anchorToCategory?: boolean } = {},
) {
  let strength = 0;
  const category = normalizeMatchToken(
    competition.cat || competition.category?.id || "",
  );
  const themes = new Set(
    (competition.facets.themen ?? []).map(normalizeMatchToken),
  );
  const visibleTags = new Set(
    (competition.tags ?? []).map(normalizeMatchToken),
  );
  const fitWeights = normalizedFitWeights(competition);
  const kind = normalizeMatchToken(competition.kind);

  const categoryMatches = Boolean(
    spec.categories?.some((entry) => normalizeMatchToken(entry) === category),
  );
  if (categoryMatches) {
    strength = Math.max(strength, 1);
  }

  if (spec.themes?.some((entry) => themes.has(normalizeMatchToken(entry)))) {
    strength = Math.max(strength, 0.9);
  }

  if (
    spec.themes?.some((entry) => visibleTags.has(normalizeMatchToken(entry)))
  ) {
    strength = Math.max(strength, 0.82);
  }

  for (const tag of spec.fitTags ?? []) {
    const normalized = normalizeMatchToken(tag);
    strength = Math.max(
      strength,
      fitWeightStrength(normalized, fitWeights.get(normalized)),
    );
  }

  for (const tag of spec.supportingFitTags ?? []) {
    const normalized = normalizeMatchToken(tag);
    strength = Math.max(
      strength,
      Math.min(
        SUPPORTING_SIGNAL_CAP,
        fitWeightStrength(normalized, fitWeights.get(normalized)),
      ),
    );
  }

  if (spec.kinds?.some((entry) => normalizeMatchToken(entry) === kind)) {
    strength = Math.max(strength, 0.9);
  }

  if (options.anchorToCategory && spec.categories?.length && !categoryMatches) {
    return Math.min(strength, CROSS_CATEGORY_INTEREST_CAP);
  }
  return strength;
}

function genericSignalStrength(competition: Competition, token: string) {
  const raw = normalizeMatchToken(token);
  const canonical = aliasedToken(token);
  const candidates = new Set([raw, canonical]);
  const category = normalizeMatchToken(
    competition.cat || competition.category?.id || "",
  );
  if (candidates.has(category)) return 1;

  const themes = new Set(
    (competition.facets.themen ?? []).map(normalizeMatchToken),
  );
  if ([...candidates].some((candidate) => themes.has(candidate))) return 0.9;

  const visibleTags = new Set(
    (competition.tags ?? []).map(normalizeMatchToken),
  );
  if ([...candidates].some((candidate) => visibleTags.has(candidate)))
    return 0.82;

  const weights = normalizedFitWeights(competition);
  return Math.max(
    ...[...candidates].map((candidate) =>
      fitWeightStrength(candidate, weights.get(candidate)),
    ),
    0,
  );
}

function specForToken(
  token: string,
  dictionary: Readonly<Record<string, SignalSpec>>,
) {
  const raw = normalizeMatchToken(token);
  return dictionary[raw] ?? dictionary[TOKEN_ALIASES[raw] ?? raw];
}

function dimensionWeight(key: DimensionKey, profile: MatchProfile) {
  if (key === "outcome" && profile.path === "project") return 1.15;
  if (key === "stage" && profile.path === "project") return 1.1;
  if (key === "format" && profile.path === "discover") return 1.05;
  return 1;
}

function makeDimension(
  key: DimensionKey,
  profile: MatchProfile,
  input: DimensionInput,
): ExplainedDimensionScore {
  const config = DIMENSION_CONFIG[key];
  const weight = dimensionWeight(key, profile);
  const score = clamp(input.score);
  const effectiveWeight = config.baseWeight * weight;

  return {
    key,
    label: config.label,
    score,
    weight,
    baseWeight: config.baseWeight,
    contribution: effectiveWeight * score,
    detail: input.detail,
    known: input.known,
    impact: effectiveWeight * (score - UNKNOWN_SIGNAL_SCORE),
    matched: input.matched ?? [],
  };
}

function scoreTheme(competition: Competition, profile: MatchProfile) {
  if (profile.interests.length === 0) return null;

  const scores = profile.interests.map((interest) => {
    const spec = specForToken(interest, INTEREST_SIGNALS);
    return spec
      ? strengthForSpec(competition, spec, { anchorToCategory: true })
      : genericSignalStrength(competition, interest);
  });
  const maxScore = Math.max(...scores);
  const meanScore =
    scores.reduce((sum, value) => sum + value, 0) / scores.length;
  const score = 0.75 * maxScore + 0.25 * meanScore;
  const bestIndex = scores.indexOf(maxScore);
  const best = profile.interests[bestIndex];

  return makeDimension("theme", profile, {
    score,
    known: true,
    detail:
      maxScore >= 0.65
        ? `Passt zu deinem Interesse: ${displaySignal(best)}`
        : undefined,
    matched: maxScore > 0 ? [best] : [],
  });
}

function kindFormatGroups(kindValue: string) {
  const kind = normalizeMatchToken(kindValue);
  const groups = new Set<FormatGroup>();
  if (kind === "projekt" || kind === "project") groups.add("own_project");
  if (kind === "business") {
    groups.add("own_project");
    groups.add("pitch");
  }
  if (kind === "hybrid") {
    groups.add("own_project");
    groups.add("tasks");
  }
  if (kind === "aufgabe" || kind === "task") groups.add("tasks");
  return groups;
}

export function canonicalCompetitionFormats(competition: Competition) {
  const groups = kindFormatGroups(competition.kind);
  for (const value of competition.facets.formate ?? []) {
    for (const group of FORMAT_TOKEN_GROUPS[normalizeMatchToken(value)] ?? []) {
      groups.add(group);
    }
  }
  return groups;
}

function formatCompatibility(wanted: FormatGroup, offered: FormatGroup) {
  if (wanted === offered) return 1;
  return (
    FORMAT_ADJACENCY[`${wanted}:${offered}`] ??
    FORMAT_ADJACENCY[`${offered}:${wanted}`] ??
    0
  );
}

function profileFormatGroup(value: string) {
  return PROFILE_FORMAT_ALIASES[normalizeMatchToken(value)];
}

function scoreFormat(competition: Competition, profile: MatchProfile) {
  const wanted = profile.formats
    .map(profileFormatGroup)
    .filter((value): value is FormatGroup => Boolean(value));
  if (wanted.length === 0) return null;

  const offered = canonicalCompetitionFormats(competition);
  let bestScore = 0;
  let bestWanted: FormatGroup | null = null;
  for (const preference of wanted) {
    for (const format of offered) {
      const score = formatCompatibility(preference, format);
      if (score > bestScore) {
        bestScore = score;
        bestWanted = preference;
      }
    }
  }

  return makeDimension("format", profile, {
    score: bestScore,
    known: offered.size > 0,
    detail:
      bestWanted && bestScore >= 0.65
        ? `Format passt: ${FORMAT_LABELS[bestWanted]}`
        : undefined,
    matched: bestWanted && bestScore > 0 ? [bestWanted] : [],
  });
}

function scoreOutcome(competition: Competition, profile: MatchProfile) {
  const selected = [...new Set([...profile.projectTypes, ...profile.outcomes])];
  if (selected.length === 0) return null;

  const scored = selected.map((token) => {
    const spec =
      specForToken(token, PROJECT_TYPE_SIGNALS) ??
      specForToken(token, OUTCOME_SIGNALS);
    return {
      token,
      score: spec
        ? strengthForSpec(competition, spec)
        : genericSignalStrength(competition, token),
    };
  });
  const maxScore = Math.max(...scored.map((entry) => entry.score));
  const meanScore =
    scored.reduce((sum, entry) => sum + entry.score, 0) / scored.length;
  const score = 0.55 * maxScore + 0.45 * meanScore;
  const matched = scored
    .filter((entry) => entry.score >= 0.58)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .map((entry) => entry.token);
  const matchedLabels = [...new Set(matched.map(displaySignal))];

  return makeDimension("outcome", profile, {
    score,
    known: true,
    detail:
      matchedLabels.length > 0
        ? `Passt zu deinem Ziel: ${matchedLabels.join(" und ")}`
        : undefined,
    matched,
  });
}

function scoreStage(competition: Competition, profile: MatchProfile) {
  const desiredStage = profile.stage;
  if (!desiredStage) return null;

  const accepted = (competition.facets.reifegrad ?? []).filter(
    (value): value is ProjectStage => VALID_STAGES.has(value as ProjectStage),
  );
  if (accepted.length === 0) {
    return makeDimension("stage", profile, {
      score: UNKNOWN_SIGNAL_SCORE,
      known: false,
    });
  }

  const desiredIndex = STAGE_ORDER.indexOf(desiredStage);
  const distance = Math.min(
    ...accepted.map((stage) =>
      Math.abs(STAGE_ORDER.indexOf(stage) - desiredIndex),
    ),
  );
  const score =
    distance === 0 ? 1 : distance === 1 ? 0.64 : distance === 2 ? 0.3 : 0;

  return makeDimension("stage", profile, {
    score,
    known: true,
    detail:
      score >= 0.64
        ? `Passt zu deinem Projektstand (${STAGE_LABELS[desiredStage]})`
        : undefined,
    matched: score > 0 ? [desiredStage] : [],
  });
}

function scoreEffort(competition: Competition, profile: MatchProfile) {
  if (profile.effort == null) return null;
  const effort = competition.facets.aufwandStufe ?? competition.effort;
  if (effort == null || !Number.isFinite(effort)) {
    return makeDimension("effort", profile, {
      score: UNKNOWN_SIGNAL_SCORE,
      known: false,
    });
  }

  const overBudget = effort - profile.effort;
  const score = overBudget <= 0 ? 1 : overBudget === 1 ? 0.55 : 0.15;
  return makeDimension("effort", profile, {
    score,
    known: true,
    detail: score >= 0.9 ? "Passt zu deinem verfügbaren Zeitrahmen" : undefined,
    matched: score >= 0.9 ? [String(effort)] : [],
  });
}

function scoreMode(competition: Competition, profile: MatchProfile) {
  if (!profile.mode || profile.mode === "egal") return null;
  const offered = new Set((competition.modus ?? []).map(normalizeMatchToken));
  const score = offered.has(profile.mode) ? 1 : 0;
  return makeDimension("mode", profile, {
    score,
    known: offered.size > 0,
    detail:
      score === 1
        ? profile.mode === "team"
          ? "Team-Teilnahme ist möglich"
          : "Solo-Teilnahme ist möglich"
        : undefined,
    matched: score === 1 ? [profile.mode] : [],
  });
}

function scoreCost(competition: Competition, profile: MatchProfile) {
  if (!profile.cost || profile.cost === "egal") return null;
  const cost = competition.facets.kosten;
  if (!cost || cost === "unbekannt") {
    return makeDimension("cost", profile, {
      score: UNKNOWN_SIGNAL_SCORE,
      known: false,
    });
  }

  const score = cost === "kostenlos" ? 1 : cost === "gering" ? 0.45 : 0;
  return makeDimension("cost", profile, {
    score,
    known: true,
    detail: score === 1 ? "Die Teilnahme ist kostenlos" : undefined,
    matched: score === 1 ? [cost] : [],
  });
}

function acceptedRoles(competition: Competition) {
  const roles = new Set<AudienceRole>();
  const audience = (competition.audience ?? []).map(normalizeMatchToken);
  const targets = (competition.facets.zielgruppe ?? []).map(
    normalizeMatchToken,
  );

  for (const entry of audience) {
    if (entry === "schueler") roles.add("schueler");
    if (
      ["studi", "studis", "student", "studenten", "studierende"].includes(entry)
    ) {
      // The app export collapses both students and young adults into `studis`.
      roles.add("studis");
      roles.add("junge_erwachsene");
    }
    if (["azubi", "azubis", "auszubildende"].includes(entry))
      roles.add("azubi");
    if (["junge_erwachsene", "young_adults"].includes(entry))
      roles.add("junge_erwachsene");
  }

  for (const target of targets) {
    if (SCHOOL_TARGETS.has(target)) roles.add("schueler");
    if (target === "studium") {
      roles.add("studis");
      roles.add("junge_erwachsene");
    }
    if (target === "azubi") roles.add("azubi");
  }

  return roles;
}

function roleGateReason(roles: Set<AudienceRole>) {
  const labels = [...roles].map((role) => ROLE_LABELS[role]);
  if (labels.length === 0) return "Zielgruppe konnte nicht bestätigt werden";
  return `Dieser Wettbewerb richtet sich an ${labels.join(" / ")}`;
}

function validRange(
  from: number | null | undefined,
  to: number | null | undefined,
) {
  const normalizedFrom =
    typeof from === "number" && Number.isFinite(from) ? from : null;
  const normalizedTo =
    typeof to === "number" && Number.isFinite(to) ? to : null;
  if (normalizedFrom == null && normalizedTo == null) return null;
  if (
    normalizedFrom != null &&
    normalizedTo != null &&
    normalizedFrom > normalizedTo
  ) {
    // `junior-ing` currently has klasseVon=9, klasseBis=8 for two alternative tracks.
    return null;
  }
  return { from: normalizedFrom, to: normalizedTo } satisfies NumericRange;
}

function isInside(value: number, range: NumericRange, tolerance = 0) {
  if (range.from != null && value < range.from - tolerance) return false;
  if (range.to != null && value > range.to + tolerance) return false;
  return true;
}

function rangeReason(noun: "Klasse" | "Alter", range: NumericRange) {
  if (range.from != null && range.to != null) {
    return noun === "Klasse"
      ? `Nur für Klasse ${range.from}–${range.to}`
      : `Nur für ${range.from}–${range.to} Jahre`;
  }
  if (range.from != null) {
    return noun === "Klasse"
      ? `Erst ab Klasse ${range.from}`
      : `Erst ab ${range.from} Jahren`;
  }
  return noun === "Klasse"
    ? `Nur bis Klasse ${range.to}`
    : `Nur bis ${range.to} Jahre`;
}

function rangesSuggestAlternativeTracks(
  classRange: NumericRange,
  ageRange: NumericRange,
) {
  const lowerConflict =
    classRange.from != null &&
    ageRange.from != null &&
    Math.abs(classRange.from + GRADE_TO_AGE_OFFSET - ageRange.from) > 2;
  const upperConflict =
    classRange.to != null &&
    ageRange.to != null &&
    Math.abs(classRange.to + GRADE_TO_AGE_OFFSET - ageRange.to) > 2;
  return lowerConflict || upperConflict;
}

function ageOrGradeGateReason(competition: Competition, profile: MatchProfile) {
  const classRange = validRange(
    competition.facets.klasseVon,
    competition.facets.klasseBis,
  );
  const ageRange = validRange(
    competition.facets.alterVon,
    competition.facets.alterBis,
  );
  const alternativeTracks = Boolean(
    classRange &&
    ageRange &&
    rangesSuggestAlternativeTracks(classRange, ageRange),
  );

  if (profile.grade != null) {
    if (classRange) {
      if (isInside(profile.grade, classRange)) return null;
      if (
        alternativeTracks &&
        ageRange &&
        isInside(
          profile.grade + GRADE_TO_AGE_OFFSET,
          ageRange,
          GRADE_AGE_TOLERANCE,
        )
      ) {
        return null;
      }
      return rangeReason("Klasse", classRange);
    }
    if (
      ageRange &&
      !isInside(
        profile.grade + GRADE_TO_AGE_OFFSET,
        ageRange,
        GRADE_AGE_TOLERANCE,
      )
    ) {
      return rangeReason("Alter", ageRange);
    }
  } else if (profile.age != null) {
    if (ageRange) {
      if (isInside(profile.age, ageRange)) return null;
      if (
        alternativeTracks &&
        classRange &&
        isInside(
          profile.age - GRADE_TO_AGE_OFFSET,
          classRange,
          GRADE_AGE_TOLERANCE,
        )
      ) {
        return null;
      }
      return rangeReason("Alter", ageRange);
    }
    if (
      classRange &&
      !isInside(
        profile.age - GRADE_TO_AGE_OFFSET,
        classRange,
        GRADE_AGE_TOLERANCE,
      )
    ) {
      return rangeReason("Klasse", classRange);
    }
  }

  return null;
}

export function normalizeBundesland(value: string | null | undefined) {
  if (!value) return null;
  const normalized = normalizeMatchToken(value);
  return BUNDESLAND_ALIASES[normalized] ?? normalized;
}

export function evaluateEligibility(
  competition: Competition,
  profile: MatchProfile,
): EligibilityResult {
  const reasons: string[] = [];

  const entryReason = accessGateReason(competition);
  if (entryReason) reasons.push(entryReason);

  if (profile.role) {
    const roles = acceptedRoles(competition);
    if (roles.size > 0 && !roles.has(profile.role))
      reasons.push(roleGateReason(roles));
  }

  const ageReason = ageOrGradeGateReason(competition, profile);
  if (ageReason) reasons.push(ageReason);

  const competitionState = normalizeBundesland(competition.facets.bundesland);
  const profileState = normalizeBundesland(profile.bundesland);
  // Bundesland is stronger evidence than the currently mis-derived `bundesweit`
  // regionScope on 20 state competitions in the export.
  if (competitionState && profileState && competitionState !== profileState) {
    const label =
      BUNDESLAND_LABELS[competitionState] ?? competition.facets.bundesland;
    reasons.push(`Teilnahme nur in ${label}`);
  }

  // "Reichweite" is a cumulative practical limit: Deutschland accepts DE,
  // Europa accepts DE + EU, International accepts every scope.
  const reachRank = { de: 0, eu: 1, international: 2 } as const;
  if (profile.region && profile.region !== "egal") {
    const competitionRegion = normalizeMatchToken(
      competition.region,
    ) as keyof typeof reachRank;
    if (
      competitionRegion in reachRank &&
      reachRank[competitionRegion] > reachRank[profile.region]
    ) {
      reasons.push(
        profile.region === "de"
          ? "Du suchst Wettbewerbe mit Reichweite Deutschland"
          : "Du suchst Wettbewerbe mit höchstens europäischer Reichweite",
      );
    }
  }

  if (
    profile.cost === "kostenlos" &&
    (competition.facets.kosten === "gering" ||
      competition.facets.kosten === "kostenpflichtig")
  ) {
    reasons.push("Die Teilnahme ist nicht kostenlos");
  }

  return { eligible: reasons.length === 0, gateReasons: reasons };
}

function parseIsoDate(iso: string | null | undefined) {
  if (!iso) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const timestamp = Date.UTC(year, month - 1, day);
  const parsed = new Date(timestamp);
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return null;
  }
  return { iso: `${match[1]}-${match[2]}-${match[3]}`, timestamp };
}

export function deriveDeadlineState(
  competition: Pick<Competition, "nextDeadline">,
  now = new Date(),
): DeadlineState {
  const parsed = parseIsoDate(competition.nextDeadline?.iso);
  if (!parsed) {
    const ongoing =
      normalizeMatchToken(competition.nextDeadline?.status ?? "") === "laufend";
    return {
      iso: null,
      daysLeft: null,
      urgency: ongoing ? 0.35 : 0,
      status: ongoing ? "ongoing" : "unknown",
    };
  }

  const today = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
  );
  const daysLeft = Math.round((parsed.timestamp - today) / DAY_MS);
  if (daysLeft < 0) {
    return { iso: parsed.iso, daysLeft, urgency: -1, status: "closed" };
  }
  if (daysLeft === 0) {
    return { iso: parsed.iso, daysLeft, urgency: 1, status: "today" };
  }

  const markedOngoing =
    normalizeMatchToken(competition.nextDeadline?.status ?? "") === "laufend";
  if (markedOngoing) {
    return { iso: parsed.iso, daysLeft, urgency: 0.35, status: "ongoing" };
  }

  if (daysLeft <= 30) {
    return {
      iso: parsed.iso,
      daysLeft,
      urgency: round(0.72 + ((30 - daysLeft) / 29) * 0.24),
      status: "soon",
    };
  }
  if (daysLeft <= 90) {
    return {
      iso: parsed.iso,
      daysLeft,
      urgency: round(0.35 + ((90 - daysLeft) / 60) * 0.25),
      status: "open",
    };
  }
  return { iso: parsed.iso, daysLeft, urgency: 0.15, status: "open" };
}

function tierFor(
  fit: number,
  coverage: number,
  knownDimensions: number,
): MatchResult["tier"] {
  if (fit >= TIER_THRESHOLDS.top && coverage >= 0.6 && knownDimensions >= 2)
    return "top";
  if (fit >= TIER_THRESHOLDS.strong && coverage >= 0.45) return "strong";
  if (fit >= TIER_THRESHOLDS.solid) return "solid";
  if (fit >= TIER_THRESHOLDS.possible) return "possible";
  return "weak";
}

function explanationsFromDimensions(dimensions: ExplainedDimensionScore[]) {
  return dimensions
    .filter(
      (dimension) =>
        dimension.known &&
        dimension.score >= 0.64 &&
        dimension.impact > 0 &&
        Boolean(dimension.detail),
    )
    .sort((a, b) => b.impact - a.impact || b.contribution - a.contribution)
    .slice(0, 3)
    .map((dimension) => dimension.detail as string);
}

export function scoreCompetition(
  competition: Competition,
  profile: MatchProfile,
  now = new Date(),
): DetailedMatchResult {
  const eligibility = evaluateEligibility(competition, profile);
  const deadline = deriveDeadlineState(competition, now);
  const dimensions = [
    scoreTheme(competition, profile),
    scoreFormat(competition, profile),
    scoreOutcome(competition, profile),
    scoreStage(competition, profile),
    scoreEffort(competition, profile),
    scoreMode(competition, profile),
    scoreCost(competition, profile),
  ].filter(
    (dimension): dimension is ExplainedDimensionScore => dimension != null,
  );
  const familyId = competition.variantOf ?? competition.id;

  if (dimensions.length === 0) {
    return {
      competition,
      eligible: eligibility.eligible,
      gateReasons: eligibility.gateReasons,
      fit: null,
      percent: null,
      tier: "browse",
      dimensions: [],
      reasons: [],
      urgency: deadline.urgency,
      daysLeft: deadline.daysLeft,
      coverage: 0,
      rankingScore: null,
      activeDimensions: 0,
      deadlineStatus: deadline.status,
      familyId,
    };
  }

  const totalWeight = dimensions.reduce(
    (sum, dimension) => sum + dimension.baseWeight * dimension.weight,
    0,
  );
  const knownWeight = dimensions.reduce(
    (sum, dimension) =>
      sum + (dimension.known ? dimension.baseWeight * dimension.weight : 0),
    0,
  );
  const fit = clamp(
    dimensions.reduce((sum, dimension) => sum + dimension.contribution, 0) /
      totalWeight,
  );
  const coverage = clamp(knownWeight / totalWeight);
  const rankingScore = clamp(fit - (1 - coverage) * MISSING_EVIDENCE_PENALTY);
  const knownDimensions = dimensions.filter(
    (dimension) => dimension.known,
  ).length;

  return {
    competition,
    eligible: eligibility.eligible,
    gateReasons: eligibility.gateReasons,
    fit: round(fit),
    percent: Math.round(fit * 100),
    tier: tierFor(fit, coverage, knownDimensions),
    dimensions,
    reasons: explanationsFromDimensions(dimensions),
    urgency: deadline.urgency,
    daysLeft: deadline.daysLeft,
    coverage: round(coverage),
    rankingScore: round(rankingScore),
    activeDimensions: dimensions.length,
    deadlineStatus: deadline.status,
    familyId,
  };
}

export const matchCompetition = scoreCompetition;

const TIER_RANK: Readonly<Record<MatchResult["tier"], number>> = {
  top: 5,
  strong: 4,
  solid: 3,
  possible: 2,
  weak: 1,
  browse: 0,
};

function browseRank(result: DetailedMatchResult) {
  const deadlinePart =
    result.deadlineStatus === "closed"
      ? -0.5
      : Math.max(0, result.urgency) * 0.5;
  const effort =
    result.competition.facets.aufwandStufe ?? result.competition.effort ?? 3;
  const effortPart = ((4 - clamp(effort, 1, 3)) / 3) * 0.4;
  const trustPart = result.competition.verified ? 0.1 : 0;
  return deadlinePart + effortPart + trustPart;
}

export function sortMatchResults(results: DetailedMatchResult[]) {
  return [...results].sort((a, b) => {
    if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;

    if (a.tier === "browse" && b.tier === "browse") {
      const fallbackDifference = browseRank(b) - browseRank(a);
      if (Math.abs(fallbackDifference) > 1e-9) return fallbackDifference;
    } else {
      const tierDifference = TIER_RANK[b.tier] - TIER_RANK[a.tier];
      if (tierDifference !== 0) return tierDifference;

      // A passed date is availability information, not relevance. Keep the
      // fit untouched, but do not place an already closed entry ahead of a
      // currently actionable result from the same tier.
      const aClosed = a.deadlineStatus === "closed";
      const bClosed = b.deadlineStatus === "closed";
      if (aClosed !== bClosed) return aClosed ? 1 : -1;

      const fitDifference = (b.rankingScore ?? -1) - (a.rankingScore ?? -1);
      if (Math.abs(fitDifference) > 1e-9) return fitDifference;
    }

    // Urgency is deliberately a tie-breaker and never enters fit.
    if (b.urgency !== a.urgency) return b.urgency - a.urgency;
    if (a.competition.verified !== b.competition.verified) {
      return a.competition.verified ? -1 : 1;
    }
    return a.competition.name.localeCompare(b.competition.name, "de");
  });
}

export function rankCompetitions(
  competitions: readonly Competition[],
  profile: MatchProfile,
  now = new Date(),
) {
  return sortMatchResults(
    competitions.map((competition) =>
      scoreCompetition(competition, profile, now),
    ),
  );
}

export function collapseMatchFamilies(results: readonly DetailedMatchResult[]) {
  const seen = new Set<string>();
  const collapsed: DetailedMatchResult[] = [];
  for (const result of results) {
    if (seen.has(result.familyId)) continue;
    seen.add(result.familyId);
    collapsed.push(result);
  }
  return collapsed;
}

export function rankCompetitionFamilies(
  competitions: readonly Competition[],
  profile: MatchProfile,
  now = new Date(),
) {
  return collapseMatchFamilies(rankCompetitions(competitions, profile, now));
}
