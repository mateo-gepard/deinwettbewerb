"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { CompetitionStrip } from "@/components/competition-strip";
import { entryRouteFor, isOpenEntry } from "@/lib/access";
import { layoutMapMarkers } from "@/lib/map-layout";
import type { Competition, CompetitionCategory } from "@/lib/types";

type ViewMode = "map" | "list" | "timeline";

const viewOrder: ViewMode[] = ["map", "list", "timeline"];

type TimelineEntry = {
  competition: Competition;
  date: Date;
  iso: string;
  monthKey: string;
  weekKey: string;
  weekNumber: number;
};

type TimelineWeek = {
  key: string;
  label: string;
  entries: TimelineEntry[];
};

type TimelineMonth = {
  key: string;
  label: string;
  weeks: TimelineWeek[];
};

const monthFormatter = new Intl.DateTimeFormat("de-DE", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const dayFormatter = new Intl.DateTimeFormat("de-DE", {
  day: "2-digit",
  month: "short",
  timeZone: "UTC",
});

const nameCollator = new Intl.Collator("de-DE");

function parseDeadline(iso?: string | null) {
  if (!iso) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  )
    return null;
  return date;
}

function isoWeek(date: Date) {
  const thursday = new Date(date);
  const weekday = thursday.getUTCDay() || 7;
  thursday.setUTCDate(thursday.getUTCDate() + 4 - weekday);
  const weekYear = thursday.getUTCFullYear();
  const yearStart = new Date(Date.UTC(weekYear, 0, 1));
  const weekNumber = Math.ceil(
    ((thursday.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7,
  );
  return { weekYear, weekNumber };
}

function weekRange(date: Date) {
  const start = new Date(date);
  start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() || 7) - 1));
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 6);
  return `${dayFormatter.format(start)}–${dayFormatter.format(end)}`;
}

function stableHash(value: string) {
  let hash = 0;
  for (const character of value)
    hash = (Math.imul(hash, 31) + character.charCodeAt(0)) >>> 0;
  return hash;
}

function selectMapItems(competitions: Competition[], limit: number) {
  if (competitions.length <= limit) return competitions;
  return [...competitions]
    .sort((first, second) => {
      const hashDifference = stableHash(first.id) - stableHash(second.id);
      if (hashDifference !== 0) return hashDifference;
      return first.id < second.id ? -1 : first.id > second.id ? 1 : 0;
    })
    .slice(0, limit);
}

function modeShape(competition: Competition) {
  const hasTeam = competition.modus.includes("team");
  const hasSolo = competition.modus.includes("solo");
  if (hasTeam && hasSolo) return "both";
  return hasTeam ? "team" : "solo";
}

export function RegisterClient({
  competitions,
  categories,
  initialCategory,
}: {
  competitions: Competition[];
  categories: CompetitionCategory[];
  initialCategory?: string;
}) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(initialCategory ?? "all");
  const [effort, setEffort] = useState<number | "all">("all");
  const [includeConnections, setIncludeConnections] = useState(false);
  const [view, setView] = useState<ViewMode>("map");
  const mapRef = useRef<HTMLDivElement>(null);
  const [mapSize, setMapSize] = useState({ width: 960, height: 700 });

  const moveViewFocus = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    current: ViewMode,
  ) => {
    const currentIndex = viewOrder.indexOf(current);
    let targetIndex: number | null = null;
    if (event.key === "ArrowRight")
      targetIndex = (currentIndex + 1) % viewOrder.length;
    if (event.key === "ArrowLeft")
      targetIndex = (currentIndex - 1 + viewOrder.length) % viewOrder.length;
    if (event.key === "Home") targetIndex = 0;
    if (event.key === "End") targetIndex = viewOrder.length - 1;
    if (targetIndex === null) return;

    event.preventDefault();
    const target = viewOrder[targetIndex];
    setView(target);
    document.getElementById(`register-tab-${target}`)?.focus();
  };

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const updateMapSize = (width: number, height: number) => {
      const nextWidth = Math.max(320, Math.round(width));
      const nextHeight = Math.max(300, Math.round(height));
      setMapSize((current) =>
        current.width === nextWidth && current.height === nextHeight
          ? current
          : { width: nextWidth, height: nextHeight },
      );
    };

    const initialRect = map.getBoundingClientRect();
    updateMapSize(initialRect.width, initialRect.height);

    if (typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      updateMapSize(entry.contentRect.width, entry.contentRect.height);
    });
    observer.observe(map);
    return () => observer.disconnect();
  }, []);

  const openCompetitions = useMemo(
    () => competitions.filter(isOpenEntry),
    [competitions],
  );
  const visibleSource = includeConnections ? competitions : openCompetitions;
  const connectionCount = competitions.length - openCompetitions.length;

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("de");
    return visibleSource.filter((competition) => {
      if (category !== "all" && competition.cat !== category) return false;
      if (effort !== "all" && competition.effort !== effort) return false;
      if (!query) return true;
      const haystack = [
        competition.name,
        competition.org,
        competition.blurb,
        competition.tags.join(" "),
        competition.facets.themen?.join(" ") ?? "",
      ]
        .join(" ")
        .toLocaleLowerCase("de");
      return haystack.includes(query);
    });
  }, [category, effort, search, visibleSource]);

  const timeline = useMemo(() => {
    const dated: TimelineEntry[] = [];
    const undated: Competition[] = [];

    for (const competition of filtered) {
      const iso = competition.nextDeadline?.iso;
      const date = parseDeadline(iso);
      if (!date || !iso) {
        undated.push(competition);
        continue;
      }

      const { weekYear, weekNumber } = isoWeek(date);
      dated.push({
        competition,
        date,
        iso,
        monthKey: iso.slice(0, 7),
        weekKey: `${weekYear}-W${String(weekNumber).padStart(2, "0")}`,
        weekNumber,
      });
    }

    dated.sort(
      (first, second) =>
        first.date.getTime() - second.date.getTime() ||
        nameCollator.compare(first.competition.name, second.competition.name),
    );
    undated.sort((first, second) =>
      nameCollator.compare(first.name, second.name),
    );

    const months: TimelineMonth[] = [];
    for (const entry of dated) {
      let month = months[months.length - 1];
      if (!month || month.key !== entry.monthKey) {
        month = {
          key: entry.monthKey,
          label: monthFormatter.format(entry.date),
          weeks: [],
        };
        months.push(month);
      }

      let week = month.weeks[month.weeks.length - 1];
      if (!week || week.key !== entry.weekKey) {
        week = {
          key: entry.weekKey,
          label: `KW ${entry.weekNumber} · ${weekRange(entry.date)}`,
          entries: [],
        };
        month.weeks.push(week);
      }
      week.entries.push(entry);
    }

    return { months, datedCount: dated.length, undated };
  }, [filtered]);

  const mapLimit = mapSize.width < 600 ? 54 : 120;
  const mapped = useMemo(
    () => selectMapItems(filtered, mapLimit),
    [filtered, mapLimit],
  );
  const markerPositions = useMemo(
    () =>
      new Map(
        layoutMapMarkers(mapped, mapSize.width, mapSize.height).map(
          (position) => [position.id, position],
        ),
      ),
    [mapSize.height, mapSize.width, mapped],
  );

  return (
    <div className="register-workspace">
      <aside className="register-filters" aria-label="Register filtern">
        <div className="filter-search">
          <label htmlFor="register-search">Wettbewerb oder Thema</label>
          <div className="search-field">
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <circle cx="10" cy="10" r="6" />
              <path d="m15 15 5 5" />
            </svg>
            <input
              id="register-search"
              type="search"
              placeholder="z. B. Robotik, Musik, Klima"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>

        <fieldset className="edge-filter">
          <legend>Themenregister</legend>
          <button
            type="button"
            className={category === "all" ? "is-active" : ""}
            onClick={() => setCategory("all")}
          >
            <span className="filter-swatch filter-swatch--all" /> Alle{" "}
            <small>{visibleSource.length}</small>
          </button>
          {categories.map((item) => {
            const count = visibleSource.filter(
              (competition) => competition.cat === item.id,
            ).length;
            return (
              <button
                type="button"
                className={category === item.id ? "is-active" : ""}
                onClick={() => setCategory(item.id)}
                key={item.id}
              >
                <span
                  className="filter-swatch"
                  style={{ background: item.color }}
                />{" "}
                {item.short} <small>{count}</small>
              </button>
            );
          })}
        </fieldset>

        <fieldset className="access-filter">
          <legend>Zugangsweg</legend>
          <div>
            <button
              type="button"
              className={!includeConnections ? "is-active" : ""}
              aria-pressed={!includeConnections}
              onClick={() => setIncludeConnections(false)}
            >
              Einstiege
            </button>
            <button
              type="button"
              className={includeConnections ? "is-active" : ""}
              aria-pressed={includeConnections}
              onClick={() => setIncludeConnections(true)}
            >
              Alle <small>+{connectionCount}</small>
            </button>
          </div>
          <p>
            „Alle“ ergänzt Auswahl-, Nominierungs- und internationale
            Anschlussstufen.
          </p>
        </fieldset>

        <fieldset className="effort-filter">
          <legend>Zeitaufwand</legend>
          {(["all", 1, 2, 3] as const).map((value) => (
            <button
              type="button"
              className={effort === value ? "is-active" : ""}
              onClick={() => setEffort(value)}
              key={value}
            >
              {value === "all"
                ? "Alle"
                : value === 1
                  ? "Kurz"
                  : value === 2
                    ? "Mittel"
                    : "Intensiv"}
            </button>
          ))}
        </fieldset>
      </aside>

      <section className="register-results">
        <div className="register-toolbar">
          <div>
            <span className="register-count" role="status" aria-live="polite">
              {filtered.length}
            </span>
            <span className="register-count-label">
              {includeConnections
                ? "Wettbewerbe und Anschlussstufen"
                : "erreichbare Einstiege in dieser Auswahl"}
            </span>
          </div>
          <div
            className="view-switch"
            aria-label="Darstellung wählen"
            role="tablist"
          >
            <button
              type="button"
              id="register-tab-map"
              role="tab"
              aria-controls="register-panel-map"
              aria-selected={view === "map"}
              tabIndex={view === "map" ? 0 : -1}
              onClick={() => setView("map")}
              onKeyDown={(event) => moveViewFocus(event, "map")}
              className={view === "map" ? "is-active" : ""}
            >
              Datenkarte
            </button>
            <button
              type="button"
              id="register-tab-list"
              role="tab"
              aria-controls="register-panel-list"
              aria-selected={view === "list"}
              tabIndex={view === "list" ? 0 : -1}
              onClick={() => setView("list")}
              onKeyDown={(event) => moveViewFocus(event, "list")}
              className={view === "list" ? "is-active" : ""}
            >
              Liste
            </button>
            <button
              type="button"
              id="register-tab-timeline"
              role="tab"
              aria-controls="register-panel-timeline"
              aria-selected={view === "timeline"}
              tabIndex={view === "timeline" ? 0 : -1}
              onClick={() => setView("timeline")}
              onKeyDown={(event) => moveViewFocus(event, "timeline")}
              className={view === "timeline" ? "is-active" : ""}
            >
              Zeitachse
            </button>
          </div>
        </div>

        {view === "map" ? (
          <div
            className="competition-map-wrap"
            id="register-panel-map"
            role="tabpanel"
            aria-labelledby="register-tab-map"
          >
            <div className="map-caption">
              <p className="map-note">
                Aufwand bestimmt das Zeitband; Arbeitsweise und Projektfreiheit
                bestimmen die Höhe. Innerhalb der Bänder werden Punkte nur zur
                Lesbarkeit entzerrt.
              </p>
              {filtered.length > mapped.length ? (
                <span className="map-overflow">
                  {mapped.length} von {filtered.length} sichtbar
                </span>
              ) : null}
            </div>
            <div
              ref={mapRef}
              className="competition-map"
              role="group"
              aria-label="Visuelle Wettbewerbskarte"
            >
              <div className="map-axis map-axis--x">
                <span>Kurz</span>
                <span>Mittel</span>
                <span>Intensiv</span>
              </div>
              <div className="map-axis map-axis--y">
                <span>Eigenes Projekt</span>
                <span>Vorgegebene Aufgabe</span>
              </div>
              <div className="map-rule map-rule--x1" />
              <div className="map-rule map-rule--x2" />
              <div className="map-rule map-rule--y1" />
              <div className="map-rule map-rule--y2" />
              {mapped.map((competition) => {
                const position = markerPositions.get(competition.id);
                if (!position) return null;
                const route = entryRouteFor(competition);
                const tooltipId = `map-tip-${competition.id}`;
                const shape = modeShape(competition);
                const tooltipEdges = [
                  position.x < 150 ? "map-point--near-left" : "",
                  position.x > mapSize.width - 150
                    ? "map-point--near-right"
                    : "",
                  position.y < 130 ? "map-point--near-top" : "",
                ]
                  .filter(Boolean)
                  .join(" ");
                return (
                  <Link
                    className={`map-point ${tooltipEdges}`}
                    href={`/wettbewerb/${competition.id}`}
                    key={competition.id}
                    style={
                      {
                        left: `${(position.x / mapSize.width) * 100}%`,
                        top: `${(position.y / mapSize.height) * 100}%`,
                        "--marker-color": competition.category.color,
                      } as React.CSSProperties
                    }
                    aria-label={`${competition.name}. ${route.label}. Aufwand: ${competition.effortLabel}. ${competition.modusLabel}.`}
                    aria-describedby={tooltipId}
                  >
                    <span
                      className={`map-marker map-marker--${shape}`}
                      aria-hidden="true"
                    />
                    <span className="map-tooltip" id={tooltipId} role="tooltip">
                      <strong>{competition.name}</strong>
                      <span>
                        {competition.category.short} · Aufwand:{" "}
                        {competition.effortLabel}
                      </span>
                      <small>
                        {route.label} · {competition.modusLabel} ·{" "}
                        {competition.format}
                      </small>
                    </span>
                  </Link>
                );
              })}
            </div>
            <div className="map-legend" aria-label="Legende der Markerformen">
              <span>
                <i className="map-legend__shape map-legend__shape--solo" /> Solo
              </span>
              <span>
                <i className="map-legend__shape map-legend__shape--team" /> Team
              </span>
              <span>
                <i className="map-legend__shape map-legend__shape--both" />{" "}
                Beides möglich
              </span>
              <span className="map-legend__hint">Farbe = Themenregister</span>
            </div>
            <button
              className="map-list-fallback"
              type="button"
              onClick={() => setView("list")}
            >
              Alle als zugängliche Liste anzeigen
            </button>
          </div>
        ) : view === "list" ? (
          <div
            className="register-list"
            id="register-panel-list"
            role="tabpanel"
            aria-labelledby="register-tab-list"
          >
            {filtered.map((competition, index) => (
              <CompetitionStrip
                competition={competition}
                index={index}
                compact
                key={competition.id}
              />
            ))}
            {filtered.length === 0 ? (
              <div className="register-zero">
                <h2>Kein Wettbewerb passt zu dieser Auswahl.</h2>
                <p>
                  Entferne einen Filter oder starte die Suche mit einem
                  verwandten Thema.
                </p>
                <button
                  className="button-secondary"
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setCategory("all");
                    setEffort("all");
                  }}
                >
                  Auswahl zurücksetzen
                </button>
              </div>
            ) : null}
          </div>
        ) : (
          <div
            className="register-timeline"
            id="register-panel-timeline"
            role="tabpanel"
            aria-labelledby="register-tab-timeline"
          >
            <div className="register-timeline__summary" role="status">
              <span>
                <strong>{timeline.datedCount}</strong> mit veröffentlichtem
                Termin
              </span>
              <span>
                <strong>{timeline.undated.length}</strong> noch ohne Termin
              </span>
            </div>

            {timeline.months.length > 0 ? (
              <ol
                className="register-timeline__months"
                aria-label="Wettbewerbstermine nach Monat und Kalenderwoche"
              >
                {timeline.months.map((month) => {
                  const headingId = `timeline-month-${month.key}`;
                  return (
                    <li className="register-timeline__month" key={month.key}>
                      <section aria-labelledby={headingId}>
                        <h2 id={headingId}>{month.label}</h2>
                        <ol className="register-timeline__weeks">
                          {month.weeks.map((week) => (
                            <li
                              className="register-timeline__week"
                              key={week.key}
                            >
                              <h3>{week.label}</h3>
                              <ul className="register-timeline__events">
                                {week.entries.map(
                                  ({ competition, date, iso }) => (
                                    <li
                                      className="register-timeline__event"
                                      key={competition.id}
                                    >
                                      <Link
                                        href={`/wettbewerb/${competition.id}`}
                                      >
                                        <time dateTime={iso}>
                                          {dayFormatter.format(date)}
                                        </time>
                                        <span className="register-timeline__event-name">
                                          {competition.name}
                                        </span>
                                        <span className="register-timeline__event-category">
                                          <i
                                            aria-hidden="true"
                                            style={{
                                              background:
                                                competition.category.color,
                                            }}
                                          />
                                          {competition.category.short} ·{" "}
                                          {entryRouteFor(competition).label}
                                        </span>
                                      </Link>
                                    </li>
                                  ),
                                )}
                              </ul>
                            </li>
                          ))}
                        </ol>
                      </section>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <div className="register-zero">
                <h2>Für diese Auswahl ist noch kein Termin veröffentlicht.</h2>
                <p>Die Wettbewerbe bleiben unten gesammelt sichtbar.</p>
              </div>
            )}

            {timeline.undated.length > 0 ? (
              <details className="register-timeline__undated">
                <summary>
                  {timeline.undated.length} Wettbewerbe ohne veröffentlichten
                  Termin
                </summary>
                <ul>
                  {timeline.undated.map((competition) => (
                    <li key={competition.id}>
                      <Link href={`/wettbewerb/${competition.id}`}>
                        <span>{competition.name}</span>
                        <small>{competition.category.short}</small>
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}
          </div>
        )}
      </section>
    </div>
  );
}
