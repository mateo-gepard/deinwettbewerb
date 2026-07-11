"use client";

import Link from "next/link";
import type { CSSProperties, KeyboardEvent } from "react";
import { useId, useRef, useState } from "react";
import { SaveButton } from "@/components/save-button";
import { entryRouteFor } from "@/lib/access";
import { formatNumber } from "@/lib/format";
import type { Competition } from "@/lib/types";
import styles from "./competition-detail.module.css";

type AtlasTab = "flow" | "eligibility" | "reward";

type CompetitionAtlasProps = {
  competition: Competition;
  deadlineText: string;
  reviewDate: string;
  sourceUrl?: string;
};

const TABS: Array<{ key: AtlasTab; index: string; label: string }> = [
  { key: "flow", index: "01", label: "Ablauf" },
  { key: "eligibility", index: "02", label: "Teilnahme" },
  { key: "reward", index: "03", label: "Preis & Termin" },
];

const PROJECT_STAGES = [
  { key: "keine_idee", label: "Keine Idee nötig" },
  { key: "idee", label: "Idee" },
  { key: "konzept", label: "Konzept" },
  { key: "prototyp", label: "Prototyp" },
  { key: "pilot", label: "Pilot" },
] as const;

const PRIZE_LABELS: Record<string, string> = {
  geld: "Geldpreis",
  mentoring: "Mentoring",
  netzwerk: "Netzwerk",
  praktikum: "Praktikum",
  reise: "Reise",
  sachpreis: "Sachpreis",
  stipendium: "Stipendium",
};

const COST_LABELS: Record<string, string> = {
  gering: "Geringe Kosten",
  kostenlos: "Kostenlos",
  kostenpflichtig: "Kostenpflichtig",
  unbekannt: "Kosten nicht ausgewiesen",
};

const PRESENCE_LABELS: Record<string, string> = {
  online: "Online",
  hybrid: "Hybrid",
  praesenz: "Vor Ort",
};

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function teamSizeLabel(competition: Competition) {
  const { min, max } = competition.facets.teamGroesse ?? {};

  if (min === 1 && max === 1) return "Eine Person";
  if (min != null && max != null && min === max) return `${min} Personen`;
  if (min != null && max != null) return `${min}–${max} Personen`;
  if (min != null && min > 1) return `Ab ${min} Personen`;
  return competition.modusLabel;
}

function selectionRatioLabel(competition: Competition) {
  const phases = competition.funnel;
  const first = phases[0]?.count ?? competition.participantsTotal;
  const last = phases.at(-1)?.count ?? competition.participantsFinal;

  if (first == null || last == null || last <= 0 || first <= last) return null;

  const ratio = first / last;
  if (ratio < 3) return null;

  const rounded =
    ratio >= 100 ? Math.round(ratio / 10) * 10 : Math.round(ratio);

  return `Rechnerisch erreicht etwa 1 von ${formatNumber(rounded)} Teilnehmenden die letzte Runde.`;
}

function ExternalArrow() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
      <path
        d="M7 4h9v9M16 4 8 12"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="square"
      />
      <path d="M13 10v6H4V7h6" stroke="currentColor" strokeWidth="1.7" />
    </svg>
  );
}

function PersonSymbol({ double = false }: { double?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 36 28" fill="none">
      <circle cx={double ? 12 : 18} cy="7" r="4" stroke="currentColor" />
      <path
        d={double ? "M5 24v-5a7 7 0 0 1 14 0v5" : "M10 25v-6a8 8 0 0 1 16 0v6"}
        stroke="currentColor"
      />
      {double && (
        <>
          <circle cx="25" cy="8" r="3.5" stroke="currentColor" />
          <path d="M20 15.5a6.5 6.5 0 0 1 11.5 4V24" stroke="currentColor" />
        </>
      )}
    </svg>
  );
}

function PrizeSymbol() {
  return (
    <svg aria-hidden="true" viewBox="0 0 84 84" fill="none">
      <path
        d="M28 14h28v15c0 10-6 18-14 18s-14-8-14-18z"
        stroke="currentColor"
      />
      <path
        d="M28 20H17v7c0 8 5 13 14 13M56 20h11v7c0 8-5 13-14 13M42 47v12M31 69h22M35 59h14v10"
        stroke="currentColor"
      />
    </svg>
  );
}

function EffortMeter({ level, label }: { level: number; label: string }) {
  return (
    <span
      className={styles.effortMeter}
      role="img"
      aria-label={`Aufwand: ${label}`}
    >
      {[1, 2, 3].map((step) => (
        <i
          key={step}
          className={step <= level ? styles.effortFilled : undefined}
        />
      ))}
    </span>
  );
}

function FlowJourney({ competition }: { competition: Competition }) {
  const phases = competition.funnel;

  if (!phases.length) {
    return (
      <div
        className={styles.emptyFlow}
        role="img"
        aria-label="Wettbewerbsphasen noch nicht ausgewiesen"
      >
        <span>?</span>
        <strong>Ablauf nicht veröffentlicht</strong>
      </div>
    );
  }

  const knownCounts = phases
    .map((phase) => phase.count)
    .filter((count): count is number => count != null && count > 0);
  const maxCount = knownCounts.length ? Math.max(...knownCounts) : null;

  return (
    <ol
      className={styles.journey}
      style={{ "--phase-count": phases.length } as CSSProperties}
      aria-label={`Auswahlweg in ${phases.length} ${phases.length === 1 ? "Runde" : "Runden"}`}
    >
      {phases.map((phase, index) => {
        const count = formatNumber(phase.count);
        const previousCount =
          index > 0 ? formatNumber(phases[index - 1]?.count) : null;
        const isFirst = index === 0;
        const isLast = index === phases.length - 1;
        const barWidth =
          phase.count != null && phase.count > 0 && maxCount
            ? clamp(
                (Math.log(phase.count + 1) / Math.log(maxCount + 1)) * 100,
                6,
                100,
              )
            : null;

        return (
          <li key={`${phase.name}-${index}`} className={styles.journeyStop}>
            <div className={styles.journeyMarker} aria-hidden="true">
              <span>{String(index + 1).padStart(2, "0")}</span>
            </div>
            <div className={styles.journeyCard}>
              {(isFirst || isLast) && phases.length > 1 && (
                <span className={styles.journeyMilestone}>
                  {isFirst ? "Einstieg" : "Finale"}
                </span>
              )}
              <strong>{phase.name}</strong>
              {count ? (
                <p className={styles.journeyCount}>
                  <b>{count}</b> Teilnehmende
                  {previousCount && count !== previousCount ? (
                    <small> · von {previousCount} zuvor</small>
                  ) : null}
                </p>
              ) : null}
              {barWidth != null && (
                <span
                  className={styles.journeyBar}
                  style={{ "--bar-width": `${barWidth}%` } as CSSProperties}
                  aria-hidden="true"
                />
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function CompetitionAtlas({
  competition,
  deadlineText,
  reviewDate,
  sourceUrl,
}: CompetitionAtlasProps) {
  const [activeTab, setActiveTab] = useState<AtlasTab>("flow");
  const [blurbExpanded, setBlurbExpanded] = useState(false);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const baseId = useId();

  const rawStages = new Set(competition.facets.reifegrad ?? []);
  const acceptedStages = PROJECT_STAGES.filter((stage) =>
    rawStages.has(stage.key),
  );
  const stageLabels = acceptedStages.length
    ? acceptedStages.map((stage) => stage.label).join(", ")
    : "Kein eigenes Projekt nötig";
  const effortLevel = clamp(
    competition.facets.aufwandStufe ?? competition.effort ?? 2,
    1,
    3,
  );
  const participantTotal = formatNumber(competition.participantsTotal);
  const participantFinal = formatNumber(competition.participantsFinal);
  const ratioLabel = selectionRatioLabel(competition);
  const phaseCount = competition.funnel.length;
  const proposedClassFrom =
    competition.facets.klasseVon ??
    (competition.facets.klasseBis != null ? 1 : null);
  const proposedClassTo =
    competition.facets.klasseBis ??
    (competition.facets.klasseVon != null ? 13 : null);
  const validClassRange =
    proposedClassFrom != null &&
    proposedClassTo != null &&
    proposedClassFrom >= 1 &&
    proposedClassTo <= 13 &&
    proposedClassFrom <= proposedClassTo;
  const classFrom = validClassRange ? proposedClassFrom : null;
  const classTo = validClassRange ? proposedClassTo : null;
  const classRangeLabel = validClassRange
    ? competition.facets.klasseVon == null
      ? `bis ${competition.facets.klasseBis}`
      : competition.facets.klasseBis == null
        ? `ab ${competition.facets.klasseVon}`
        : `${classFrom}–${classTo}`
    : "laut Ausschreibung";
  const proposedAgeFrom =
    competition.facets.alterVon ??
    (competition.facets.alterBis != null ? 6 : null);
  const proposedAgeTo =
    competition.facets.alterBis ??
    (competition.facets.alterVon != null ? 30 : null);
  const validAgeRange =
    proposedAgeFrom != null &&
    proposedAgeTo != null &&
    proposedAgeFrom <= proposedAgeTo;
  const ageFrom = validAgeRange ? proposedAgeFrom : null;
  const ageTo = validAgeRange ? proposedAgeTo : null;
  const ageRangeLabel = validAgeRange
    ? competition.facets.alterVon == null
      ? `bis ${competition.facets.alterBis} Jahre`
      : competition.facets.alterBis == null
        ? `ab ${competition.facets.alterVon} Jahre`
        : `${ageFrom}–${ageTo} Jahre`
    : "keine numerische Angabe";
  const ageStyle =
    ageFrom != null && ageTo != null
      ? ({
          "--age-start": `${((clamp(ageFrom, 6, 30) - 6) / 24) * 100}%`,
          "--age-width": `${((clamp(ageTo, 6, 30) - clamp(ageFrom, 6, 30)) / 24) * 100}%`,
        } as CSSProperties)
      : undefined;
  const modeKey =
    competition.modus.includes("solo") && competition.modus.includes("team")
      ? "flex"
      : competition.modus.includes("team")
        ? "team"
        : "solo";
  const reachOrder = ["regional", "bundesweit", "eu", "international"];
  const hasStateScope = Boolean(competition.facets.bundesland);
  const fallbackReach =
    competition.region === "eu" || competition.region === "international"
      ? competition.region
      : "bundesweit";
  const reachIndex = hasStateScope
    ? 0
    : Math.max(
        0,
        reachOrder.indexOf(competition.facets.regionScope ?? fallbackReach),
      );
  const reachLabel = competition.facets.bundesland || competition.regionLabel;
  const reachStyle = {
    "--reach-progress": `${(reachIndex / (reachOrder.length - 1)) * 100}%`,
  } as CSSProperties;
  const costLabel = competition.facets.kosten
    ? (COST_LABELS[competition.facets.kosten] ?? competition.facets.kosten)
    : "Kosten nicht ausgewiesen";
  const presenceLabel = competition.facets.praesenz?.length
    ? competition.facets.praesenz
        .map((value) => PRESENCE_LABELS[value] ?? value)
        .join(" · ")
    : "Durchführung nicht ausgewiesen";
  const deadlineDate = competition.nextDeadline?.iso
    ? new Date(`${competition.nextDeadline.iso}T12:00:00Z`)
    : null;
  const deadlineDay = deadlineDate
    ? new Intl.DateTimeFormat("de-DE", {
        day: "2-digit",
        timeZone: "UTC",
      }).format(deadlineDate)
    : "–";
  const deadlineMonth = deadlineDate
    ? new Intl.DateTimeFormat("de-DE", {
        month: "long",
        timeZone: "UTC",
      }).format(deadlineDate)
    : "Termin offen";
  const deadlineYear = deadlineDate
    ? new Intl.DateTimeFormat("de-DE", {
        year: "numeric",
        timeZone: "UTC",
      }).format(deadlineDate)
    : "";
  const daysLeft = competition.nextDeadline?.daysLeft;
  const deadlineSoon = daysLeft != null && daysLeft >= 0 && daysLeft <= 21;
  const entryRoute = entryRouteFor(competition);
  const atlasStyle = {
    "--category-color": competition.category.color,
    "--category-tint": competition.category.tint,
  } as CSSProperties;

  const focusTab = (index: number) => {
    const nextIndex = (index + TABS.length) % TABS.length;
    const nextTab = TABS[nextIndex];
    if (!nextTab) return;
    setActiveTab(nextTab.key);
    tabRefs.current[nextIndex]?.focus();
  };

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      focusTab(index + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      focusTab(index - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      focusTab(0);
    } else if (event.key === "End") {
      event.preventDefault();
      focusTab(TABS.length - 1);
    }
  };

  const panelProps = (key: AtlasTab) => ({
    id: `${baseId}-${key}-panel`,
    "aria-labelledby": `${baseId}-${key}-tab`,
  });

  return (
    <article className={styles.atlas} style={atlasStyle}>
      <header className={styles.atlasHeader}>
        <div className={styles.identity}>
          <p className={styles.classification}>
            <span aria-hidden="true" />
            {competition.category.label}
            <b>·</b>
            {competition.org}
          </p>
          <h1>{competition.name}</h1>
          <div className={styles.blurbLine}>
            <p className={blurbExpanded ? styles.blurbExpanded : undefined}>
              {competition.blurb}
            </p>
            {competition.blurb.length > 180 && (
              <button
                type="button"
                aria-expanded={blurbExpanded}
                onClick={() => setBlurbExpanded((value) => !value)}
              >
                {blurbExpanded ? "Weniger anzeigen" : "Mehr anzeigen"}
              </button>
            )}
          </div>
          <ul className={styles.tagLine} aria-label="Themen und Merkmale">
            {competition.tags.map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
          </ul>
        </div>

        <div className={styles.headerActions}>
          <SaveButton
            competitionId={competition.id}
            competitionName={competition.name}
            className={styles.saveAction}
          />
          {sourceUrl ? (
            <a
              className={styles.sourceAction}
              href={sourceUrl}
              target="_blank"
              rel="noreferrer"
            >
              Offizielle Seite
              <ExternalArrow />
            </a>
          ) : null}
          <span>{competition.website}</span>
        </div>
      </header>

      <div
        className={styles.tabs}
        role="tablist"
        aria-label="Ansichten der Wettbewerbsakte"
      >
        {TABS.map((tab, index) => {
          const selected = activeTab === tab.key;

          return (
            <button
              key={tab.key}
              ref={(node) => {
                tabRefs.current[index] = node;
              }}
              id={`${baseId}-${tab.key}-tab`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`${baseId}-${tab.key}-panel`}
              tabIndex={selected ? 0 : -1}
              className={selected ? styles.tabActive : undefined}
              onClick={() => setActiveTab(tab.key)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
            >
              <span>{tab.index}</span>
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className={styles.viewport}>
        {activeTab === "flow" && (
          <section
            {...panelProps("flow")}
            className={`${styles.view} ${styles.flowView}`}
            role="tabpanel"
            tabIndex={0}
          >
            <div className={styles.viewHeading}>
              <div>
                <span>Ablauf und Auswahl</span>
                <h2>
                  {phaseCount > 1
                    ? `${phaseCount} Runden vom Einstieg bis zum Finale.`
                    : "So läuft die Teilnahme ab."}
                </h2>
              </div>
              <dl className={styles.funnelTotals}>
                {participantTotal && (
                  <div>
                    <dt>Start</dt>
                    <dd>{participantTotal}</dd>
                  </div>
                )}
                {participantFinal && (
                  <div>
                    <dt>Finale</dt>
                    <dd>{participantFinal}</dd>
                  </div>
                )}
              </dl>
            </div>

            <div className={styles.journeyViewport}>
              <FlowJourney competition={competition} />
              {ratioLabel && (
                <p className={styles.journeyRatio}>{ratioLabel}</p>
              )}
            </div>

            <dl className={styles.flowFacts}>
              <div>
                <dt>Format</dt>
                <dd>{competition.format}</dd>
              </div>
              <div>
                <dt>Aufwand</dt>
                <dd>
                  <EffortMeter
                    level={effortLevel}
                    label={competition.effortLabel}
                  />
                  {competition.effortLabel}
                </dd>
              </div>
              <div>
                <dt>Arbeitsweise</dt>
                <dd>
                  {competition.modusLabel} · {teamSizeLabel(competition)}
                </dd>
              </div>
              <div>
                <dt>Projekteinstieg</dt>
                <dd>{stageLabels}</dd>
              </div>
            </dl>
          </section>
        )}

        {activeTab === "eligibility" && (
          <section
            {...panelProps("eligibility")}
            className={`${styles.view} ${styles.eligibilityView}`}
            role="tabpanel"
            tabIndex={0}
          >
            <div className={styles.viewHeading}>
              <div>
                <span>Teilnahmebedingungen</span>
                <h2>{competition.audienceLabel}</h2>
              </div>
              <p>{competition.gradeLabel}</p>
            </div>

            <div className={styles.eligibilityCanvas}>
              {entryRoute.mode !== "direct" ? (
                <aside
                  className={styles.accessRoute}
                  aria-label="Zugangsweg zu diesem Wettbewerb"
                >
                  <div>
                    <span>Zugangsweg</span>
                    <strong>{entryRoute.label}</strong>
                    <p>{entryRoute.note}</p>
                  </div>
                  {entryRoute.via.length > 0 ? (
                    <ul>
                      {entryRoute.via.map((step) => (
                        <li
                          key={`${step.competitionId ?? "route"}-${step.label}`}
                        >
                          {step.competitionId ? (
                            <Link href={`/wettbewerb/${step.competitionId}`}>
                              {step.label} <span aria-hidden="true">→</span>
                            </Link>
                          ) : (
                            step.label
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </aside>
              ) : null}

              <div className={styles.classSection}>
                <div className={styles.bandLabel}>
                  <span>Klassen</span>
                  <strong>{classRangeLabel}</strong>
                </div>
                <ol
                  className={styles.classBand}
                  aria-label={`Zugelassene Klassen: ${competition.gradeLabel}`}
                >
                  {Array.from({ length: 13 }, (_, index) => index + 1).map(
                    (grade) => {
                      const active =
                        classFrom != null &&
                        classTo != null &&
                        grade >= classFrom &&
                        grade <= classTo;
                      return (
                        <li
                          className={active ? styles.bandActive : undefined}
                          key={grade}
                        >
                          <span>{grade}</span>
                        </li>
                      );
                    },
                  )}
                </ol>
              </div>

              <div className={styles.ageSection}>
                <div className={styles.bandLabel}>
                  <span>Alter</span>
                  <strong>{ageRangeLabel}</strong>
                </div>
                <div
                  className={styles.ageTrack}
                  style={ageStyle}
                  role="img"
                  aria-label={
                    ageFrom != null && ageTo != null
                      ? `Alter von ${ageFrom} bis ${ageTo} Jahren`
                      : "Altersgrenze nicht numerisch ausgewiesen"
                  }
                >
                  {ageStyle ? (
                    <>
                      <span className={styles.ageRange} />
                      {[6, 12, 18, 24, 30].map((age) => (
                        <i
                          key={age}
                          style={{ left: `${((age - 6) / 24) * 100}%` }}
                        >
                          <b>{age}</b>
                        </i>
                      ))}
                    </>
                  ) : (
                    <span className={styles.ageUnknown}>
                      Keine numerische Grenze veröffentlicht
                    </span>
                  )}
                </div>
              </div>

              <div className={styles.participationScales}>
                <div className={styles.modeScale}>
                  <span>Arbeitsmodus · {teamSizeLabel(competition)}</span>
                  <div>
                    {[
                      { key: "solo", label: "Solo", double: false },
                      { key: "flex", label: "Beides", double: true },
                      { key: "team", label: "Team", double: true },
                    ].map((mode) => (
                      <span
                        className={
                          modeKey === mode.key ? styles.scaleActive : undefined
                        }
                        key={mode.key}
                      >
                        <PersonSymbol double={mode.double} />
                        <b>{mode.label}</b>
                      </span>
                    ))}
                  </div>
                </div>

                <div className={styles.reachScale} style={reachStyle}>
                  <span>Reichweite · {reachLabel}</span>
                  <div>
                    <i className={styles.reachProgress} />
                    {["Region", "DE", "EU", "Welt"].map((label, index) => (
                      <span
                        className={
                          reachIndex === index ? styles.scaleActive : undefined
                        }
                        key={label}
                      >
                        <i />
                        <b>{label}</b>
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <ul
                className={styles.eligibilityChips}
                aria-label="Kosten und Durchführung"
              >
                <li>
                  {costLabel}
                  {competition.facets.kostenDetail
                    ? ` · ${competition.facets.kostenDetail}`
                    : ""}
                </li>
                <li>{presenceLabel}</li>
                {competition.facets.maedchenOnly && (
                  <li>Nur für Mädchen & junge Frauen</li>
                )}
              </ul>
            </div>
          </section>
        )}

        {activeTab === "reward" && (
          <section
            {...panelProps("reward")}
            className={`${styles.view} ${styles.rewardView}`}
            role="tabpanel"
            tabIndex={0}
          >
            <div className={styles.viewHeading}>
              <div>
                <span>Termin und Auszeichnungen</span>
                <h2>Nächster Termin und mögliche Auszeichnungen.</h2>
              </div>
            </div>

            <div className={styles.rewardComposition}>
              <div className={styles.calendarVisual}>
                <div className={styles.calendarBinding} aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </div>
                <span>Nächster erfasster Termin</span>
                <div className={styles.calendarDate}>
                  <strong>{deadlineDay}</strong>
                  <p>
                    {deadlineMonth}
                    <br />
                    <b>{deadlineYear}</b>
                  </p>
                </div>
                <time
                  className={deadlineSoon ? styles.deadlineSoon : undefined}
                  dateTime={competition.nextDeadline?.iso || undefined}
                >
                  {deadlineText}
                </time>
                <small>{competition.deadlineLabel}</small>
              </div>

              <div className={styles.prizeVisual}>
                <div className={styles.prizeDisc}>
                  <PrizeSymbol />
                </div>
                <span>Auszeichnungen</span>
                <blockquote>{competition.prize.label}</blockquote>
                <ul>
                  {competition.prize.types.map((type) => (
                    <li key={type}>{PRIZE_LABELS[type] ?? type}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className={styles.trustRibbon}>
              <span>
                <i
                  className={
                    competition.verified
                      ? styles.statusGood
                      : styles.statusCaution
                  }
                />
                {competition.verified
                  ? "Basisdaten geprüft"
                  : "Basisdaten mit Vorbehalt"}
              </span>
              <span>
                <i
                  className={
                    competition.trust.hatDeadlineDatum
                      ? styles.statusGood
                      : styles.statusCaution
                  }
                />
                {competition.trust.hatDeadlineDatum
                  ? "Datum hinterlegt"
                  : "Datum noch offen"}
              </span>
              <span>Datenstand {reviewDate}</span>
              {sourceUrl ? (
                <a href={sourceUrl} target="_blank" rel="noreferrer">
                  Quelle öffnen <ExternalArrow />
                </a>
              ) : null}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
