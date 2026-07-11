import type { DimensionKey, ProjectStage } from "./types";

export type SignalSpec = {
  categories?: readonly string[];
  themes?: readonly string[];
  fitTags?: readonly string[];
  supportingFitTags?: readonly string[];
  kinds?: readonly string[];
};

export type FormatGroup =
  | "own_project"
  | "pitch"
  | "tasks"
  | "olympiad"
  | "quiz"
  | "camp"
  | "creative"
  | "research";

export const DIMENSION_CONFIG: Record<
  DimensionKey,
  { label: string; baseWeight: number }
> = {
  theme: { label: "Thema", baseWeight: 1 },
  format: { label: "Format", baseWeight: 0.8 },
  outcome: { label: "Projekt & Ziel", baseWeight: 0.85 },
  stage: { label: "Projektstand", baseWeight: 0.55 },
  effort: { label: "Aufwand", baseWeight: 0.55 },
  mode: { label: "Teilnahme", baseWeight: 0.35 },
  cost: { label: "Kosten", baseWeight: 0.3 },
};

export const TIER_THRESHOLDS = {
  top: 0.78,
  strong: 0.64,
  solid: 0.5,
  possible: 0.36,
} as const;

export const UNKNOWN_SIGNAL_SCORE = 0.5;
export const MISSING_EVIDENCE_PENALTY = 0.05;
export const CROSS_CATEGORY_INTEREST_CAP = 0.78;
export const SUPPORTING_SIGNAL_CAP = 0.55;
export const GRADE_TO_AGE_OFFSET = 6;
export const GRADE_AGE_TOLERANCE = 1;

/**
 * These two fit weights are inverted in the current export because the source
 * generator compares the German kind `projekt` with the English `project`.
 * Format intent is therefore derived from kind + facets.formate, never from
 * these tokens.
 */
export const IGNORED_FIT_WEIGHT_TAGS = new Set(["project", "task_challenge"]);

/** `logic=2` is the same generator fallback on almost every project record. */
export const MIN_RELIABLE_FIT_WEIGHT: Readonly<Record<string, number>> = {
  logic: 3,
};

export const FIT_WEIGHT_STRENGTH: Readonly<Record<number, number>> = {
  1: 0.12,
  2: 0.28,
  3: 0.58,
  4: 0.82,
  5: 1,
};

export const TOKEN_ALIASES: Readonly<Record<string, string>> = {
  math: "mathematik",
  mathe: "mathematik",
  computer_science: "informatik",
  computer_sciences: "informatik",
  programming: "programmieren",
  programmierung: "programmieren",
  coding: "programmieren",
  artificial_intelligence: "ki",
  kuenstliche_intelligenz: "ki",
  language: "sprache",
  languages: "sprache",
  science: "forschung",
  research: "forschung",
  environment: "umwelt",
  sustainability: "nachhaltigkeit",
  engineering: "technik",
  robotics: "robotik",
  business: "wirtschaft",
  entrepreneurship: "startup",
  creative: "kunst",
  art: "kunst",
  society: "gesellschaft",
  politics: "politik",
  history: "geschichte",
  debate: "debatte",
  sensorik: "sensor",
  prototyp: "prototype",
};

export const INTEREST_SIGNALS: Readonly<Record<string, SignalSpec>> = {
  mathematik: {
    categories: ["mathematik"],
    themes: ["mathe", "mathematik", "logik"],
    fitTags: ["math", "logic"],
  },
  informatik: {
    categories: ["informatik"],
    themes: ["informatik", "programmieren", "programmierung", "software", "it"],
    fitTags: ["software", "coding", "data"],
  },
  ki: {
    categories: ["informatik"],
    themes: ["ki", "machine_learning", "computer_vision"],
    fitTags: ["ai", "data", "software"],
  },
  programmieren: {
    categories: ["informatik"],
    themes: ["programmieren", "programmierung", "algorithmen", "coding"],
    fitTags: ["coding", "software"],
  },
  sprache: {
    categories: ["sprache"],
    themes: ["sprache", "sprachen", "fremdsprache", "literatur", "schreiben"],
    fitTags: ["language", "writing", "debate"],
  },
  forschung: {
    categories: ["forschung"],
    themes: ["forschung", "naturwissenschaft", "experiment", "labor"],
    fitTags: ["research", "science", "experiment"],
  },
  naturwissenschaft: {
    categories: ["forschung"],
    themes: [
      "naturwissenschaft",
      "forschung",
      "physik",
      "chemie",
      "biologie",
      "geowissenschaft",
      "astronomie",
    ],
    fitTags: ["research", "science", "experiment"],
  },
  physik: { categories: ["forschung"], themes: ["physik"], fitTags: ["science", "experiment"] },
  chemie: { categories: ["forschung"], themes: ["chemie"], fitTags: ["science", "experiment"] },
  biologie: { categories: ["forschung"], themes: ["biologie"], fitTags: ["science", "health"] },
  umwelt: {
    categories: ["umwelt"],
    themes: ["umwelt", "klima", "natur", "nachhaltigkeit", "energie"],
    fitTags: ["sustainability"],
  },
  nachhaltigkeit: {
    categories: ["umwelt"],
    themes: ["nachhaltigkeit", "klima", "umwelt", "sdg"],
    fitTags: ["sustainability"],
  },
  technik: {
    categories: ["technik"],
    themes: ["technik", "ingenieurwesen", "engineering", "hardware", "elektronik"],
    fitTags: ["engineering", "hardware", "prototype"],
  },
  robotik: {
    categories: ["technik"],
    themes: ["robotik", "autonome_robotik", "unterwasserrobotik"],
    fitTags: ["robotics", "automation", "hardware"],
  },
  wirtschaft: {
    categories: ["wirtschaft"],
    themes: ["wirtschaft", "business", "finanzen", "startup"],
    fitTags: ["business_general", "business_model", "finance", "startup"],
  },
  startup: {
    categories: ["wirtschaft"],
    themes: ["startup", "entrepreneurship", "social_entrepreneurship"],
    fitTags: ["startup", "entrepreneurship", "business_model", "pitch"],
    kinds: ["business"],
  },
  kunst: {
    categories: ["kunst"],
    themes: ["kunst", "design", "kreativ", "film", "foto", "musik", "theater"],
    fitTags: ["creative", "art", "media", "music"],
  },
  gesellschaft: {
    categories: ["gesellschaft"],
    themes: ["gesellschaft", "politik", "geschichte", "demokratie", "engagement"],
    fitTags: ["society", "politics", "history"],
  },
  politik: {
    categories: ["gesellschaft"],
    themes: ["politik", "demokratie", "europa", "international_relations"],
    fitTags: ["politics", "society"],
  },
  geschichte: {
    categories: ["gesellschaft"],
    themes: ["geschichte"],
    fitTags: ["history", "writing", "society"],
  },
};

export const PROJECT_TYPE_SIGNALS: Readonly<Record<string, SignalSpec>> = {
  startup: {
    fitTags: ["startup", "entrepreneurship", "business_model", "pitch"],
    themes: ["startup", "entrepreneurship"],
    kinds: ["business"],
  },
  hardware: {
    fitTags: ["hardware", "engineering"],
    supportingFitTags: ["prototype"],
    themes: ["hardware", "elektronik", "technik", "ingenieurwesen"],
  },
  sensor: {
    fitTags: ["sensor"],
    supportingFitTags: ["hardware", "data", "experiment"],
    themes: ["sensorik", "sensor"],
  },
  wearable: {
    fitTags: ["wearable"],
    supportingFitTags: ["hardware", "health"],
    themes: ["wearable"],
  },
  app: {
    fitTags: ["app"],
    supportingFitTags: ["software", "coding"],
    themes: ["app", "software", "programmieren"],
  },
  software: { fitTags: ["software", "coding"], themes: ["software", "programmieren"] },
  robotics: {
    fitTags: ["robotics"],
    supportingFitTags: ["automation", "hardware"],
    themes: ["robotik"],
  },
  robotik: {
    fitTags: ["robotics"],
    supportingFitTags: ["automation", "hardware"],
    themes: ["robotik"],
  },
  research: { fitTags: ["research", "experiment", "science"], themes: ["forschung", "experiment"] },
  forschung: { fitTags: ["research", "experiment", "science"], themes: ["forschung", "experiment"] },
  creative: { fitTags: ["creative", "media", "art", "music"], themes: ["kunst", "design", "kreativ"] },
  kreativ: { fitTags: ["creative", "media", "art", "music"], themes: ["kunst", "design", "kreativ"] },
  ai: {
    fitTags: ["ai"],
    supportingFitTags: ["data", "software"],
    themes: ["ki", "machine_learning"],
  },
  ki: {
    fitTags: ["ai"],
    supportingFitTags: ["data", "software"],
    themes: ["ki", "machine_learning"],
  },
  data: {
    fitTags: ["data"],
    supportingFitTags: ["software", "research"],
    themes: ["daten", "statistik"],
  },
};

export const OUTCOME_SIGNALS: Readonly<Record<string, SignalSpec>> = {
  market: {
    fitTags: ["startup", "business_model", "pitch", "entrepreneurship"],
    kinds: ["business"],
  },
  build: { fitTags: ["prototype", "hardware", "engineering", "robotics", "automation"] },
  research: { fitTags: ["research", "experiment", "science", "data"] },
  impact: { fitTags: ["sustainability", "health", "society"] },
  creative: { fitTags: ["creative", "media", "art", "music", "writing"] },
  practice: { fitTags: ["quiz", "low_barrier", "logic", "olympiad"], kinds: ["aufgabe"] },
};

export const FORMAT_TOKEN_GROUPS: Readonly<Record<string, readonly FormatGroup[]>> = {
  projekt: ["own_project"],
  project: ["own_project"],
  prototyp: ["own_project"],
  prototype: ["own_project"],
  einreichung: ["own_project"],
  konzept: ["own_project"],
  idee: ["own_project"],
  businessplan: ["own_project", "pitch"],
  hackathon: ["own_project", "camp"],
  business: ["own_project", "pitch"],
  pitch: ["pitch"],
  praesentation: ["pitch"],
  presentation: ["pitch"],
  aufgabe: ["tasks"],
  aufgaben: ["tasks"],
  task: ["tasks"],
  tasks: ["tasks"],
  klausur: ["tasks"],
  challenge: ["tasks"],
  team_challenge: ["tasks"],
  live_challenge: ["tasks", "camp"],
  case: ["tasks"],
  leaderboard: ["tasks", "quiz"],
  olympiade: ["olympiad"],
  olympiad: ["olympiad"],
  quiz: ["quiz"],
  camp: ["camp"],
  live: ["camp"],
  turnier: ["camp"],
  praxis: ["camp"],
  fieldwork: ["camp", "research"],
  kreativ: ["creative"],
  creative: ["creative"],
  essay: ["creative"],
  video: ["creative"],
  foto: ["creative"],
  kunstwerk: ["creative"],
  text: ["creative"],
  artikel: ["creative"],
  debatte: ["creative"],
  debate: ["creative"],
  argumentation: ["creative"],
  experiment: ["research"],
  recherche: ["research"],
  research: ["research"],
};

export const PROFILE_FORMAT_ALIASES: Readonly<Record<string, FormatGroup>> = {
  own_project: "own_project",
  project: "own_project",
  projekt: "own_project",
  projektjury: "own_project",
  pitch: "pitch",
  tasks: "tasks",
  task: "tasks",
  aufgabe: "tasks",
  aufgaben: "tasks",
  olympiad: "olympiad",
  olympiade: "olympiad",
  quiz: "quiz",
  camp: "camp",
  creative: "creative",
  kreativ: "creative",
  research: "research",
  experiment: "research",
};

export const FORMAT_LABELS: Readonly<Record<FormatGroup, string>> = {
  own_project: "eigenes Projekt",
  pitch: "Pitch oder Präsentation",
  tasks: "Aufgabenrunde",
  olympiad: "Olympiade",
  quiz: "Quiz",
  camp: "Camp oder Live-Runde",
  creative: "kreative Einreichung",
  research: "Forschung oder Experiment",
};

export const FORMAT_ADJACENCY: Readonly<Record<string, number>> = {
  "own_project:pitch": 0.7,
  "own_project:creative": 0.58,
  "own_project:research": 0.68,
  "tasks:olympiad": 0.72,
  "tasks:quiz": 0.66,
  "creative:pitch": 0.52,
  "camp:own_project": 0.38,
  "camp:tasks": 0.38,
  "camp:creative": 0.38,
  "camp:research": 0.38,
};

export const STAGE_ORDER: readonly ProjectStage[] = [
  "keine_idee",
  "idee",
  "konzept",
  "prototyp",
  "pilot",
];

export const STAGE_LABELS: Readonly<Record<ProjectStage, string>> = {
  keine_idee: "noch ohne Idee",
  idee: "Idee",
  konzept: "Konzept",
  prototyp: "Prototyp",
  pilot: "Pilotphase",
};

export const ROLE_LABELS = {
  schueler: "Schüler:innen",
  studis: "Studierende",
  azubi: "Auszubildende",
  junge_erwachsene: "junge Erwachsene",
} as const;

export const BUNDESLAND_ALIASES: Readonly<Record<string, string>> = {
  bw: "baden_wuerttemberg",
  baden_wuerttemberg: "baden_wuerttemberg",
  badenwurttemberg: "baden_wuerttemberg",
  bayern: "bayern",
  be: "berlin",
  berlin: "berlin",
  brandenburg: "brandenburg",
  bremen: "bremen",
  hamburg: "hamburg",
  he: "hessen",
  hessen: "hessen",
  mecklenburg_vorpommern: "mecklenburg_vorpommern",
  niedersachsen: "niedersachsen",
  nordrhein_westfalen: "nordrhein_westfalen",
  nrw: "nordrhein_westfalen",
  rheinland_pfalz: "rheinland_pfalz",
  saarland: "saarland",
  sachsen: "sachsen",
  sachsen_anhalt: "sachsen_anhalt",
  schleswig_holstein: "schleswig_holstein",
  thueringen: "thueringen",
  thuringen: "thueringen",
  suedtirol: "suedtirol",
};

export const BUNDESLAND_LABELS: Readonly<Record<string, string>> = {
  baden_wuerttemberg: "Baden-Württemberg",
  bayern: "Bayern",
  berlin: "Berlin",
  brandenburg: "Brandenburg",
  bremen: "Bremen",
  hamburg: "Hamburg",
  hessen: "Hessen",
  mecklenburg_vorpommern: "Mecklenburg-Vorpommern",
  niedersachsen: "Niedersachsen",
  nordrhein_westfalen: "Nordrhein-Westfalen",
  rheinland_pfalz: "Rheinland-Pfalz",
  saarland: "Saarland",
  sachsen: "Sachsen",
  sachsen_anhalt: "Sachsen-Anhalt",
  schleswig_holstein: "Schleswig-Holstein",
  thueringen: "Thüringen",
  suedtirol: "Südtirol",
};

export const PROFILE_SIGNAL_LABELS: Readonly<Record<string, string>> = {
  mathematik: "Mathematik",
  informatik: "Informatik",
  ki: "KI",
  programmieren: "Programmieren",
  sprache: "Sprache",
  forschung: "Forschung",
  naturwissenschaft: "Forschung & Natur",
  physik: "Physik",
  chemie: "Chemie",
  biologie: "Biologie",
  umwelt: "Umwelt",
  nachhaltigkeit: "Nachhaltigkeit",
  technik: "Technik",
  robotik: "Robotik",
  wirtschaft: "Wirtschaft",
  startup: "Startup",
  kunst: "Kunst & Kreatives",
  gesellschaft: "Gesellschaft",
  politik: "Politik",
  geschichte: "Geschichte",
  hardware: "Hardware",
  sensor: "Sensorik",
  wearable: "Wearable",
  app: "App",
  software: "Software",
  robotics: "Robotik",
  research: "Forschung",
  creative: "Kreatives",
  ai: "KI",
  data: "Daten",
  market: "Marktreife",
  build: "Bauen",
  impact: "Wirkung",
  practice: "Üben & Knobeln",
};
