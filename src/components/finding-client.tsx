"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PassMark } from "@/components/pass-mark";
import { evaluateEligibility } from "@/lib/matching";
import { emptyProfile, readProfile, writeProfile } from "@/lib/profile";
import type { Competition, MatchProfile } from "@/lib/types";

type Option = { value: string; label: string; note?: string };
type StepKey = "role" | "level" | "interests" | "stage" | "project" | "outcomes" | "formats" | "reality";

const ROLES: Option[] = [
  { value: "schueler", label: "Schule", note: "Klasse 1 bis 13" },
  { value: "studis", label: "Studium", note: "Hochschule oder Universität" },
  { value: "azubi", label: "Ausbildung", note: "Berufliche Ausbildung" },
  { value: "junge_erwachsene", label: "Junge Erwachsene", note: "Gap Year, Berufseinstieg oder andere Situation" },
];

const INTERESTS: Option[] = [
  { value: "mathe", label: "Mathematik & Logik" },
  { value: "informatik", label: "Informatik & KI" },
  { value: "naturwissenschaft", label: "Forschung & Natur" },
  { value: "technik", label: "Technik & Engineering" },
  { value: "umwelt", label: "Umwelt & Klima" },
  { value: "gesellschaft", label: "Gesellschaft & Politik" },
  { value: "wirtschaft", label: "Wirtschaft & Gründung" },
  { value: "sprache", label: "Sprache & Literatur" },
  { value: "kunst", label: "Kunst, Musik & Medien" },
];

const PROJECT_TYPES: Option[] = [
  { value: "startup", label: "Geschäftsidee", note: "Angebot, Markt oder Organisation" },
  { value: "hardware", label: "Ding & Prototyp", note: "Mechanik, Elektronik oder Produkt" },
  { value: "app", label: "Software & App", note: "Code, Daten oder digitale Lösung" },
  { value: "sensorik", label: "Experiment & Messung", note: "Sensorik, Labor oder Feldarbeit" },
  { value: "forschung", label: "Forschungsfrage", note: "Hypothese, Analyse oder Studie" },
  { value: "kreativ", label: "Kreativarbeit", note: "Text, Gestaltung, Film oder Musik" },
];

const OUTCOMES: Option[] = [
  { value: "build", label: "Etwas bauen" },
  { value: "research", label: "Etwas herausfinden" },
  { value: "market", label: "Eine Idee auf den Markt bringen" },
  { value: "impact", label: "Gesellschaftlich etwas bewegen" },
  { value: "creative", label: "Etwas Eigenes gestalten" },
  { value: "practice", label: "Mich ausprobieren und lernen" },
];

const FORMATS: Option[] = [
  { value: "own_project", label: "Eigenes Projekt einreichen" },
  { value: "pitch", label: "Präsentieren oder pitchen" },
  { value: "tasks", label: "Aufgaben lösen" },
  { value: "olympiad", label: "Mehrere Runden oder Olympiade" },
  { value: "quiz", label: "Kurzes Quiz oder Online-Runde" },
  { value: "camp", label: "Vor Ort, Camp oder Finale" },
];

const STAGES: Array<{ value: MatchProfile["stage"]; label: string; note: string }> = [
  { value: "idee", label: "Erste Idee", note: "Ich kann sie in wenigen Sätzen erklären" },
  { value: "konzept", label: "Klares Konzept", note: "Ziel und Vorgehen stehen" },
  { value: "prototyp", label: "Prototyp", note: "Etwas funktioniert oder ist sichtbar" },
  { value: "pilot", label: "Schon erprobt", note: "Es gibt Tests, Nutzer:innen oder Wirkung" },
];

function toggle(values: string[], value: string) {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}

function OptionList({
  options,
  selected,
  onToggle,
  multiple = true,
}: {
  options: Option[];
  selected: string[];
  onToggle: (value: string) => void;
  multiple?: boolean;
}) {
  return (
    <div className="finder-options" role={multiple ? "group" : "radiogroup"}>
      {options.map((option, index) => {
        const active = selected.includes(option.value);
        return (
          <button
            type="button"
            className={active ? "is-selected" : ""}
            onClick={() => onToggle(option.value)}
            aria-pressed={multiple ? active : undefined}
            role={multiple ? undefined : "radio"}
            aria-checked={multiple ? undefined : active}
            key={option.value}
          >
            <span className="finder-option__key">{index + 1}</span>
            <span className="finder-option__body"><strong>{option.label}</strong>{option.note ? <small>{option.note}</small> : null}</span>
            <span className="finder-option__mark" aria-hidden="true">{active ? "×" : "+"}</span>
          </button>
        );
      })}
    </div>
  );
}

function SearchPass({ profile, answered }: { profile: MatchProfile; answered: number }) {
  const labels = [
    profile.role === "schueler" ? "Schule" : profile.role === "studis" ? "Studium" : profile.role === "azubi" ? "Ausbildung" : profile.role ? "Junge Erwachsene" : null,
    profile.grade ? `Klasse ${profile.grade}` : null,
    ...profile.interests.slice(0, 3).map((value) => INTERESTS.find((item) => item.value === value)?.label ?? value),
    profile.stage ? STAGES.find((item) => item.value === profile.stage)?.label : null,
    ...profile.outcomes.slice(0, 2).map((value) => OUTCOMES.find((item) => item.value === value)?.label ?? value),
    profile.effort ? `${profile.effort === 1 ? "Kurz" : profile.effort === 2 ? "Mittel" : "Intensiv"}er Aufwand` : null,
  ].filter(Boolean) as string[];

  return (
    <aside className="search-pass" aria-label="Dein Suchpass">
      <div className="search-pass__top">
        <span>Suchpass</span><strong>{String(answered).padStart(2, "0")}</strong>
      </div>
      <div className="search-pass__mark"><PassMark /></div>
      <h2>{profile.path === "project" ? "Projektprofil" : "Entdeckungsprofil"}</h2>
      <div className="search-pass__slots">
        {labels.length ? labels.map((label, index) => <span key={`${label}-${index}`}>{label}</span>) : <p>Deine Antworten erscheinen hier als Filter.</p>}
      </div>
      <p className="search-pass__note">Alle Angaben bleiben editierbar; leere Felder werden bei der Auswahl übersprungen.</p>
    </aside>
  );
}

export function FindingClient({ initialPath, competitions }: { initialPath: MatchProfile["path"]; competitions: Competition[] }) {
  const router = useRouter();
  const steps = useMemo<StepKey[]>(
    () => initialPath === "project"
      ? ["role", "level", "stage", "interests", "project", "outcomes", "formats", "reality"]
      : ["role", "level", "interests", "project", "outcomes", "formats", "reality"],
    [initialPath],
  );
  const [stepIndex, setStepIndex] = useState(0);
  const [profile, setProfile] = useState<MatchProfile>(() => emptyProfile(initialPath));
  const storageReady = useRef(false);
  const step = steps[stepIndex];
  const stageRef = useRef<HTMLDivElement>(null);
  const chaptersRef = useRef<HTMLElement>(null);
  const questionRef = useRef<HTMLDivElement>(null);
  const previousStepRef = useRef<StepKey>(step);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const saved = readProfile();
      storageReady.current = true;
      if (saved?.path === initialPath) setProfile(saved);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [initialPath]);

  useEffect(() => {
    if (storageReady.current) writeProfile(profile);
  }, [profile]);

  useEffect(() => {
    if (previousStepRef.current === step) return;
    previousStepRef.current = step;

    const frame = window.requestAnimationFrame(() => {
      stageRef.current?.scrollTo({ top: 0, left: 0, behavior: "instant" });

      if (window.matchMedia("(max-width: 1023px)").matches) {
        chaptersRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
      }

      questionRef.current?.querySelector<HTMLHeadingElement>("h1")?.focus({ preventScroll: true });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [step]);

  const patchProfile = (patch: Partial<MatchProfile>) => setProfile((current) => ({ ...current, ...patch }));
  const next = () => {
    if (stepIndex >= steps.length - 1) {
      writeProfile(profile);
      router.push("/treffer");
      return;
    }
    setStepIndex((value) => value + 1);
  };
  const back = () => setStepIndex((value) => Math.max(0, value - 1));
  const chapter = stepIndex <= 1 ? 0 : step === "reality" ? 2 : 1;
  const approxEligible = competitions.filter((competition) => evaluateEligibility(competition, profile).eligible).length;

  return (
    <div className="finder-layout">
      <div className="finder-main">
        <nav ref={chaptersRef} className="finder-chapters" aria-label="Matching-Kapitel">
          {["Teilnahme", "Interessen", "Rahmen"].map((label, index) => (
            <span className={index === chapter ? "is-current" : index < chapter ? "is-done" : ""} key={label}>
              <i>{index < chapter ? "OK" : String(index + 1).padStart(2, "0")}</i>{label}
            </span>
          ))}
        </nav>

        <div ref={stageRef} className="finder-stage">
        <div ref={questionRef} className="finder-question" key={step}>
          {step === "role" ? <>
            <p className="question-kicker">Teilnahme · Ausgangspunkt</p>
            <h1 tabIndex={-1}>Wo stehst du gerade?</h1>
            <p className="question-help">Deine Ausbildungs- oder Lebensphase grenzt Wettbewerbe mit festen Zielgruppen ein.</p>
            <OptionList options={ROLES} selected={profile.role ? [profile.role] : []} multiple={false} onToggle={(value) => patchProfile({ role: value as MatchProfile["role"] })} />
          </> : null}

          {step === "level" ? <>
            <p className="question-kicker">Teilnahme · Stufe</p>
            <h1 tabIndex={-1}>{profile.role === "schueler" ? "In welcher Klasse bist du?" : "Wie alt bist du ungefähr?"}</h1>
            <p className="question-help">Optional. Die Angabe hilft, Klassen- oder Altersgrenzen genauer zu prüfen.</p>
            {profile.role === "schueler" ? (
              <div className="number-board" role="radiogroup" aria-label="Klasse auswählen">
                {Array.from({ length: 13 }, (_, index) => index + 1).map((grade) => (
                  <button type="button" role="radio" aria-checked={profile.grade === grade} className={profile.grade === grade ? "is-selected" : ""} onClick={() => patchProfile({ grade })} key={grade}>{grade}</button>
                ))}
              </div>
            ) : (
              <label className="age-input">Alter, wenn du es angeben möchtest<input type="number" min="10" max="35" value={profile.age ?? ""} onChange={(event) => patchProfile({ age: event.target.value ? Number(event.target.value) : undefined })} placeholder="z. B. 19" /></label>
            )}
          </> : null}

          {step === "interests" ? <>
            <p className="question-kicker">Inhalt · Themen</p>
            <h1 tabIndex={-1}>Welche Themen interessieren dich?</h1>
            <p className="question-help">Wähle bis zu drei Schwerpunkte. Verwandte Themen werden trotzdem mitgedacht.</p>
            <OptionList options={INTERESTS} selected={profile.interests} onToggle={(value) => patchProfile({ interests: profile.interests.includes(value) || profile.interests.length < 3 ? toggle(profile.interests, value) : profile.interests })} />
          </> : null}

          {step === "stage" ? <>
            <p className="question-kicker">Inhalt · Projektstand</p>
            <h1 tabIndex={-1}>Wie weit ist dein Projekt?</h1>
            <p className="question-help">Der Projektstand bestimmt, ob eine Idee, ein Konzept oder ein fertiger Beitrag gefragt ist.</p>
            <OptionList options={STAGES as Option[]} selected={profile.stage ? [profile.stage] : []} multiple={false} onToggle={(value) => patchProfile({ stage: value as MatchProfile["stage"] })} />
          </> : null}

          {step === "project" ? <>
            <p className="question-kicker">Inhalt · Arbeitsweise</p>
            <h1 tabIndex={-1}>{profile.path === "project" ? "Was steckt in deinem Projekt?" : "Was würdest du gern tun?"}</h1>
            <p className="question-help">Mehrfachauswahl ist möglich, wenn dein Projekt verschiedene Bereiche verbindet.</p>
            <OptionList options={PROJECT_TYPES} selected={profile.projectTypes} onToggle={(value) => patchProfile({ projectTypes: toggle(profile.projectTypes, value) })} />
          </> : null}

          {step === "outcomes" ? <>
            <p className="question-kicker">Inhalt · Ziel</p>
            <h1 tabIndex={-1}>Was möchtest du mit dem Wettbewerb erreichen?</h1>
            <p className="question-help">Damit unterscheiden wir Wettbewerbe mit ähnlichen Themen, aber verschiedenen Zielen.</p>
            <OptionList options={OUTCOMES} selected={profile.outcomes} onToggle={(value) => patchProfile({ outcomes: toggle(profile.outcomes, value) })} />
          </> : null}

          {step === "formats" ? <>
            <p className="question-kicker">Inhalt · Format</p>
            <h1 tabIndex={-1}>Welche Wettbewerbsform passt zu dir?</h1>
            <p className="question-help">Wähle alle Formate, die für dich infrage kommen.</p>
            <OptionList options={FORMATS} selected={profile.formats} onToggle={(value) => patchProfile({ formats: toggle(profile.formats, value) })} />
          </> : null}

          {step === "reality" ? <>
            <p className="question-kicker">Realität · Rahmen</p>
            <h1 tabIndex={-1}>Welche Rahmenbedingungen passen für dich?</h1>
            <p className="question-help">Zeit, Arbeitsmodus, Reichweite und Kosten grenzen die Auswahl weiter ein.</p>
            <div className="reality-board">
              <fieldset><legend>Zeitaufwand</legend>{[[1, "Kurz"], [2, "Mittel"], [3, "Intensiv"]].map(([value, label]) => <button type="button" className={profile.effort === value ? "is-selected" : ""} onClick={() => patchProfile({ effort: value as 1 | 2 | 3 })} key={value}>{label}</button>)}</fieldset>
              <fieldset><legend>Arbeitsmodus</legend>{[["solo", "Solo"], ["team", "Team"], ["egal", "Beides"]].map(([value, label]) => <button type="button" className={profile.mode === value ? "is-selected" : ""} onClick={() => patchProfile({ mode: value as MatchProfile["mode"] })} key={value}>{label}</button>)}</fieldset>
              <fieldset><legend>Reichweite</legend>{[["de", "Deutschland"], ["eu", "Europa"], ["international", "International"], ["egal", "Offen"]].map(([value, label]) => <button type="button" className={profile.region === value ? "is-selected" : ""} onClick={() => patchProfile({ region: value as MatchProfile["region"] })} key={value}>{label}</button>)}</fieldset>
              <fieldset><legend>Kosten</legend>{[["kostenlos", "Nur kostenlos"], ["egal", "Offen"]].map(([value, label]) => <button type="button" className={profile.cost === value ? "is-selected" : ""} onClick={() => patchProfile({ cost: value as MatchProfile["cost"] })} key={value}>{label}</button>)}</fieldset>
            </div>
          </> : null}
        </div>
        </div>

        <div className="finder-controls">
          <button type="button" className="finder-back" onClick={back} disabled={stepIndex === 0}>Zurück</button>
          <span className="finder-live-count"><strong>{approxEligible}</strong> aktuell teilnahmeberechtigt</span>
          <button type="button" className="finder-skip" onClick={next}>{stepIndex === steps.length - 1 ? "Offene Angaben lassen" : "Frage überspringen"}</button>
          <button type="button" className="button-primary" onClick={next}>{stepIndex === steps.length - 1 ? "Treffer ansehen" : "Weiter"}</button>
        </div>
      </div>

      <SearchPass profile={profile} answered={stepIndex + 1} />
    </div>
  );
}
