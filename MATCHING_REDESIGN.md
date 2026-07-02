# Matching-Redesign — Designdokument (zum Gegenlesen)

Stand: 2026-07-02 · Status: **weitgehend umgesetzt** (Schritte 1, 3, 4 + Tests; Schritt 2 offen)

Ziel dieses Dokuments: das Matching von einem handgetunten Magic-Number-Addierer
zu einem **dreischichtigen, deklarativ konfigurierten, erklärbaren** System umbauen,
das die bereits vorhandene Datenbank (17 Facetten + 51 gewichtete fit-Tokens)
endlich ausnutzt. Determinismus und Null-Laufzeitkosten bleiben erhalten.

Umsetzungsstand (§9-Migrationspfad):

1. **Schicht 1 (Gates)** ✅ — Klasse/Alter/Rolle/Region als hartes Gate mit separatem Bereich.
2. **Config-Extraktion** ⬜ — Konstanten leben weiter in `axisDims()`; Python/JS-Doppelpflege besteht.
3. **Schicht 2 normalisiert** ✅ — `fitScore()` liefert absolutes fit ∈ [0,1], `tierForFit()` mit festen Schwellen (0.90/0.70/0.52/0.34, kalibriert 2026-07-02); Interessen matchen über `INTEREST_TOKENS` echte fit-Tokens, Ziel/Format kombinieren 0.75·max + 0.25·mean, leeres Profil geht in den Fallback (den < 0.35).
4. **Erklärung an Score gekoppelt** ✅ — `reasons()`/`topReason()` lesen aus `axisDims()`.
5. **fit_suppress-Rückbau** ⬜ — laufend.

Schicht 3 (Dringlichkeit) ist als Sortier-Tie-Break umgesetzt: bei quasi-gleichem
Fit (< 0.015) gewinnt die konkrete, nähere Frist — nie als Fit-Punkte.
Die §8-Testprofile sind als `match_test.js` implementiert (22 Checks, `node match_test.js`).

---

## 0. Diagnose in einem Satz

Das heutige Kernscoring `axisFit()` zerquetscht den 7-Schritte-Wizard noch
immer in einen flachen Token-Beutel, entscheidet mit ~40 über den Code
verstreuten Konstanten und normalisiert relativ (`raw/maxRaw`), wodurch Tiers
je nach Profil kippen. Die Datenbank ist großartig; das Gerüst nutzt noch zu
wenig davon. Klasse/Alter/Rolle sind inzwischen als erste harte Gate-Schicht
ergänzt, aber Schicht 2 und 3 stehen noch aus.

Belege im Code: `axisFit` enthält weiterhin die Magic-Number-Addition,
`scoreMap` normalisiert relativ, und `tierFor` koppelt raw- und rel-Schwellen.

---

## 1. Architektur: drei getrennte Schichten

Heute wird **alles in eine Zahl gerührt**: Eignung, Passung, Frist, Strafen.
Das neue System trennt sauber:

```
  Eingabe: user a  +  competition c (mit facets, fitWeights, nextDeadline)
        │
        ▼
  ┌─────────────────────────────────────────────┐
  │ SCHICHT 1 — EIGNUNG (hartes Gate)           │  → eligible: bool + gateReasons[]
  │ Klasse/Alter · Rolle · Region · Kosten*     │     ungeeignet ⇒ eigener Bereich,
  │ Feuert NUR bei positivem Ausschluss-Beleg.  │     nie in die Hauptliste
  └─────────────────────────────────────────────┘
        │ (nur geeignete kommen weiter)
        ▼
  ┌─────────────────────────────────────────────┐
  │ SCHICHT 2 — PASSUNG (0..1 je Dimension)     │  → fit ∈ [0,1] (absolut!)
  │ Thema · Format · Ziel · Reifegrad · Aufwand │     + dimScores für Erklärung
  │ je Dimension normalisiert, nutzergewichtet  │
  └─────────────────────────────────────────────┘
        │
        ▼
  ┌─────────────────────────────────────────────┐
  │ SCHICHT 3 — DRINGLICHKEIT (eigene Achse)    │  → urgency + Badge,
  │ Deadline-Nähe · Confidence                  │     Tie-Break, NIE Fit-Punkte
  └─────────────────────────────────────────────┘
        │
        ▼
  Tier (absolut)  +  Begründung (aus denselben dimScores)  +  Sortierung
```

**Warum drei Schichten?** Weil die drei Fragen logisch verschieden sind:
„Darf ich überhaupt?" (binär), „Wie gut passt es zu mir?" (graduell),
„Wie eilig ist es?" (zeitlich). Sie in einer Zahl zu mischen ist die Wurzel
des heutigen Murks.

---

## 2. SCHICHT 1 — Eignung (hartes Gate)

### Grundprinzip
> Ein Gate feuert **nur bei positivem Beleg der Nicht-Eignung**.
> Fehlt die Nutzerinfo, wird **nicht** gefiltert (wir können „ungeeignet" nicht beweisen).

Das verhindert das Wegfiltern aus Unwissen. Ungeeignete Wettbewerbe werden
**nicht versteckt**, sondern in einen eingeklappten Bereich
„Nicht für deine Stufe/Region" mit Begründung verschoben — transparent statt
stumm, und viel besser als die heutige `-8`-Strafe, die ein starkes Thema
überstimmen kann.

### Gates im Detail

| Gate | Facetten-Quelle | Nutzer-Feld | Regel (Ausschluss wenn …) |
|------|-----------------|-------------|---------------------------|
| **Klasse** | `klasseVon`, `klasseBis` | `a.grade` | `grade < klasseVon` oder `grade > klasseBis` |
| **Alter** | `alterVon`, `alterBis` | `a.age` *(oder grade→age, +6)* | analog außerhalb des Bereichs |
| **Rolle** | `zielgruppe[]` / `audience[]` | `a.role` | `role` ∉ zielgruppe **und** `role ≠ beides` |
| **Region** | `regionScope`, `bundesland` | `a.bundesland` | `regionScope=='regional'` ∧ `bundesland≠a.bundesland` ∧ `a.region!='international'` |
| **Mädchen** | `maedchenOnly` | `a.gender` | `maedchenOnly` ∧ `a.gender` gesetzt ∧ `≠ w` |
| **Kosten\*** | `kosten` | `a.maxKosten` | nur hart wenn `a.maxKosten=='kostenlos'` ∧ `c.kosten=='kostenpflichtig'` |

**Klasse↔Alter-Brücke:** Wenn der Wettbewerb nur Klassen führt, der Nutzer aber
Alter angab (oder umgekehrt), wird mit `Alter ≈ Klasse + 6` und **±1 Toleranz**
umgerechnet, statt das Gate zu überspringen. Wenn weder Wettbewerb noch Nutzer
eine Grenze haben → Gate passiert (kein Ausschluss).

**Fallback über Zielgruppe:** Fehlen `klasseVon/Bis` und `alterVon/Bis`, aber
`zielgruppe[]` existiert, wird über Bänder gegatet:
`grundschule≈1–4, sek1≈5–10, sek2/oberstufe≈10–13, studium≈Studi, azubi≈Azubi`.

### Output Schicht 1
```js
{ eligible: true|false, gateReasons: ['Ab Klasse 10', 'Nur Baden-Württemberg', …] }
```

> **Das ist der größte Korrektheitsgewinn bei kleinstem Aufwand**, weil die
> Daten (`klasseVon/Bis`, `alterVon/Bis` für 200 Wettbewerbe) bereits da sind
> und heute zu 0 % genutzt werden.

---

## 3. SCHICHT 2 — Passung (normalisierter Score)

### Kernformel (ersetzt die Magic Numbers)

Jede Dimension `d` liefert **zwei** Werte:
- `score_d ∈ [0,1]` — wie gut der Wettbewerb auf dieser Achse passt
- `weight_d ∈ [0,1]` — wie sehr der Nutzer diese Achse betont hat
  (abgeleitet aus den Antworten, **nicht** hartkodiert)

```
            Σ_d ( baseWeight_d · weight_d · score_d )
   fit  =  ───────────────────────────────────────────      ∈ [0,1]
                  Σ_d ( baseWeight_d · weight_d )
```

Eigenschaften:
- **Absolut** (kein `maxRaw`): gleiche Antworten ⇒ gleicher fit, immer.
- **Vergleichbar**: jede Dimension lebt in [0,1].
- **Nutzergesteuert**: Wer 3 Interessen wählt und Format überspringt, bei dem
  zählt Thema voll und Format gar nicht — die Optionalität des Wizards wird
  endlich bedeutsam.
- **Wenige Konstanten, an einem Ort**: nur die `baseWeight_d` (relative
  Wichtigkeit einer voll beantworteten Dimension) bleiben als Tuning übrig —
  alle in **einer Config-Tabelle**, alle begründbar.

### Die Dimensionen

Notation: `themeStrength(c,t)` = 1.0 wenn `t ∈ c.facets.themen`,
sonst `c.fitWeights[t]/5` falls vorhanden, sonst 0.

#### D1 — Thema (`baseWeight 1.0`)
- **User-Tokens**: aus `a.interests` (Kategorien) + Theme-Tokens aus `a.projectTypes`.
- **score** = `0.7 · max_t themeStrength(c,t) + 0.3 · mean_t themeStrength(c,t)`
  → belohnt einen starken Treffer, gibt Bonus für Breite.
- **weight** = `min(1, |interests| / 3)` → 0 Interessen ⇒ Dimension aus.

#### D2 — Format (`baseWeight 0.8`)
- **User→Facette** (sauberes 1:1, ersetzt die Token-Max-Suppe):
  `own_project→projekt · pitch→pitch · tasks→aufgaben · olympiad→olympiade ·
   quiz→quiz · camp→camp`
- **score** = `max` über gewählte Format-Tokens von
  `(token ∈ c.facets.formate ? 1 : adjacency[token][…])`
  mit kleiner Nachbarschaftstabelle (z. B. `olympiade↔aufgaben 0.6`,
  `pitch↔planspiel 0.5`).
- **weight** = `min(1, |formatPrefs| / 2)`.

#### D3 — Ziel / Outcome (`baseWeight 0.8`)
- **Mapping** Outcome→fit-Tokens (wie heute, aber normalisiert):
  `market→{startup,business_model,pitch} · build→{prototype,hardware,engineering,robotics} ·
   research→{research,experiment,science,data} · impact→{sustainability,health,society} ·
   creative→{creative,media,art,music} · practice→{task_challenge,quiz,low_barrier,logic}`
- **score** = `max` über gewählte Outcomes von `max(fitWeights der Tokens)/5`.
- **weight** = `min(1, |outcomePrefs| / 2)`.

#### D4 — Reifegrad-Fit (`baseWeight 0.6`)
- **User-Stufe** `a.projectStage` auf der geordneten Skala
  `keine_idee(0) < idee(1) < konzept(2) < prototyp(3) < pilot(4)`.
- **Competition** akzeptiert `c.facets.reifegrad[]` (Teilmenge derselben Skala).
- **score** = `1` wenn `userStufe ∈ reifegrad`, sonst nach Distanz zur nächsten
  akzeptierten Stufe: `{0:1, 1:0.6, 2:0.3, ≥3:0}`.
- **weight** = `a.hasProject && stage gesetzt ? 1 : 0.3`.

#### D5 — Aufwand-Fit (`baseWeight 0.6`)
- **score** = `1` wenn `c.facets.aufwandStufe ≤ a.effort`, sonst
  `max(0, 1 − 0.4·(aufwandStufe − a.effort))` → weiche Rampe, keine Klippe.
- **weight** = `a.effort != null ? 0.6 : 0`.

#### D6 — Modus-Fit (`baseWeight 0.3`, Tie-Breaker)
- **score** = `1` wenn `a.modus ∈ c.modus` oder `a.modus=='egal'`, sonst `0.3`.
- **weight** = `a.modus && a.modus!='egal' ? 1 : 0`.

#### D7 — Kosten-Präferenz (`baseWeight 0.3`, weich)
- Nur aktiv, wenn `a.maxKosten` NICHT „nur kostenlos" ist (sonst ist es ein Gate).
- **score** über Ordnung `kostenlos(1) > gering(0.7) > kostenpflichtig(0.3)`.
- **weight** = `a.maxKosten gesetzt ? 1 : 0`.

> **Archetype-Hack entfällt.** Das heutige Spezialfall-Konstrukt für
> „Startup UND Bauen" ([Podium.dc.html:1041](Podium.dc.html:1041)) wird
> überflüssig: Wer Startup *und* Hardware will, betont über D1/D3 beide
> Achsen; ein Wettbewerb, der beides stark gewichtet, gewinnt automatisch —
> generisch, ohne Einzelfall-Block. Gilt genauso für „Forschung+Wirkung",
> „Kreativ+Tech" usw.

### Fallback bei leeren Gewichten (wichtige Edge-Case)
Wenn `Σ weight_d ≈ 0` (Nutzer hat fast nichts gewählt, „will nur stöbern"):
fit ist nicht definiert → **fallback** auf eine neutrale Breitenwertung
`0.5·(niedriger Aufwand) + 0.5·(offene/baldige Frist)` und Sortierung nach
Dringlichkeit. So bricht die „Keine-Ahnung"-Reise nicht.

---

## 4. SCHICHT 3 — Dringlichkeit (eigene Achse)

- **urgency** aus `c.nextDeadline.daysLeft` + `status`. **Nie** Teil von `fit`.
- Verwendung:
  1. **Tie-Break** in der Sortierung (gleicher Tier → baldigere Frist zuerst).
  2. Eigenes Badge („läuft in 9 Tagen" / „Termin offen").
  3. Im Fallback-Modus (s. o.) als Mit-Sortierkriterium.
- **confidence** aus der Research-Datei: niedrige Confidence ⇒ dezenter
  „Daten unbestätigt"-Hinweis und minimale Abwertung **nur** bei Gleichstand.

---

## 5. Tiers — absolut und stabil

Da `fit ∈ [0,1]` absolut ist, entfällt die relative Kopplung von heute:

| Tier | Bedingung | Wort |
|------|-----------|------|
| `top` | `fit ≥ 0.75` | Top-Treffer |
| `stark` | `0.60 ≤ fit < 0.75` | Starker Match |
| `solide` | `0.45 ≤ fit < 0.60` | Solider Match |
| `moeglich` | `0.30 ≤ fit < 0.45` | Eher Randtreffer |
| `schwach` | `fit < 0.30` | Kaum Passung |

Schwellen sind in der Config; sie werden gegen die Test-Profile (§8) kalibriert,
damit die Buckets sinnvoll gefüllt sind. **Keine `maxRaw`-Abhängigkeit mehr.**

---

## 6. Erklärung aus denselben Zahlen (eine Wahrheit)

Die heutige `reasons()`-Funktion ([Podium.dc.html:1089](Podium.dc.html:1089)) ist
eine **parallele** Heuristik, die vom Score abdriften kann. Neu:

1. Sortiere die Dimensionen nach Beitrag `baseWeight_d · weight_d · score_d`.
2. Nimm die obersten 2–3 mit `score_d ≥ 0.6`.
3. Rendere je Dimension über ein Template:
   - thema → „Trifft dein Feld {beste Interesse-Kategorie}"
   - format → „Format passt: {Format}"
   - ziel → „Zahlt auf dein Ziel {Outcome} ein"
   - reifegrad → „Passt zu deinem Projektstand ({Stufe})"
   - aufwand → „Aufwand passt zu deiner Zeit"

Die Begründung **kann gar nicht** mehr widersprechen, weil sie aus dem Score fällt.
Optional steuerbar: Toggle „mehr Gewicht auf Thema/Format/Aufwand" verändert
`baseWeight_d` live → transparente, lenkbare Blackbox-freie Ergebnisse.

---

## 7. Config-Schema (die *eine* Wahrheit)

Tötet (a) die Magic Numbers und (b) die Python/JS-Doppelpflege
(`competition_fit()` in `mapdata.py` ↔ `axisFit()` in JS). Eine deklarative
Tabelle, die **Build (Validierung)** und **Runtime (Scoring)** teilen.

```js
// match_config.js  — generiert/eingebettet, EINMAL gepflegt
window.MATCH_CONFIG = {
  gates: {
    klasse: { from:'klasseVon', to:'klasseBis', user:'grade' },
    alter:  { from:'alterVon',  to:'alterBis',  user:'age', gradeToAge:6, tol:1 },
    rolle:  { facet:'zielgruppe', user:'role', pass:['beides'] },
    region: { facet:'regionScope', regionalFacet:'bundesland', user:'bundesland',
              skipWhen:{ field:'region', eq:'international' } },
    maedchen:{ facet:'maedchenOnly', user:'gender', blockWhen:true, allow:['w'] },
    kosten: { facet:'kosten', user:'maxKosten', hardWhen:'kostenlos', blockFacet:'kostenpflichtig' }
  },
  dimensions: [
    { key:'thema',     baseWeight:1.0, userWeight:{ field:'interests', per:1/3 },
      signal:{ type:'theme', userFrom:['interests','projectTypes'],
               facet:'themen', weights:'theme', combine:{ max:0.7, mean:0.3 } } },
    { key:'format',    baseWeight:0.8, userWeight:{ field:'formatPrefs', per:1/2 },
      signal:{ type:'facetMatch', map:FORMAT_TO_FACET, facet:'formate', adjacency:FORMAT_ADJ } },
    { key:'ziel',      baseWeight:0.8, userWeight:{ field:'outcomePrefs', per:1/2 },
      signal:{ type:'weightTokens', map:OUTCOME_TO_TOKENS, div:5 } },
    { key:'reifegrad', baseWeight:0.6, userWeight:{ when:'hasProject', yes:1, no:0.3 },
      signal:{ type:'orderedScale', scale:STAGE_SCALE, facet:'reifegrad',
               grade:{ '0':1,'1':0.6,'2':0.3 } } },
    { key:'aufwand',   baseWeight:0.6, userWeight:{ field:'effort', set:0.6, unset:0 },
      signal:{ type:'budget', facet:'aufwandStufe', user:'effort', overPenalty:0.4 } },
    { key:'modus',     baseWeight:0.3, userWeight:{ field:'modus', set:1, unset:0, neutral:'egal' },
      signal:{ type:'setMember', field:'modus', user:'modus', miss:0.3 } },
    { key:'kosten',    baseWeight:0.3, userWeight:{ field:'maxKosten', set:1, unset:0 },
      signal:{ type:'order', facet:'kosten', order:{ kostenlos:1, gering:0.7, kostenpflichtig:0.3 } } }
  ],
  tiers: [ { key:'top', min:0.75 }, { key:'stark', min:0.60 },
           { key:'solide', min:0.45 }, { key:'moeglich', min:0.30 }, { key:'schwach', min:0 } ],
  urgency: { field:'nextDeadline.daysLeft', confidenceField:'trust.confidence' },
  fallback: { weights:{ aufwand:0.5, urgency:0.5 } }
};
```

„Matching verbessern" heißt ab jetzt: **diese Tabelle editieren** —
nicht Konstanten im Code jagen, nicht zwei Sprachen synchron halten.

---

## 8. Test-Profile (Regressionsanker, aus echten Daten)

Vor jeder Änderung müssen diese erwarteten Ergebnisse halten. Wird ein
Node-Skript (`match_test.js`), das Top-N gegen Erwartung prüft.

| # | Profil | MUSS oben | DARF NICHT oben | prüft |
|---|--------|-----------|------------------|-------|
| **P1** | Klasse 5, Mathe, kein Projekt, Format quiz/tasks | Känguru, Informatik-Biber, Diercke WISSEN | **bwm**, bwinf (Oberstufe-Gate) | Eignungs-Gate Klasse |
| **P2** | Klasse 12, Technik+Wirtschaft, Bausteine [Sensorik, Wearable, Startup], Stufe prototyp, Ziel build+market, Format own_project+pitch | jufo, jugend-gründet, STARTUP TEENS, invent-a-chip, cansat | reine Mathe-Olympiaden | Multi-Achsen (Ersatz für Archetype-Hack) |
| **P3** | Studi, Forschung, Aufwand hoch, international | EUCYS, internationale Olympiaden | niedrigschwellige Quizze | Region + Aufwand + Reifegrad |
| **P4** | Sprachen, Team, Aufwand mittel | Bundeswettbewerb Fremdsprachen, Jugend debattiert | MINT-Olympiaden | Thema + Modus |
| **P5** | Keine Interessen, kein Projekt („reinschnuppern") | niedrigschwellige Wettbewerbe nach Frist sortiert | nichts „Top" (alle Gewichte ~0) | Fallback-Pfad |

Zusätzlich invariante Checks:
- Kein Wettbewerb außerhalb der Klassen-/Altersgrenze in der Hauptliste.
- `fit` ist reproduzierbar (gleicher `a` ⇒ gleicher fit, kein `maxRaw`-Effekt).
- Jeder „Top"/„Stark"-Treffer hat ≥1 Begründung mit `score_d ≥ 0.6`.

---

## 9. Migrationspfad (kein Big Bang)

1. **Schicht 1 isoliert** — Wizard um Klasse/Alter (+ optional Bundesland)
   ergänzen; Eignungs-Gate + „Nicht für deine Stufe"-Bereich. Sofort spürbar,
   einzeln testbar, ändert das bestehende Scoring noch nicht.
2. **Config extrahieren** — heutige Achsen 1:1 in `MATCH_CONFIG` ziehen,
   Verhalten unverändert. Reiner Refactor. Danach ist die Python/JS-Drift weg.
3. **Schicht 2 normalisieren** — Achsen auf 0–1 + nutzergewichtete Kombi-Formel;
   `archetype`-Hack und relative `tierFor`-Kopplung entfernen.
4. **Erklärung an den Score koppeln** — `reasons()` aus `dimScores` ableiten.
5. **`fit_suppress`-Patches zurückbauen**, sobald Facetten-Primärsignal greift
   (laufend, wettbewerbsweise, gegen die Test-Profile).
6. **Optional später** — Build-Time-Semantik für D1 (Embeddings der fixen
   Wizard-Optionen einmalig vorberechnen) → „KI-Qualität", null Kosten/Suche.

Jeder Schritt ist für sich lauffähig und gegen §8 testbar.

---

## 10. Was bewusst bleibt

- **Determinismus + null Laufzeitkosten** — Produktprinzip, echte Stärke.
- **Die Research-Datenbank unangetastet** — sie ist der Asset; wir *nutzen* mehr
  davon, statt sie zu ändern.
- **Browse bleibt neutral** (keine Scores), Results bleiben personalisiert.

---

## 11. Offene Produktentscheidungen (vor Umsetzung zu klären)

1. **Klasse vs. Alter im Wizard** — beides abfragen, oder nur eines mit
   Umrechnung? (Empfehlung: *eine* Frage „Klasse oder Alter" mit Umschalter,
   intern beide Felder.)
2. **Bundesland abfragen?** — nötig, um regionale Wettbewerbe sauber zu gaten.
   Optional, sonst werden regionale Wettbewerbe nur leicht abgewertet statt
   ausgeschlossen. (Empfehlung: optionales Feld im Rahmen-Schritt.)
3. **Geschlecht für `maedchenOnly`** — abfragen (für korrektes Gate) oder
   mädchen-exklusive Wettbewerbe nur mit Badge zeigen? (Empfehlung: **nicht**
   abfragen, nur Badge — Datensparsamkeit.)
4. **`baseWeight`-Startwerte** — die Tabelle in §7 ist mein Vorschlag; final
   wird sie gegen die Test-Profile kalibriert.
