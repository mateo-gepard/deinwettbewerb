#!/usr/bin/env python3
"""Merge research/<id>.json (agent web-research output) into enrichment.json.

Defensive: only fields actually present (non-null/non-empty) override existing
enrichment data. Untouched keys (e.g. facets, age_min/age_max) are preserved.
New keys added for the corrected dataset:
  category            -> str (one of the 9 category keys)        [consumed by mapdata.py]
  label_overrides     -> {kind,modus,region,effort,audience}     [consumed by mapdata.py]
  prize_per_round     -> [{round, prize}]                        [consumed by mapdata.py]
  prize_total_eur     -> number
  research_sources    -> [url]
  research_confidence -> "high|medium|low"
Run: python3 merge_research.py   (then: python3 mapdata.py && python3 build.py)
"""
import json, os, glob

HERE = os.path.dirname(os.path.abspath(__file__))
ENR = os.path.join(HERE, 'enrichment.json')
RES = os.path.join(HERE, 'research')

VALID_CAT = {'mathematik','informatik','sprache','forschung','umwelt',
             'technik','wirtschaft','kunst','gesellschaft'}
VALID_KIND = {'aufgabe','projekt','business','hybrid'}
VALID_MODUS = {'einzel','team','beides'}
VALID_REGION = {'de','eu','international'}
VALID_PTYPES = {'geld','sachpreis','stipendium','reise','mentoring','netzwerk'}

def nonempty(v):
    return v is not None and v != '' and v != [] and v != {}

def load_research():
    out = {}
    for path in sorted(glob.glob(os.path.join(RES, '*.json'))):
        base = os.path.basename(path)
        if base.startswith('_') or base in ('SPEC.json',):
            continue  # skip _batch_*.json and helpers
        try:
            d = json.load(open(path, encoding='utf-8'))
        except Exception as ex:
            print('  ! skip (bad JSON):', base, ex); continue
        cid = d.get('id') or base[:-5]
        out[cid] = d
    return out

def apply_one(enr_entry, r, cid):
    e = dict(enr_entry)  # copy, preserve existing keys
    changes = []
    # --- prize ---
    prize = r.get('prize') or {}
    if nonempty(prize.get('label')):
        e['prize_label'] = prize['label']; changes.append('prize_label')
    if nonempty(prize.get('types')):
        types = [t for t in prize['types'] if t in VALID_PTYPES]
        if types: e['prize_types'] = types; changes.append('prize_types')
    if nonempty(prize.get('per_round')):
        pr = [{'round': s.get('round',''), 'prize': s.get('prize','')}
              for s in prize['per_round'] if nonempty(s.get('prize'))]
        if pr: e['prize_per_round'] = pr; changes.append('prize_per_round')
    if prize.get('total_value_eur') not in (None, ''):
        e['prize_total_eur'] = prize['total_value_eur']
    # --- deadline ---
    dl = r.get('deadline') or {}
    if 'date' in dl:
        if nonempty(dl.get('date')):
            e['deadline_date'] = dl['date']; changes.append('deadline_date')
        elif e.get('deadline_date') is not None:
            e['deadline_date'] = None; changes.append('deadline_date')
    if nonempty(dl.get('text')):
        e['deadline_text'] = dl['text']
    # --- funnel (name + count) ---
    if nonempty(r.get('funnel')):
        fn = [{'name': s.get('name',''), 'count': s.get('count')}
              for s in r['funnel'] if nonempty(s.get('name'))]
        if fn: e['funnel'] = fn; changes.append('funnel')
    # --- participants ---
    if r.get('participants_total') not in (None, ''):
        e['participants_total'] = r['participants_total']
    if r.get('participants_final') not in (None, ''):
        e['participants_final'] = r['participants_final']
    # --- blurb ---
    if nonempty(r.get('blurb')):
        e['blurb'] = r['blurb']; changes.append('blurb')
    # --- category override (validated) ---
    cat = r.get('category')
    if cat in VALID_CAT:
        e['category'] = cat
        if r.get('category_changed'): changes.append('category->'+cat)
    # --- label overrides (validated) ---
    lab = r.get('labels') or {}
    lo = {}
    if lab.get('kind') in VALID_KIND: lo['kind'] = lab['kind']
    if lab.get('modus') in VALID_MODUS: lo['modus'] = lab['modus']
    if lab.get('region') in VALID_REGION: lo['region'] = lab['region']
    if lab.get('effort') in (1,2,3,'1','2','3'): lo['effort'] = int(lab['effort'])
    if nonempty(lab.get('audience')): lo['audience'] = lab['audience']
    if nonempty(lab.get('grade_label')):
        e['grade_label'] = lab['grade_label']
    if lo:
        e['label_overrides'] = lo; changes.append('labels:'+','.join(lo))
    # --- structured facets and eligibility details ---
    if nonempty(r.get('facets')):
        base_facets = dict(e.get('facets') or {})
        base_facets.update(r['facets'])
        e['facets'] = base_facets; changes.append('facets')
    if r.get('age_min') not in (None, ''):
        e['age_min'] = r['age_min']; changes.append('age_min')
    if r.get('age_max') not in (None, ''):
        e['age_max'] = r['age_max']; changes.append('age_max')
    if nonempty(r.get('team_size')):
        e['team_size'] = r['team_size']; changes.append('team_size')
    if nonempty(r.get('fit_suppress')):
        e['fit_suppress'] = r['fit_suppress']; changes.append('fit_suppress')
    # --- provenance ---
    if nonempty(r.get('official_url')): e['official_url'] = r['official_url']
    if nonempty(r.get('sources')): e['research_sources'] = r['sources']
    if nonempty(r.get('confidence')): e['research_confidence'] = r['confidence']
    return e, changes

def main():
    enrichment = json.load(open(ENR, encoding='utf-8'))
    research = load_research()
    print('research files:', len(research), '| enrichment entries:', len(enrichment))
    missing = sorted(set(enrichment) - set(research))
    extra = sorted(set(research) - set(enrichment))
    if missing: print('  NOT yet researched (%d):' % len(missing), ', '.join(missing))
    if extra:   print('  research ids not in enrichment (%d):' % len(extra), ', '.join(extra))
    total_changes = 0
    for cid, r in research.items():
        base = enrichment.get(cid, {})
        merged, changes = apply_one(base, r, cid)
        enrichment[cid] = merged
        total_changes += len(changes)
        tag = r.get('confidence','?')
        print('  %-34s [%s] %s' % (cid, tag, ', '.join(changes) or 'no field changes'))
    json.dump(enrichment, open(ENR, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    print('merged %d research entries, %d field changes -> enrichment.json' %
          (len(research), total_changes))

if __name__ == '__main__':
    main()
