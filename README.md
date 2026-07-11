# DeinWettbewerb

Greenfield-Webanwendung für das verständliche Matching von jungen Menschen mit 300 Wettbewerben in Deutschland, Europa und international.

## Start

```bash
npm install
npm run dev
```

Die Anwendung läuft unter `http://127.0.0.1:5173`.

## Wichtige Befehle

```bash
npm run data   # erzeugt den kompakten Website-Datensatz aus clean_competition_db/exports
npm test       # Matching-Regressionstests
npm run lint   # ESLint
npx tsc --noEmit
npm run build  # Produktions-Build inklusive 300 Detailseiten
```

`predev` und `prebuild` aktualisieren den Website-Datensatz automatisch.

## Produktstruktur

- `/` — Startseite mit zwei Einstiegen und eigener Editorial-Illustration
- `/finden` — adaptiver Suchpass für Projekte und Entdeckende
- `/treffer` — personalisierte, erklärbare Durchsicht
- `/register` — neutrales Stöbern mit Datenkarte und Aktenliste
- `/wettbewerb/[id]` — vollständige Wettbewerbsakte mit Phasen, Preisen und Quellen
- `/ablage` — lokal gespeicherte Wettbewerbe mit Fristen und offenen Terminen

## Vorheriges Konzept

Das zuvor auf `main` liegende statische Website-Konzept bleibt vollständig im Branch
[`alternative/original-concept`](https://github.com/mateo-gepard/deinwettbewerb/tree/alternative/original-concept) erhalten.

## Matching

Das Matching trennt drei Fragen strikt:

1. Eignung als belegbares Gate für Rolle, Klasse/Alter, Region und Kosten.
2. Passform als normalisierte Dimensionen für Thema, Format, Ziel, Projektstand, Aufwand, Modus und Kosten.
3. Dringlichkeit als separate Fristachse, die niemals den Fit-Score verändert.

Erklärungen entstehen direkt aus den Dimensionswerten. Varianten werden gruppiert, Fristen zur Laufzeit neu berechnet und fehlende Angaben schließen niemanden aus.
