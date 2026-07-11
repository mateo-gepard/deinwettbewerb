"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { CompetitionStrip } from "@/components/competition-strip";
import { layoutMapMarkers } from "@/lib/map-layout";
import type { Competition, CompetitionCategory } from "@/lib/types";

type ViewMode = "map" | "list";

function stableHash(value: string) {
  let hash = 0;
  for (const character of value) hash = (Math.imul(hash, 31) + character.charCodeAt(0)) >>> 0;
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
  const [view, setView] = useState<ViewMode>("map");
  const mapRef = useRef<HTMLDivElement>(null);
  const [mapSize, setMapSize] = useState({ width: 960, height: 700 });

  useEffect(() => {
    const map = mapRef.current;
    if (!map || typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const width = Math.max(320, Math.round(entry.contentRect.width));
      const height = Math.max(300, Math.round(entry.contentRect.height));
      setMapSize((current) =>
        current.width === width && current.height === height ? current : { width, height },
      );
    });
    observer.observe(map);
    return () => observer.disconnect();
  }, []);

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("de");
    return competitions.filter((competition) => {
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
  }, [category, competitions, effort, search]);

  const mapLimit = mapSize.width < 600 ? 54 : 120;
  const mapped = useMemo(() => selectMapItems(filtered, mapLimit), [filtered, mapLimit]);
  const markerPositions = useMemo(
    () => new Map(
      layoutMapMarkers(mapped, mapSize.width, mapSize.height).map((position) => [position.id, position]),
    ),
    [mapSize.height, mapSize.width, mapped],
  );

  return (
    <div className="register-workspace">
      <aside className="register-filters" aria-label="Register filtern">
        <div className="filter-search">
          <label htmlFor="register-search">Wettbewerb oder Thema</label>
          <div className="search-field">
            <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10" cy="10" r="6" /><path d="m15 15 5 5" /></svg>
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
          <button type="button" className={category === "all" ? "is-active" : ""} onClick={() => setCategory("all")}>
            <span className="filter-swatch filter-swatch--all" /> Alle <small>{competitions.length}</small>
          </button>
          {categories.map((item) => {
            const count = competitions.filter((competition) => competition.cat === item.id).length;
            return (
              <button
                type="button"
                className={category === item.id ? "is-active" : ""}
                onClick={() => setCategory(item.id)}
                key={item.id}
              >
                <span className="filter-swatch" style={{ background: item.color }} /> {item.short} <small>{count}</small>
              </button>
            );
          })}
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
              {value === "all" ? "Alle" : value === 1 ? "Kurz" : value === 2 ? "Mittel" : "Intensiv"}
            </button>
          ))}
        </fieldset>
      </aside>

      <section className="register-results">
        <div className="register-toolbar">
          <div>
            <span className="register-count" role="status" aria-live="polite">{filtered.length}</span>
            <span className="register-count-label">Wettbewerbe in dieser Auswahl</span>
          </div>
          <div className="view-switch" aria-label="Darstellung wählen">
            <button type="button" onClick={() => setView("map")} className={view === "map" ? "is-active" : ""}>Datenkarte</button>
            <button type="button" onClick={() => setView("list")} className={view === "list" ? "is-active" : ""}>Liste</button>
          </div>
        </div>

        {view === "map" ? (
          <div className="competition-map-wrap">
            <div className="map-caption">
              <p className="map-note">
                Aufwand bestimmt das Zeitband; Arbeitsweise und Projektfreiheit bestimmen die Höhe. Innerhalb der Bänder werden Punkte nur zur Lesbarkeit entzerrt.
              </p>
              {filtered.length > mapped.length ? <span className="map-overflow">{mapped.length} von {filtered.length} sichtbar</span> : null}
            </div>
            <div ref={mapRef} className="competition-map" role="group" aria-label="Visuelle Wettbewerbskarte">
              <div className="map-axis map-axis--x"><span>Kurz</span><span>Mittel</span><span>Intensiv</span></div>
              <div className="map-axis map-axis--y"><span>Eigenes Projekt</span><span>Vorgegebene Aufgabe</span></div>
              <div className="map-rule map-rule--x1" /><div className="map-rule map-rule--x2" />
              <div className="map-rule map-rule--y1" /><div className="map-rule map-rule--y2" />
              {mapped.map((competition) => {
                const position = markerPositions.get(competition.id);
                if (!position) return null;
                const tooltipId = `map-tip-${competition.id}`;
                const shape = modeShape(competition);
                const tooltipEdges = [
                  position.x < 150 ? "map-point--near-left" : "",
                  position.x > mapSize.width - 150 ? "map-point--near-right" : "",
                  position.y < 130 ? "map-point--near-top" : "",
                ].filter(Boolean).join(" ");
                return (
                  <Link
                    className={`map-point ${tooltipEdges}`}
                    href={`/wettbewerb/${competition.id}`}
                    key={competition.id}
                    style={{
                      left: position.x,
                      top: position.y,
                      "--marker-color": competition.category.color,
                    } as React.CSSProperties}
                    aria-label={`${competition.name}. Aufwand: ${competition.effortLabel}. ${competition.modusLabel}.`}
                    aria-describedby={tooltipId}
                  >
                    <span className={`map-marker map-marker--${shape}`} aria-hidden="true" />
                    <span className="map-tooltip" id={tooltipId} role="tooltip">
                      <strong>{competition.name}</strong>
                      <span>{competition.category.short} · Aufwand: {competition.effortLabel}</span>
                      <small>{competition.modusLabel} · {competition.format}</small>
                    </span>
                  </Link>
                );
              })}
            </div>
            <div className="map-legend" aria-label="Legende der Markerformen">
              <span><i className="map-legend__shape map-legend__shape--solo" /> Solo</span>
              <span><i className="map-legend__shape map-legend__shape--team" /> Team</span>
              <span><i className="map-legend__shape map-legend__shape--both" /> Beides möglich</span>
              <span className="map-legend__hint">Farbe = Themenregister</span>
            </div>
            <button className="map-list-fallback" type="button" onClick={() => setView("list")}>Alle als zugängliche Liste anzeigen</button>
          </div>
        ) : (
          <div className="register-list">
            {filtered.map((competition, index) => (
              <CompetitionStrip competition={competition} index={index} key={competition.id} />
            ))}
            {filtered.length === 0 ? (
              <div className="register-zero">
                <h2>Kein Wettbewerb passt zu dieser Auswahl.</h2>
                <p>Entferne einen Filter oder starte die Suche mit einem verwandten Thema.</p>
                <button className="button-secondary" type="button" onClick={() => { setSearch(""); setCategory("all"); setEffort("all"); }}>
                  Auswahl zurücksetzen
                </button>
              </div>
            ) : null}
          </div>
        )}
      </section>
    </div>
  );
}
