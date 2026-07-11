# DeinWettbewerb – Projektkontext

Stand: 11. Juli 2026

## Produktvision und Zielgruppen

DeinWettbewerb führt Schüler:innen, Studierende, Auszubildende und junge Erwachsene zu Wettbewerben, die fachlich und praktisch zu ihnen passen. Im Mittelpunkt steht keine möglichst spektakuläre KI-Oberfläche, sondern eine nachvollziehbare Entscheidung: Kann ich teilnehmen, passt der Wettbewerb zu mir und wann muss ich handeln?

Der Schwerpunkt liegt auf Angeboten aus Deutschland und der EU; der Datensatz enthält zusätzlich internationale Wettbewerbe mit relevanten Zugangswegen. Der aktuelle Website-Datensatz umfasst 300 Einträge in neun Themenkategorien. Davon sind 286 Primärwettbewerbe und 14 Varianten derselben Wettbewerbsfamilien.

## Kernflows

Die Startseite bietet zwei gleichwertige Einstiege:

- **Projekt vorhanden:** Rolle und Stufe, vorhandener Projektstand, Themen, Projektbausteine, Ziele, gewünschte Formate und reale Rahmenbedingungen werden erfasst.
- **Entdecken:** Rolle und Stufe, Interessen, bevorzugte Tätigkeiten, Ziele, Formate und Rahmenbedingungen führen zu passenden neuen Herausforderungen. Die Frage nach einem bestehenden Projektstand entfällt.

Der Wizard zeigt jeweils eine Frage im Fokus. Angaben können über „Frage überspringen“ offengelassen werden; fehlende Information soll den Suchraum erweitern und nicht automatisch ausschließen. Jeder neue Wizard-Aufruf beginnt leer. Erst beim Wechsel zu den Treffern wird das abgeschlossene Profil als letzter Matching-Stand im Browser gespeichert; Zwischenstände werden weder vorausgefüllt noch laufend persistiert. Innerhalb einer laufenden Wizard-Sitzung legt jeder Schritt einen History-Eintrag mit dem In-Memory-Zustand an, sodass Browser-Zurück und -Vorwärts Fragen und Antworten wiederherstellen. Direkte spätere Schritt-URLs und echte Reloads starten defensiv bei der ersten Frage. Die Fragen passen sich an den gewählten Ausgangspunkt an: Wer „Aufgaben & Rätsel“ wählt, überspringt den Projektstand und bekommt keine Pitch- oder Projekteinreichungsformate angeboten.

Nach einem abgeschlossenen Durchlauf erscheint auf der Startseite direkt unter den beiden Einstiegen der Link „Letztes Matching anzeigen“. Er liest ausschließlich den bereits abgeschlossenen Suchpass und führt zurück zur Trefferseite; ohne gespeichertes Profil wird er nicht gerendert.

Die Trefferseite trennt Teilnahmeberechtigung und Passform sichtbar, erläutert die stärksten Match-Dimensionen und hält nachweislich ausgeschlossene Wettbewerbe mit Begründung in einem separaten Bereich zugänglich. Qualifikations-, Nominierungs-, Einladungs- und Nationalteamstufen gelten nicht als direkt erreichbare Treffer. Sie bleiben als Anschlusswege erhalten und verweisen, soweit bekannt, auf den vorausgehenden Einstiegswettbewerb. Unabhängig davon kann das Register durchsucht und gefiltert werden. Auf Desktop bildet es eine geschlossene Viewport-Arbeitsfläche: Filter, Datenkarte, kompakte Liste und Gesamt-Zeitachse nutzen interne Arbeitsbereiche, ohne dass die Seite selbst gescrollt werden muss. Standardmäßig zeigt das Register erreichbare Einstiege; „Alle“ ergänzt die kuratierten Anschlussstufen. Wettbewerbe lassen sich aus Listen und Detailakten lokal ablegen. Die Ablage bündelt die gespeicherten Wettbewerbe in einem kompakten Viewport-Dashboard: gemeinsame Fristachse, intern scrollende Spuren und genau eine fokussierte Akte. Überschneidungen innerhalb derselben Kalenderwoche werden versetzt markiert; undatierte Wettbewerbsphasen bleiben als Reihenfolge sichtbar, ohne Termine zu erfinden.

## Designsprache und UX-Prinzipien

Die visuelle Sprache heißt sinngemäß **„lebendes Register“**: Wegweiser, Suchpass, Akten, Themenpunkte und Ablage ersetzen generische Marketingkarten oder eine Chat-Metapher. Die Startseite nutzt eine eigens generierte, freigestellte Editorial-Collage aus Papier: Eine junge Person führt ein Projektblatt in einen Fächer möglicher Wettbewerbe, aus dem eine Akte als Auswahl hervortritt. Das Motiv erklärt die Produktidee menschlich und skulptural, ohne wie eine zweite Navigation oder Mini-Anwendung zu wirken.

Die Wettbewerbsdetailseite ist als **visueller Atlas** aufgebaut. Auf Desktop bleibt sie in einem Arbeitsraum ohne Dokument-Scroll; drei zugängliche Ansichten wechseln innerhalb derselben Fläche: Ablauf (Etappenstrecke der Runden mit optionalen Teilnehmerzahlen, Auswahlquote und einer Faktenleiste zu Format, Aufwand, Arbeitsweise und Projekteinstieg), Teilnahme (getrennte Klassen-/Altersbänder sowie Modus und Reichweite) und Preis & Termin. Fehlende Teilnehmerzahlen erzeugen keinen Platzhaltertext; die Phase bleibt sichtbar, die unbekannte Zahl entfällt. So sind nie alle Detailinformationen gleichzeitig sichtbar. Mobil werden dieselben Ansichten untereinander innerhalb der gewählten Atlasansicht lesbar; die Etappenstrecke wird dort zur vertikalen Zeitleiste.

- Helle weiße, blau-graue und lila Flächen (`--paper`, `--rail`, `--sheet-blue`, `--sheet-lilac`) bilden die ruhige Basis. Dunkles Navy ist Textfarbe; Cobalt, Koralle, Signalgelb und die neun Kategoriefarben setzen sparsame Akzente.
- **Inter** ist die UI- und Leseschrift; **Bricolage Grotesque** bleibt für prägnante Überschriften und Registermomente reserviert. Die Fallback-Kette enthält Helvetica/Arial.
- Konturen sind überwiegend dünn, Flächen haben klare Radien und Schatten bleiben dezent. Es gibt keine Gradienten, Glows, Shader oder dekorative „AI coding“-Effekte.
- Animationen erklären Zustandswechsel, etwa den Wechsel der Wizardfrage oder ein Hover-Feedback. `prefers-reduced-motion` reduziert Animationen und weiches Scrollen global.

Accessibility ist Teil der Struktur: deutsches Dokument-Lang-Attribut, Skip-Link, sichtbare Fokuszustände, semantische Überschriften und Listen, ARIA-Radio-/Tab-Muster, beschriftete Statusbereiche und Fokusführung beim Wizardwechsel. Die Hero-Illustration besitzt eine konkrete Textalternative; der Wettbewerbsatlas ist per Tastatur steuerbar. Die Datenkarte bietet fokussierbare Tooltips, unterschiedliche Formen für Solo, Team und beide Modi sowie eine vollständige Listenalternative. Farbcodierung ist dort nicht die einzige Erklärung.

Desktop nutzt eine feste seitliche Navigation; auf kleinen Bildschirmen wechseln Navigation und Inhalte zu Kopfzeile und unterer Navigationsleiste. Der Wizard füllt die verfügbare Viewporthöhe und scrollt bei Bedarf nur seine Fragenfläche, sodass Navigation und Weitersteuerung sichtbar bleiben. Im Atlas ist immer nur eine Ansicht aktiv; breite Phasenbänder und Klassenreihen lassen sich auf schmalen Ansichten horizontal bedienen.

## Datenmodell, Herkunft und Generierung

Die Website fragt zur Laufzeit keine Datenbank und keine externe API ab. Ihr Build liest `src/data/competitions.generated.json` als statischen, typisierten Datenbestand.

Die Herkunft liegt im Datenbereich dieses Repositorys:

1. Einzelrecherchen und offizielle Quellen wurden im früheren Wettbewerbsfinder-Projekt zusammengeführt.
2. `clean_competition_db/` stellt daraus `competitions.sqlite` sowie normalisierte JSON-/CSV-Exporte in `clean_competition_db/exports/` bereit. `clean_competition_db/manifest.json` hält Herkunft und Tabellenstände fest.
3. `scripts/generate-data.mjs` projiziert `clean_competition_db/exports/competitions.clean.json` auf genau die Felder, die die Website benötigt, und schreibt `src/data/competitions.generated.json`.
4. `predev` und `prebuild` führen diese Projektion automatisch aus. Sie aktualisieren jedoch keine Quellen im Internet und bauen auch die übergeordnete Research-Pipeline nicht neu.

Ein `Competition` enthält Identität, Veranstalter, Hauptkategorie, Kurzbeschreibung, sichtbare Tags und gewichtete Fit-Signale. Hinzu kommen Art und Aufwand, Region, Zielgruppen und Teilnahmeart, Frist, Preise, Format, Quelle und Trust-Status. `facets` trägt strukturierte Kriterien wie Alter/Klasse, Bundesland, Kosten, Formate, Präsenz, Reichweite, Projektstände, Teamgröße und Themen. `funnel` beschreibt Wettbewerbsphasen und – soweit bekannt – Teilnehmendenzahlen. `isVariant` und `variantOf` gruppieren alternative Formate einer Wettbewerbsfamilie.

Das `MatchProfile` enthält den gewählten Pfad, Rolle, Klasse oder Alter, Interessen, Projektbausteine, Projektstand, Ziele, Formate sowie Aufwand, Solo/Team, maximale Reichweite und Kostenwunsch. Nur der zuletzt abgeschlossene Matching-Stand und die Ablage werden versioniert in `localStorage` gespeichert; der Wizard selbst startet ohne gespeicherten Zwischenstand. Es gibt derzeit weder Benutzerkonten noch geräteübergreifende Synchronisierung.

## Matching: harte und weiche Kriterien

Das Matching ist deterministisch und läuft vollständig lokal. Es verwendet weder LLM-Aufrufe noch Embeddings.

**Harte Kriterien** erzeugen nur dann einen Ausschluss, wenn der Datensatz einen Widerspruch belegt:

- Rolle beziehungsweise bestätigte Zielgruppe
- gültige Klassen- oder Altersgrenzen; Klasse und Alter können mit definierter Toleranz ineinander übersetzt werden
- Bundesland, wenn sowohl Profil als auch Wettbewerb ein konkretes Bundesland nennen
- gewählte maximale Reichweite Deutschland, EU oder international
- „nur kostenlos“, wenn geringe oder kostenpflichtige Teilnahme bestätigt ist
- ein nicht direkter Zugangsweg wie Qualifikation, Nationalteam, Nominierung, Einladung oder institutionelle Vorauswahl

Die Zugangswege liegen als kuratierte Produktschicht in `src/lib/access.ts`; der generierte Quelldatensatz bleibt unverändert. Offene nationale Erstrunden werden ausdrücklich nicht wegen ihrer späteren Final- oder Nationalteamstufen ausgeschlossen. Schulvermittelte Einstiege bleiben im Standardregister sichtbar, werden aber als Anmeldung über Schule beziehungsweise Schulrunde gekennzeichnet. Unbekannte Kosten, fehlende Zielgruppenfelder oder ungültige beziehungsweise widersprüchliche Bereiche gelten nicht als negatives Gate. Das Engine-Feld `bundesland` ist vorhanden, wird im aktuellen Wizard aber noch nicht abgefragt.

**Weiche Kriterien** bewerten Thema, Format, Projekt/Ziel, Projektstand, Aufwand, Arbeitsmodus und Kosten getrennt. Thema hat das höchste Basisgewicht. Beim Projektpfad werden Ziel und Projektstand leicht stärker gewichtet, beim Entdeckpfad das Format. Token werden normalisiert und über Kategorien, Themen, sichtbare Tags, kuratierte Fit-Gewichte, Wettbewerbsart und Formatgruppen abgeglichen. Unbekannte weiche Felder erhalten einen neutralen Wert; eine separat berechnete Evidenzabdeckung verhindert, dass lückenhafte Daten wie volle Gewissheit behandelt werden.

Die normalisierte Passform führt zu Wortstufen wie „Sehr starke Passform“ oder „Gute Grundlage“. Gründe werden ausschließlich aus tatsächlich positiv beitragenden Dimensionen erzeugt. Die Frist ist kein Bestandteil des Fit-Werts: Sie ordnet geschlossene Einträge innerhalb derselben Stufe nach hinten und dient ansonsten höchstens als Tie-Breaker. Varianten werden erst bewertet und danach auf den jeweils stärksten Eintrag ihrer Familie reduziert.

Bekannte Fehler der Quelldaten werden defensiv behandelt: Die invertierten synthetischen Fit-Tags `project`/`task_challenge` fließen nicht in die Formaterkennung ein, ein verbreiteter schwacher `logic=2`-Fallback wird ignoriert, und ein konkretes Bundesland hat Vorrang vor fehlerhaft abgeleiteter bundesweiter Reichweite.

## Registerkarte und Entzerrung

Das Register filtert Primärwettbewerbe nach Freitext, Themenkategorie, Aufwand und Zugangsweg. Es wechselt zugänglich per Tabs zwischen Datenkarte, kompakter Aktenliste und einer Gesamt-Zeitachse. Die Zeitachse gruppiert alle aktuell gefilterten Wettbewerbe mit echtem ISO-Termin nach Monat und Kalenderwoche; Einträge ohne belastbares Datum bleiben in einem separaten aufklappbaren Register. Die Karte zeigt aus Performance- und Lesbarkeitsgründen eine stabile, ID-basiert ausgewählte Teilmenge: bis zu 120 Punkte auf breiteren und 54 auf schmaleren Karten. Die Anzahl der sichtbaren und insgesamt gefilterten Einträge wird ausgewiesen.

Die X-Zielposition wird vor allem aus der dreistufigen Aufwandsklasse abgeleitet und innerhalb des Bandes durch Phasenanzahl und arbeitsintensive Formate verfeinert. Die Y-Zielposition beschreibt den Grad zwischen vorgegebener Aufgabe und eigenständigem Projekt anhand von `kind`, Formaten und akzeptierten Projektständen. Diese Werte sind Orientierungssignale, keine persönlichen Scores und keine gemessenen Stundenwerte.

`lib/map-layout.ts` misst den verfügbaren Plot und weist jedem Ziel deterministisch eine freie Zelle eines adaptiven Hex-Rasters zu. Ein stabiles ID-Hashing, dichtebasierte Reihenfolge, Aufwandband-Strafe und deterministische Tauschpässe minimieren die Abweichung vom semantischen Ziel. Das Raster bevorzugt 32 Pixel Abstand, reduziert bei Platzmangel zunächst bis 24 Pixel und bleibt durch eindeutige Zellen kollisionsfrei. Ein ResizeObserver berechnet die Positionen bei Größenänderungen neu.

## Technik und Projektstruktur

- **Stack:** Next.js 16 App Router, React 19, TypeScript im Strict-Modus, React Compiler, Tailwind CSS 4, globale CSS-Regeln und CSS Modules.
- `src/app/`: Routen, Metadaten und Seitenspezifisches Styling.
- `src/components/`: Navigation, Wizard, Ergebnisse, Aktenzeilen und Ablage-Steuerung.
- `public/images/hero-match-v3.png`: freigestellte, KI-generierte Editorial-Illustration für den Startseiten-Hero.
- `public/images/archive-empty-v2-clean.png`: freigestellte, KI-generierte Papiercollage einer Aktenbox für die leere Ablage.
- `src/app/icon.svg` und `src/app/favicon.ico`: Browser- und App-Icon aus der D-Aktenmarke.
- `src/lib/`: Typen, Matching und Konfiguration, kuratierte Zugangswege, Datenzugriff, Fristformatierung, lokaler Profil-/Ablagestatus und Kartenlayout.
- `src/data/`: generierter Website-Datensatz; nicht als primäre Quelle manuell pflegen.
- `scripts/generate-data.mjs`: schlanke Projektion aus dem normalisierten Export.

Wichtige Routen sind `/`, `/finden`, `/treffer`, `/register`, `/wettbewerb/[id]` und `/ablage`. `generateStaticParams()` erzeugt Detailpfade für alle 300 Datensätze. Client Components übernehmen interaktive Filter, Wizard, Ergebnisse und lokale Speicherung; Inhalts- und Detailseiten können serverseitig beziehungsweise statisch gerendert werden.

## Lokale Befehle

```bash
npm install
npm run dev          # Datenprojektion, dann Dev-Server auf Port 5173
npm run data         # Website-JSON aus clean_competition_db/exports/competitions.clean.json erzeugen
npm test             # alle Vitest-Regressionstests
npm run lint         # ESLint
npx tsc --noEmit     # TypeScript-Prüfung
npm run build        # Datenprojektion und Produktions-Build
npm start            # gebauten Produktionsserver starten
```

## Tests und Qualität

`lib/matching.test.ts` enthält derzeit 27 Tests für Zugangs- und Teilnahme-Gates, Formatkorrekturen, absolute und erklärbare Scores, Evidenzabdeckung, Fristen, Familienkollaps und fünf reale Golden Profiles. `lib/map-layout.test.ts` ergänzt vier Tests für Determinismus, Grenzen, Mindestabstand und die semantische Reihenfolge von Aufgaben-, Projekt- und Businessformaten.

ESLint und die strikte TypeScript-Prüfung sind Teil der lokalen Qualitätskontrolle. Der Produktions-Build prüft zusätzlich Datenprojektion und statische Detailseiten. Semantisches Markup, Responsive Breakpoints und Reduced Motion sind implementiert; eine automatisierte End-to-End-, Browser-, Accessibility- oder visuelle Regressionstest-Suite existiert noch nicht.

## Bekannte Grenzen und nächste Schritte

- **Datenaktualität:** Der Website-Build ist nur so aktuell wie `clean_competition_db/exports/competitions.clean.json`. Viele Wettbewerbe haben keinen belastbaren ISO-Termin; Quellenprüfung und Zykluswechsel sollten automatisiert als redaktionelle Wiedervorlage sichtbar werden.
- **Datenpräzision:** Aufwand und Projektfreiheit sind grobe beziehungsweise abgeleitete Signale. Sinnvolle neue Quellfelder wären Zeitspanne, geschätzte Stunden sowie „eigenes Projekt erforderlich/optional/nicht nötig“.
- **Zugangswege:** Die kuratierte Produktschicht verhindert die bekannten falschen Direkteinstiege, ist aber noch keine vollständige relationale Wettbewerbsgraph-Datenquelle. Langfristig sollten Einstieg, Qualifikation, Nominierung und Nachfolgestufe mit Quelle und Prüfdatum upstream modelliert werden.
- **Upstream-Korrekturen:** Exportanomalien werden im Matching abgefedert, sollten aber in der Research-/Generierungspipeline behoben und anschließend neu exportiert werden.
- **Produktmessung:** Die Gewichtung ist regelbasiert und durch Regressionen abgesichert, aber noch nicht mit ausreichend realem Nutzerfeedback kalibriert. Qualitative Tests und anonymisierte Erfolgsmetriken sollten die Golden Profiles ergänzen.
- **Profilumfang:** Eine kontextuelle Bundeslandfrage fehlt im Wizard. Auch spezielle Zielgruppenmerkmale wie `maedchenOnly` liegen in den Facetten, werden aber derzeit nicht als Profilfrage oder Gate ausgewertet. Weitere harte Kriterien dürfen nur ergänzt werden, wenn sie zuverlässig belegt und für Nutzer:innen verständlich sind.
- **Persistenz:** Suchpass und Ablage leben nur im aktuellen Browser. Optionaler Export/Import oder datensparsame Kontosynchronisierung wären spätere Ausbaustufen.
- **Klarheit der Zählung:** Die Kommunikation sollte konsequent zwischen 300 Datensätzen und 286 Primärwettbewerben plus 14 Varianten unterscheiden.
- **Qualitätssicherung:** Als Nächstes bieten sich Playwright-Flows für beide Suchpfade, Register/Ablage und Detailseiten, automatisierte Axe-Prüfungen sowie visuelle Regressionen für zentrale Breakpoints an.
