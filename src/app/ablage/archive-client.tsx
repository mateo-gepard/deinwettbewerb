"use client";

import type { CSSProperties } from "react";
import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { SaveButton } from "@/components/save-button";
import { daysUntil, shortDeadline, truncate } from "@/lib/format";
import { getSavedIds, subscribeToSaved } from "@/lib/saved";
import type { Competition } from "@/lib/types";
import styles from "./archive.module.css";

const EMPTY_SNAPSHOT = "[]";

const DATE_FORMAT = new Intl.DateTimeFormat("de-DE", {
  weekday: "long",
  day: "2-digit",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const DAY_FORMAT = new Intl.DateTimeFormat("de-DE", {
  day: "2-digit",
  timeZone: "UTC",
});

const MONTH_FORMAT = new Intl.DateTimeFormat("de-DE", {
  month: "short",
  timeZone: "UTC",
});

const YEAR_FORMAT = new Intl.DateTimeFormat("de-DE", {
  year: "numeric",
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

function fileStyle(competition: Competition) {
  return {
    "--file-color": competition.category.color,
    "--file-tint": competition.category.tint,
  } as CSSProperties;
}

function dateParts(iso: string) {
  const date = new Date(`${iso}T12:00:00Z`);
  return {
    day: DAY_FORMAT.format(date),
    month: MONTH_FORMAT.format(date).replace(".", ""),
    year: YEAR_FORMAT.format(date),
    full: DATE_FORMAT.format(date),
  };
}

function openStatus(competition: Competition) {
  const runtimeDays = daysUntil(competition.nextDeadline?.iso);

  if (runtimeDays !== null && runtimeDays < 0) return "Termin wird aktualisiert";
  if (competition.nextDeadline?.status === "laufend") return "Laufende Teilnahme";
  if (competition.nextDeadline?.status === "bald") return "Frist bald – Datum prüfen";
  if (competition.nextDeadline?.status === "offen") return "Aktueller Zyklus offen";
  return "Nächster Termin noch offen";
}

function ScheduledFile({ entry, index }: { entry: ScheduledEntry; index: number }) {
  const { competition, days, iso } = entry;
  const stamp = dateParts(iso);
  const urgencyClass = days <= 14 ? styles.isUrgent : days <= 60 ? styles.isSoon : "";

  return (
    <li className={styles.trailItem} style={fileStyle(competition)}>
      <div className={`${styles.dateStation} ${urgencyClass}`}>
        <time dateTime={iso} aria-label={`Frist: ${stamp.full}`}>
          <span>{stamp.day}</span>
          <strong>{stamp.month}</strong>
          <small>{stamp.year}</small>
        </time>
      </div>
      <span className={styles.trailPoint} aria-hidden="true" />
      <article className={styles.fileSheet}>
        <div className={styles.fileTab}>
          <span className={styles.categoryMark} aria-hidden="true" />
          {competition.category.short}
        </div>
        <div className={styles.fileIndex} aria-hidden="true">
          {String(index + 1).padStart(2, "0")}
        </div>
        <div className={styles.fileBody}>
          <p className={styles.organizer}>{competition.org}</p>
          <h3>
            <Link href={`/wettbewerb/${competition.id}`}>{competition.name}</Link>
          </h3>
          <p className={styles.blurb}>{truncate(competition.blurb, 190)}</p>
          <dl className={styles.factLine}>
            <div>
              <dt>Frist</dt>
              <dd>{shortDeadline(iso)}</dd>
            </div>
            <div>
              <dt>Aufwand</dt>
              <dd>{competition.effortLabel}</dd>
            </div>
            <div>
              <dt>Arbeitsweise</dt>
              <dd>{competition.modusLabel}</dd>
            </div>
          </dl>
        </div>
        <div className={styles.fileActions}>
          <SaveButton
            className={styles.saveControl}
            competitionId={competition.id}
            competitionName={competition.name}
          />
          <Link className={styles.openFile} href={`/wettbewerb/${competition.id}`}>
            Wettbewerb öffnen <span aria-hidden="true">→</span>
          </Link>
        </div>
      </article>
    </li>
  );
}

function OpenFile({ competition, index }: { competition: Competition; index: number }) {
  return (
    <li className={styles.openItem} style={fileStyle(competition)}>
      <div className={styles.blankDate} aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <article className={styles.openSheet}>
        <div className={styles.openIndex} aria-hidden="true">
          {String(index + 1).padStart(2, "0")}
        </div>
        <div className={styles.openMain}>
          <p className={styles.openStatus}>{openStatus(competition)}</p>
          <h3>
            <Link href={`/wettbewerb/${competition.id}`}>{competition.name}</Link>
          </h3>
          <p className={styles.deadlineDetail}>{competition.deadlineLabel}</p>
          <div className={styles.openFacts}>
            <span>{competition.category.short}</span>
            <span>{competition.gradeLabel}</span>
            <span>{competition.regionLabel}</span>
          </div>
        </div>
        <div className={styles.fileActions}>
          <SaveButton
            className={styles.saveControl}
            competitionId={competition.id}
            competitionName={competition.name}
          />
          <Link className={styles.openFile} href={`/wettbewerb/${competition.id}`}>
            Wettbewerb öffnen <span aria-hidden="true">→</span>
          </Link>
        </div>
      </article>
    </li>
  );
}

function EmptyArchive() {
  return (
    <section className={styles.emptyState} aria-labelledby="empty-archive-heading">
      <div className={styles.emptyDrawer} aria-hidden="true">
        <span />
        <span />
        <span />
        <i />
      </div>
      <div className={styles.emptyCopy}>
        <p className={styles.sectionIndex}>Ablage / 00</p>
        <h2 id="empty-archive-heading">Du hast noch keine Wettbewerbe gespeichert.</h2>
        <p>
          Speichere interessante Wettbewerbe im Register. Einträge mit aktueller Frist werden nach Datum sortiert;
          alle anderen bleiben unter „Termin offen“ sichtbar.
        </p>
        <Link className={styles.registerLink} href="/register">
          Wettbewerbe ansehen <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}

export function ArchiveClient({ competitions }: { competitions: Competition[] }) {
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

  const { open, scheduled } = useMemo(() => {
    const byId = new Map(competitions.map((competition) => [competition.id, competition]));
    const saved = savedIds
      .map((id) => byId.get(id))
      .filter((competition): competition is Competition => Boolean(competition));
    const dated: ScheduledEntry[] = [];
    const withoutCurrentDate: Competition[] = [];

    for (const competition of saved) {
      const iso = competition.nextDeadline?.iso;
      const days = daysUntil(iso);
      const timestamp = iso ? new Date(`${iso}T12:00:00Z`).getTime() : Number.NaN;

      if (iso && days !== null && days >= 0 && Number.isFinite(timestamp)) {
        dated.push({ competition, days, iso, timestamp });
      } else {
        withoutCurrentDate.push(competition);
      }
    }

    dated.sort((a, b) => a.timestamp - b.timestamp || a.competition.name.localeCompare(b.competition.name, "de"));
    withoutCurrentDate.sort((a, b) => {
      const statusDifference =
        (OPEN_STATUS_ORDER[a.nextDeadline?.status ?? "unbekannt"] ?? 4) -
        (OPEN_STATUS_ORDER[b.nextDeadline?.status ?? "unbekannt"] ?? 4);
      return statusDifference || a.name.localeCompare(b.name, "de");
    });

    return { scheduled: dated, open: withoutCurrentDate };
  }, [competitions, savedIds]);

  const total = scheduled.length + open.length;

  return (
    <main id="main-content" className={styles.page}>
      <header className={styles.intro}>
        <div className={styles.introCopy}>
          <p className={styles.eyebrow}>Persönliche Ablage</p>
          <h1>
            Gespeicherte <span>Wettbewerbe.</span>
          </h1>
          <p className={styles.lede}>
            Wettbewerbe mit einer veröffentlichten Frist werden nach Datum sortiert. Einträge ohne aktuelles
            Datum bleiben separat sichtbar.
          </p>
        </div>

        <div className={styles.deskSummary} aria-live="polite">
          <div className={styles.summaryLabel}>
            <span>Ablage 04</span>
            <span>{hydrated ? `${total} Wettbewerbe` : "Ablage wird geöffnet"}</span>
          </div>
          <dl>
            <div>
              <dt>Mit Termin</dt>
              <dd>{hydrated ? scheduled.length : "–"}</dd>
            </div>
            <div>
              <dt>Termin offen</dt>
              <dd>{hydrated ? open.length : "–"}</dd>
            </div>
          </dl>
          <p>Diese Ablage wird lokal in diesem Browser gespeichert.</p>
        </div>
      </header>

      {!hydrated ? (
        <div className={styles.loadingState} aria-busy="true" aria-label="Ablage wird geladen">
          <span />
          <span />
          <span />
        </div>
      ) : total === 0 ? (
        <EmptyArchive />
      ) : (
        <div className={styles.filingDesk}>
          <aside className={styles.drawerIndex} aria-label="Bereiche der Ablage">
            <div className={styles.drawerHandle} aria-hidden="true" />
            <p>Übersicht</p>
            <nav>
              <a href="#terminspur">
                <span>01</span> Mit Termin <strong>{scheduled.length}</strong>
              </a>
              <a href="#wiedervorlage">
                <span>02</span> Termin offen <strong>{open.length}</strong>
              </a>
            </nav>
            <p className={styles.indexNote}>
              Fristen werden beim Öffnen mit dem heutigen Datum abgeglichen.
            </p>
          </aside>

          <div className={styles.archiveContents}>
            <section id="terminspur" className={styles.archiveSection} aria-labelledby="scheduled-heading">
              <header className={styles.sectionHeading}>
                <div>
                  <p className={styles.sectionIndex}>01 / Veröffentlichte Termine</p>
                  <h2 id="scheduled-heading">Nach Frist sortiert.</h2>
                </div>
                <span>{scheduled.length}</span>
              </header>
              {scheduled.length > 0 ? (
                <ol className={styles.timeline}>
                  {scheduled.map((entry, index) => (
                    <ScheduledFile entry={entry} index={index} key={entry.competition.id} />
                  ))}
                </ol>
              ) : (
                <p className={styles.groupEmpty}>
                  Für deine gespeicherten Wettbewerbe ist derzeit keine zukünftige Frist veröffentlicht.
                </p>
              )}
            </section>

            <section id="wiedervorlage" className={styles.archiveSection} aria-labelledby="open-heading">
              <header className={styles.sectionHeading}>
                <div>
                  <p className={styles.sectionIndex}>02 / Ohne aktuellen Termin</p>
                  <h2 id="open-heading">Termin noch offen.</h2>
                </div>
                <span>{open.length}</span>
              </header>
              <p className={styles.sectionHelp}>
                Diese Wettbewerbe laufen fortlaufend, ihr nächster Zyklus wurde noch nicht veröffentlicht
                oder ein Termin wird gerade aktualisiert.
              </p>
              {open.length > 0 ? (
                <ol className={styles.openList}>
                  {open.map((competition, index) => (
                    <OpenFile competition={competition} index={index} key={competition.id} />
                  ))}
                </ol>
              ) : (
                <p className={styles.groupEmpty}>Alle gespeicherten Wettbewerbe haben einen aktuellen Termin.</p>
              )}
            </section>
          </div>
        </div>
      )}
    </main>
  );
}
