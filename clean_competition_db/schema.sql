CREATE INDEX idx_competitions_category ON competitions(category_id);
CREATE INDEX idx_competitions_kind ON competitions(kind);
CREATE INDEX idx_competitions_region ON competitions(region);
CREATE INDEX idx_facets_key_value ON competition_facets(facet_key, facet_value);
CREATE INDEX idx_tags_tag ON competition_tags(tag);
CREATE TABLE additional_competitions (id TEXT PRIMARY KEY, name TEXT, traeger TEXT, typ TEXT, zielgruppe TEXT, teilnahmeform TEXT, wohnsitz TEXT, deadline_einreichung TEXT, rhythmus TEXT, url TEXT, quelle TEXT, verifikation TEXT, zuletzt_geprueft TEXT, acronym TEXT, raw_json TEXT NOT NULL);
CREATE TABLE categories (id TEXT PRIMARY KEY, short TEXT, label TEXT, color TEXT, tint TEXT);
CREATE TABLE competition_audience (competition_id TEXT NOT NULL, audience TEXT NOT NULL, PRIMARY KEY (competition_id, audience), FOREIGN KEY(competition_id) REFERENCES competitions(id) ON DELETE CASCADE);
CREATE TABLE competition_facets (competition_id TEXT NOT NULL, facet_key TEXT NOT NULL, facet_value TEXT NOT NULL, PRIMARY KEY (competition_id, facet_key, facet_value), FOREIGN KEY(competition_id) REFERENCES competitions(id) ON DELETE CASCADE);
CREATE TABLE competition_fit_weights (competition_id TEXT NOT NULL, fit_tag TEXT NOT NULL, weight REAL, PRIMARY KEY (competition_id, fit_tag), FOREIGN KEY(competition_id) REFERENCES competitions(id) ON DELETE CASCADE);
CREATE TABLE competition_funnel (competition_id TEXT NOT NULL, position INTEGER NOT NULL, name TEXT, short_name TEXT, count INTEGER, label TEXT, note TEXT, raw_json TEXT, PRIMARY KEY (competition_id, position), FOREIGN KEY(competition_id) REFERENCES competitions(id) ON DELETE CASCADE);
CREATE TABLE competition_modus (competition_id TEXT NOT NULL, modus TEXT NOT NULL, PRIMARY KEY (competition_id, modus), FOREIGN KEY(competition_id) REFERENCES competitions(id) ON DELETE CASCADE);
CREATE TABLE competition_prize_types (competition_id TEXT NOT NULL, prize_type TEXT NOT NULL, PRIMARY KEY (competition_id, prize_type), FOREIGN KEY(competition_id) REFERENCES competitions(id) ON DELETE CASCADE);
CREATE TABLE competition_tags (competition_id TEXT NOT NULL, tag_type TEXT NOT NULL, tag TEXT NOT NULL, position INTEGER, PRIMARY KEY (competition_id, tag_type, tag), FOREIGN KEY(competition_id) REFERENCES competitions(id) ON DELETE CASCADE);
CREATE TABLE competitions (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, org TEXT, category_id TEXT, category_short TEXT, category_label TEXT,
  kind TEXT, effort INTEGER, effort_label TEXT, region TEXT, region_label TEXT, modus_label TEXT,
  audience_label TEXT, grade_label TEXT, rhythm_label TEXT, deadline_label TEXT, next_deadline TEXT,
  days_left INTEGER, format TEXT, website TEXT, url TEXT, blurb TEXT, prize_label TEXT,
  participants_total INTEGER, participants_final INTEGER, trust TEXT, verified INTEGER, is_variant INTEGER,
  variant_of TEXT, acronym TEXT, raw_json TEXT NOT NULL,
  FOREIGN KEY(category_id) REFERENCES categories(id)
);
CREATE TABLE enrichment (competition_id TEXT PRIMARY KEY, raw_json TEXT NOT NULL);
CREATE TABLE label_vocabularies (vocabulary TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY (vocabulary, value));
CREATE TABLE research_audience (research_id TEXT NOT NULL, audience TEXT NOT NULL, PRIMARY KEY (research_id, audience), FOREIGN KEY(research_id) REFERENCES research_records(id) ON DELETE CASCADE);
CREATE TABLE research_corrections (research_id TEXT NOT NULL, position INTEGER NOT NULL, correction TEXT, PRIMARY KEY (research_id, position), FOREIGN KEY(research_id) REFERENCES research_records(id) ON DELETE CASCADE);
CREATE TABLE research_prize_rounds (research_id TEXT NOT NULL, position INTEGER NOT NULL, round TEXT, prize TEXT, raw_json TEXT, PRIMARY KEY (research_id, position), FOREIGN KEY(research_id) REFERENCES research_records(id) ON DELETE CASCADE);
CREATE TABLE research_prize_types (research_id TEXT NOT NULL, prize_type TEXT NOT NULL, PRIMARY KEY (research_id, prize_type), FOREIGN KEY(research_id) REFERENCES research_records(id) ON DELETE CASCADE);
CREATE TABLE research_records (
  id TEXT PRIMARY KEY, name TEXT, official_url TEXT, category TEXT, category_changed INTEGER, category_note TEXT,
  kind TEXT, modus TEXT, region TEXT, effort INTEGER, grade_label TEXT, notes TEXT,
  deadline_date TEXT, deadline_text TEXT, prize_label TEXT, prize_total_value_eur REAL,
  participants_total INTEGER, participants_final INTEGER, blurb TEXT, confidence TEXT, raw_json TEXT NOT NULL
);
CREATE TABLE research_sources (research_id TEXT NOT NULL, position INTEGER NOT NULL, source_url TEXT, PRIMARY KEY (research_id, position), FOREIGN KEY(research_id) REFERENCES research_records(id) ON DELETE CASCADE);
