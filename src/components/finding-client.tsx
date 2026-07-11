"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { PassMark } from "@/components/pass-mark";
import { evaluateEligibility } from "@/lib/matching";
import { emptyProfile, writeProfile } from "@/lib/profile";
import type { Competition, MatchProfile } from "@/lib/types";

type Option = { value: string; label: string; note?: string };
type StepKey =
  | "role"
  | "level"
  | "interests"
  | "stage"
  | "project"
  | "outcomes"
  | "formats"
  | "reality";

const WIZARD_HISTORY_KEY = "__deinWettbewerbWizard";

type WizardHistoryEntry = {
  sessionId: string;
  path: MatchProfile["path"];
  step: StepKey;
  profile: MatchProfile;
};

const ROLES: Option[] = [
  { value: "schueler", label: "Schule", note: "Klasse 1 bis 13" },
  { value: "studis", label: "Studium", note: "Hochschule oder Universität" },
  { value: "azubi", label: "Ausbildung", note: "Berufliche Ausbildung" },
  {
    value: "junge_erwachsene",
    label: "Junge Erwachsene",
    note: "Gap Year, Berufseinstieg oder andere Situation",
  },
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
  {
    value: "practice",
    label: "Aufgaben & Rätsel",
    note: "Vorgegebene Aufgaben, Quiz oder Olympiade",
  },
  {
    value: "startup",
    label: "Geschäftsidee",
    note: "Angebot, Markt oder Organisation",
  },
  {
    value: "hardware",
    label: "Ding & Prototyp",
    note: "Mechanik, Elektronik oder Produkt",
  },
  {
    value: "app",
    label: "Software & App",
    note: "Code, Daten oder digitale Lösung",
  },
  {
    value: "sensorik",
    label: "Experiment & Messung",
    note: "Sensorik, Labor oder Feldarbeit",
  },
  {
    value: "forschung",
    label: "Forschungsfrage",
    note: "Hypothese, Analyse oder Studie",
  },
  {
    value: "kreativ",
    label: "Kreativarbeit",
    note: "Text, Gestaltung, Film oder Musik",
  },
];

const OUTCOMES: Option[] = [
  { value: "build", label: "Etwas bauen" },
  { value: "research", label: "Etwas herausfinden" },
  { value: "market", label: "Eine Idee auf den Markt bringen" },
  { value: "impact", label: "Gesellschaftlich etwas bewegen" },
  { value: "creative", label: "Etwas Eigenes gestalten" },
  { value: "practice", label: "Mich ausprobieren und lernen" },
];

const TASK_OUTCOMES: Option[] = [
  { value: "practice", label: "Mich messen und lernen" },
  { value: "research", label: "Knifflige Fragen durchdringen" },
];

const FORMATS: Option[] = [
  { value: "own_project", label: "Eigenes Projekt einreichen" },
  { value: "pitch", label: "Präsentieren oder pitchen" },
  { value: "tasks", label: "Aufgaben lösen" },
  { value: "olympiad", label: "Mehrere Runden oder Olympiade" },
  { value: "quiz", label: "Kurzes Quiz oder Online-Runde" },
  { value: "camp", label: "Vor Ort, Camp oder Finale" },
];

const TASK_ORIGIN = "practice";
const TASK_FORMAT_VALUES = new Set(["tasks", "olympiad", "quiz"]);
const PROJECT_FORMAT_VALUES = new Set(["own_project", "pitch"]);
const TASK_OUTCOME_VALUES = new Set(
  TASK_OUTCOMES.map((option) => option.value),
);
const TASK_FORMATS = FORMATS.filter(
  (option) => TASK_FORMAT_VALUES.has(option.value) || option.value === "camp",
);

const STAGES: Array<{
  value: MatchProfile["stage"];
  label: string;
  note: string;
}> = [
  {
    value: "idee",
    label: "Erste Idee",
    note: "Ich kann sie in wenigen Sätzen erklären",
  },
  {
    value: "konzept",
    label: "Klares Konzept",
    note: "Ziel und Vorgehen stehen",
  },
  {
    value: "prototyp",
    label: "Prototyp",
    note: "Etwas funktioniert oder ist sichtbar",
  },
  {
    value: "pilot",
    label: "Schon erprobt",
    note: "Es gibt Tests, Nutzer:innen oder Wirkung",
  },
];

function toggle(values: string[], value: string) {
  return values.includes(value)
    ? values.filter((item) => item !== value)
    : [...values, value];
}

function isTaskOrigin(profile: MatchProfile) {
  return (
    profile.projectTypes.length === 1 && profile.projectTypes[0] === TASK_ORIGIN
  );
}

function stepsForProfile(
  path: MatchProfile["path"],
  profile: MatchProfile,
): StepKey[] {
  return path === "project"
    ? [
        "role",
        "level",
        "interests",
        "project",
        ...(isTaskOrigin(profile) ? [] : (["stage"] as StepKey[])),
        "outcomes",
        "formats",
        "reality",
      ]
    : [
        "role",
        "level",
        "interests",
        "project",
        "outcomes",
        "formats",
        "reality",
      ];
}

function isStepKey(value: unknown): value is StepKey {
  return [
    "role",
    "level",
    "interests",
    "stage",
    "project",
    "outcomes",
    "formats",
    "reality",
  ].includes(String(value));
}

function isHistoryProfile(value: unknown): value is MatchProfile {
  if (!value || typeof value !== "object") return false;
  const profile = value as Partial<MatchProfile>;
  return (
    (profile.path === "project" || profile.path === "discover") &&
    Array.isArray(profile.interests) &&
    Array.isArray(profile.projectTypes) &&
    Array.isArray(profile.outcomes) &&
    Array.isArray(profile.formats)
  );
}

function readWizardHistoryEntry(state: unknown): WizardHistoryEntry | null {
  if (!state || typeof state !== "object") return null;
  const entry = (state as Record<string, unknown>)[WIZARD_HISTORY_KEY];
  if (!entry || typeof entry !== "object") return null;

  const candidate = entry as Partial<WizardHistoryEntry>;
  if (
    typeof candidate.sessionId !== "string" ||
    (candidate.path !== "project" && candidate.path !== "discover") ||
    !isStepKey(candidate.step) ||
    !isHistoryProfile(candidate.profile)
  ) {
    return null;
  }

  return candidate as WizardHistoryEntry;
}

function createWizardSessionId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto)
    return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function wizardUrl(path: MatchProfile["path"], step: StepKey) {
  const url = new URL(window.location.href);
  url.searchParams.set("weg", path === "project" ? "projekt" : "entdecken");
  url.searchParams.set("schritt", step);
  return `${url.pathname}?${url.searchParams.toString()}${url.hash}`;
}

function writeWizardHistoryEntry(
  entry: WizardHistoryEntry,
  mode: "push" | "replace",
) {
  const currentState = window.history.state;
  const baseState =
    currentState && typeof currentState === "object" ? currentState : {};
  const nextState = { ...baseState, [WIZARD_HISTORY_KEY]: entry };
  const url = wizardUrl(entry.path, entry.step);

  if (mode === "push") {
    window.history.pushState(nextState, "", url);
  } else {
    window.history.replaceState(nextState, "", url);
  }
}

function isPageReload() {
  const navigation = window.performance.getEntriesByType("navigation").at(0) as
    PerformanceNavigationTiming | undefined;
  if (navigation?.type !== "reload") return false;

  // The navigation timing entry describes the whole document. After a reload
  // on another route, later client-side visits must still behave as new visits.
  const loadedUrl = new URL(navigation.name);
  const currentUrl = new URL(window.location.href);
  return (
    loadedUrl.pathname === currentUrl.pathname &&
    loadedUrl.search === currentUrl.search
  );
}

function toggleCompatibleFormat(values: string[], value: string) {
  const next = toggle(values, value);
  if (!next.includes(value)) return next;

  if (TASK_FORMAT_VALUES.has(value)) {
    return next.filter((item) => !PROJECT_FORMAT_VALUES.has(item));
  }

  if (PROJECT_FORMAT_VALUES.has(value)) {
    return next.filter((item) => !TASK_FORMAT_VALUES.has(item));
  }

  return next;
}

function OptionList({
  options,
  selected,
  onToggle,
  label,
  multiple = true,
}: {
  options: Option[];
  selected: string[];
  onToggle: (value: string) => void;
  label: string;
  multiple?: boolean;
}) {
  const selectAdjacentRadio = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (multiple) return;

    const direction =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? 1
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? -1
          : 0;
    const targetIndex =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? options.length - 1
          : direction
            ? (index + direction + options.length) % options.length
            : null;

    if (targetIndex === null) return;
    event.preventDefault();
    const buttons =
      event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(
        'button[role="radio"]',
      );
    buttons?.[targetIndex]?.focus();
    onToggle(options[targetIndex].value);
  };

  return (
    <div
      className="finder-options"
      role={multiple ? "group" : "radiogroup"}
      aria-label={label}
    >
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
            tabIndex={
              multiple
                ? undefined
                : active || (selected.length === 0 && index === 0)
                  ? 0
                  : -1
            }
            onKeyDown={(event) => selectAdjacentRadio(event, index)}
            key={option.value}
          >
            <span className="finder-option__key">{index + 1}</span>
            <span className="finder-option__body">
              <strong>{option.label}</strong>
              {option.note ? <small>{option.note}</small> : null}
            </span>
            <span className="finder-option__mark" aria-hidden="true">
              {active ? "×" : "+"}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function SearchPass({
  profile,
  answered,
}: {
  profile: MatchProfile;
  answered: number;
}) {
  const labels = [
    profile.role === "schueler"
      ? "Schule"
      : profile.role === "studis"
        ? "Studium"
        : profile.role === "azubi"
          ? "Ausbildung"
          : profile.role
            ? "Junge Erwachsene"
            : null,
    profile.grade ? `Klasse ${profile.grade}` : null,
    profile.age ? `${profile.age} Jahre` : null,
    ...profile.interests
      .slice(0, 3)
      .map(
        (value) =>
          INTERESTS.find((item) => item.value === value)?.label ?? value,
      ),
    profile.stage
      ? STAGES.find((item) => item.value === profile.stage)?.label
      : null,
    ...profile.projectTypes
      .slice(0, 2)
      .map(
        (value) =>
          PROJECT_TYPES.find((item) => item.value === value)?.label ?? value,
      ),
    ...profile.outcomes
      .slice(0, 2)
      .map(
        (value) =>
          OUTCOMES.find((item) => item.value === value)?.label ?? value,
      ),
    ...profile.formats
      .slice(0, 2)
      .map(
        (value) => FORMATS.find((item) => item.value === value)?.label ?? value,
      ),
    profile.effort
      ? `${profile.effort === 1 ? "Kurz" : profile.effort === 2 ? "Mittel" : "Intensiv"}er Aufwand`
      : null,
  ].filter(Boolean) as string[];

  return (
    <aside className="search-pass" aria-label="Dein Suchpass">
      <div className="search-pass__top">
        <span>Suchpass</span>
        <strong>{String(answered).padStart(2, "0")}</strong>
      </div>
      <div className="search-pass__mark">
        <PassMark />
      </div>
      <h2>
        {profile.path === "project" ? "Projektprofil" : "Entdeckungsprofil"}
      </h2>
      <div className="search-pass__slots">
        {labels.length ? (
          labels.map((label, index) => (
            <span key={`${label}-${index}`}>{label}</span>
          ))
        ) : (
          <p>Deine Antworten erscheinen hier als Filter.</p>
        )}
      </div>
      <p className="search-pass__note">
        Alle Angaben bleiben editierbar; leere Felder werden bei der Auswahl
        übersprungen.
      </p>
    </aside>
  );
}

function countAnsweredSteps(profile: MatchProfile, steps: StepKey[]) {
  return steps.filter((step) => {
    if (step === "role") return Boolean(profile.role);
    if (step === "level")
      return profile.role === "schueler"
        ? Boolean(profile.grade)
        : Boolean(profile.age);
    if (step === "stage") return Boolean(profile.stage);
    if (step === "interests") return profile.interests.length > 0;
    if (step === "project") return profile.projectTypes.length > 0;
    if (step === "outcomes") return profile.outcomes.length > 0;
    if (step === "formats") return profile.formats.length > 0;
    return Boolean(
      profile.effort || profile.mode || profile.region || profile.cost,
    );
  }).length;
}

export function FindingClient({
  initialPath,
  competitions,
}: {
  initialPath: MatchProfile["path"];
  competitions: Competition[];
}) {
  return (
    <FindingSession
      key={initialPath}
      initialPath={initialPath}
      competitions={competitions}
    />
  );
}

function FindingSession({
  initialPath,
  competitions,
}: {
  initialPath: MatchProfile["path"];
  competitions: Competition[];
}) {
  const router = useRouter();
  const [profile, setProfile] = useState<MatchProfile>(() =>
    emptyProfile(initialPath),
  );
  const taskOrigin = isTaskOrigin(profile);
  const steps = stepsForProfile(initialPath, profile);
  const [stepIndex, setStepIndex] = useState(0);
  const [direction, setDirection] = useState<"forward" | "backward">("forward");
  const [historyHydrated, setHistoryHydrated] = useState(false);
  const safeStepIndex = Math.min(stepIndex, steps.length - 1);
  const step = steps[safeStepIndex];
  const stageRef = useRef<HTMLDivElement>(null);
  const questionRef = useRef<HTMLDivElement>(null);
  const previousStepRef = useRef<StepKey>(step);
  const historyInitializedRef = useRef(false);
  const historyReadyRef = useRef(false);
  const sessionIdRef = useRef("");
  const profileRef = useRef(profile);
  const stepIndexRef = useRef(safeStepIndex);

  useEffect(() => {
    profileRef.current = profile;
    stepIndexRef.current = safeStepIndex;
  }, [profile, safeStepIndex]);

  useEffect(() => {
    if (historyInitializedRef.current) return;
    historyInitializedRef.current = true;

    const storedEntry = readWizardHistoryEntry(window.history.state);
    const urlStep = new URL(window.location.href).searchParams.get("schritt");
    const canRestore =
      !isPageReload() &&
      storedEntry?.path === initialPath &&
      storedEntry.step === urlStep;
    const initialProfile = canRestore
      ? { ...storedEntry.profile, path: initialPath }
      : emptyProfile(initialPath);
    const initialSteps = stepsForProfile(initialPath, initialProfile);
    const storedStepIndex = canRestore
      ? initialSteps.indexOf(storedEntry.step)
      : 0;
    const initialStepIndex = storedStepIndex >= 0 ? storedStepIndex : 0;

    sessionIdRef.current = canRestore
      ? storedEntry.sessionId
      : createWizardSessionId();
    profileRef.current = initialProfile;
    stepIndexRef.current = initialStepIndex;
    setProfile(initialProfile);
    setStepIndex(initialStepIndex);
    setDirection("forward");
    setHistoryHydrated(true);
  }, [initialPath]);

  useEffect(() => {
    if (!historyHydrated) return;

    historyReadyRef.current = true;
    const currentProfile = profileRef.current;
    const currentSteps = stepsForProfile(initialPath, currentProfile);
    const currentStep =
      currentSteps[Math.min(stepIndexRef.current, currentSteps.length - 1)];
    writeWizardHistoryEntry(
      {
        sessionId: sessionIdRef.current,
        path: initialPath,
        step: currentStep,
        profile: currentProfile,
      },
      "replace",
    );

    const handlePopState = (event: PopStateEvent) => {
      const entry = readWizardHistoryEntry(event.state);
      if (!entry || entry.path !== initialPath) return;

      const restoredProfile = { ...entry.profile, path: initialPath };
      const restoredSteps = stepsForProfile(initialPath, restoredProfile);
      const restoredIndex = restoredSteps.indexOf(entry.step);
      if (restoredIndex < 0) return;

      setDirection(
        restoredIndex < stepIndexRef.current ? "backward" : "forward",
      );
      sessionIdRef.current = entry.sessionId;
      profileRef.current = restoredProfile;
      stepIndexRef.current = restoredIndex;
      setProfile(restoredProfile);
      setStepIndex(restoredIndex);
    };

    window.addEventListener("popstate", handlePopState);
    return () => {
      historyReadyRef.current = false;
      window.removeEventListener("popstate", handlePopState);
    };
  }, [historyHydrated, initialPath]);

  useEffect(() => {
    if (!historyReadyRef.current) return;
    const currentEntry = readWizardHistoryEntry(window.history.state);
    if (
      !currentEntry ||
      currentEntry.sessionId !== sessionIdRef.current ||
      currentEntry.path !== initialPath
    ) {
      return;
    }

    writeWizardHistoryEntry(
      {
        sessionId: sessionIdRef.current,
        path: initialPath,
        step,
        profile,
      },
      "replace",
    );
  }, [historyHydrated, initialPath, profile, step]);

  useEffect(() => {
    if (previousStepRef.current === step) return;
    previousStepRef.current = step;

    const frame = window.requestAnimationFrame(() => {
      stageRef.current?.scrollTo({ top: 0, left: 0, behavior: "auto" });
      questionRef.current
        ?.querySelector<HTMLHeadingElement>("h1")
        ?.focus({ preventScroll: true });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [step]);

  const patchProfile = (patch: Partial<MatchProfile>) =>
    setProfile((current) => ({ ...current, ...patch }));
  const selectRole = (value: string) => {
    const role = value as NonNullable<MatchProfile["role"]>;
    setProfile((current) => ({
      ...current,
      role,
      grade: role === "schueler" ? current.grade : undefined,
      age: role === "schueler" ? undefined : current.age,
    }));
  };
  const toggleInterest = (value: string) => {
    setProfile((current) => ({
      ...current,
      interests:
        current.interests.includes(value) || current.interests.length < 3
          ? toggle(current.interests, value)
          : current.interests,
    }));
  };
  const toggleProjectType = (value: string) => {
    setProfile((current) => {
      const currentIsTaskOrigin = isTaskOrigin(current);

      if (value === TASK_ORIGIN) {
        if (currentIsTaskOrigin) return { ...current, projectTypes: [] };

        return {
          ...current,
          projectTypes: [TASK_ORIGIN],
          stage: undefined,
          outcomes: current.outcomes.filter((outcome) =>
            TASK_OUTCOME_VALUES.has(outcome),
          ),
          formats: current.formats.filter(
            (format) => TASK_FORMAT_VALUES.has(format) || format === "camp",
          ),
        };
      }

      return {
        ...current,
        projectTypes: currentIsTaskOrigin
          ? [value]
          : toggle(current.projectTypes, value),
        formats: currentIsTaskOrigin
          ? current.formats.filter((format) => !TASK_FORMAT_VALUES.has(format))
          : current.formats,
      };
    });
  };
  const toggleOutcome = (value: string) => {
    setProfile((current) => ({
      ...current,
      outcomes: toggle(current.outcomes, value),
    }));
  };
  const toggleFormat = (value: string) => {
    setProfile((current) => ({
      ...current,
      formats: toggleCompatibleFormat(current.formats, value),
    }));
  };
  const next = () => {
    if (safeStepIndex >= steps.length - 1) {
      writeProfile(profile);
      router.push("/treffer");
      return;
    }

    const nextIndex = safeStepIndex + 1;
    const nextStep = steps[nextIndex];
    if (historyReadyRef.current) {
      writeWizardHistoryEntry(
        {
          sessionId: sessionIdRef.current,
          path: initialPath,
          step: nextStep,
          profile,
        },
        "push",
      );
    }

    setDirection("forward");
    stepIndexRef.current = nextIndex;
    setStepIndex(nextIndex);
  };
  const back = () => {
    if (safeStepIndex === 0) return;
    setDirection("backward");
    const currentEntry = readWizardHistoryEntry(window.history.state);
    if (
      historyReadyRef.current &&
      currentEntry?.sessionId === sessionIdRef.current &&
      currentEntry.path === initialPath &&
      currentEntry.step === step
    ) {
      window.history.back();
      return;
    }

    const previousIndex = safeStepIndex - 1;
    const previousStep = steps[previousIndex];
    stepIndexRef.current = previousIndex;
    setStepIndex(previousIndex);
    if (historyReadyRef.current) {
      writeWizardHistoryEntry(
        {
          sessionId: sessionIdRef.current,
          path: initialPath,
          step: previousStep,
          profile,
        },
        "replace",
      );
    }
  };
  const chapter = safeStepIndex <= 1 ? 0 : step === "reality" ? 2 : 1;
  const hasTaskFormat = profile.formats.some((format) =>
    TASK_FORMAT_VALUES.has(format),
  );
  const hasProjectFormat = profile.formats.some((format) =>
    PROJECT_FORMAT_VALUES.has(format),
  );
  const availableFormats =
    taskOrigin || hasTaskFormat
      ? TASK_FORMATS
      : hasProjectFormat
        ? FORMATS.filter(
            (option) =>
              PROJECT_FORMAT_VALUES.has(option.value) ||
              option.value === "camp",
          )
        : FORMATS;
  const taskFocused = taskOrigin || hasTaskFormat;
  const approxEligible = competitions.filter(
    (competition) => evaluateEligibility(competition, profile).eligible,
  ).length;
  const answered = countAnsweredSteps(profile, steps);

  return (
    <div
      className="finder-layout"
      data-step={step}
      data-step-index={safeStepIndex}
      data-direction={direction}
      data-task-path={taskOrigin ? "true" : "false"}
    >
      <div className="finder-main">
        <nav
          className="finder-chapters"
          aria-label="Matching-Kapitel"
          data-chapter={chapter}
        >
          {["Teilnahme", "Interessen", "Rahmen"].map((label, index) => (
            <span
              className={
                index === chapter
                  ? "is-current"
                  : index < chapter
                    ? "is-done"
                    : ""
              }
              aria-current={index === chapter ? "step" : undefined}
              data-state={
                index === chapter
                  ? "current"
                  : index < chapter
                    ? "done"
                    : "upcoming"
              }
              key={label}
            >
              <i>
                {index < chapter ? "OK" : String(index + 1).padStart(2, "0")}
              </i>
              {label}
            </span>
          ))}
        </nav>

        <div ref={stageRef} className="finder-stage">
          <div
            ref={questionRef}
            className="finder-question"
            data-step={step}
            data-direction={direction}
            key={step}
          >
            {step === "role" ? (
              <>
                <p className="question-kicker">Teilnahme · Ausgangspunkt</p>
                <h1 tabIndex={-1}>Wo stehst du gerade?</h1>
                <p className="question-help">
                  Deine Ausbildungs- oder Lebensphase grenzt Wettbewerbe mit
                  festen Zielgruppen ein.
                </p>
                <OptionList
                  label="Ausbildungs- oder Lebensphase"
                  options={ROLES}
                  selected={profile.role ? [profile.role] : []}
                  multiple={false}
                  onToggle={selectRole}
                />
              </>
            ) : null}

            {step === "level" ? (
              <>
                <p className="question-kicker">Teilnahme · Stufe</p>
                <h1 tabIndex={-1}>
                  {profile.role === "schueler"
                    ? "In welcher Klasse bist du?"
                    : "Wie alt bist du ungefähr?"}
                </h1>
                <p className="question-help">
                  Optional. Die Angabe hilft, Klassen- oder Altersgrenzen
                  genauer zu prüfen.
                </p>
                {profile.role === "schueler" ? (
                  <div
                    className="number-board"
                    role="radiogroup"
                    aria-label="Klasse auswählen"
                  >
                    {Array.from({ length: 13 }, (_, index) => index + 1).map(
                      (grade) => (
                        <button
                          type="button"
                          role="radio"
                          aria-checked={profile.grade === grade}
                          className={
                            profile.grade === grade ? "is-selected" : ""
                          }
                          onClick={() =>
                            patchProfile({ grade, age: undefined })
                          }
                          key={grade}
                        >
                          {grade}
                        </button>
                      ),
                    )}
                  </div>
                ) : (
                  <label className="age-input">
                    Alter, wenn du es angeben möchtest
                    <input
                      type="number"
                      min="10"
                      max="35"
                      value={profile.age ?? ""}
                      onChange={(event) =>
                        patchProfile({
                          age: event.target.value
                            ? Number(event.target.value)
                            : undefined,
                          grade: undefined,
                        })
                      }
                      placeholder="z. B. 19"
                    />
                  </label>
                )}
              </>
            ) : null}

            {step === "interests" ? (
              <>
                <p className="question-kicker">Inhalt · Themen</p>
                <h1 tabIndex={-1}>Welche Themen interessieren dich?</h1>
                <p className="question-help">
                  Wähle bis zu drei Schwerpunkte. Verwandte Themen werden
                  trotzdem mitgedacht.
                </p>
                <OptionList
                  label="Thematische Interessen"
                  options={INTERESTS}
                  selected={profile.interests}
                  onToggle={toggleInterest}
                />
              </>
            ) : null}

            {step === "stage" ? (
              <>
                <p className="question-kicker">Inhalt · Projektstand</p>
                <h1 tabIndex={-1}>
                  {taskOrigin
                    ? "Für Aufgabenrunden brauchst du keinen Projektstand."
                    : "Wie weit ist dein Projekt?"}
                </h1>
                <p className="question-help">
                  {taskOrigin
                    ? "Deine frühere Angabe wurde entfernt. Vorgegebene Aufgaben starten ohne eigene Idee oder fertigen Prototyp."
                    : "Der Projektstand bestimmt, ob eine Idee, ein Konzept oder ein fertiger Beitrag gefragt ist."}
                </p>
                {taskOrigin ? null : (
                  <OptionList
                    label="Projektstand"
                    options={STAGES as Option[]}
                    selected={profile.stage ? [profile.stage] : []}
                    multiple={false}
                    onToggle={(value) =>
                      patchProfile({ stage: value as MatchProfile["stage"] })
                    }
                  />
                )}
              </>
            ) : null}

            {step === "project" ? (
              <>
                <p className="question-kicker">Inhalt · Ausgangspunkt</p>
                <h1 tabIndex={-1}>
                  {profile.path === "project"
                    ? "Was steckt in deinem Projekt – oder suchst du eine Aufgabenrunde?"
                    : "Wie möchtest du dich einbringen?"}
                </h1>
                <p className="question-help">
                  „Aufgaben & Rätsel“ ist ein eigener Weg. Die übrigen
                  Arbeitsweisen kannst du miteinander kombinieren.
                </p>
                <OptionList
                  label="Arbeitsweise oder Aufgabenrunde"
                  options={PROJECT_TYPES}
                  selected={profile.projectTypes}
                  onToggle={toggleProjectType}
                />
              </>
            ) : null}

            {step === "outcomes" ? (
              <>
                <p className="question-kicker">Inhalt · Ziel</p>
                <h1 tabIndex={-1}>
                  {taskOrigin
                    ? "Was möchtest du aus einer Aufgabenrunde mitnehmen?"
                    : "Was möchtest du mit dem Wettbewerb erreichen?"}
                </h1>
                <p className="question-help">
                  {taskOrigin
                    ? "Konzentriere dich auf Lernen, Herausforderung und das Lösen kniffliger Fragen."
                    : "Damit unterscheiden wir Wettbewerbe mit ähnlichen Themen, aber verschiedenen Zielen."}
                </p>
                <OptionList
                  label="Ziele im Wettbewerb"
                  options={taskOrigin ? TASK_OUTCOMES : OUTCOMES}
                  selected={profile.outcomes}
                  onToggle={toggleOutcome}
                />
              </>
            ) : null}

            {step === "formats" ? (
              <>
                <p className="question-kicker">Inhalt · Format</p>
                <h1 tabIndex={-1}>
                  {taskFocused
                    ? "Welche Art von Aufgabenrunde passt zu dir?"
                    : "Welche Wettbewerbsform passt zu dir?"}
                </h1>
                <p className="question-help">
                  {taskFocused
                    ? "Wähle zwischen Aufgaben, Olympiade, Quiz und möglichen Vor-Ort-Runden."
                    : "Wähle alle Formate, die für dich infrage kommen. Aufgaben- und Projektformate bleiben dabei getrennt."}
                </p>
                <OptionList
                  label="Wettbewerbsformate"
                  options={availableFormats}
                  selected={profile.formats}
                  onToggle={toggleFormat}
                />
              </>
            ) : null}

            {step === "reality" ? (
              <>
                <p className="question-kicker">Realität · Rahmen</p>
                <h1 tabIndex={-1}>Welche Rahmenbedingungen passen für dich?</h1>
                <p className="question-help">
                  Zeit, Arbeitsmodus, Reichweite und Kosten grenzen die Auswahl
                  weiter ein.
                </p>
                <div className="reality-board">
                  <fieldset>
                    <legend>Zeitaufwand</legend>
                    {[
                      [1, "Kurz"],
                      [2, "Mittel"],
                      [3, "Intensiv"],
                    ].map(([value, label]) => (
                      <button
                        type="button"
                        aria-pressed={profile.effort === value}
                        className={
                          profile.effort === value ? "is-selected" : ""
                        }
                        onClick={() =>
                          patchProfile({ effort: value as 1 | 2 | 3 })
                        }
                        key={value}
                      >
                        {label}
                      </button>
                    ))}
                  </fieldset>
                  <fieldset>
                    <legend>Arbeitsmodus</legend>
                    {[
                      ["solo", "Solo"],
                      ["team", "Team"],
                      ["egal", "Beides"],
                    ].map(([value, label]) => (
                      <button
                        type="button"
                        aria-pressed={profile.mode === value}
                        className={profile.mode === value ? "is-selected" : ""}
                        onClick={() =>
                          patchProfile({ mode: value as MatchProfile["mode"] })
                        }
                        key={value}
                      >
                        {label}
                      </button>
                    ))}
                  </fieldset>
                  <fieldset>
                    <legend>Reichweite</legend>
                    {[
                      ["de", "Deutschland"],
                      ["eu", "Europa"],
                      ["international", "International"],
                      ["egal", "Offen"],
                    ].map(([value, label]) => (
                      <button
                        type="button"
                        aria-pressed={profile.region === value}
                        className={
                          profile.region === value ? "is-selected" : ""
                        }
                        onClick={() =>
                          patchProfile({
                            region: value as MatchProfile["region"],
                          })
                        }
                        key={value}
                      >
                        {label}
                      </button>
                    ))}
                  </fieldset>
                  <fieldset>
                    <legend>Kosten</legend>
                    {[
                      ["kostenlos", "Nur kostenlos"],
                      ["egal", "Offen"],
                    ].map(([value, label]) => (
                      <button
                        type="button"
                        aria-pressed={profile.cost === value}
                        className={profile.cost === value ? "is-selected" : ""}
                        onClick={() =>
                          patchProfile({ cost: value as MatchProfile["cost"] })
                        }
                        key={value}
                      >
                        {label}
                      </button>
                    ))}
                  </fieldset>
                </div>
              </>
            ) : null}
          </div>
        </div>

        <div className="finder-controls">
          <button
            type="button"
            className="finder-back"
            onClick={back}
            disabled={safeStepIndex === 0}
          >
            Zurück
          </button>
          <span className="finder-live-count">
            <strong>{approxEligible}</strong> aktuell teilnahmeberechtigt
          </span>
          <button type="button" className="finder-skip" onClick={next}>
            {safeStepIndex === steps.length - 1
              ? "Offene Angaben lassen"
              : "Frage überspringen"}
          </button>
          <button type="button" className="button-primary" onClick={next}>
            {safeStepIndex === steps.length - 1 ? "Treffer ansehen" : "Weiter"}
          </button>
        </div>
      </div>

      <SearchPass profile={profile} answered={answered} />
    </div>
  );
}
