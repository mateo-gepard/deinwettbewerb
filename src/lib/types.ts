export type AudienceRole = "schueler" | "studis" | "azubi" | "junge_erwachsene";

export type ProjectStage = "keine_idee" | "idee" | "konzept" | "prototyp" | "pilot";

export type MatchProfile = {
  path: "project" | "discover";
  role?: AudienceRole;
  grade?: number;
  age?: number;
  bundesland?: string;
  interests: string[];
  projectTypes: string[];
  stage?: ProjectStage;
  outcomes: string[];
  formats: string[];
  effort?: 1 | 2 | 3;
  mode?: "solo" | "team" | "egal";
  region?: "de" | "eu" | "international" | "egal";
  cost?: "kostenlos" | "egal";
};

export type CompetitionCategory = {
  id: string;
  label: string;
  short: string;
  color: string;
  tint: string;
};

export type CompetitionFacets = {
  alterBis?: number | null;
  alterVon?: number | null;
  aufwandStufe?: number | null;
  aufwandText?: string;
  bundesland?: string | null;
  formate?: string[];
  klasseBis?: number | null;
  klasseVon?: number | null;
  kosten?: "kostenlos" | "gering" | "kostenpflichtig" | "unbekannt";
  kostenDetail?: string;
  maedchenOnly?: boolean;
  praesenz?: string[];
  regionScope?: "regional" | "bundesweit" | "eu" | "international";
  reifegrad?: string[];
  teamGroesse?: { min?: number | null; max?: number | null };
  themen?: string[];
  zielgruppe?: string[];
};

export type Competition = {
  id: string;
  name: string;
  acronym?: string | null;
  org: string;
  cat: string;
  category: CompetitionCategory;
  blurb: string;
  tags: string[];
  fitTags: string[];
  fitWeights: Record<string, number>;
  kind: string;
  effort: number;
  effortLabel: string;
  region: string;
  regionLabel: string;
  modus: string[];
  modusLabel: string;
  audience: string[];
  audienceLabel: string;
  gradeLabel: string;
  deadlineLabel: string;
  nextDeadline: { iso?: string | null; label?: string; status?: string; daysLeft?: number | null };
  prize: { label: string; types: string[] };
  format: string;
  url: string;
  website: string;
  facets: CompetitionFacets;
  funnel: Array<{ name: string; shortName?: string; label?: string; note?: string; count?: number | null }>;
  participantsTotal?: number | null;
  participantsFinal?: number | null;
  verified: boolean;
  isVariant: boolean;
  variantOf?: string | null;
  trust: { geprueft?: string; hatDeadlineDatum?: boolean; quelle?: string };
};

export type DimensionKey = "theme" | "format" | "outcome" | "stage" | "effort" | "mode" | "cost";

export type DimensionScore = {
  key: DimensionKey;
  label: string;
  score: number;
  weight: number;
  baseWeight: number;
  contribution: number;
  detail?: string;
};

export type MatchResult = {
  competition: Competition;
  eligible: boolean;
  gateReasons: string[];
  fit: number | null;
  percent: number | null;
  tier: "top" | "strong" | "solid" | "possible" | "weak" | "browse";
  dimensions: DimensionScore[];
  reasons: string[];
  urgency: number;
  daysLeft: number | null;
};
