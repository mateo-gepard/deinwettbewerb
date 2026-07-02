# Clean Competition Database

Generated from the Wettbewerbsfinder project on 2026-07-02T07:01:33.257688+00:00.

## What is in this folder

- `competitions.sqlite` — normalized SQLite database with competitions, labels, tags, facets, funnels, research sources and enrichment.
- `schema.sql` — SQL schema for the database.
- `exports/` — CSV and JSON exports for spreadsheet/no-code workflows.
- `raw_sources/` — original source files copied for traceability.
- `manifest.json` — generation metadata and table counts.

## Main tables

- `competitions`: one row per app-ready competition (300 rows).
- `categories`: category labels, colors and tints (9 rows).
- `competition_tags`: source tags, fit tags and domains (5239 rows).
- `competition_fit_weights`: weighted matching labels (3610 rows).
- `competition_facets`: normalized filter labels/facets (6202 rows).
- `competition_funnel`: phase/funnel information (956 rows).
- `research_records`: verified research records (300 rows).
- `research_sources`: official/source URLs (531 rows).
- `additional_competitions`: raw additional research list (181 rows).

## Quick usage

```bash
sqlite3 competitions.sqlite
.tables
SELECT id, name, category_label, region_label FROM competitions LIMIT 10;
```

The JSON exports are UTF-8 and keep nested fields intact. The CSV files are flat and easier to inspect in spreadsheet tools.
