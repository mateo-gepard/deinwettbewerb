#!/usr/bin/env node
/* Regressionstests für das Matching (MATCHING_REDESIGN.md §8).
 *
 * Lädt die Component-Klasse direkt aus Podium.dc.html (gleicher Extraktions-
 * Mechanismus wie build.py) und den echten Datensatz aus competitions.js,
 * und prüft die fünf Referenzprofile + Invarianten.
 *
 * Aufruf:  node match_test.js        (Exit-Code 0 = alles grün)
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

// ---------- Daten laden ----------
const dataSrc = fs.readFileSync(path.join(__dirname, 'competitions.js'), 'utf8');
const dataSandbox = { window: {} };
vm.runInNewContext(dataSrc, dataSandbox);
const COMPS = dataSandbox.window.COMPS_DATA;
const CATS = dataSandbox.window.CATS_DATA;
if (!Array.isArray(COMPS) || COMPS.length < 100) throw new Error('competitions.js nicht lesbar');

// ---------- Component aus dem Template extrahieren (wie build.py) ----------
const pod = fs.readFileSync(path.join(__dirname, 'Podium.dc.html'), 'utf8');
const si = pod.indexOf('data-dc-script');
const gt = pod.indexOf('>', si);
let logic = pod.slice(gt + 1, pod.indexOf('</script>', gt));
const i1 = logic.indexOf('iconFor(key,color){');
const i2 = logic.indexOf('go(s){', i1);
logic = logic.slice(0, i1) + "iconFor(){ return ''; }\n  " + logic.slice(i2);

const ctx = { console };
vm.createContext(ctx);
vm.runInContext(
  'class DCLogic{ setState(p){ const n=(typeof p==="function")?p(this.state):p; this.state=Object.assign({},this.state,n); } }\n'
  + logic + '\nthis.__Component=Component;', ctx);
const app = new ctx.__Component();
app.COMPS = COMPS;
app.CATS = CATS;

// ---------- Test-Harness ----------
let pass = 0, fail = 0;
function check(name, cond, detail) {
  if (cond) { pass++; console.log('  ✓ ' + name); }
  else { fail++; console.log('  ✗ ' + name + (detail ? '  →  ' + detail : '')); }
}
function blank() {
  return { role: null, grade: null, age: null, bundesland: null, interests: [], hasProject: null,
    projectStage: null, projectTypes: [], outcomePrefs: [], formatPrefs: [], modus: null,
    effort: null, region: null, prizePrefs: [] };
}
function rank(a) {
  const rows = COMPS.filter(c => !c.isVariant)
    .map(c => ({ id: c.id, fit: app.fitScore(c, a).fit, elig: app.eligibility(c, a).eligible }));
  rows.sort((x, y) => y.fit - x.fit);
  return { all: rows, main: rows.filter(r => r.elig) };
}
function pos(rows, id) { const i = rows.findIndex(r => r.id === id); return i < 0 ? null : i + 1; }
function idExists(id) { return COMPS.some(c => c.id === id); }
['jugend-forscht','jugend-gruendet','startup-teens-challenge','invent-a-chip','eucys',
 'bundeswettbewerb-fremdsprachen-solo','jugend-debattiert','kaenguru-der-mathematik',
 'informatik-biber','mathematik-olympiade','bundeswettbewerb-mathematik',
 'bundeswettbewerb-informatik','diercke-wissen'].forEach(id => {
  if (!idExists(id)) { console.error('Referenz-ID fehlt im Datensatz: ' + id); process.exit(2); }
});

// ---------- P1: Klasse 5, Mathe, kein Projekt, Quiz/Aufgaben ----------
console.log('\nP1 — Klasse 5, Mathe, kein Projekt, Quiz/Aufgaben');
{
  const a = Object.assign(blank(), { role: 'schueler', grade: 5, interests: ['mathematik'],
    hasProject: false, formatPrefs: ['quiz', 'tasks'], modus: 'egal', effort: 1, region: 'de' });
  const r = rank(a);
  check('Känguru in Top 15 der Hauptliste', (pos(r.main, 'kaenguru-der-mathematik') || 999) <= 15,
    'Rang ' + pos(r.main, 'kaenguru-der-mathematik'));
  check('Informatik-Biber in Top 25', (pos(r.main, 'informatik-biber') || 999) <= 25,
    'Rang ' + pos(r.main, 'informatik-biber'));
  check('BW Mathematik (Oberstufe) durch Klassen-Gate ausgeschlossen',
    !app.eligibility(COMPS.find(c => c.id === 'bundeswettbewerb-mathematik'), a).eligible);
  check('BW Informatik nicht in Top 20', (pos(r.main, 'bundeswettbewerb-informatik') || 999) > 20,
    'Rang ' + pos(r.main, 'bundeswettbewerb-informatik'));
}

// ---------- P2: Klasse 12, Sensor-Wearable-Startup, Prototyp ----------
console.log('\nP2 — Klasse 12, Technik+Wirtschaft, Sensorik/Wearable/Startup, Prototyp, Bauen+Markt, Projekt+Pitch');
{
  const a = Object.assign(blank(), { role: 'schueler', grade: 12, interests: ['technik', 'wirtschaft'],
    hasProject: true, projectStage: 'prototype',
    projectTypes: ['Sensorik / Messdaten', 'Wearable / Gerät am Körper', 'Startup / Geschäftsmodell', 'Hardware / Prototyp'],
    outcomePrefs: ['build', 'market'], formatPrefs: ['own_project', 'pitch'],
    modus: 'egal', effort: 3, region: 'international' });
  const r = rank(a);
  ['jugend-forscht', 'startup-teens-challenge'].forEach(id => {
    check(id + ' in Top 25', (pos(r.main, id) || 999) <= 25, 'Rang ' + pos(r.main, id));
  });
  // Reine Business- bzw. Idee-Einstiegsformate dürfen hinter Hybrid-Treffern
  // liegen, müssen aber im obersten Sechstel des Felds bleiben.
  ['jugend-gruendet', 'invent-a-chip'].forEach(id => {
    check(id + ' in Top 50', (pos(r.main, id) || 999) <= 50, 'Rang ' + pos(r.main, id));
  });
  const topMathe = r.main.slice(0, 10).filter(x =>
    ['mathematik-olympiade', 'bundeswettbewerb-mathematik', 'kaenguru-der-mathematik'].includes(x.id));
  check('keine reine Mathe-Olympiade in Top 10', topMathe.length === 0, topMathe.map(x => x.id).join(','));
}

// ---------- P3: Studi, Forschung, Aufwand hoch, international ----------
console.log('\nP3 — Studi, Forschung, hoher Aufwand, international');
{
  const a = Object.assign(blank(), { role: 'studis', interests: ['forschung'], hasProject: true,
    projectStage: 'prototype', projectTypes: ['Forschung / Experiment'], outcomePrefs: ['research'],
    formatPrefs: ['own_project'], modus: 'egal', effort: 3, region: 'international' });
  const r = rank(a);
  check('EUCYS in Top 15', (pos(r.main, 'eucys') || 999) <= 15, 'Rang ' + pos(r.main, 'eucys'));
  const lowbar = r.main.slice(0, 10).map(x => COMPS.find(c => c.id === x.id)).filter(c => c.effort === 1);
  check('kein Locker-Quiz (Aufwand 1) in Top 10', lowbar.length === 0, lowbar.map(c => c.id).join(','));
}

// ---------- P4: Sprachen, Team, Aufwand mittel ----------
console.log('\nP4 — Sprachen, Team, Aufwand mittel');
{
  const a = Object.assign(blank(), { role: 'schueler', interests: ['sprache'], hasProject: false,
    formatPrefs: ['tasks'], modus: 'team', effort: 2, region: 'de' });
  const r = rank(a);
  const fremd = ['bundeswettbewerb-fremdsprachen-solo', 'bundeswettbewerb-fremdsprachen-team-schule', 'bundeswettbewerb-fremdsprachen-team-beruf']
    .map(id => pos(r.main, id)).filter(p => p != null);
  check('Bundeswettbewerb Fremdsprachen in Top 20', Math.min.apply(null, fremd.concat([999])) <= 20, 'beste Position ' + Math.min.apply(null, fremd.concat([999])));
  check('Jugend debattiert in Top 25', (pos(r.main, 'jugend-debattiert') || 999) <= 25, 'Rang ' + pos(r.main, 'jugend-debattiert'));
  const mint = r.main.slice(0, 10).filter(x => ['mathematik-olympiade', 'bundeswettbewerb-mathematik', 'internationale-physikolympiade'].includes(x.id));
  check('keine MINT-Olympiade in Top 10', mint.length === 0, mint.map(x => x.id).join(','));
}

// ---------- P5: leeres Profil (Fallback) ----------
console.log('\nP5 — leeres Profil (Fallback-Pfad)');
{
  const a = blank();
  const r = rank(a);
  const best = r.all[0];
  check('kein Wettbewerb über fit 0.55', best.fit <= 0.55, best.id + ':' + best.fit.toFixed(3));
  check('bester Tier ist nicht top/stark', ['top', 'stark'].indexOf(app.tierForFit(best.fit)) < 0, app.tierForFit(best.fit));
}

// ---------- Invarianten ----------
console.log('\nInvarianten');
{
  const a = Object.assign(blank(), { role: 'schueler', grade: 12, interests: ['technik'],
    hasProject: true, projectStage: 'prototype', projectTypes: ['Hardware / Prototyp'],
    outcomePrefs: ['build'], formatPrefs: ['own_project'], modus: 'egal', effort: 2, region: 'de' });
  // Determinismus: gleicher Input ⇒ identischer fit
  const f1 = COMPS.slice(0, 60).map(c => app.fitScore(c, a).fit);
  const f2 = COMPS.slice(0, 60).map(c => app.fitScore(c, a).fit);
  check('fit ist deterministisch', f1.every((v, i) => v === f2[i]));
  // Klassen-Gate: Diercke WISSEN (Klasse 5–10) ist für Klasse 12 nicht in der Hauptliste
  check('Diercke WISSEN für Klasse 12 gegated',
    !app.eligibility(COMPS.find(c => c.id === 'diercke-wissen'), a).eligible);
  // Gate liefert Begründung
  const g = app.eligibility(COMPS.find(c => c.id === 'diercke-wissen'), a);
  check('Gate nennt einen Grund', g.reasons.length >= 1, JSON.stringify(g.reasons));
  // Erklärungen: jeder Top/Stark-Treffer hat ≥1 Begründung
  const r = rank(a);
  const tops = r.main.slice(0, 8).map(x => COMPS.find(c => c.id === x.id));
  check('Top-Treffer haben Begründungen', tops.every(c => app.reasons(c, a).length >= 1));
  // Tiers monoton
  check('tierForFit monoton', ['top','stark','solide','moeglich','schwach'].join(',') ===
    [0.9, 0.75, 0.6, 0.4, 0.1].map(f => app.tierForFit(f)).join(','));
  // Kalibrierung: top bleibt selektiv (≤ 15% des ungegateten Felds)
  const nTop = r.all.filter(x => app.tierForFit(x.fit) === 'top').length;
  check('Top-Tier ≤ 15% des Felds', nTop <= Math.ceil(r.all.length * 0.15), nTop + ' von ' + r.all.length);
}

console.log('\n' + pass + ' bestanden, ' + fail + ' fehlgeschlagen');
process.exit(fail ? 1 : 0);
