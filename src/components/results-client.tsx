"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { useMemo, useState, useSyncExternalStore } from "react";
import { CompetitionStrip } from "@/components/competition-strip";
import { shortDeadline } from "@/lib/format";
import { rankCompetitionFamilies, type DetailedMatchResult } from "@/lib/matching";
import { PROFILE_CHANGE_EVENT, PROFILE_STORAGE_KEY } from "@/lib/profile";
import type { Competition, MatchProfile } from "@/lib/types";

const FIT_WORDS: Record<DetailedMatchResult["tier"], string> = {
  top: "Sehr starke Passform",
  strong: "Starke Passform",
  solid: "Gute Passform",
  possible: "Teilweise passend",
  weak: "Wenige Übereinstimmungen",
  browse: "Noch nicht bewertet",
};

function subscribeToProfile(onStoreChange: () => void) {
  if (typeof window === "undefined") return () => undefined;
  const handleStorage = (event: StorageEvent) => {
    if (event.key === PROFILE_STORAGE_KEY || event.key === null) onStoreChange();
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(PROFILE_CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(PROFILE_CHANGE_EVENT, onStoreChange);
  };
}

function profileSnapshot() {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(PROFILE_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function parseProfile(snapshot: string): MatchProfile | null {
  if (!snapshot) return null;
  try {
    const value = JSON.parse(snapshot) as MatchProfile;
    return Array.isArray(value.interests) && Array.isArray(value.formats) ? value : null;
  } catch {
    return null;
  }
}

function fitWord(result: DetailedMatchResult) {
  return FIT_WORDS[result.tier];
}

function deadlineWord(result: DetailedMatchResult) {
  if (result.deadlineStatus === "closed") return "Frist aktuell vorbei";
  if (result.deadlineStatus === "today") return "Frist heute";
  if (result.deadlineStatus === "ongoing") return "Teilnahme laufend";
  if (result.deadlineStatus === "soon" && result.daysLeft != null) {
    return result.daysLeft === 1 ? "Noch 1 Tag" : `Noch ${result.daysLeft} Tage`;
  }
  if (result.deadlineStatus === "unknown") return "Termin noch offen";
  return shortDeadline(result.competition.nextDeadline?.iso, "Termin noch offen");
}

function TopMatch({ result }: { result: DetailedMatchResult }) {
  const competition = result.competition;
  const reasons = result.reasons.slice(0, 3);

  return (
    <section
      className="top-match"
      aria-labelledby="top-match-title"
      style={
        {
          "--category-color": competition.category.color,
          "--category-tint": competition.category.tint,
        } as CSSProperties
      }
    >
      <div className="top-match__rank" aria-label="Rang 1">
        <span>Rang</span>
        <strong>01</strong>
      </div>

      <div className="top-match__main">
        <div className="top-match__meta">
          <span className="top-match__best">Beste Übereinstimmung</span>
          <span className="top-match__category"><i aria-hidden="true" />{competition.category.label}</span>
          <span className="top-match__eligible"><i aria-hidden="true" />Teilnahme möglich</span>
        </div>
        <p className="top-match__org">{competition.org}</p>
        <h2 id="top-match-title">
          <Link href={`/wettbewerb/${competition.id}`}>{competition.name}</Link>
        </h2>

        {reasons.length ? (
          <ul className="top-match__reasons" aria-label="Warum dieser Wettbewerb am besten passt">
            {reasons.map((reason, index) => <li key={`${reason}-${index}`}>{reason}</li>)}
          </ul>
        ) : null}
      </div>

      <aside className="top-match__decision" aria-label="Passform und Frist">
        <div className={`top-match__fit top-match__fit--${result.tier}`}>
          <span>Passform</span>
          <strong>{fitWord(result)}</strong>
        </div>
        <div className={`top-match__deadline top-match__deadline--${result.deadlineStatus}`}>
          <span>Frist</span>
          <strong>{deadlineWord(result)}</strong>
          <small>{competition.deadlineLabel}</small>
        </div>
        <Link className="top-match__cta" href={`/wettbewerb/${competition.id}`}>
          Wettbewerbsdetails öffnen <span aria-hidden="true">→</span>
        </Link>
      </aside>
    </section>
  );
}

function ProfileSummary({ profile }: { profile: MatchProfile }) {
  const labels = [
    profile.role === "schueler" ? "Schule" : profile.role === "studis" ? "Studium" : profile.role === "azubi" ? "Ausbildung" : profile.role ? "Junge Erwachsene" : null,
    profile.grade ? `Klasse ${profile.grade}` : null,
    ...profile.interests.slice(0, 3),
    profile.stage,
    profile.effort ? `Aufwand ${profile.effort}` : null,
  ].filter(Boolean);
  return (
    <div className="result-pass-summary">
      <span className="result-pass-summary__label">Deine Angaben</span>
      <div>{labels.map((label) => <span key={label}>{String(label).replaceAll("_", " ")}</span>)}</div>
      <Link href={`/finden?weg=${profile.path === "project" ? "projekt" : "entdecken"}`}>Angaben bearbeiten</Link>
    </div>
  );
}

export function ResultsClient({ competitions }: { competitions: Competition[] }) {
  const [visible, setVisible] = useState(12);
  const snapshot = useSyncExternalStore(subscribeToProfile, profileSnapshot, () => "");
  const profile = useMemo(() => parseProfile(snapshot), [snapshot]);

  const ranked = useMemo(() => (profile ? rankCompetitionFamilies(competitions, profile) : []), [competitions, profile]);
  const eligible = ranked.filter((result) => result.eligible);
  const excluded = ranked.filter((result) => !result.eligible);
  const strong = eligible.filter((result) => result.tier === "top" || result.tier === "strong");
  const top = eligible[0];

  if (!profile) {
    return (
      <section className="empty-state notch">
        <p className="eyebrow">Noch kein Suchpass</p>
        <h1>Lege zuerst deinen Suchpass an.</h1>
        <p className="lede">Beantworte sieben kurze Fragen. Danach prüfen wir Teilnahmebedingungen und sortieren passende Wettbewerbe nach deinen Angaben.</p>
        <Link className="button-primary" href="/finden">Suchpass beginnen</Link>
      </section>
    );
  }

  return (
    <>
      <header className="results-intro results-overview">
        <div>
          <p className="eyebrow">Deine Treffer</p>
          <h1>{eligible.length ? `${eligible.length} Wettbewerbe stehen dir offen.` : "Aktuell erfüllt kein Wettbewerb alle Teilnahmebedingungen."}</h1>
          <p className="lede">
            Zuerst wurden die Teilnahmebedingungen geprüft. Danach haben wir Interessen, Ziele, gewünschte Formate und Aufwand verglichen.
          </p>
        </div>
        <div className="result-tally" aria-label="Ergebnisübersicht">
          <span><strong>{competitions.length}</strong><small>im Register geprüft</small></span>
          <span><strong>{eligible.length}</strong><small>Teilnahme möglich</small></span>
          <span><strong>{strong.length}</strong><small>mit hoher Passform</small></span>
        </div>
      </header>

      <ProfileSummary profile={profile} />
      {top ? <TopMatch result={top} /> : null}

      <section className="results-ledger results-more" aria-labelledby="results-list-title">
        <div className="results-ledger__heading results-more__heading">
          <div>
            <p className="eyebrow">{top ? "Weitere passende Wettbewerbe" : "Ergebnis"}</p>
            <h2 id="results-list-title">{top ? "Weitere Ergebnisse" : "Keine Teilnahme möglich"}</h2>
          </div>
          <p>{top ? "Diese Wettbewerbe erfüllen ebenfalls deine Teilnahmebedingungen und folgen nach Passform sortiert." : "Unter den erfassten Wettbewerben erfüllt derzeit keiner alle angegebenen Teilnahmebedingungen."}</p>
        </div>
        <div className="results-list results-more__list">
          {eligible.slice(1, visible + 1).map((result, index) => (
            <CompetitionStrip competition={result.competition} match={result} index={index + 1} key={result.competition.id} />
          ))}
        </div>
        {eligible.length <= 1 ? (
          <p className="results-more__empty">
            {top ? "Es gibt derzeit keinen weiteren teilnahmeberechtigten Treffer." : "Passe deinen Suchpass an oder prüfe unten die konkreten Ausschlussgründe."}
          </p>
        ) : null}
        {visible < eligible.length - 1 ? (
          <button className="load-more results-more__load" type="button" onClick={() => setVisible((value) => value + 12)}>
            Weitere 12 Ergebnisse anzeigen <span>{Math.min(visible, eligible.length - 1)} von {eligible.length - 1}</span>
          </button>
        ) : null}
      </section>

      {excluded.length ? (
        <details className="excluded-results">
          <summary><span>{excluded.length}</span> erfüllen einzelne Teilnahmebedingungen nicht</summary>
          <p>Zu jedem Wettbewerb ist der konkrete Ausschlussgrund angegeben.</p>
          <div className="excluded-list">
            {excluded.slice(0, 18).map((result) => (
              <Link href={`/wettbewerb/${result.competition.id}`} key={result.competition.id}>
                <strong>{result.competition.name}</strong>
                <span>{result.gateReasons.join(" · ")}</span>
                <i aria-hidden="true">→</i>
              </Link>
            ))}
          </div>
        </details>
      ) : null}
    </>
  );
}
