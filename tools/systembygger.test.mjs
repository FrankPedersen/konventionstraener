// Accepttest af systembygger/logik.js og dataene (SPEC-systembygger.md).
// Kør fra repoets rod:  node --test tools/systembygger.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { status, niveau, konflikter, validerSystem, tilMarkdown, tomtSystem, alerteringer } from '../systembygger/logik.js';

const laes = (s) => JSON.parse(readFileSync(new URL('../systembygger/' + s, import.meta.url), 'utf8'));
const rubrikker = laes('data/rubrikker.json');
const moduler = laes('data/moduler.json');
const kort = (id) => JSON.parse(readFileSync(new URL(`../data/kort/${id}.json`, import.meta.url), 'utf8'));

test('rubrikkerne dækker det lille og det store kort med niveau 1–5', () => {
  assert.ok(rubrikker.length >= 210);
  const ids = new Set(rubrikker.map((r) => r.id));
  assert.equal(ids.size, rubrikker.length, 'id er unikke');
  for (const r of rubrikker) {
    assert.ok(r.dbf && r.forklaring, r.id);
    assert.ok([1, 2, 3, 4, 5].includes(r.niveau), r.id);
    assert.ok(r.max > 0 && r.max <= 2000, r.id);
  }
  assert.ok(rubrikker.some((r) => r.id === 'aabent-forsvar'));
});

test('alle moduler peger på kort og rubrikker, der findes', () => {
  const ids = new Set(rubrikker.map((r) => r.id));
  for (const m of moduler) {
    assert.ok([1, 2, 3, 4, 5].includes(m.niveau), m.id);
    assert.ok(m.plads, m.id);
    if (m.kort) assert.ok(kort(m.kort).id, m.id);
    for (const r of Object.keys(m.tekst || {})) assert.ok(ids.has(r), `${m.id}: ${r}`);
  }
});

test('skabelonerne er gyldige og uden rigtige navne', () => {
  const filer = readdirSync(new URL('../systembygger/data/skabeloner/', import.meta.url));
  assert.ok(filer.includes('makker2.json') && filer.includes('tomt.json'));
  for (const f of filer) {
    const s = laes('data/skabeloner/' + f);
    assert.deepEqual(validerSystem(s, rubrikker, moduler), []);
    assert.doesNotMatch(JSON.stringify(s), /Karina/);
  }
});

test('status tæller udfyldte felter, procent og niveauer', () => {
  const s = tomtSystem();
  assert.equal(status(s, rubrikker).udfyldt, 0);
  const a = rubrikker[0].id, b = rubrikker.find((r) => r.niveau === 3).id;
  s.svar[a] = ' tekst '; s.svar[b] = '   ';
  const st = status(s, rubrikker);
  assert.equal(st.udfyldt, 1);
  assert.equal(st.i_alt, rubrikker.length);
  assert.equal(st.pct, Math.round(100 / rubrikker.length));
  assert.equal(st.niveauer[rubrikker[0].niveau].udfyldt, 1);
  assert.ok(!st.mangler.some((m) => m.id === a));
  assert.equal(st.mangler[0].id, 'aabent-forsvar', 'de vigtigste mangler står først');
});

test('niveauet er medianen, og et modul 3 trin over giver advarsel', () => {
  const m = (id, n) => ({ id, niveau: n, plads: id });
  const mod = [m('a', 1), m('b', 1), m('c', 2), m('d', 5)];
  const r = niveau(['a', 'b', 'c', 'd'], mod);
  assert.equal(r.niveau, 2);
  assert.deepEqual(r.advarsler.map((x) => x.id), ['d']);
  assert.equal(niveau([], mod).niveau, 0);
  assert.equal(niveau(['a', 'c'], mod).advarsler.length, 0);
});

test('to moduler på samme plads giver en konflikt', () => {
  const mod = [{ id: 'x', titel: 'X', plads: '2D', niveau: 3 }, { id: 'y', titel: 'Y', plads: '2D', niveau: 4 }, { id: 'z', titel: 'Z', plads: '1NT', niveau: 1 }];
  const k = konflikter(['x', 'y', 'z'], mod);
  assert.equal(k.length, 1);
  assert.deepEqual(k[0].moduler.sort(), ['x', 'y']);
  assert.equal(konflikter(['x', 'z'], mod).length, 0);
});

test('import afviser ukendte id, lange svar, forkert format og HTML-lignende nøgler', () => {
  const ok = tomtSystem();
  assert.deepEqual(validerSystem(ok, rubrikker, moduler), []);
  assert.ok(validerSystem({ ...ok, format: 'andet' }, rubrikker, moduler).length);
  assert.ok(validerSystem({ ...ok, svar: { 'findes-ikke': 'x' } }, rubrikker, moduler).length);
  assert.ok(validerSystem({ ...ok, moduler: ['findes-ikke'] }, rubrikker, moduler).length);
  assert.ok(validerSystem({ ...ok, svar: { [rubrikker[0].id]: 'x'.repeat(2001) } }, rubrikker, moduler).length);
  assert.ok(validerSystem({ ...ok, svar: { [rubrikker[0].id]: 5 } }, rubrikker, moduler).length);
  assert.ok(validerSystem(null, rubrikker, moduler).length);
});

test('Markdown indeholder svarene, men aldrig rå HTML', () => {
  const s = tomtSystem();
  s.svar[rubrikker[0].id] = '<img src=x onerror=1> tekst';
  const md = tilMarkdown(s, rubrikker);
  assert.match(md, /tekst/);
  assert.doesNotMatch(md, /<img/);
});

test('Bilag A samles af de valgte modulers kort', () => {
  const med = moduler.find((m) => m.kort && kort(m.kort).alert);
  assert.ok(med, 'mindst ét modul med alert');
  const rækker = alerteringer([med.id], moduler, kort);
  assert.ok(rækker.length >= 1);
  assert.equal(alerteringer([], moduler, kort).length, 0);
});
