#!/usr/bin/env python3
"""Map the verified research dataset (deep-research-report.md) into the PODIUM
app's competition schema and emit competitions.js (window.COMPS_DATA).

Verified fields (name, org/traeger, official url, domains, audience, modus,
region, deadline text, rhythm) come straight from the research. Presentation
fields the research did not carry (effort, prize, multi-stage funnel, blurb,
concrete days-left) are DERIVED with conservative heuristics. The app footer
flags prizes/phases/figures as illustrative and links every entry to its
official source, so users always land on authoritative info.
"""
import re, json, datetime, os

REF = datetime.date(2026, 6, 29)  # today

# Load enrichment data (real prize, deadline, participant, funnel data from web research)
_enrich_path = os.path.join(os.path.dirname(__file__), 'enrichment.json')
ENRICHMENT = json.load(open(_enrich_path)) if os.path.exists(_enrich_path) else {}

md = open("/Users/mateomamaladze/Downloads/deep-research-report.md").read()
entries = []
for b in re.findall(r'```json\s*(\[.*?\])\s*```', md, re.S):
    entries.extend(json.loads(b))

# Local, versioned additions. The original deep-research report lives outside
# the repo and currently contains 119 entries; this file is the durable path
# for growing the app toward the 200-competition goal without editing generated
# output or the external report by hand.
additions_path = os.path.join(os.path.dirname(__file__), 'additional_competitions.json')
if os.path.exists(additions_path):
    additions = json.load(open(additions_path, encoding='utf-8'))
    if not isinstance(additions, list):
        raise TypeError('additional_competitions.json must contain a JSON list')
    entries.extend(additions)

# dedupe by id, keep last so local additions can intentionally replace stale
# report records with the same id if we ever need a targeted correction.
seen = {}
for e in entries:
    seen[e['id']] = e
entries = list(seen.values())

# ---- category system (extends the original 8 with Technik & Robotik) ----
CATS = {
    'forschung':   {'short': 'Forschung',   'label': 'Forschung & Natur',     'color': '#2438D6', 'tint': '#E3E6FB'},
    'mathematik':  {'short': 'Mathematik',  'label': 'Mathematik',            'color': '#D8431F', 'tint': '#FBE3DC'},
    'informatik':  {'short': 'Informatik',  'label': 'Informatik & KI',       'color': '#0F8A5F', 'tint': '#DBF0E7'},
    'technik':     {'short': 'Technik',     'label': 'Technik & Robotik',     'color': '#3A6EA5', 'tint': '#DCE8F4'},
    'wirtschaft':  {'short': 'Wirtschaft',  'label': 'Wirtschaft & Startup',  'color': '#B8801A', 'tint': '#F6EACB'},
    'sprache':     {'short': 'Sprache',     'label': 'Sprache & Literatur',   'color': '#7A3CC9', 'tint': '#ECE0FA'},
    'gesellschaft':{'short': 'Gesellschaft','label': 'Gesellschaft & Politik','color': '#C24E7A', 'tint': '#FADFE9'},
    'umwelt':      {'short': 'Umwelt',      'label': 'Umwelt & Nachhaltigkeit','color': '#5E8C1E', 'tint': '#E8F2D6'},
    'kunst':       {'short': 'Kunst & Musik','label': 'Kunst, Musik & Medien','color': '#1D9AA8', 'tint': '#D6F0F2'},
}

# domain -> category, scanned in this priority order. Business formats get a
# special case in cat_for so a startup challenge with an AI theme still lives
# under Wirtschaft instead of being swallowed by Informatik.
DOMAIN_PRIORITY = [
    ('robotik', 'technik'),
    ('wirtschaft', 'wirtschaft'),
    ('ki', 'informatik'),
    ('sprachen', 'sprache'),
    ('kunst_musik', 'kunst'),
    ('geschichte', 'gesellschaft'), ('geistes_sozialwiss', 'gesellschaft'),
    ('umwelt', 'umwelt'),
    ('ingenieurwesen', 'technik'),
    ('mathematik', 'mathematik'),
    ('informatik', 'informatik'),
    ('physik', 'forschung'), ('chemie', 'forschung'), ('biologie', 'forschung'),
    ('geowissenschaften', 'forschung'),
    ('interdisziplinaer', 'forschung'),
]
SCIENCE = {'physik', 'chemie', 'biologie', 'geowissenschaften'}
DOMAIN_LABEL = {
    'mathematik': 'Mathematik', 'informatik': 'Informatik', 'ki': 'KI',
    'physik': 'Physik', 'chemie': 'Chemie', 'biologie': 'Biologie',
    'geowissenschaften': 'Geowissenschaften', 'ingenieurwesen': 'Technik',
    'robotik': 'Robotik', 'wirtschaft': 'Wirtschaft', 'sprachen': 'Sprachen',
    'geistes_sozialwiss': 'Gesellschaft', 'geschichte': 'Geschichte',
    'umwelt': 'Umwelt', 'kunst_musik': 'Kunst & Musik', 'interdisziplinaer': 'Interdisziplinär',
}

def cat_for(e):
    domains = set(e['domaenen'])
    if e['typ'] == 'business':
        return 'wirtschaft'
    # multi-science entries (e.g. Jugend forscht, Science-Olympiaden) -> Forschung
    if len(SCIENCE.intersection(domains)) >= 2:
        return 'forschung'
    for d, c in DOMAIN_PRIORITY:
        if d in domains:
            return c
    return 'forschung'

MONTHS = {'januar':1,'februar':2,'märz':3,'maerz':3,'april':4,'mai':5,'juni':6,
          'juli':7,'august':8,'september':9,'oktober':10,'november':11,'dezember':12}
APPROX = {'anfang':4, 'mitte':15, 'ende':26}

def parse_days(text):
    """Best-effort concrete days-left from a German deadline phrase, else None."""
    t = text.lower()
    m = re.search(r'(\d{1,2})\.\s*(' + '|'.join(MONTHS) + r')(?:\s*(\d{4}))?', t)
    day = None; month = None; year = None
    if m:
        day = int(m.group(1)); month = MONTHS[m.group(2)]; year = m.group(3) and int(m.group(3))
    else:
        m2 = re.search(r'(anfang|mitte|ende)\s+(' + '|'.join(MONTHS) + r')', t)
        if m2:
            day = APPROX[m2.group(1)]; month = MONTHS[m2.group(2)]
        else:
            m3 = re.search(r'\b(' + '|'.join(MONTHS) + r')\b', t)
            if m3:
                day = 15; month = MONTHS[m3.group(1)]
    if not month:
        return None
    y = year or REF.year
    try:
        d = datetime.date(y, month, day)
    except ValueError:
        return None
    if not year and d < REF:
        try:
            d = datetime.date(y + 1, month, day)
        except ValueError:
            return None
    delta = (d - REF).days
    if delta < 0 or delta > 800:
        return None
    return delta

def effort_for(e, kind=None):
    base = {'aufgabe': 1, 'hybrid': 2, 'business': 2, 'projekt': 3}[kind or e['typ']]
    blob = (e['name'] + e['akronym']).lower()
    if 'olympiad' in blob and base < 2:
        base = 2
    return base

EFFORT_LABEL = {1: 'Niedrig', 2: 'Mittel', 3: 'Hoch'}

def modus_for(tf):
    return {'einzel': ['solo'], 'team': ['team'], 'beides': ['solo', 'team']}[tf]
MODUS_LABEL = {'einzel': 'Solo', 'team': 'Team', 'beides': 'Solo / Team'}

def region_for(w):
    if w in ('de', 'de_plus_auslandsschulen'):
        return 'de'
    return w  # 'eu' or 'international'
REGION_LABEL = {'de': 'Bundesweit', 'eu': 'EU-weit', 'international': 'International'}

AUD_MAP = {'schueler': 'schueler', 'studierende': 'studis',
           'junge_erwachsene': 'studis', 'azubi': 'studis'}
AUD_HUMAN = {'schueler': 'Schüler:innen', 'studierende': 'Studierende',
             'junge_erwachsene': 'junge Erwachsene', 'azubi': 'Azubis'}
AUD_OVERRIDE = {
    'schueler': ('schueler', 'Schüler:innen'),
    'studis': ('studis', 'Studierende'),
    'studierende': ('studis', 'Studierende'),
    'student': ('studis', 'Studierende'),
    'studenten': ('studis', 'Studierende'),
    'junge_erwachsene': ('studis', 'junge Erwachsene'),
    'azubi': ('studis', 'Azubis'),
    'azubis': ('studis', 'Azubis'),
}

def audience_values(raw_values):
    app, human = [], []
    for raw in raw_values or []:
        norm = AUD_OVERRIDE.get(raw)
        if not norm:
            continue
        app_val, human_val = norm
        if app_val not in app:
            app.append(app_val)
        if human_val not in human:
            human.append(human_val)
    return app or ['schueler'], ', '.join(human or ['Schüler:innen'])

TYP_DESC = {'aufgabe': 'Aufgaben- & Klausurwettbewerb', 'projekt': 'Projektwettbewerb',
            'business': 'Gründungs- & Wirtschaftswettbewerb', 'hybrid': 'mehrstufiger Wettbewerb'}
RHYTH = {'jaehrlich': 'jährlich', 'zweijaehrlich': 'alle zwei Jahre'}

def prize_for(e, cat, kind=None, region=None):
    typ = kind or e['typ']
    region = region or region_for(e['wohnsitz'])
    if typ == 'business':
        types = ['geld', 'mentoring', 'netzwerk']
        label = 'Preisgelder, Mentoring & Netzwerk'
    elif cat in ('kunst',):
        types = ['sachpreis', 'geld', 'netzwerk']
        label = 'Preise, Auszeichnungen & Bühne'
    elif 'olympiad' in (e['name'] + e['akronym']).lower():
        types = ['stipendium', 'reise', 'sachpreis']
        label = 'Urkunden, Förderung & Auswahlchance'
    else:
        types = ['sachpreis', 'geld']
        label = 'Urkunden, Sach- & Geldpreise'
    if region in ('eu', 'international') and 'reise' not in types:
        types = types + ['reise']
    return {'label': label, 'types': types}

DISPLAY_WORD = {
    'startup': 'startup',
    'business_model': 'businessplan',
    'business_general': 'wirtschaft',
    'pitch': 'pitch',
    'entrepreneurship': 'gründen',
    'finance': 'finanzen',
    'simulation': 'planspiel',
    'hardware': 'hardware',
    'sensor': 'sensorik',
    'wearable': 'wearable',
    'prototype': 'prototyp',
    'engineering': 'technik',
    'robotics': 'robotik',
    'automation': 'automation',
    'software': 'software',
    'app': 'app',
    'coding': 'coding',
    'ai': 'ki',
    'data': 'daten',
    'research': 'forschung',
    'experiment': 'experiment',
    'science': 'natur',
    'health': 'gesundheit',
    'sustainability': 'umwelt',
    'language': 'sprache',
    'writing': 'text',
    'debate': 'debatte',
    'society': 'gesellschaft',
    'politics': 'politik',
    'history': 'geschichte',
    'creative': 'kreativ',
    'music': 'musik',
    'media': 'medien',
    'art': 'kunst',
    'math': 'mathe',
    'logic': 'logik',
    'quiz': 'quiz',
    'olympiad': 'olympiade',
    'low_barrier': 'einstieg',
    'team': 'team',
}

DISPLAY_PRIORITY = [
    'hardware', 'sensor', 'wearable', 'prototype', 'engineering', 'robotics',
    'automation', 'software', 'coding', 'app', 'ai', 'data',
    'research', 'experiment', 'science', 'health', 'sustainability',
    'math', 'logic', 'language', 'writing', 'debate', 'society', 'creative',
    'music', 'media', 'art', 'quiz', 'olympiad'
]

BUSINESS_DISPLAY_PRIORITY = [
    'startup', 'business_model', 'pitch', 'finance', 'simulation', 'business_general'
]

def add_signal(weights, key, value):
    weights[key] = max(weights.get(key, 0), value)

def add_keywords(weights, blob, words, signals):
    if any(w in blob for w in words):
        for key, value in signals.items():
            add_signal(weights, key, value)

def competition_fit(e, cat, prize, blurb, funnel, kind=None, teilnahmeform=None,
                    region=None, effort=None):
    """Deterministic competition fingerprint for no-LLM project matching.

    We keep two layers:
      - tags: short human-facing chips shown on cards
      - fitWeights: canonical weighted signals used by the matcher
    """
    weights = {}
    domains = set(e['domaenen'])
    typ = kind or e['typ']
    tf = teilnahmeform or e['teilnahmeform']
    rg = region or region_for(e['wohnsitz'])
    eff = effort if effort is not None else effort_for(e, typ)
    blob = ' '.join([
        e.get('id', ''), e.get('name', ''), e.get('akronym', ''),
        e.get('traeger', ''), e.get('url', ''), e.get('deadline_einreichung', ''),
        blurb or '', prize.get('label', ''),
        ' '.join(s.get('name', '') for s in funnel),
    ]).lower()

    # Format-level intent.
    if typ == 'business':
        for k, v in {
            'business_general': 4, 'business_model': 2, 'project': 2,
            'presentation': 2, 'team': 3
        }.items():
            add_signal(weights, k, v)
    elif typ == 'project':
        for k, v in {'project': 5, 'prototype': 3, 'presentation': 3}.items():
            add_signal(weights, k, v)
    elif typ == 'hybrid':
        for k, v in {'project': 3, 'task_challenge': 3, 'multi_round': 4}.items():
            add_signal(weights, k, v)
    else:
        for k, v in {'task_challenge': 5, 'logic': 2}.items():
            add_signal(weights, k, v)

    # Domain-level signals.
    if 'mathematik' in domains:
        add_signal(weights, 'math', 5); add_signal(weights, 'logic', 4)
    if 'informatik' in domains:
        add_signal(weights, 'software', 4); add_signal(weights, 'coding', 4); add_signal(weights, 'data', 2)
    if 'ki' in domains:
        # A business challenge may have an AI category, but it should not become
        # an "AI competition" in the user's mental model.
        add_signal(weights, 'ai', 2 if typ == 'business' else 5)
        add_signal(weights, 'data', 2 if typ == 'business' else 4)
    if 'robotik' in domains:
        for k, v in {'robotics': 5, 'hardware': 4, 'prototype': 4, 'automation': 4, 'sensor': 2}.items():
            add_signal(weights, k, v)
    if 'ingenieurwesen' in domains:
        for k, v in {'engineering': 5, 'hardware': 4, 'prototype': 4, 'sensor': 2}.items():
            add_signal(weights, k, v)
    if SCIENCE.intersection(domains):
        for k, v in {'science': 5, 'research': 4, 'experiment': 4}.items():
            add_signal(weights, k, v)
    if 'biologie' in domains:
        add_signal(weights, 'health', 2)
    if 'umwelt' in domains:
        add_signal(weights, 'sustainability', 5)
    if 'wirtschaft' in domains:
        add_signal(weights, 'business_general', 4)
        add_signal(weights, 'business_model', 2)
    if 'sprachen' in domains:
        add_signal(weights, 'language', 5); add_signal(weights, 'writing', 3)
    if 'geistes_sozialwiss' in domains:
        add_signal(weights, 'society', 5); add_signal(weights, 'politics', 3)
    if 'geschichte' in domains:
        add_signal(weights, 'history', 5); add_signal(weights, 'writing', 3)
    if 'kunst_musik' in domains:
        add_signal(weights, 'creative', 5); add_signal(weights, 'art', 4); add_signal(weights, 'music', 3); add_signal(weights, 'media', 2)
    if 'interdisziplinaer' in domains:
        add_signal(weights, 'interdisciplinary', 4)

    # Text-level corrections and extra affordances.
    startup_words = ['startup', 'start-up', 'gründ', 'gruend', 'entrepreneur', 'geschäftsidee', 'geschaeftsidee', 'businessplan', 'business plan', 'pitch']
    startupish = any(w in blob for w in startup_words)
    add_keywords(weights, blob, startup_words,
                 {'startup': 5, 'business_model': 5, 'pitch': 4, 'entrepreneurship': 5})
    if typ == 'business':
        add_keywords(weights, blob, ['planspiel', 'simulation'],
                     {'simulation': 5, 'business_general': 4})
    else:
        add_keywords(weights, blob, ['planspiel', 'simulation'],
                     {'simulation': 3})
    add_keywords(weights, blob, ['börse', 'boerse', 'bank', 'geldpolitik', 'finanzen', 'finanzbildung', 'finanzmarkt', '€uro', 'money'],
                 {'finance': 5, 'business_general': 4, 'data': 2})
    if typ != 'business' or startupish:
        add_keywords(weights, blob, ['app', 'apps', 'mobile app'],
                     {'app': 4, 'software': 4, 'data': 2})
        add_keywords(weights, blob, ['software', 'programmier', 'coding', 'code', 'algorithm', 'informatik'],
                     {'software': 5, 'coding': 4, 'data': 2})
    else:
        # Some economy competitions accept videos, podcasts, apps, or comics as
        # submission media. That should not turn them into app/project matches.
        add_keywords(weights, blob, ['software', 'programmier', 'coding', 'algorithm', 'informatik'],
                     {'software': 5, 'coding': 4, 'data': 2})
    add_keywords(weights, blob, ['künstliche intelligenz', 'kuenstliche intelligenz', 'artificial intelligence'],
                 {'ai': 5, 'data': 4})
    add_keywords(weights, blob, ['daten', 'statistik', 'analyse', 'mess'],
                 {'data': 4})
    add_keywords(weights, blob, ['sensor', 'messdaten'],
                 {'sensor': 5, 'hardware': 3, 'data': 3})
    add_keywords(weights, blob, ['wearable', 'körper', 'koerper'],
                 {'wearable': 5, 'hardware': 3, 'health': 2})
    add_keywords(weights, blob, ['robot', 'lego'],
                 {'robotics': 5, 'hardware': 4, 'automation': 4, 'prototype': 3})
    add_keywords(weights, blob, ['chip', 'cansat', 'solar', 'fahrzeug', 'technik', 'ingenieur', 'prototyp'],
                 {'hardware': 5, 'engineering': 4, 'prototype': 4})
    add_keywords(weights, blob, ['experiment', 'labor', 'forscht', 'science', 'naturwissenschaft'],
                 {'research': 5, 'experiment': 5, 'science': 4})
    add_keywords(weights, blob, ['gesund', 'medizin', 'bio'],
                 {'health': 4})
    add_keywords(weights, blob, ['klima', 'umwelt', 'nachhalt', 'energie'],
                 {'sustainability': 5})
    add_keywords(weights, blob, ['debat', 'rede', 'rhetorik'],
                 {'debate': 5, 'language': 3, 'society': 2})
    if typ != 'business':
        add_keywords(weights, blob, ['film', 'foto', 'comic', 'manga', 'musik', 'theater', 'medien', 'game'],
                     {'creative': 5, 'media': 4})
    add_keywords(weights, blob, ['quiz', 'multiple-choice', 'knobel', 'rätsel', 'raetsel'],
                 {'quiz': 4, 'logic': 3, 'low_barrier': 2})
    add_keywords(weights, blob, ['olympiade', 'olympiad'],
                 {'olympiad': 5, 'multi_round': 3})

    if tf in ('team', 'beides'):
        add_signal(weights, 'team', 3)
    if eff == 1:
        add_signal(weights, 'low_barrier', 4)
    if rg in ('eu', 'international'):
        add_signal(weights, 'international_stage', 3)
    for t in prize.get('types', []):
        add_signal(weights, 'prize_' + t, 3)

    # Human-facing chips: prefer competition intent over raw domains.
    tags = []
    if typ == 'business' or cat == 'wirtschaft':
        preferred = BUSINESS_DISPLAY_PRIORITY + DISPLAY_PRIORITY
    else:
        preferred = DISPLAY_PRIORITY
    for key in preferred:
        min_weight = 4 if key in ('ai', 'data') else 3
        if weights.get(key, 0) >= min_weight:
            word = DISPLAY_WORD.get(key)
            if word and word not in tags:
                tags.append(word)
        if len(tags) >= 4:
            break
    if not tags:
        tags = [DOMAIN_LABEL.get(d, d).lower() for d in e['domaenen']][:4]

    return {
        'tags': tags,
        'fitTags': sorted(weights.keys()),
        'fitWeights': weights,
    }

def funnel_for(e, kind=None, region=None):
    """Structural stage names (no fabricated counts) by type & region."""
    typ = kind or e['typ']; region = region or region_for(e['wohnsitz'])
    if typ == 'business':
        stages = ['Konzept / Bewerbung', 'Auswahl / Bootcamp', 'Finale']
    elif typ == 'aufgabe':
        stages = ['Schulrunde', 'Landesrunde', 'Bundesrunde']
    elif typ == 'hybrid':
        stages = ['Runde 1', 'Runde 2', 'Endrunde']
    else:  # projekt
        stages = ['Einreichung', 'Auswahl', 'Finale']
    if region == 'eu':
        stages = stages + ['Europäisches Finale']
    elif region == 'international':
        stages = stages + ['Internationales Finale']
    notes = {'Schulrunde': 'Start an der Schule', 'Landesrunde': 'auf Landesebene',
             'Bundesrunde': 'das nationale Finale', 'Einreichung': 'Beitrag einreichen',
             'Auswahl': 'Jury-Auswahl', 'Finale': 'Sieger:innen-Entscheid',
             'Konzept / Bewerbung': 'Idee einreichen', 'Auswahl / Bootcamp': 'Coaching & Feinschliff',
             'Runde 1': 'erste Aufgabenrunde', 'Runde 2': 'weiterführende Runde',
             'Endrunde': 'Finalentscheid', 'Europäisches Finale': 'auf EU-Ebene',
             'Internationales Finale': 'weltweite Endrunde'}
    return [{'name': s, 'shortName': s.split(' / ')[0].split(' ')[0],
             'count': None, 'label': '', 'note': notes.get(s, '')} for s in stages]

# =====================================================================
# ADDITIVE DATA LAYER (facets / nextDeadline / trust / variant) ========
# =====================================================================
# These fields are ADDED on top of the existing schema. No existing field
# is changed. They are derived from the research record (domaenen / typ /
# region / zielgruppe), the enrichment blurbs (which carry age / grade /
# cost / format hints) and per-id overrides in enrichment.json under the
# "facets" key (used only where the derivation cannot reach, e.g.
# bundesland, maedchenOnly, online-only quizzes, concrete cost figures).

# ---- theme vocabulary derived from research domains ----
DOMAIN_THEMEN = {
    'mathematik': ['mathe'],
    'informatik': ['informatik', 'programmieren'],
    'ki': ['ki', 'informatik'],
    'physik': ['physik', 'naturwissenschaft'],
    'chemie': ['chemie', 'naturwissenschaft'],
    'biologie': ['biologie', 'naturwissenschaft'],
    'geowissenschaften': ['geowissenschaft', 'naturwissenschaft'],
    'ingenieurwesen': ['ingenieurwesen'],
    'robotik': ['robotik', 'programmieren', 'hardware'],
    'wirtschaft': ['wirtschaft'],
    'sprachen': ['sprache'],
    'geistes_sozialwiss': ['gesellschaft'],
    'geschichte': ['geschichte'],
    'umwelt': ['umwelt', 'nachhaltigkeit'],
    'kunst_musik': ['kunst'],
    'interdisziplinaer': [],
}

# keyword -> extra themen, scanned over name+akronym+blurb.
# Patterns are regex fragments; \b is used where a bare substring would
# create false positives (e.g. "finanz" inside "finanziert", "iss" inside
# many German words, "euro" inside "Europa").
THEME_KEYWORDS = [
    ([r'\bchip', r'\bsensor', r'cansat', r'satellit', r'elektron'], ['elektronik', 'hardware', 'sensorik']),
    ([r'raumf', r'\bspace\b', r'\bmond', r'\bmoon\b', r'\bastro', r'\biss\b', r'satellit', r'mondstation'], ['raumfahrt']),
    ([r'\benergie', r'\bsolar', r'\bklima'], ['energie']),
    ([r'startup', r'start-up', r'gründ', r'gruend', r'entrepreneur', r'\bbusiness', r'firmen', r'schülerfirm', r'schuelerfirm', r'geschäftside', r'geschaeftside'], ['startup']),
    ([r'börse', r'boerse', r'bankenverband', r'geldpoliti', r'finanzbild', r'finanzmarkt', r'\bmoney\b', r'wirtschaftspoliti', r'aktien', r'rendite', r'geldanlage', r'sparkasse'], ['finanzen']),
    ([r'politi', r'demokrat'], ['politik']),
    ([r'philosoph'], ['philosophie', 'ethik']),
    ([r'\bethik\b'], ['ethik']),
    ([r'debat'], ['debatte']),
    ([r'essay', r'\bautor', r'vorlese', r'literatur', r'schreib', r'comic', r'manga'], ['literatur']),
    ([r'zeitung', r'journal', r'medienpreis', r'multimedia', r'crossmedia'], ['journalismus', 'medien']),
    ([r'\bmusi', r'\bsong\b'], ['musik']),
    ([r'theater'], ['theater']),
    ([r'\bfilm', r'\bkino\b', r'movie'], ['film']),
    ([r'\bfoto', r'\bphoto'], ['foto']),
    ([r'design', r'gestaltung', r'creativ', r'kreativ'], ['design']),
    ([r'\bgesund', r'\brauch', r"be smart"], ['gesundheit']),
    ([r'fremdsprach', r'russisch', r'spanisch', r'franz', r'translat', r'english', r'englisch', r'big challenge', r'\bleo\b'], ['fremdsprache']),
    ([r'\brobot', r'\blego\b'], ['robotik']),
]

def themen_for(e, blob):
    themen = []
    def add(t):
        if t not in themen:
            themen.append(t)
    for d in e['domaenen']:
        for t in DOMAIN_THEMEN.get(d, []):
            add(t)
    for patterns, extra in THEME_KEYWORDS:
        if any(re.search(p, blob) for p in patterns):
            for t in extra:
                add(t)
    if not themen:
        add('gesellschaft')
    return themen

# ---- format derivation ----
def formate_for(e, blob):
    formate = []
    def add(f):
        if f not in formate:
            formate.append(f)
    typ = e['typ']
    if typ == 'projekt':
        add('projekt')
    elif typ == 'aufgabe':
        add('aufgaben')
    elif typ == 'business':
        add('pitch')
    elif typ == 'hybrid':
        add('aufgaben'); add('projekt')
    if 'olympiad' in blob or 'olympiade' in blob:
        add('olympiade')
    if any(w in blob for w in ['quiz', 'multiple-choice', 'multiple choice', 'känguru', 'kaenguru', 'biber', 'rätsel', 'raetsel', 'adventskalender']):
        add('quiz')
    if any(w in blob for w in ['pitch', 'gründ', 'gruend', 'startup', 'start-up', 'businessplan', 'business plan', 'geschäftside', 'geschaeftside']):
        add('pitch')
    if any(w in blob for w in ['planspiel', 'simulation', 'börse', 'boerse', 'plan­spiel', 'schulbanker']):
        add('planspiel')
    if any(w in blob for w in ['debat', 'arena', 'turnier']):
        add('debatte')
    if any(w in blob for w in ['präsentier', 'praesentier', 'present', 'vortrag']):
        add('praesentation')
    if any(w in blob for w in ['experiment', 'labor', 'forscht', 'experimentier']):
        add('experiment')
    if any(w in blob for w in ['recherche', 'essay', 'aufsatz', 'geschichtswettbewerb', 'übersetz', 'uebersetz', 'translat']):
        add('recherche')
    if any(w in blob for w in ['film', 'foto', 'musik', 'song', 'theater', 'comic', 'manga', 'kunst', 'creativ', 'kreativ', 'zeichn', 'multimedia', 'game']):
        add('kreativ')
    if any(w in blob for w in ['camp', 'akademie', 'sommer', 'seminar', 'event', 'festival', 'mitmach', 'sprachenfest']):
        add('camp')
    if not formate:
        add('projekt')
    return formate

# ---- maturity (reifegrad) ----
def reifegrad_for(e, kind=None):
    typ = kind or e['typ']
    if typ == 'business':
        return ['konzept', 'prototyp', 'pilot']
    if typ == 'aufgabe':
        return ['keine_idee', 'idee']
    if typ == 'hybrid':
        return ['keine_idee', 'idee', 'konzept']
    # projekt
    return ['idee', 'konzept', 'prototyp', 'pilot']

# ---- audience (zielgruppe facet) ----
AUD_FACET = {
    'junge_erwachsene': 'studium',
    'azubi': 'azubi',
    'azubis': 'azubi',
    'studierende': 'studium',
    'studis': 'studium',
    'student': 'studium',
    'studenten': 'studium',
}

def zielgruppe_facet(e, klasse_von, klasse_bis, alter_von, alter_bis, audience_raw=None):
    zg = []
    def add(z):
        if z not in zg:
            zg.append(z)
    raw_values = audience_raw or e['zielgruppe']
    for raw in raw_values:
        if raw == 'schueler':
            pass  # mapped below from klasse/alter
        else:
            add(AUD_FACET[raw])
    # derive school levels from grade / age
    kv, kb = klasse_von, klasse_bis
    av, ab = alter_von, alter_bis
    if 'schueler' in raw_values:
        lo = kv if kv is not None else (None if av is None else (av - 6))
        hi = kb if kb is not None else (None if ab is None else (ab - 6))
        if lo is None and hi is None:
            add('sek1'); add('sek2')
        else:
            l = lo if lo is not None else 1
            h = hi if hi is not None else 13
            if l <= 4:
                add('grundschule')
            if h >= 5 and l <= 10:
                add('sek1')
            if h >= 11 or (l <= 13 and h >= 10):
                add('sek2')
            if h >= 11:
                add('oberstufe')
    if not zg:
        add('offen')
    return zg

# ---- klasse / alter parsing from grade_label & enrichment ----
def parse_klasse_alter(en):
    """Return (klasseVon, klasseBis, alterVon, alterBis) parsed from
    enrichment grade_label + explicit age_min/age_max."""
    kv = kb = av = ab = None
    gl = (en.get('grade_label') or '').lower()
    # explicit ages from enrichment
    if en.get('age_min') is not None:
        av = en['age_min']
    if en.get('age_max') is not None:
        ab = en['age_max']
    # "Klasse 3–13" / "Klasse 9-13" / "ab Klasse 9" / "bis Klasse 10"
    m = re.search(r'klasse\s*(\d{1,2})\s*[–\-bis]+\s*(\d{1,2})', gl)
    if m:
        kv = int(m.group(1)); kb = int(m.group(2))
    else:
        m = re.search(r'ab\s+klasse\s*(\d{1,2})', gl)
        if m:
            kv = int(m.group(1))
        m = re.search(r'bis\s+klasse\s*(\d{1,2})', gl)
        if m:
            kb = int(m.group(1))
        # "Klasse N bis Berufsschule/Abitur/Oberstufe/…": offene Obergrenze → bis 13
        m = re.search(r'klasse\s*(\d{1,2})\s*(?:bis|[–-])\s*(?:zur?\s+)?[a-zäöü]', gl)
        if m and kv is None and kb is None:
            kv = int(m.group(1)); kb = 13
        m = re.search(r'klasse\s*(\d{1,2})\b', gl)
        if m and kv is None and kb is None:
            kv = kb = int(m.group(1))
    # age ranges like "8–22 Jahre" / "14-18 J." / "bis 19 Jahre" / "10–25 Jahre"
    if av is None and ab is None:
        m = re.search(r'(\d{1,2})\s*[–\-]\s*(\d{1,2})\s*(?:jahre|j\.|j\b)', gl)
        if m:
            av = int(m.group(1)); ab = int(m.group(2))
        else:
            m = re.search(r'bis\s+(?:zu\s+)?(\d{1,2})\s*(?:jahre|j\.|j\b)', gl)
            if m:
                ab = int(m.group(1))
            m = re.search(r'(?:ab|unter)\s+(\d{1,2})\s*(?:jahre|j\.|j\b)', gl)
            if m:
                av = int(m.group(1))
    # Eine bloße Einzelklasse ("… und Klasse 10 (ca. 13–16 Jahre)") neben einem
    # echten Altersbereich ist meist beiläufig → Alter ist verlässlicher.
    if kv is not None and kv == kb and av is not None and ab is not None:
        kv = kb = None
    return kv, kb, av, ab

# ---- cost ----
def kosten_for(e, blob):
    typ = e['typ']
    # online aufgaben / olympiaden / quizzes / state competitions are free
    if any(w in blob for w in ['kostenlos', 'gratis', 'gebührenfrei', 'gebuehrenfrei']):
        return 'kostenlos'
    if typ in ('aufgabe',):
        return 'kostenlos'
    if typ == 'business':
        return 'kostenlos'  # most school business comps are free unless flagged
    # projekt / hybrid: usually free; team robotics/league have fees (overridden)
    return 'kostenlos'

# ---- presence (online / praesenz / hybrid) ----
def praesenz_for(e, blob):
    typ = e['typ']
    pr = []
    def add(p):
        if p not in pr:
            pr.append(p)
    if any(w in blob for w in ['online', 'browser', 'browserbasiert', 'discord', 'lernplattform', 'video', 'digital']):
        add('online')
    if any(w in blob for w in ['finale', 'festival', 'bundesfinale', 'turnier', 'event', 'camp', 'akademie', 'preisverleihung', 'wettbewerbstag', 'live-finale', 'standort', 'in der schule', 'an der schule', 'klassenweise', 'papier', 'labor', 'experiment']):
        add('praesenz')
    if not pr:
        # aufgabe defaults to schule/online; projekt to praesenz finale
        if typ == 'aufgabe':
            add('praesenz')
        else:
            add('hybrid')
    if 'online' in pr and 'praesenz' in pr:
        pr = ['hybrid']
    return pr

# ---- region scope ----
def region_scope_for(e, region=None):
    w = region or region_for(e['wohnsitz'])
    if w == 'eu':
        return 'eu'
    if w == 'international':
        return 'international'
    return 'bundesweit'  # de / de_plus_auslandsschulen

# ---- team size ----
def team_size_for(e, en, blob, teilnahmeform=None):
    tf = teilnahmeform or e['teilnahmeform']
    # explicit override
    if en.get('team_size'):
        ts = en['team_size']
        return {'min': ts.get('min', 1), 'max': ts.get('max')}
    # parse from blob: "Teams à 2–3", "Teams 2–10", "(3–6)", "Teams bis 4"
    m = re.search(r'teams?\s*(?:à|a|von|bis)?\s*\(?(\d{1,2})\s*[–\-]\s*(\d{1,2})\)?', blob)
    if m:
        return {'min': int(m.group(1)), 'max': int(m.group(2))}
    m = re.search(r'\(\s*(\d{1,2})\s*[–\-]\s*(\d{1,2})\s*\)', blob)
    if m and tf in ('team', 'beides'):
        return {'min': int(m.group(1)), 'max': int(m.group(2))}
    m = re.search(r'(?:team|gruppe)[^.]{0,20}bis\s+(\d{1,2})', blob)
    if m:
        return {'min': 1, 'max': int(m.group(1))}
    if tf == 'einzel':
        return {'min': 1, 'max': 1}
    if tf == 'team':
        return {'min': 2, 'max': None}
    return {'min': 1, 'max': None}  # beides

# ---- human effort text ----
AUFWAND_TEXT = {1: 'ein Tag bis wenige Stunden', 2: '2–4 Wochen', 3: 'mehrere Monate'}

# ---- season / month parsing for the next future deadline ----
SEASONS = {
    'frühjahr': (3, 15), 'fruehjahr': (3, 15), 'frühling': (3, 15),
    'sommer': (7, 1), 'herbst': (10, 1), 'winter': (1, 15),
    'schuljahresbeginn': (9, 1), 'schuljahr': (10, 1),
    'jahresbeginn': (1, 15), 'jahresende': (12, 1),
}

def roll_forward(d, ref, rhythmus):
    """Roll a past date forward by the competition's rhythm until >= ref."""
    step = 2 if rhythmus == 'zweijaehrlich' else 1
    guard = 0
    while d < ref and guard < 5:
        try:
            d = datetime.date(d.year + step, d.month, d.day)
        except ValueError:
            d = datetime.date(d.year + step, d.month, 28)
        guard += 1
    return d

def parse_next_deadline(en, e, ref):
    """Compute the next future deadline relative to ref.
    Returns (iso_or_none, days_or_none, status)."""
    rhythmus = e['rhythmus']
    text = (en.get('deadline_text') or e['deadline_einreichung'] or '')
    t = text.lower()
    iso = None

    # An explicit null in research means "do not infer a concrete deadline".
    # This prevents stale imported phrases or past event dates from being
    # rolled into a fictional next cycle.
    if 'deadline_date' in en and en.get('deadline_date') is None:
        return None, None, 'unbekannt'

    # 1) concrete enrichment date
    if en.get('deadline_date'):
        try:
            d = datetime.date.fromisoformat(en['deadline_date'])
            if d < ref:
                d = roll_forward(d, ref, rhythmus)
            iso = d
        except ValueError:
            iso = None

    # 2) parse a concrete day.month(.year) from the deadline text
    if iso is None:
        m = re.search(r'(\d{1,2})\.\s*(' + '|'.join(MONTHS) + r')\.?(?:\s*(\d{4}))?', t)
        if m:
            day = int(m.group(1)); month = MONTHS[m.group(2)]
            year = m.group(3) and int(m.group(3))
            y = year or ref.year
            try:
                d = datetime.date(y, month, day)
                if not year and d < ref:
                    d = roll_forward(d, ref, rhythmus)
                elif year and d < ref:
                    d = roll_forward(d, ref, rhythmus)
                iso = d
            except ValueError:
                iso = None

    # 3) approx (anfang/mitte/ende Monat)
    if iso is None:
        m = re.search(r'(anfang|mitte|ende)\s+(' + '|'.join(MONTHS) + r')', t)
        if m:
            day = APPROX[m.group(1)]; month = MONTHS[m.group(2)]
            try:
                d = datetime.date(ref.year, month, day)
                if d < ref:
                    d = roll_forward(d, ref, rhythmus)
                iso = d
            except ValueError:
                iso = None

    # 4) bare month name
    if iso is None:
        m = re.search(r'\b(' + '|'.join(MONTHS) + r')\b', t)
        if m:
            month = MONTHS[m.group(1)]
            try:
                d = datetime.date(ref.year, month, 15)
                if d < ref:
                    d = roll_forward(d, ref, rhythmus)
                iso = d
            except ValueError:
                iso = None

    # 5) season / school-year phrases
    if iso is None:
        for word, (month, day) in SEASONS.items():
            if word in t:
                try:
                    d = datetime.date(ref.year, month, day)
                    if d < ref:
                        d = roll_forward(d, ref, rhythmus)
                    iso = d
                    break
                except ValueError:
                    pass

    if iso is None:
        return None, None, 'unbekannt'

    days = (iso - ref).days
    if days < 0:
        return None, None, 'unbekannt'
    # status: "laufend" when the text signals a rolling/open submission
    # window (no hard single deadline); otherwise bald (<=30) / offen (>30).
    laufend = any(w in t for w in ['laufend', 'im schuljahr', 'browserbasiert', 'jahreszyklus', 'ganzjährig', 'ganzjaehrig', 'jahreszyklus'])
    if laufend:
        status = 'laufend'
    elif days <= 30:
        status = 'bald'
    else:
        status = 'offen'
    return iso.isoformat(), days, status

# parent ids for variants (de-duplication)
VARIANT_PARENT = {
    'big-challenge-online': 'the-big-challenge',
    'big-challenge-paper': 'the-big-challenge',
    'solo-sprachenturnier': 'bundeswettbewerb-fremdsprachen-solo',
    'team-schule-sprachenfest': 'bundeswettbewerb-fremdsprachen-team-schule',
    'team-beruf-azubiturnier': 'bundeswettbewerb-fremdsprachen-team-beruf',
    'bundescup-russisch-schulrunde': 'bundescup-spielend-russisch-lernen',
    'schulbanker-live-finale': 'schulbanker',
    'european-money-quiz-national-germany': 'european-money-quiz',
    'worldrobotolympiad-future-innovators': 'world-robot-olympiad',
    'worldrobotolympiad-robomission': 'world-robot-olympiad',
    'young-economic-solutions-case-format': 'yes-young-economic-solutions',
    'philosophiearena-ki-runde': 'philosophiearena',
    'leo-leo-sh': 'leo-leo-como-lees',
    'russisch-wettbewerbe-nrw': 'bundesolympiade-russisch',
}

def build_facets(e, en, effort, days_unused, kind=None, audience_raw=None,
                 region=None, teilnahmeform=None):
    """Assemble the facets object. enrichment.json 'facets' key supplies
    per-id overrides applied last."""
    blob = ' '.join([
        e.get('name', ''), e.get('akronym', ''), e.get('traeger', ''),
        en.get('blurb', ''), en.get('grade_label', ''), en.get('deadline_text', ''),
        e.get('deadline_einreichung', ''),
    ]).lower()

    kv, kb, av, ab = parse_klasse_alter(en)
    facets = {
        'themen': themen_for(e, blob),
        'formate': formate_for(e, blob),
        'reifegrad': reifegrad_for(e, kind),
        'zielgruppe': zielgruppe_facet(e, kv, kb, av, ab, audience_raw),
        'klasseVon': kv, 'klasseBis': kb,
        'alterVon': av, 'alterBis': ab,
        'kosten': kosten_for(e, blob),
        'kostenDetail': '',
        'praesenz': praesenz_for(e, blob),
        'regionScope': region_scope_for(e, region),
        'bundesland': None,
        'maedchenOnly': False,
        'teamGroesse': team_size_for(e, en, blob, teilnahmeform),
        'aufwandStufe': effort,
        'aufwandText': AUFWAND_TEXT[effort],
    }

    # per-id overrides
    ov = en.get('facets', {})
    for k, v in ov.items():
        facets[k] = v
    return facets


def url_to_site(url):
    return re.sub(r'^https?://', '', url).rstrip('/')

def cap(s):
    s = s.strip()
    return s[0].upper() + s[1:] if s else s

def de_date_from_iso(iso):
    try:
        d = datetime.date.fromisoformat(iso)
    except (TypeError, ValueError):
        return iso
    return d.strftime('%d.%m.%Y')

out = []
for e in entries:
    # Apply enrichment overrides from web research before deriving labels,
    # matching weights and facets.
    en = ENRICHMENT.get(e['id'], {})
    label_overrides = en.get('label_overrides') or {}
    kind = label_overrides.get('kind') or e['typ']
    teilnahmeform = label_overrides.get('modus') or e['teilnahmeform']
    region = label_overrides.get('region') or region_for(e['wohnsitz'])
    eff = int(label_overrides.get('effort')) if label_overrides.get('effort') else effort_for(e, kind)
    audience_raw = label_overrides.get('audience') or e['zielgruppe']

    cat = en.get('category') if en.get('category') in CATS else cat_for(e)
    dom_human = [DOMAIN_LABEL.get(d, d) for d in e['domaenen']]
    aud, aud_human = audience_values(audience_raw)
    deadline_date_overridden = 'deadline_date' in en
    days = None if deadline_date_overridden and en.get('deadline_date') is None else parse_days(e['deadline_einreichung'])
    rh = RHYTH.get(e['rhythmus'], e['rhythmus'])
    grade = 'Schüler:innen' if aud == ['schueler'] else 'Schüler:innen & junge Erwachsene'
    blurb = ('%s: %s rund um %s. Veranstalter: %s. Ablauf %s. Aktuelle Fristen, '
             'Preise und Teilnahmebedingungen auf der offiziellen Veranstalterseite.') % (
        e['name'], TYP_DESC[kind], ', '.join(dom_human[:3]), e['traeger'], rh)

    # Prize: enrichment wins if present
    if en.get('prize_label'):
        prize = {'label': en['prize_label'], 'types': en.get('prize_types', ['sachpreis'])}
    else:
        prize = prize_for(e, cat, kind, region)

    # Deadline: enrichment may supply a concrete date or override text
    if en.get('deadline_date'):
        try:
            d_date = datetime.date.fromisoformat(en['deadline_date'])
            delta = (d_date - REF).days
            days = delta if 0 <= delta <= 800 else None
        except ValueError:
            days = days  # keep original
    # If enrichment supplies deadline_text, use it as label
    dl_label = en.get('deadline_text') or cap(e['deadline_einreichung'])

    # Funnel: enrichment wins if it supplies real named stages
    if en.get('funnel'):
        funnel = [{'name': s['name'], 'shortName': s['name'].split(' / ')[0].split(' ')[0],
                   'count': s.get('count'), 'label': '', 'note': ''} for s in en['funnel']]
    else:
        funnel = funnel_for(e, kind, region)

    # Grade label: enrichment wins
    grade_label = en.get('grade_label') or grade

    # Blurb: enrichment wins if present
    blurb_out = en.get('blurb') or blurb
    official_url = en.get('official_url') or e['url']

    # Participant totals (extra fields for display)
    participants_total = en.get('participants_total')
    participants_final = en.get('participants_final')

    fit = competition_fit(e, cat, prize, blurb_out, funnel, kind, teilnahmeform, region, eff)
    suppressed_fit = set(en.get('fit_suppress') or [])
    if suppressed_fit:
        for key in suppressed_fit:
            fit['fitWeights'].pop(key, None)
        fit['fitTags'] = sorted(fit['fitWeights'].keys())
        fit['tags'] = [tag for tag in fit['tags'] if tag not in suppressed_fit and tag not in [DISPLAY_WORD.get(k) for k in suppressed_fit]]

    # ---- additive data layer ----
    facets = build_facets(e, en, eff, days, kind, audience_raw, region, teilnahmeform)
    nd_iso, nd_days, nd_status = parse_next_deadline(en, e, REF)
    # human label: keep the existing deadlineLabel style; if we resolved an
    # ISO date that differs, surface it concretely, else reuse dl_label.
    if nd_iso:
        nd_label = dl_label
        if en.get('deadline_date'):
            try:
                original_deadline = datetime.date.fromisoformat(en['deadline_date'])
                if original_deadline < REF and nd_iso != en['deadline_date']:
                    nd_label = dl_label + ' · nächster Zyklus: ' + de_date_from_iso(nd_iso)
            except ValueError:
                pass
    else:
        nd_label = dl_label
    next_deadline = {
        'iso': nd_iso,
        'daysLeft': nd_days,
        'label': nd_label,
        'status': nd_status,
    }
    trust = {
        'geprueft': '2026-06',
        'hatDeadlineDatum': nd_iso is not None,
        'quelle': official_url,
    }
    variant_parent = VARIANT_PARENT.get(e['id'])

    out.append({
        'id': e['id'], 'name': e['name'], 'org': e['traeger'],
        'cat': cat, 'tags': fit['tags'],
        'fitTags': fit['fitTags'], 'fitWeights': fit['fitWeights'],
        'kind': kind, 'domains': e['domaenen'],
        'modus': modus_for(teilnahmeform), 'effort': eff,
        'region': region, 'audience': aud,
        'modusLabel': MODUS_LABEL[teilnahmeform],
        'effortLabel': EFFORT_LABEL[eff],
        'regionLabel': REGION_LABEL[region],
        'gradeLabel': grade_label, 'audienceLabel': aud_human,
        'prize': prize,
        'deadlineLabel': dl_label, 'daysLeft': days,
        'rhythmLabel': rh,
        'format': TYP_DESC[kind] + ' · ' + rh,
        'website': url_to_site(official_url), 'url': official_url,
        'blurb': blurb_out, 'funnel': funnel,
        'akronym': e['akronym'],
        'verified': e['verifikation'] == 'verifiziert',
        'participantsTotal': participants_total,
        'participantsFinal': participants_final,
        # --- new additive fields ---
        'facets': facets,
        'nextDeadline': next_deadline,
        'trust': trust,
        'variantOf': variant_parent,
        'isVariant': variant_parent is not None,
    })

js = "window.COMPS_DATA = " + json.dumps(out, ensure_ascii=False, indent=0) + ";\n"
js += "window.CATS_DATA = " + json.dumps(CATS, ensure_ascii=False, indent=0) + ";\n"
open("competitions.js", "w").write(js)

with_days = sum(1 for c in out if c['daysLeft'] is not None)
from collections import Counter
print("competitions:", len(out))
print("with concrete daysLeft:", with_days)
print("by category:", Counter(c['cat'] for c in out))
print("sample:", json.dumps(out[0], ensure_ascii=False)[:400])
