# Research-Auftrag: deutsche Schüler-/Studierenden-Wettbewerbe verifizieren

Du recherchierst eine Liste von Wettbewerben (deine Batch-Datei) und korrigierst/verifizierst
die Daten anhand **offizieller Quellen**. Heutiges Datum: **2026-06-29**. Sprache: Deutsch.

## Vorgehen pro Wettbewerb
1. Finde die **offizielle Veranstalterseite** (WebSearch → WebFetch). Bevorzuge die Trägerseite,
   nicht Aggregatoren. Querchecke knapp mit 1 Sekundärquelle, wenn nötig.
2. Beziehe dich auf die **aktuelle/kommende Ausgabe** (Zyklus 2025/26 bzw. 2026).
3. Ändere Kategorie/Labels **nur, wenn du dir sicher bist**. Sonst behalte den Ist-Wert und
   notiere die Unsicherheit. Erfinde **nichts** — unbekannt = `null` + Hinweis.
4. **Preise pro Runde**: viele Wettbewerbe sind mehrstufig (z. B. Schul-→Landes-→Bundesrunde).
   Trage je Stufe den konkreten Preis/die Auszeichnung ein, mit **€-Beträgen** wo es sie gibt
   (z. B. „Bundessieger: 2.500 €"). Kein Geldpreis → beschreibe (Urkunde, Medaille,
   Qualifikation für nächste Runde, Akademie-Einladung, Sachpreis …).

## Kontrollierte Vokabulare (NUR diese Werte verwenden)
- **category** (genau eine): `mathematik`, `informatik`, `sprache`, `forschung`, `umwelt`,
  `technik`, `wirtschaft`, `kunst`, `gesellschaft`
  - mathematik: Mathe/Logik/Rechnen
  - informatik: Programmieren/Informatik/KI/Cybersecurity
  - sprache: Sprachen/Literatur/Schreiben/Debattieren/Lesen/Fremdsprachen
  - forschung: Wissenschaft/Forschung allg., Naturwissenschaften (Physik/Chemie/Bio) forschungsorientiert
  - umwelt: Umwelt/Klima/Nachhaltigkeit/Natur
  - technik: Technik/Ingenieurwesen/Robotik/Making/Bau
  - wirtschaft: Wirtschaft/Gründung/Startup/Finanzen/Entrepreneurship
  - kunst: Kunst/Musik/Film/Foto/Design/Theater/Kreatives
  - gesellschaft: Politik/Geschichte/Soziales/Ethik/Engagement
  - Bei Überschneidung: dominantes Thema wählen, Alternativen in `category_note`.
- **kind**: `aufgabe`, `projekt`, `business`, `hybrid`
- **modus**: `einzel`, `team`, `beides`
- **region**: `de`, `eu`, `international`
- **effort**: `1` (niedrig), `2` (mittel), `3` (hoch)
- **audience** (Liste): `schueler`, `azubi`, `studierende`, `junge_erwachsene`
- **prize.types** (Liste): `geld`, `sachpreis`, `stipendium`, `reise`, `mentoring`, `netzwerk`

## Output: GENAU EINE Datei pro Wettbewerb
Schreibe `research/<id>.json` (id aus der Batch-Datei). **Keine** andere Datei bearbeiten.
Schema (Felder weglassen ist OK, wenn unbekannt → null):

```json
{
  "id": "<id>",
  "name": "<offizieller Name>",
  "official_url": "https://...",
  "category": "<key>",
  "category_changed": false,
  "category_note": "",
  "labels": {
    "kind": "aufgabe|projekt|business|hybrid",
    "modus": "einzel|team|beides",
    "region": "de|eu|international",
    "effort": 1,
    "audience": ["schueler"],
    "grade_label": "Klasse 5–13",
    "notes": ""
  },
  "prize": {
    "label": "<kurze Gesamt-Zusammenfassung>",
    "types": ["geld","sachpreis"],
    "total_value_eur": 5000,
    "per_round": [
      {"round": "Bundesrunde", "prize": "Bundessieger: 2.500 € + Akademie-Einladung"}
    ]
  },
  "funnel": [ {"name": "Schulrunde", "count": 200000} ],
  "deadline": {"date": "2026-11-11", "text": "Regionalrunde 11. Nov. 2026"},
  "participants_total": 200000,
  "participants_final": 200,
  "blurb": "<faktische 1–3 Sätze, kein Marketing>",
  "sources": ["https://..."],
  "corrections": ["was ggü. den Ist-Daten geändert wurde"],
  "confidence": "high|medium|low"
}
```

## Regeln
- Sei sparsam mit Overrides, präzise mit €-Beträgen und Jahr.
- `corrections` listet knapp, was du ggü. den mitgelieferten Ist-Daten geändert hast (oder „keine").
- `confidence`: high nur bei offizieller Quelle mit klaren Angaben.
- Wenn die offizielle Seite tot/umgezogen ist: neue URL eintragen + in corrections vermerken.
- Schreibe valides JSON (UTF-8, doppelte Anführungszeichen).
