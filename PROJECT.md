# DeinWettbewerb / Wettbewerbsfinder

Stand: 2026-07-02, nach Routing-/Matching-Upgrade

## Kurzfassung

DeinWettbewerb ist ein statischer Single-Page-Prototyp, der Schüler:innen, Studierende, Azubis und junge Erwachsene zu passenden Wettbewerben führt. Das Produkt soll hohe Matching-Qualität liefern, ohne laufende KI-Kosten pro Suche zu erzeugen.

Der Kern ist deshalb kein Freitext-LLM, sondern ein strukturierter Matching-Wizard: Nutzer:innen wählen Rolle, Interessen, Projektstand, Projektbausteine, Ziele, Formate und Rahmenbedingungen. Diese Signale werden deterministisch gegen kuratierte Wettbewerbssignale gematcht.

Aktueller Stand:

- 300 Wettbewerbe im generierten Datensatz
- 300 einzeln recherchierte Research-Dateien in `research/`
- 9 Hauptkategorien
- 0 fehlende Research-Dateien
- 0 bekannte Pflichtfeldprobleme im generierten Datensatz
- 128 Wettbewerbe mit konkretem ISO-Deadline-Datum
- `index.html` und `competitions.js` sind generiert
- Der Shader-/Gradient-Hintergrund ist entfernt

Seit 2026-07-02 zusätzlich:

- Hash-Routing mit Deep-Links: `#/browse`, `#/browse/<kategorie>`, `#/plan`, `#/quiz`, `#/results`, `#/c/<id>`; Browser-Back/Forward funktioniert, Reload behält den Screen
- Profil-Persistenz: abgeschlossene Wizard-Antworten überleben den Reload (`localStorage`-Key `podium_profile`)
- „Ergebnisse teilen": kopiert `#/results?p=<base64url-Profil>` — der Empfänger sieht dieselben personalisierten Treffer
- Kalender-Export (.ics, mit 7-Tage-Alarm): pro Wettbewerb im Detail und gesammelt in „Mein Plan" (nur Wettbewerbe mit konkretem ISO-Datum)
- Tolerante Suche: Umlaut-/Digraph-Faltung (gründer = gruender = grunder), Mehrwort-UND, Blurbs im Index
- Matching-Fixes: Interessen matchen über `INTEREST_TOKENS` echte fit-Tokens statt nur Kategorie; Ziel/Format werten Breite (0.75·max + 0.25·mean); „Auch international" bestraft deutsche Wettbewerbe nicht mehr; leeres Profil fällt sauber in den Fallback statt fit=1.0 über die Reifegrad-Achse
- Dringlichkeit als Tie-Break: bei quasi-gleichem Fit gewinnt die konkrete, nähere Frist (nie als Fit-Punkte)
- Tier-Schwellen kalibriert (top ≥ 0.90, stark ≥ 0.70, solide ≥ 0.52, moeglich ≥ 0.34); Headline „X starke Treffer" zählt nur noch top+stark
- Regressionstests: `node match_test.js` prüft die 5 Profile aus MATCHING_REDESIGN §8 + Invarianten (22 Checks)
- Tastatur: `/` fokussiert die Suche in Results/Browse, `Esc` verlässt die Detailansicht

## Schnellstart für die nächste Session

Wenn du nahtlos weiterarbeiten willst:

1. UI/UX-Änderungen in `Podium.dc.html` oder `CompetitionCard.dc.html` machen.
2. Daten-, Matching- und Deadline-Änderungen bevorzugt in `research/*.json`, `merge_research.py` oder `mapdata.py` machen.
3. Generierte Dateien nicht direkt bearbeiten: `index.html` und `competitions.js` entstehen über die Pipeline.
4. Nach UI-Änderungen `python3 build.py` ausführen.
5. Nach Datenänderungen `python3 merge_research.py && python3 mapdata.py && python3 build.py` ausführen.
6. Nach Matching-Änderungen zusätzlich `node match_test.js` (muss 22/22 bestehen).
7. Danach mindestens Python-/JS-Parse, Datensatz-Audit und Browser-Sanity prüfen.

Aktuelle lokale URL:

```text
http://127.0.0.1:8000/index.html
```

Aktueller Produktzustand: funktionsfähiger statischer Prototyp mit vollständigem 300er-Datensatz, verbessertem Matching-Wizard, neutralem Browse-Modus und ohne Gradient-/Shader-Layer.

## Produktprinzipien

- Niedrige laufende Kosten: kein LLM, keine Embeddings und keine API pro Matching.
- Hohe UX: kurze, konkrete Entscheidungen statt langer Freitextbox.
- Gute Ergebnisse: Matching über viele kleine, verständliche Signale.
- Keine Vorauswahl im Wizard.
- Stöbern bleibt neutral und zeigt keine persönlichen Scores.
- Results zeigen Scores, Match-Wörter und Gründe nur im personalisierten Kontext.
- Öffentliche Wettbewerb-Tags werden nicht blind vertraut. Die App nutzt eigene `fitTags`, `fitWeights`, `fit_suppress` und `facets`.
- Wenn eine Deadline nicht offiziell bekannt ist, wird keine künstliche Deadline geschätzt.

## Visueller Stand

Die Oberfläche ist warm, klar und bewusst zurückhaltend, mit einem leicht verspielten Schüler:innen-Light-Mode:

- Hintergrund: `#F2EEE4`
- Karten: `#FBF9F2`
- Ink/Border: `#181612`
- Hauptakzent: `#2438D6`
- Zweitakzent: `#E0A52C`
- Kategorieakzente bleiben je Thema eigenständig.

UI-Stil:

- klare schwarze Borders
- kleine harte Schatten
- kompakte Karten
- Wizard nach Typeform-Mechanik: eine Frage im Fokus, große Headline, wenig kognitive Last
- Keyboard-first im Wizard: Pfeile/Enter und Zahlenauswahl funktionieren ohne Maus
- weiche Micro-Animationen, Glass-Sidebar und dezenter Glow für den primären Weiter-Button
- Ergebnis-Karten nutzen Progressive Disclosure: erst drei wichtigste Punkte, dann Bento-Details beim Aufklappen
- Animationen nur als kleine UI-Reaktionen, nicht als ablenkende Vollflächen-Show
- keine ShaderGradient-Komponente
- keine Shader-/Orb-Hintergründe
- keine Themebar oder Theme-Auswahl

## Dateiübersicht

- `Podium.dc.html`
  Haupttemplate und Hauptlogik. Enthält Landing, Wizard, Matching, Results, Detail, Dashboard, Browse und Filter.

- `CompetitionCard.dc.html`
  Wiederverwendbare Wettbewerbskarte. Score-Elemente werden nur gezeigt, wenn `comp.showScore` aktiv ist.

- `MATCHING_REDESIGN.md`
  Zielbild und Migrationsplan für das Matching-System. Stand 2026-07-02 sind die Schritte 1, 3 und 4 umgesetzt (harte Gates, normalisiertes 0..1-Scoring mit absoluten Tiers, score-gekoppelte Gründe) und über `match_test.js` gegen die §8-Profile abgesichert. Offen bleibt Schritt 2 (deklarative `MATCH_CONFIG`-Extraktion gegen Python/JS-Doppelpflege) und Schritt 5 (fit_suppress-Rückbau).

- `match_test.js`
  Regressionstests für das Matching: extrahiert die Component-Klasse aus `Podium.dc.html` (gleicher Mechanismus wie `build.py`), lädt `competitions.js` und prüft die 5 Referenzprofile aus MATCHING_REDESIGN §8 plus Invarianten (Determinismus, Gates, Begründungen, Tier-Kalibrierung). Aufruf: `node match_test.js`.

- `mapdata.py`
  Erzeugt `competitions.js`. Enthält Kategorien, Signalgenerierung, Deadlines, Facetten, Varianten, URLs, Trust-Objekte und Ausgabeformat.

- `merge_research.py`
  Mergt `research/<id>.json` nach `enrichment.json`.

- `research/`
  Eine JSON-Datei pro validiertem Wettbewerb. `_batch_*.json` und `_wave_*.json` sind Arbeitsdateien und werden beim Merge ignoriert.

- `research/SPEC.md`
  Schema und Regeln für neue Research-Dateien.

- `enrichment.json`
  Zusammengeführte Korrektur- und Enrichment-Schicht. Wird durch `merge_research.py` geschrieben.

- `additional_competitions.json`
  Lokaler Additions-Datensatz für Wettbewerbe außerhalb des ursprünglichen Imports.

- `build.py`
  Baut aus den `.dc.html` Templates, `competitions.js` und Runtime-Helfern die finale `index.html`.

- `support.js`
  Runtime-Helfer für das Template-System.

- `competitions.js`
  Generiert. Nicht manuell editieren.

- `index.html`
  Generiert. Nicht manuell editieren.

Wichtiger Hinweis: `mapdata.py` liest aktuell zusätzlich den ursprünglichen Import aus `/Users/mateomamaladze/Downloads/deep-research-report.md`. Für Portabilität sollte dieser Import später in das Repo verschoben oder der Pfad konfigurierbar gemacht werden.

## Build

Daten neu bauen:

```bash
python3 merge_research.py
python3 mapdata.py
python3 build.py
```

Nur Template neu bauen:

```bash
python3 build.py
```

Syntax und Parse prüfen:

```bash
python3 -m py_compile build.py mapdata.py merge_research.py
node -e "new Function(require('fs').readFileSync('competitions.js','utf8')); const html=require('fs').readFileSync('index.html','utf8'); const m=html.match(/<script>([\s\S]*)<\/script>\s*<\/body>/); new Function(m?m[1]:''); console.log('js parse ok')"
```

Lokal öffnen:

```bash
python3 -m http.server 8000
```

Dann:

```text
http://127.0.0.1:8000/index.html
```

## Audit-Befehl

Dieser kompakte Audit prüft den generierten Datensatz gegen den Research-Stand:

```bash
python3 - <<'PY'
import json,re,glob
from pathlib import Path
from collections import Counter
src=Path('competitions.js').read_text(encoding='utf-8')
comps=json.loads(re.search(r'window\.COMPS_DATA\s*=\s*(\[.*?\]);\s*window\.CATS_DATA',src,re.S).group(1))
research={Path(p).stem for p in glob.glob('research/*.json') if not Path(p).name.startswith('_') and Path(p).name!='SPEC.md'}
required=['id','name','cat','kind','modus','effort','region','audience','gradeLabel','deadlineLabel','prize','funnel','blurb','url','facets','nextDeadline','trust']
problems=[]
for c in comps:
    for k in required:
        if c.get(k) in (None,'',[],{}):
            problems.append((c['id'], k))
print('count', len(comps))
print('research', len(research))
print('missing', [c['id'] for c in comps if c['id'] not in research])
print('problems', problems[:20], 'total', len(problems))
print('daysLeft_concrete', sum(1 for c in comps if c.get('daysLeft') is not None))
print('categories', dict(Counter(c.get('cat') for c in comps)))
PY
```

Erwarteter Stand:

- `count`: 300
- `research`: 300
- `missing`: `[]`
- `problems`: 0
- `daysLeft_concrete`: 75

## Datenstand

Aktuelle Kategorieverteilung:

- Technik: 48
- Forschung: 42
- Gesellschaft: 38
- Informatik: 36
- Wirtschaft: 35
- Sprache: 33
- Mathematik: 30
- Kunst: 26
- Umwelt: 12

Aktuelle Regionsverteilung:

- Deutschland: 131
- Europa/EU: 45
- International: 124

Audit-Stand:

- `competitions.js`: 300 Einträge
- `research/`: 300 produktive Research-Dateien
- fehlende Research-Dateien: 0
- Pflichtfeldprobleme: 0
- konkrete zukünftige `daysLeft`: 75

## Datenmodell

Wichtige Felder je Wettbewerb:

- `id`, `name`, `org`
- `cat`, `tags`
- `fitTags`, `fitWeights`
- `kind`, `modus`, `effort`, `region`
- `audience`, `gradeLabel`, `audienceLabel`
- `deadlineLabel`, `daysLeft`, `nextDeadline`
- `prize`
- `format`
- `website`, `url`
- `blurb`
- `funnel`
- `facets`
- `trust`
- `variantOf`, `isVariant`

Die wichtigste Ranking-Wahrheit ist `fitWeights`. Sichtbare `tags` sind nur kurze Chips. `fit_suppress` entfernt falsche Heuristik-Treffer, zum Beispiel wenn ein Finanzquiz nicht als Startup-Wettbewerb erscheinen soll oder ein kreativer Games-Wettbewerb nicht als Hardware-Engineering-Match auftauchen soll.

## Research-Dateien

Jede produktive Research-Datei beschreibt einen Wettbewerb anhand offizieller Quellen:

- offizielle URL
- Kategorie
- Label-Overrides
- Zielgruppe und Klassen-/Alterslabels
- Preisarten und Preisstruktur
- Funnel/Phasen
- Deadline
- Blurb
- Teamgröße
- Facetten
- Suppression falscher Matching-Signale
- Quellen
- Confidence

Deadline-Regel:

- Offizielles konkretes Datum: `deadline.date` als ISO-Datum setzen.
- Kein aktuelles konkretes Datum: `deadline.date: null` setzen.
- Bei `deadline.date: null` darf die Pipeline keine Monatsnamen, alten Termine oder Saisonwörter zu fiktiven zukünftigen Deadlines hochrollen.

## Matching-Wizard

Der Wizard fragt mehr Signale ab als ein klassischer Filter, bleibt aber in kleine Schritte aufgeteilt:

1. Rolle
2. Interessenfelder
3. Projektstand
4. Projektbausteine
5. Ziel
6. Format
7. Rahmenbedingungen

UX-Regeln:

- Start ohne Vorauswahl.
- Rolle wird hart gegatet: Wettbewerbe für andere Zielgruppen landen nicht in der Hauptliste.
- Klasse ist optional, schärft aber das harte Alters-/Klassen-Gate.
- Projektlose Nutzer:innen können Projektbausteine überspringen.
- Bei "Ja, hab ich" wird kein Reifegrad automatisch gewählt.
- Bei "Noch nicht" werden alte Projektbausteine gelöscht.
- Der letzte Schritt verlangt Modus, Aufwand und Reichweite.
- Preispräferenzen bleiben optional.
- Der rechte Profilkasten gibt Orientierung, aber keinen Druck.

## Matching-Logik

Wichtige Stellen in `Podium.dc.html`:

- `PROJECT_TYPES`
  Projektbausteine wie Startup, Hardware, Sensorik, Wearable, App, Forschung, Kreativ.

- `STAGE_OPTIONS`
  Reifegrad-Signale wie Idee, Konzept, Prototyp, Pilot.

- `OUTCOME_OPTIONS`
  Zielsignale wie Markt, Bauen, Forschung, Wirkung, Kreativ, Lernen.

- `FORMAT_OPTIONS`
  Formatpräferenzen wie Projektjury, Pitch, Aufgabenrunde, Olympiade, kurzer Einstieg, Camp.

- `profileTags(a)`
  Kombiniert Nutzersignale zu einem deduplizierten Tagprofil.

- `eligibility(c, a)`
  Harte Eignungsschicht für Rolle und Klasse/Alter. Feuert nur bei positivem Ausschluss-Beleg und verschiebt unpassende Wettbewerbe in den Bereich "andere Stufen/Zielgruppen".

- `axisFit(c, a)`
  Bewertet Thema, Bausteine, Interessen, Format, Ziel, Archetyp, Reifegrad, Rahmen, Preise und Zulassung.

- `scoreMap(a)`
  Normalisiert Rohwerte relativ über alle Wettbewerbe, damit Rankings stärker spreizen.

- `reasons(c, a)` und `topReason(c, a)`
  Erzeugen erklärbare Match-Begründungen.

Beispielziel: Ein modulares Sensor-Wearable-Startup soll gleichzeitig als Startup, Hardware, Sensorik, Wearable und Prototyp erkannt werden. Falsch getaggte Wettbewerbe dürfen dadurch trotzdem nicht gewinnen, weil die kuratierten `fitWeights` und `fit_suppress` stärker zählen als rohe Imports.

## Browse vs Results

Browse/Stöbern:

- neutral
- keine persönlichen Scores
- keine Match-Wörter
- Suche, Kategorien und Filter
- Karten zeigen Metadaten wie Format, Region, Modus, Aufwand und Frist

Results:

- personalisiertes Ranking
- Match-Wort und Balken
- Gründe aus dem Profil
- Detailansicht mit Match-Kontext

## Aktuelle wichtige Korrekturen

- Alle 300 Wettbewerbe haben produktive Research-Dateien.
- Der Datensatz wurde von 200 auf 300 Wettbewerbe erweitert, vor allem mit europaweiten und internationalen Formaten für Robotik, Hardware, Space/Engineering, Cybersecurity, KI, Mathematik-/Science-Olympiaden, Startup/Impact, Essay, Debating, Fotografie und Umwelt.
- Die neuen Einträge liegen im lokalen Additionsdatensatz und je eigener Research-Datei; bei unbekannten aktuellen Fristen bleibt `deadline.date: null`.
- `official_url` aus Research wird für `url`, `website` und `trust.quelle` verwendet.
- Explizites `deadline.date: null` löscht alte Deadline-Daten und verhindert erfundene nächste Termine.
- Rollen- und Klassen-/Alters-Eignung sind harte Gates: unpassende Wettbewerbe werden nicht mehr in der Hauptliste gerankt, sondern separat erklärbar angezeigt.
- `up-and-coming`, `solo-sprachenturnier`, `bundescup-russisch-schulrunde`, `deutscher-jugendfilmpreis`, `deutscher-jugendfotopreis` und `gamestalente` haben keine fiktiven offenen Deadlines mehr.
- `gamestalente` unterdrückt Hardware-/Engineering-/Sensorik-Fehlsignale, bleibt aber als Games/Kreativ/Software-Format auffindbar.
- `solo-sprachenturnier` ist wieder klar Sprache/Text statt Kreativ-/Medienmatch.
- `jugend-creativ` enthält keine Finanz-, Startup- oder Business-Signale.
- `treffen-junge-musikszene` enthält keine Science-/Research-/Experiment-Signale.
- `philosophischer-essay` enthält keine falschen Olympiade- oder Geldpreis-Signale.
- Browse-Karten zeigen keine Scores.
- Der Matching-Wizard startet ohne Vorauswahl.
- Der Shader-/Gradient-Versuch ist entfernt.

## Verifikation

Zuletzt ausgeführte Checks:

```bash
python3 -m py_compile build.py mapdata.py merge_research.py
python3 merge_research.py
python3 mapdata.py
python3 build.py
node -e "new Function(require('fs').readFileSync('competitions.js','utf8')); const html=require('fs').readFileSync('index.html','utf8'); const m=html.match(/<script>([\s\S]*)<\/script>\s*<\/body>/); new Function(m?m[1]:''); console.log('js parse ok')"
rg -n "ShaderGradient|themebar|data-theme|linear-gradient|radial-gradient|gradient|Gradient|ffc48a|dbba95|c3b6e1|envPreset|uAmplitude|uDensity|uFrequency|uSpeed|uStrength|color1|color2|color3" -S Podium.dc.html CompetitionCard.dc.html build.py competitions.js index.html
```

Ergebnis:

- Python-Compile sauber
- JavaScript-Parse sauber
- Headless-Browser-Sanity sauber: Landing lädt, Stöbern zeigt keine `Passung`, Wizard-Draft ist leer, Mobile hat keinen Horizontal-Overflow
- 300 Wettbewerbe
- 300 Research-Dateien
- 0 fehlende Research-Dateien
- 0 Pflichtfeldprobleme
- keine Gradient-/Shader-Spuren in den UI-/Build-Dateien

## Bekannte technische Schulden

- `mapdata.py` liest noch den ursprünglichen Import aus `/Users/mateomamaladze/Downloads/deep-research-report.md`. Für Weitergabe, Deployment oder anderes Gerät sollte dieser Import ins Repo wandern oder als konfigurierbarer Pfad gelöst werden.
- `index.html` ist ein generierter statischer Build. Jede direkte Änderung daran geht beim nächsten `python3 build.py` verloren.
- Das Matching ist bewusst deterministisch. Wenn später KI ergänzt wird, sollte sie nur als optionale Assistenz oder Datenpflege-Hilfe dienen, nicht als Kern-Ranking mit laufenden Kosten.
- `MATCHING_REDESIGN.md` Schritt 2 (deklarative `MATCH_CONFIG`) ist noch offen: Konstanten leben weiterhin in `axisDims()` in `Podium.dc.html`, und `competition_fit()` in `mapdata.py` ist eine getrennte Heuristik. `match_test.js` fängt Drift ab, ersetzt die Config-Extraktion aber nicht.
- Deadlines bleiben ein Wartungsthema. Sobald offizielle neue Ausschreibungen erscheinen, müssen die jeweiligen `research/<id>.json` aktualisiert und neu gemergt werden.
- Einige Wettbewerbe haben bewusst `deadline.date: null`, obwohl ältere oder abgeschlossene Termine im Beschreibungstext vorkommen. Das ist korrekt, solange keine aktuelle offizielle Frist bekannt ist.

## Weiterarbeiten

Neue Wettbewerbe:

1. Rohdatensatz in `additional_competitions.json` ergänzen oder vorhandenen Import ersetzen.
2. `research/<id>.json` nach `research/SPEC.md` erstellen.
3. `python3 merge_research.py`
4. `python3 mapdata.py`
5. `python3 build.py`
6. Audit ausführen.

Matching verbessern:

1. Zuerst prüfen, ob die Korrektur datengetrieben über `fitWeights`, `facets` oder `fit_suppress` möglich ist.
2. Nur bei systematischem Verhalten `competition_fit()` in `mapdata.py` oder `axisFit()` in `Podium.dc.html` ändern.
3. Danach gezielt Beispielprofile testen, besonders Startup, Hardware, Sensorik, Wearable, Forschung, Sprache, Kreativ und reine Aufgabenwettbewerbe.

UI verbessern:

1. Quelle in `Podium.dc.html` oder `CompetitionCard.dc.html` ändern.
2. Keine generierten Dateien direkt editieren.
3. `python3 build.py` ausführen.
4. Desktop und Mobile prüfen.
