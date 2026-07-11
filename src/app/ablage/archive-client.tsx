"use client";

import type { CSSProperties, RefObject } from "react";
import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { SaveButton } from "@/components/save-button";
import { daysUntil } from "@/lib/format";
import { getSavedIds, subscribeToSaved } from "@/lib/saved";
import type { Competition } from "@/lib/types";
import styles from "./archive.module.css";

const EMPTY_SNAPSHOT = "[]";
const DAY_IN_MS = 86_400_000;

const FULL_DATE_FORMAT = new Intl.DateTimeFormat("de-DE", {
  weekday: "long",
  day: "2-digit",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const COMPACT_DATE_FORMAT = new Intl.DateTimeFormat("de-DE", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const AXIS_DATE_FORMAT = new Intl.DateTimeFormat("de-DE", {
  day: "2-digit",
  month: "short",
  year: "2-digit",
  timeZone: "UTC",
});

const OPEN_STATUS_ORDER: Record<string, number> = {
  bald: 0,
  laufend: 1,
  offen: 2,
  unbekannt: 3,
};

type ScheduledEntry = {
  competition: Competition;
  days: number;
  iso: string;
  timestamp: number;
};

type DashboardEntry = {
  competition: Competition;
  scheduled: ScheduledEntry | null;
};

type AxisTick = {
  iso: string;
  label: string;
  position: number;
};

type AxisModel = {
  end: number;
  start: number;
  ticks: AxisTick[];
};

type OverlapCluster = {
  entries: ScheduledEntry[];
  key: string;
  left: number;
  width: number;
};

function savedSnapshot() {
  return JSON.stringify(getSavedIds());
}

function subscribeToHydration() {
  return () => undefined;
}

function parseSavedIds(snapshot: string) {
  try {
    const value: unknown = JSON.parse(snapshot);
    return Array.isArray(value)
      ? value.filter((id): id is string => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}

function fileStyle(
  competition: Competition,
  extra: Record<string, string> = {},
) {
  return {
    "--file-color": competition.category.color,
    "--file-tint": competition.category.tint,
    ...extra,
  } as CSSProperties;
}

function timestampFromIso(iso: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const timestamp = new Date(`${iso}T12:00:00Z`).getTime();
  return Number.isFinite(timestamp) ? timestamp : null;
}

function isoFromTimestamp(timestamp: number) {
  return new Date(timestamp).toISOString().slice(0, 10);
}

function positionOnAxis(timestamp: number, axis: AxisModel) {
  const span = axis.end - axis.start;
  if (span <= 0) return 50;
  return Math.min(100, Math.max(0, ((timestamp - axis.start) / span) * 100));
}

function createAxis(entries: ScheduledEntry[]): AxisModel | null {
  if (entries.length === 0) return null;

  const first = entries[0].timestamp;
  const last = entries.at(-1)?.timestamp ?? first;
  const dataSpan = last - first;
  const padding =
    dataSpan === 0 ? 14 * DAY_IN_MS : Math.max(7 * DAY_IN_MS, dataSpan * 0.07);
  const axis: AxisModel = {
    start: first - padding,
    end: last + padding,
    ticks: [],
  };
  const tickTimestamps =
    dataSpan === 0
      ? [first]
      : dataSpan < 31 * DAY_IN_MS
        ? [first, last]
        : [first, first + dataSpan / 2, last];
  const uniqueTicks = [...new Set(tickTimestamps.map(isoFromTimestamp))]
    .map(timestampFromIso)
    .filter((timestamp): timestamp is number => timestamp !== null);

  axis.ticks = uniqueTicks.map((timestamp) => ({
    iso: isoFromTimestamp(timestamp),
    label: AXIS_DATE_FORMAT.format(new Date(timestamp)),
    position: positionOnAxis(timestamp, axis),
  }));

  return axis;
}

function calendarWeekKey(iso: string) {
  const timestamp = timestampFromIso(iso);
  if (timestamp === null) return "";

  const date = new Date(timestamp);
  const daysSinceMonday = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - daysSinceMonday);
  return isoFromTimestamp(date.getTime());
}

function createOverlapClusters(
  entries: ScheduledEntry[],
  axis: AxisModel | null,
) {
  if (!axis) return [];

  const byWeek = new Map<string, ScheduledEntry[]>();
  for (const entry of entries) {
    const key = calendarWeekKey(entry.iso);
    if (!key) continue;
    const weekEntries = byWeek.get(key) ?? [];
    weekEntries.push(entry);
    byWeek.set(key, weekEntries);
  }

  return [...byWeek.entries()]
    .filter(([, weekEntries]) => weekEntries.length > 1)
    .map(([key, weekEntries]) => {
      const positions = weekEntries.map((entry) =>
        positionOnAxis(entry.timestamp, axis),
      );
      const rawLeft = Math.max(0, Math.min(...positions) - 1.1);
      const rawRight = Math.min(100, Math.max(...positions) + 1.1);
      const width = Math.max(2.2, rawRight - rawLeft);

      return {
        entries: weekEntries,
        key,
        left: Math.min(rawLeft, 100 - width),
        width,
      } satisfies OverlapCluster;
    })
    .sort((a, b) => a.key.localeCompare(b.key));
}

function deadlineDistance(days: number) {
  if (days === 0) return "heute";
  if (days === 1) return "morgen";
  return `in ${days} Tagen`;
}

function openStatus(competition: Competition) {
  const runtimeDays = daysUntil(competition.nextDeadline?.iso);

  if (runtimeDays !== null && runtimeDays < 0)
    return "Termin wird aktualisiert";
  if (competition.nextDeadline?.status === "laufend")
    return "Laufende Teilnahme";
  if (competition.nextDeadline?.status === "bald")
    return "Frist angekündigt, Datum prüfen";
  if (competition.nextDeadline?.status === "offen")
    return "Aktueller Zyklus offen";
  return "Nächster Termin noch nicht veröffentlicht";
}

function urgency(days: number) {
  if (days <= 14) return "urgent";
  if (days <= 60) return "soon";
  return "normal";
}

function TimelineBands({ clusters }: { clusters: OverlapCluster[] }) {
  return clusters.map((cluster) => (
    <span
      className={styles.overlapBand}
      key={cluster.key}
      style={
        {
          "--overlap-left": `${cluster.left}%`,
          "--overlap-width": `${cluster.width}%`,
        } as CSSProperties
      }
    />
  ));
}

function MasterAxis({
  axis,
  clusters,
  markerOffsets,
  onSelect,
  scheduled,
  selectedId,
}: {
  axis: AxisModel | null;
  clusters: OverlapCluster[];
  markerOffsets: Map<string, number>;
  onSelect: (competitionId: string) => void;
  scheduled: ScheduledEntry[];
  selectedId: string | null;
}) {
  return (
    <section className={styles.axisPanel} aria-labelledby="axis-heading">
      <header className={styles.axisPanelHeader}>
        <div>
          <p>Gemeinsame Fristachse</p>
          <h2 id="axis-heading">
            {scheduled.length > 0
              ? `${scheduled.length} Termine auf einer Skala`
              : "Noch kein Termin auf der Skala"}
          </h2>
        </div>
        <p className={styles.overlapNote}>
          {clusters.length > 0
            ? `${clusters.length} ${clusters.length === 1 ? "markierte Kalenderwoche" : "markierte Kalenderwochen"} mit mehreren Fristen`
            : "Keine zwei Fristen liegen in derselben Kalenderwoche"}
        </p>
      </header>

      {axis ? (
        <div className={styles.masterAxis}>
          <TimelineBands clusters={clusters} />
          <span className={styles.trackLine} aria-hidden="true" />
          {axis.ticks.map((tick) => (
            <time
              dateTime={tick.iso}
              key={tick.iso}
              style={
                { "--tick-position": `${tick.position}%` } as CSSProperties
              }
            >
              <i aria-hidden="true" />
              {tick.label}
            </time>
          ))}
          {scheduled.map((entry) => {
            const position = positionOnAxis(entry.timestamp, axis);
            const overlapCount =
              clusters.find(
                (cluster) => cluster.key === calendarWeekKey(entry.iso),
              )?.entries.length ?? 1;

            return (
              <button
                aria-label={`${entry.competition.name} auswählen, Frist ${FULL_DATE_FORMAT.format(new Date(entry.timestamp))}`}
                aria-pressed={selectedId === entry.competition.id}
                className={styles.masterMarker}
                data-overlap={overlapCount > 1 ? "true" : undefined}
                data-selected={
                  selectedId === entry.competition.id ? "true" : undefined
                }
                data-urgency={urgency(entry.days)}
                key={entry.competition.id}
                onClick={() => onSelect(entry.competition.id)}
                style={fileStyle(entry.competition, {
                  "--deadline-position": `${position}%`,
                  "--marker-offset": `${markerOffsets.get(entry.competition.id) ?? 0}px`,
                })}
                title={`${entry.competition.name}: ${COMPACT_DATE_FORMAT.format(new Date(entry.timestamp))}`}
                type="button"
              >
                {overlapCount > 1 ? (
                  <small aria-hidden="true">{overlapCount}</small>
                ) : null}
              </button>
            );
          })}
        </div>
      ) : (
        <p className={styles.axisEmpty}>
          Gespeicherte Wettbewerbe ohne belastbares Datum bleiben in der Liste
          sichtbar.
        </p>
      )}
    </section>
  );
}

function CompactRow({
  axis,
  clusters,
  entry,
  index,
  onSelect,
  selected,
}: {
  axis: AxisModel | null;
  clusters: OverlapCluster[];
  entry: DashboardEntry;
  index: number;
  onSelect: (competitionId: string) => void;
  selected: boolean;
}) {
  const { competition, scheduled } = entry;
  const overlapCount = scheduled
    ? (clusters.find(
        (cluster) => cluster.key === calendarWeekKey(scheduled.iso),
      )?.entries.length ?? 1)
    : 0;

  return (
    <li className={styles.savedRow}>
      <button
        aria-pressed={selected}
        className={styles.rowButton}
        data-selected={selected ? "true" : undefined}
        onClick={() => onSelect(competition.id)}
        style={fileStyle(competition)}
        type="button"
      >
        <span className={styles.rowName}>
          <small>
            {String(index + 1).padStart(2, "0")} · {competition.category.short}
          </small>
          <strong>{competition.name}</strong>
        </span>

        {scheduled && axis ? (
          <span className={styles.rowAxis} aria-hidden="true">
            <TimelineBands clusters={clusters} />
            <i className={styles.trackLine} />
            <i
              className={styles.rowMarker}
              data-overlap={overlapCount > 1 ? "true" : undefined}
              style={
                {
                  "--deadline-position": `${positionOnAxis(scheduled.timestamp, axis)}%`,
                } as CSSProperties
              }
            />
          </span>
        ) : (
          <span
            className={styles.rowAxis}
            data-undated="true"
            aria-hidden="true"
          >
            <i className={styles.trackLine} />
          </span>
        )}

        <span className={styles.rowDate}>
          {scheduled ? (
            <>
              <time dateTime={scheduled.iso}>
                {COMPACT_DATE_FORMAT.format(new Date(scheduled.timestamp))}
              </time>
              <small>
                {overlapCount > 1
                  ? `${overlapCount} in dieser Woche`
                  : deadlineDistance(scheduled.days)}
              </small>
            </>
          ) : (
            <>
              <strong>Termin offen</strong>
              <small>nicht auf der Achse</small>
            </>
          )}
        </span>
      </button>
    </li>
  );
}

function PhaseSequence({ competition }: { competition: Competition }) {
  const phases = competition.funnel.filter(
    (phase) => phase.name.trim().length > 0,
  );

  return (
    <section
      className={styles.phaseBlock}
      aria-describedby={`phases-note-${competition.id}`}
      aria-labelledby={`phases-title-${competition.id}`}
    >
      <header>
        <p id={`phases-title-${competition.id}`}>Phasenfolge</p>
        <small id={`phases-note-${competition.id}`}>
          ohne veröffentlichte Phasentermine
        </small>
      </header>
      {phases.length > 0 ? (
        <ol aria-label={`Undatierte Phasenfolge von ${competition.name}`}>
          {phases.map((phase, index) => (
            <li key={`${phase.name}-${index}`}>
              <span aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <strong>{phase.name}</strong>
            </li>
          ))}
        </ol>
      ) : (
        <p className={styles.phaseMissing}>
          Keine Phasenfolge im Datensatz ausgewiesen.
        </p>
      )}
    </section>
  );
}

function FocusPanel({
  competition,
  entry,
  overlapCount,
  panelRef,
}: {
  competition: Competition;
  entry: ScheduledEntry | null;
  overlapCount: number;
  panelRef: RefObject<HTMLElement | null>;
}) {
  return (
    <aside
      aria-label={`Fokussierte Akte: ${competition.name}`}
      className={styles.focusPanel}
      ref={panelRef}
      style={fileStyle(competition)}
    >
      <header className={styles.focusHeader}>
        <p>
          <i aria-hidden="true" />
          {competition.category.short} · {competition.org}
        </p>
        <h2>
          <Link href={`/wettbewerb/${competition.id}`}>{competition.name}</Link>
        </h2>
        <p>{competition.blurb}</p>
      </header>

      <section className={styles.focusDeadline}>
        <div>
          <p>{entry ? "Nächste Frist" : "Terminstatus"}</p>
          {entry ? (
            <time dateTime={entry.iso}>
              {FULL_DATE_FORMAT.format(new Date(entry.timestamp))}
            </time>
          ) : (
            <strong>{openStatus(competition)}</strong>
          )}
          {entry ? <small>{deadlineDistance(entry.days)}</small> : null}
        </div>
        {overlapCount > 1 ? (
          <p className={styles.focusOverlap}>
            {overlapCount} gespeicherte Fristen in dieser Kalenderwoche
          </p>
        ) : null}
        <p title={competition.nextDeadline.label || competition.deadlineLabel}>
          {competition.nextDeadline.label || competition.deadlineLabel}
        </p>
      </section>

      <dl className={styles.focusFacts}>
        <div>
          <dt>Aufwand</dt>
          <dd>{competition.effortLabel}</dd>
        </div>
        <div>
          <dt>Arbeitsweise</dt>
          <dd>{competition.modusLabel}</dd>
        </div>
        <div>
          <dt>Region</dt>
          <dd>{competition.regionLabel}</dd>
        </div>
        <div>
          <dt>Preis</dt>
          <dd title={competition.prize.label}>{competition.prize.label}</dd>
        </div>
      </dl>

      <PhaseSequence competition={competition} />

      <footer className={styles.focusActions}>
        <SaveButton
          className={styles.saveControl}
          competitionId={competition.id}
          competitionName={competition.name}
        />
        <Link
          className={styles.openFile}
          href={`/wettbewerb/${competition.id}`}
        >
          Vollständige Akte öffnen <span aria-hidden="true">→</span>
        </Link>
      </footer>
    </aside>
  );
}

function EmptyArchive() {
  return (
    <section
      className={styles.emptyState}
      aria-labelledby="empty-archive-heading"
    >
      <div className={styles.emptyVisual}>
        <Image
          alt="Eine offene dunkelblaue Aktenbox mit farbigen Wettbewerbsakten aus Papier"
          height={1254}
          priority
          sizes="(max-width: 780px) 82vw, 42vw"
          src="/images/archive-empty-v2-clean.png"
          width={1254}
        />
      </div>
      <div>
        <p>Ablage / 00</p>
        <h2 id="empty-archive-heading">Noch nichts zu vergleichen.</h2>
        <p>
          Lege Wettbewerbe aus dem Register ab. Veröffentlichte Fristen
          erscheinen anschließend gemeinsam auf der Achse.
        </p>
        <Link className={styles.registerLink} href="/register">
          Wettbewerbe ansehen <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}

export function ArchiveClient({
  competitions,
}: {
  competitions: Competition[];
}) {
  const snapshot = useSyncExternalStore(
    subscribeToSaved,
    savedSnapshot,
    () => EMPTY_SNAPSHOT,
  );
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false,
  );
  const savedIds = useMemo(() => parseSavedIds(snapshot), [snapshot]);
  const [requestedSelection, setRequestedSelection] = useState<string | null>(
    null,
  );
  const focusPanelRef = useRef<HTMLElement>(null);

  const { open, scheduled } = useMemo(() => {
    const byId = new Map(
      competitions.map((competition) => [competition.id, competition]),
    );
    const saved = savedIds
      .map((id) => byId.get(id))
      .filter((competition): competition is Competition =>
        Boolean(competition),
      );
    const dated: ScheduledEntry[] = [];
    const withoutCurrentDate: Competition[] = [];

    for (const competition of saved) {
      const iso = competition.nextDeadline?.iso;
      const days = daysUntil(iso);
      const timestamp = iso ? timestampFromIso(iso) : null;

      if (iso && days !== null && days >= 0 && timestamp !== null) {
        dated.push({ competition, days, iso, timestamp });
      } else {
        withoutCurrentDate.push(competition);
      }
    }

    dated.sort(
      (a, b) =>
        a.timestamp - b.timestamp ||
        a.competition.name.localeCompare(b.competition.name, "de"),
    );
    withoutCurrentDate.sort((a, b) => {
      const statusDifference =
        (OPEN_STATUS_ORDER[a.nextDeadline?.status ?? "unbekannt"] ?? 4) -
        (OPEN_STATUS_ORDER[b.nextDeadline?.status ?? "unbekannt"] ?? 4);
      return statusDifference || a.name.localeCompare(b.name, "de");
    });

    return { scheduled: dated, open: withoutCurrentDate };
  }, [competitions, savedIds]);

  const rows = useMemo<DashboardEntry[]>(
    () => [
      ...scheduled.map((entry) => ({
        competition: entry.competition,
        scheduled: entry,
      })),
      ...open.map((competition) => ({ competition, scheduled: null })),
    ],
    [open, scheduled],
  );
  const axis = useMemo(() => createAxis(scheduled), [scheduled]);
  const overlapClusters = useMemo(
    () => createOverlapClusters(scheduled, axis),
    [axis, scheduled],
  );
  const overlapCounts = useMemo(
    () =>
      new Map(
        overlapClusters.map((cluster) => [cluster.key, cluster.entries.length]),
      ),
    [overlapClusters],
  );
  const markerOffsets = useMemo(() => {
    const offsets = new Map<string, number>();
    for (const cluster of overlapClusters) {
      const step =
        cluster.entries.length > 1
          ? Math.min(12, 36 / (cluster.entries.length - 1))
          : 0;
      cluster.entries.forEach((entry, index) => {
        offsets.set(
          entry.competition.id,
          (index - (cluster.entries.length - 1) / 2) * step,
        );
      });
    }
    return offsets;
  }, [overlapClusters]);

  const selectedRow =
    rows.find(({ competition }) => competition.id === requestedSelection) ??
    rows[0] ??
    null;
  const selectedId = selectedRow?.competition.id ?? null;
  const selectedScheduled = selectedRow?.scheduled ?? null;
  const selectedOverlapCount = selectedScheduled
    ? (overlapCounts.get(calendarWeekKey(selectedScheduled.iso)) ?? 1)
    : 0;
  const total = rows.length;

  const selectCompetition = (competitionId: string) => {
    setRequestedSelection(competitionId);
    if (window.matchMedia("(max-width: 780px)").matches) {
      window.requestAnimationFrame(() =>
        focusPanelRef.current?.scrollIntoView({ block: "start" }),
      );
    }
  };

  return (
    <main id="main-content" className={styles.page}>
      <header className={styles.dashboardHeader}>
        <div>
          <p>Persönliche Ablage</p>
          <h1>Fristen im Blick.</h1>
          <span>
            Nächste Termine auf einer Skala; undatierte Phasen bleiben
            ausdrücklich undatiert.
          </span>
        </div>
        <dl aria-live="polite" className={styles.dashboardStats}>
          <div>
            <dt>Gespeichert</dt>
            <dd>{hydrated ? total : "–"}</dd>
          </div>
          <div>
            <dt>Mit Termin</dt>
            <dd>{hydrated ? scheduled.length : "–"}</dd>
          </div>
          <div>
            <dt>Ohne Datum</dt>
            <dd>{hydrated ? open.length : "–"}</dd>
          </div>
        </dl>
      </header>

      {!hydrated ? (
        <div
          className={styles.loadingState}
          aria-busy="true"
          aria-label="Ablage wird geladen"
        >
          <span />
          <span />
        </div>
      ) : total === 0 ? (
        <EmptyArchive />
      ) : (
        <>
          <MasterAxis
            axis={axis}
            clusters={overlapClusters}
            markerOffsets={markerOffsets}
            onSelect={selectCompetition}
            scheduled={scheduled}
            selectedId={selectedId}
          />

          <div className={styles.workspace}>
            <section
              className={styles.listPanel}
              aria-labelledby="saved-heading"
            >
              <header className={styles.listHeader}>
                <div>
                  <p>Gespeicherte Spuren</p>
                  <h2 id="saved-heading">Wettbewerbe auswählen</h2>
                </div>
                <span>{total}</span>
              </header>
              <ol
                className={styles.savedList}
                aria-label="Gespeicherte Wettbewerbe"
              >
                {rows.map((entry, index) => (
                  <CompactRow
                    axis={axis}
                    clusters={overlapClusters}
                    entry={entry}
                    index={index}
                    key={entry.competition.id}
                    onSelect={selectCompetition}
                    selected={selectedId === entry.competition.id}
                  />
                ))}
              </ol>
            </section>

            {selectedRow ? (
              <FocusPanel
                competition={selectedRow.competition}
                entry={selectedScheduled}
                overlapCount={selectedOverlapCount}
                panelRef={focusPanelRef}
              />
            ) : null}
          </div>
        </>
      )}
    </main>
  );
}
