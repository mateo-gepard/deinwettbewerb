import type { Competition } from "@/lib/types";

export type EntryMode =
  | "direct"
  | "school_mediated"
  | "institution_mediated"
  | "qualification"
  | "nomination"
  | "invitation";

export type EntryRoute = {
  mode: EntryMode;
  label: string;
  note: string;
  via: Array<{ competitionId?: string; label: string }>;
  confidence: "high" | "medium";
};

const DIRECT_ENTRY: EntryRoute = {
  mode: "direct",
  label: "Direkter Einstieg",
  note: "Die veröffentlichte Einstiegsrunde ist ohne vorherigen Wettbewerb erreichbar.",
  via: [],
  confidence: "high",
};

const ROUTES: Readonly<Record<string, EntryRoute>> = {
  "imo-auswahl": {
    mode: "qualification",
    label: "Nur über Qualifikation",
    note: "Einladung nur nach sehr starken Leistungen in der Bundesrunde der Mathematik-Olympiade, der zweiten BWM-Runde oder als Jugend-forscht-Landessieg in Mathematik.",
    via: [
      {
        competitionId: "mathematik-olympiade",
        label: "Mathematik-Olympiade · Bundesrunde",
      },
      {
        competitionId: "bundeswettbewerb-mathematik",
        label: "Bundeswettbewerb Mathematik · 2. Runde",
      },
      { competitionId: "jugend-forscht", label: "Jugend forscht · Mathematik" },
    ],
    confidence: "high",
  },
  "egmo-deutschland": {
    mode: "qualification",
    label: "Nur über Qualifikation",
    note: "Das deutsche EGMO-Team wird aus besonders starken Teilnehmerinnen der IMO-Vorauswahl gebildet.",
    via: [
      {
        competitionId: "imo-auswahl",
        label: "Vorauswahl zur Internationalen Mathematik-Olympiade",
      },
    ],
    confidence: "high",
  },
  "informatik-olympiade-deutschland": {
    mode: "qualification",
    label: "Nur über Qualifikation",
    note: "Der deutsche IOI-Auswahlweg setzt die erfolgreiche zweite Runde des Bundeswettbewerbs Informatik voraus.",
    via: [
      {
        competitionId: "bundeswettbewerb-informatik",
        label: "Bundeswettbewerb Informatik · 2. Runde",
      },
    ],
    confidence: "high",
  },
  eoes: {
    mode: "qualification",
    label: "Nur über Qualifikation",
    note: "Zum deutschen Auswahlseminar führen nationale Vorrunden der Naturwissenschaftsolympiaden.",
    via: [{ label: "Nationale Biologie-, Chemie- oder Physikolympiade" }],
    confidence: "high",
  },
  eucys: {
    mode: "nomination",
    label: "Nur über Nominierung",
    note: "EUCYS nimmt Erstplatzierte nationaler Forschungswettbewerbe auf; die nationalen Veranstalter nominieren die Projekte.",
    via: [
      {
        competitionId: "jugend-forscht",
        label: "Nationaler Forschungswettbewerb, z. B. Jugend forscht",
      },
    ],
    confidence: "high",
  },
  "regeneron-isef": {
    mode: "qualification",
    label: "Nur über Qualifikation",
    note: "Eine direkte Bewerbung ist nicht möglich; Finalist:innen qualifizieren sich über eine angeschlossene Science Fair.",
    via: [{ label: "ISEF-Partnerwettbewerb / Affiliated Fair" }],
    confidence: "high",
  },
  "young-inventors-prize": {
    mode: "nomination",
    label: "Nur über Nominierung",
    note: "Der Einstieg beginnt mit einer Nominierung und nicht mit einer normalen Wettbewerbseinreichung.",
    via: [{ label: "Nominierung für den Young Inventors Prize" }],
    confidence: "high",
  },
  "ja-europe-company-of-the-year": {
    mode: "qualification",
    label: "Europäische Anschlussstufe",
    note: "Das europäische Finale ist nur nach der nationalen Qualifikation im JA-Schülerfirmenprogramm erreichbar.",
    via: [
      {
        competitionId: "iw-junior-schuelerfirmenwettbewerb",
        label: "Nationales JA-Schülerfirmenprogramm",
      },
    ],
    confidence: "high",
  },
  "ja-europe-enterprise-challenge": {
    mode: "qualification",
    label: "Europäische Anschlussstufe",
    note: "Das europäische Finale setzt die Qualifikation über ein nationales JA-Hochschulprogramm voraus.",
    via: [{ label: "Nationales JA-Programm für Hochschulteams" }],
    confidence: "high",
  },
  "european-best-engineering-competition": {
    mode: "institution_mediated",
    label: "Einstieg über lokale Hochschulrunde",
    note: "Die europäische EBEC-Stufe folgt auf lokale und nationale beziehungsweise regionale BEST-Runden; teilnehmen können Studierende an Hochschulen mit lokaler BEST-Gruppe.",
    via: [{ label: "Lokale EBEC-Runde an einer teilnehmenden Hochschule" }],
    confidence: "high",
  },
  "european-money-quiz": {
    mode: "school_mediated",
    label: "Einstieg über Klassenquiz",
    note: "Der offene Weg beginnt als nationales Klassenquiz; erst die nationalen Gewinnerteams fahren zum Europafinale.",
    via: [
      {
        competitionId: "european-money-quiz-national-germany",
        label: "Deutsche nationale Auswahl",
      },
    ],
    confidence: "high",
  },
  "european-cybersecurity-challenge": {
    mode: "qualification",
    label: "Nur über Nationalteam",
    note: "Beim europäischen Finale treten nationale Teams an; der Einstieg erfolgt über den nationalen Cybersecurity-Wettbewerb.",
    via: [
      {
        competitionId: "cyber-security-challenge-germany",
        label: "Cyber Security Challenge Germany",
      },
    ],
    confidence: "high",
  },
  iypt: {
    mode: "qualification",
    label: "Nur über Nationalteam",
    note: "Das internationale Turnier wird mit Nationalteams bestritten; in Deutschland führt das GYPT dorthin.",
    via: [
      { competitionId: "gypt", label: "German Young Physicists’ Tournament" },
    ],
    confidence: "high",
  },
  "international-brain-bee": {
    mode: "qualification",
    label: "Internationale Anschlussstufe",
    note: "Die internationale Brain Bee ist nur über einen nationalen Wettbewerb erreichbar.",
    via: [
      {
        competitionId: "deutsche-neurowissenschaften-olympiade",
        label: "Deutsche Neurowissenschaften-Olympiade",
      },
    ],
    confidence: "high",
  },
  "central-european-olympiad-in-informatics": {
    mode: "qualification",
    label: "Nur über Nationalteam",
    note: "Teilnehmen können Mitglieder nationaler Informatikolympiade-Teams.",
    via: [
      {
        competitionId: "informatik-olympiade-deutschland",
        label: "Deutscher Informatik-Auswahlweg",
      },
    ],
    confidence: "high",
  },
  "baltic-olympiad-in-informatics": {
    mode: "qualification",
    label: "Nur über Nationalteam",
    note: "Teilnehmen können Mitglieder nationaler Informatikolympiade-Teams.",
    via: [
      {
        competitionId: "informatik-olympiade-deutschland",
        label: "Deutscher Informatik-Auswahlweg",
      },
    ],
    confidence: "high",
  },
  "romania-master-of-mathematics": {
    mode: "invitation",
    label: "Nur auf Einladung",
    note: "Der Wettbewerb arbeitet mit eingeladenen Länder- und Schulteams.",
    via: [
      { label: "Einladung eines leistungsstarken Länder- oder Schulteams" },
    ],
    confidence: "high",
  },
  "romania-master-of-physics": {
    mode: "invitation",
    label: "Nur auf Einladung",
    note: "Der Wettbewerb arbeitet mit eingeladenen Länder- und Schulteams.",
    via: [
      { label: "Einladung eines leistungsstarken Länder- oder Schulteams" },
    ],
    confidence: "high",
  },
  "stockholm-junior-water-prize": {
    mode: "qualification",
    label: "Internationale Anschlussstufe",
    note: "Zum internationalen Finale fährt das Gewinnerprojekt einer nationalen Auswahl.",
    via: [{ label: "Nationaler Wasser- oder Umweltwettbewerb" }],
    confidence: "high",
  },
  "esa-cansat-europe": {
    mode: "qualification",
    label: "Europäische Anschlussstufe",
    note: "Die europäische ESA-Stufe ist für Gewinnerteams nationaler CanSat-Wettbewerbe vorgesehen.",
    via: [
      {
        competitionId: "deutscher-cansat-wettbewerb",
        label: "Deutscher CanSat-Wettbewerb",
      },
    ],
    confidence: "high",
  },
  "first-global-challenge": {
    mode: "qualification",
    label: "Nur über Nationalteam",
    note: "Beim FIRST Global Challenge treten ausgewählte Jugend-Nationalteams an.",
    via: [{ label: "Nationales FIRST-Global-Auswahlverfahren" }],
    confidence: "medium",
  },
  "worldskills-competition": {
    mode: "qualification",
    label: "Nur über Berufe-Nationalteam",
    note: "Deutschland entsendet qualifizierte Mitglieder der Berufe-Nationalmannschaft; der Einstieg liegt in regionalen und deutschen Berufsmeisterschaften.",
    via: [
      { label: "Regionale und Deutsche Meisterschaft im jeweiligen Beruf" },
    ],
    confidence: "high",
  },
  euroskills: {
    mode: "qualification",
    label: "Nur über Berufe-Nationalteam",
    note: "Für die Europameisterschaft qualifizieren sich Mitglieder der deutschen Berufe-Nationalmannschaft über Berufsmeisterschaften und weitere Auswahlverfahren.",
    via: [
      { label: "Regionale und Deutsche Meisterschaft im jeweiligen Beruf" },
    ],
    confidence: "high",
  },
  "enactus-world-cup": {
    mode: "qualification",
    label: "Internationale Anschlussstufe",
    note: "Der World Cup folgt auf die nationalen Enactus-Wettbewerbe.",
    via: [
      { competitionId: "enactus-national-cup", label: "Enactus National Cup" },
    ],
    confidence: "medium",
  },
  "biodesign-challenge": {
    mode: "institution_mediated",
    label: "Über teilnehmende Hochschule",
    note: "Teams starten über einen Kurs oder eine teilnehmende Hochschule, nicht als unabhängige Einzelbewerbung.",
    via: [{ label: "Teilnehmender Hochschulkurs" }],
    confidence: "high",
  },
  "juvenes-translatores": {
    mode: "school_mediated",
    label: "Anmeldung über Schule",
    note: "Schulen melden sich an und werden gegebenenfalls ausgelost; Schüler:innen können nicht unabhängig starten.",
    via: [{ label: "Teilnehmende bzw. ausgeloste Schule" }],
    confidence: "high",
  },
  "schuelerzeitungswettbewerb-der-laender": {
    mode: "school_mediated",
    label: "Meist über Landeswettbewerb",
    note: "Die Bundesrunde läuft überwiegend über die Landeswettbewerbe; für Sonderpreise gibt es teilweise direkte Wege.",
    via: [{ label: "Landes-Schülerzeitungswettbewerb oder Sonderpreis" }],
    confidence: "high",
  },
  "bundescup-spielend-russisch-lernen": {
    mode: "school_mediated",
    label: "Einstieg über Schulrunde",
    note: "Der Wettbewerb beginnt mit einer schulinternen Runde.",
    via: [
      {
        competitionId: "bundescup-russisch-schulrunde",
        label: "Schulinterne Runde",
      },
    ],
    confidence: "high",
  },
  "diercke-igeo": {
    mode: "school_mediated",
    label: "Einstieg über Schule",
    note: "Der Weg beginnt mit einem Schulwettbewerb und führt über Landes- und Bundesstufen zum Nationalteam.",
    via: [{ label: "Schul- und Landeswettbewerb" }],
    confidence: "high",
  },
  "international-economics-olympiad": {
    mode: "qualification",
    label: "Nur über Nationalteam",
    note: "Die internationale Olympiade setzt eine nationale Qualifikation voraus.",
    via: [{ label: "Nationaler Wirtschafts-Olympiade-Auswahlweg" }],
    confidence: "medium",
  },
  "international-olympiad-in-informatics": {
    mode: "qualification",
    label: "Nur über Nationalteam",
    note: "Länder entsenden kleine Nationalteams nach einem nationalen Auswahlverfahren.",
    via: [
      {
        competitionId: "informatik-olympiade-deutschland",
        label: "Deutscher Informatik-Auswahlweg",
      },
    ],
    confidence: "high",
  },
  "international-olympiad-in-ai": {
    mode: "qualification",
    label: "Nur über Nationalteam",
    note: "Die internationale KI-Olympiade wird über nationale Auswahlwege erreicht.",
    via: [{ label: "Nationaler KI-Olympiade-Auswahlweg" }],
    confidence: "medium",
  },
  "european-girls-olympiad-in-informatics": {
    mode: "qualification",
    label: "Nur über Nationalteam",
    note: "Die EGOI wird mit nationalen Teams bestritten.",
    via: [
      { competitionId: "egoi-deutschland", label: "Deutsche EGOI-Auswahl" },
    ],
    confidence: "high",
  },
  "international-linguistics-olympiad": {
    mode: "qualification",
    label: "Nur über Nationalteam",
    note: "Die IOL wird über nationale Linguistik-Olympiaden erreicht.",
    via: [
      {
        competitionId: "deutsche-linguistik-olympiade",
        label: "Deutsche Linguistik-Olympiade",
      },
    ],
    confidence: "high",
  },
  "european-physics-olympiad": {
    mode: "qualification",
    label: "Nur über Nationalteam",
    note: "Teilnehmende werden über nationale Physik-Auswahlwege entsandt.",
    via: [
      {
        competitionId: "ipho",
        label: "Internationale PhysikOlympiade in Deutschland",
      },
    ],
    confidence: "high",
  },
  "international-biology-olympiad": {
    mode: "qualification",
    label: "Nur über Nationalteam",
    note: "Die internationale IBO ist die Endstufe der nationalen Biologie-Auswahl.",
    via: [
      {
        competitionId: "ibo",
        label: "Internationale BiologieOlympiade in Deutschland",
      },
    ],
    confidence: "high",
  },
  "international-junior-science-olympiad": {
    mode: "qualification",
    label: "Nur über Nationalteam",
    note: "Die internationale IJSO ist die Endstufe des nationalen Auswahlwettbewerbs.",
    via: [
      {
        competitionId: "ijso",
        label: "Internationale JuniorScienceOlympiade in Deutschland",
      },
    ],
    confidence: "high",
  },
  "middle-european-mathematical-olympiad": {
    mode: "qualification",
    label: "Nur über Delegation",
    note: "Teilnehmende starten als Mitglieder einer nationalen Delegation.",
    via: [
      {
        competitionId: "imo-auswahl",
        label: "Deutscher Mathematik-Auswahlweg",
      },
    ],
    confidence: "high",
  },
  "world-schools-debating-championships": {
    mode: "qualification",
    label: "Nur über Nationalteam",
    note: "Bei der Weltmeisterschaft treten nationale Schuldebattierteams an.",
    via: [{ label: "Nationaler Debattier-Auswahlweg" }],
    confidence: "high",
  },
  "international-philosophy-olympiad": {
    mode: "qualification",
    label: "Nur über Nationalteam",
    note: "Die internationale Philosophie-Olympiade wird über nationale Auswahlwege erreicht.",
    via: [
      {
        competitionId: "philosophischer-essay",
        label: "Nationaler Philosophie-/Essay-Auswahlweg",
      },
    ],
    confidence: "medium",
  },
  "international-geography-olympiad": {
    mode: "qualification",
    label: "Nur über Nationalteam",
    note: "Die iGeo wird über nationale Geographie-Auswahlwettbewerbe erreicht.",
    via: [{ competitionId: "diercke-igeo", label: "Diercke iGeo Wettbewerb" }],
    confidence: "high",
  },
  "international-earth-science-olympiad": {
    mode: "qualification",
    label: "Nur über Nationalteam",
    note: "Die internationale Endstufe wird über eine nationale Geowissenschafts-Olympiade erreicht.",
    via: [
      {
        competitionId: "deutsche-olympiade-der-geowissenschaften",
        label: "Deutsche Olympiade der Geowissenschaften",
      },
    ],
    confidence: "high",
  },
  "international-mathematical-olympiad": {
    mode: "qualification",
    label: "Nur über Nationalteam",
    note: "Die IMO ist die internationale Endstufe des deutschen AIMO-Auswahlwegs.",
    via: [{ competitionId: "imo-auswahl", label: "Auswahlwettbewerb zur IMO" }],
    confidence: "high",
  },
  "international-physics-olympiad": {
    mode: "qualification",
    label: "Nur über Nationalteam",
    note: "Die internationale IPhO ist die Endstufe des deutschen Auswahlwettbewerbs.",
    via: [
      {
        competitionId: "ipho",
        label: "Internationale PhysikOlympiade in Deutschland",
      },
    ],
    confidence: "high",
  },
  "international-chemistry-olympiad": {
    mode: "qualification",
    label: "Nur über Nationalteam",
    note: "Die internationale IChO ist die Endstufe des deutschen Auswahlwettbewerbs.",
    via: [
      {
        competitionId: "icho",
        label: "Internationale ChemieOlympiade in Deutschland",
      },
    ],
    confidence: "high",
  },
};

export function entryRouteFor(
  competition: Pick<Competition, "id">,
): EntryRoute {
  return ROUTES[competition.id] ?? DIRECT_ENTRY;
}

export function isOpenEntry(competition: Pick<Competition, "id">) {
  const mode = entryRouteFor(competition).mode;
  return mode === "direct" || mode === "school_mediated";
}

export function requiresPriorAccess(competition: Pick<Competition, "id">) {
  return !isOpenEntry(competition);
}

export function accessGateReason(competition: Pick<Competition, "id">) {
  const route = entryRouteFor(competition);
  return route.mode === "direct" || route.mode === "school_mediated"
    ? null
    : `${route.label}: ${route.note}`;
}

export const curatedAccessRouteCount = Object.keys(ROUTES).length;
