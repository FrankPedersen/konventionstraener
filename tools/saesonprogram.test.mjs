// node --test tools/saesonprogram.test.mjs  (docs/specs/SPEC-saesonprogram.md)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as K from '../assets/saesonprogram-kerne.mjs';
import { TABEL, TOSPALTER } from './saesonprogram-eksempler.mjs';

const idag = '2026-12-28';
const onsdag = (ekstra = {}) => ({ ...K.tomKladde(), ugedag: 2, start: '2026-09-02', slut: '2027-04-28', ...ekstra });

test('påske, helligdage og ugenumre', () => {
  assert.equal(K.paaske(2027), '2027-03-28');
  assert.equal(K.paaske(2026), '2026-04-05');
  assert.equal(K.helligdag('2027-05-06'), 'Kristi himmelfartsdag');
  assert.equal(K.helligdag('2026-12-24'), 'Juleaften');
  assert.equal(K.helligdag('2027-04-23'), '');
  assert.equal(K.isoUge('2026-10-14'), 42);
  assert.equal(K.isoUge('2027-02-17'), 7);
  assert.equal(K.isoUge('2027-01-01'), 53);
  assert.equal(K.ugedag('2027-03-29'), 0);
});

test('uge 42 og 7 lukker 14. okt. og 17. feb. for en onsdagsklub', () => {
  const k = onsdag({ ferier: { u42: true, u7: true, u8: false, paaske: false } });
  assert.deepEqual(K.poster(k).filter((p) => p.slags === 'luk').map((p) => [p.dato, p.navn]),
    [['2026-10-14', 'Efterårsferie – ingen bridge'], ['2027-02-17', 'Vinterferie – ingen bridge']]);
});

test('påske lukker 22. og 29. marts 2027 for en mandagsklub', () => {
  const k = onsdag({ ugedag: 0, ferier: { u42: false, u7: false, u8: false, paaske: true } });
  assert.deepEqual(K.spilledage(k).filter((d) => K.lukketNavn(k, d)), ['2027-03-22', '2027-03-29']);
});

test('torsdagsklub spørges om 24. og 31. dec. og 6. maj', () => {
  const k = onsdag({ ugedag: 3, start: '2026-09-03', slut: '2027-05-27' });
  for (const d of ['2026-12-24', '2026-12-31', '2027-05-06']) assert.ok(K.uafklarede(k).includes(d), d);
  k.hellig['2027-05-06'] = 'lukket';
  assert.equal(K.lukketNavn(k, '2027-05-06'), 'Kristi himmelfartsdag');
});

test('årstal for datoer uden år', () => {
  const s = ['2026-09-02', '2027-04-28', idag];
  assert.deepEqual(K.findAar({ dag: 6, mnd: 1 }, ...s), { dato: '2027-01-06', to: false });
  assert.deepEqual(K.findAar({ dag: 6, mnd: 1, aar: 2026 }, ...s), { dato: '2026-01-06', to: false });
  assert.deepEqual(K.findAar({ dag: 20, mnd: 8 }, ...s), { dato: '2026-08-20', to: false });
  assert.equal(K.findAar({ dag: 5, mnd: 9 }, '2026-09-01', '2027-09-30', idag).to, true);
  assert.equal(K.findAar({ dag: 1, mnd: 10 }, '', '', idag).dato, '2026-10-01');
  assert.equal(K.findAar({ dag: 1, mnd: 2 }, '', '', idag).dato, '2027-02-01');
});

test('tabel med beskrivelser læses ind i rigtig rækkefølge', () => {
  const r = K.indsaet(K.tomKladde(), TABEL, idag);
  assert.deepEqual(r.fejl, []);
  assert.equal(r.sat, 'alt');
  assert.deepEqual([r.kladde.ugedag, r.kladde.start, r.kladde.slut], [2, '2026-09-02', '2027-04-28']);
  const p = K.poster(r.kladde).filter((x) => x.slags !== 'tom');
  assert.deepEqual(p.map((x) => x.dato), [...p.map((x) => x.dato)].sort());
  assert.equal(p.length, r.antal);
  assert.equal(p.find((x) => x.dato === '2026-10-14').slags, 'luk');
});

test('to datokolonner deles, og datoer uden turnering udelades', () => {
  const r = K.indsaet(onsdag({ ugedag: 0, start: '2026-08-31', slut: '2027-05-31' }), TOSPALTER, idag);
  assert.deepEqual(r.fejl, []);
  const d = Object.keys(r.kladde.aftener).sort();
  assert.ok(d.length > 10);
  assert.equal(r.kladde.aftener['2026-09-07'], 'Parturnering 1 – 1/3');
  assert.equal(r.kladde.aftener['2027-01-04'], 'Holdturnering 1/3');
});

test('ulæselig linje meldes, og datoer uden for sæsonen lægges ikke ind', () => {
  const r = K.indsaet(onsdag(), '9. sep.\tParturnering\nhvad er det her\n12. aug. 2026\tSommerbridge\n3. sep.\tKlubkamp', idag);
  assert.deepEqual(r.fejl, ['hvad er det her']);
  assert.deepEqual(r.udenfor.map((p) => p.dato), ['2026-08-12']);
  assert.deepEqual(r.andredage, ['2026-09-03']);
});

test('serier samles til én form, og tal gives efter første gang', () => {
  const k = onsdag({ aftener: { '2026-09-02': 'Parturnering 1 – 1/3', '2026-09-09': 'Parturnering 1 – 2/3', '2026-09-16': 'Holdturnering (1 af 3)', '2026-09-23': 'Enkeltmand' } });
  const f = K.former(K.poster(k));
  assert.deepEqual(f.map((x) => x.navn), ['Parturnering', 'Holdturnering', 'Enkeltmand']);
  const n = K.nummerer(f);
  assert.deepEqual(n.liste.map((x) => [x.tal, x.navn]), [[1, 'Parturnering'], [2, 'Holdturnering'], [3, 'Enkeltmand']]);
  assert.equal(K.former(K.poster(k), { enkeltmand: 'Egen tekst.' })[2].tekst, 'Egen tekst.');
});

test('filen: rundtur, og alt ukendt afvises', () => {
  const k = K.indsaet(K.tomKladde(), TABEL, idag).kladde;
  assert.deepEqual(K.fraFil(K.tilFil(k)), k);
  const med = (ret) => { const d = JSON.parse(K.tilFil(k)); ret(d); return K.fraFil(JSON.stringify(d)); };
  assert.equal(med((d) => { d.version = 2; }), null);
  assert.equal(med((d) => { d.kladde.ukendt = 1; }), null);
  assert.equal(med((d) => { d.ukendt = 1; }), null);
  assert.equal(med((d) => { d.kladde.andre = [{ dato: 'x', navn: 'a' }]; }), null);
  assert.equal(med((d) => { d.kladde.aftener = { '2026-09-02': 5 }; }), null);
  assert.equal(med((d) => { d.kladde.ugedag = 9; }), null);
  assert.equal(K.fraFil('ikke json'), null);
  assert.equal(K.fraFil(`${K.tilFil(k)}${' '.repeat(K.MAKS_BYTES)}`), null);
});

test('ny sæson beholder overskrift, ugedag, forklaringer og visning', () => {
  const k = onsdag({ titel: 'T', forklaringer: { par: 'x' }, visning: 'kalender', aftener: { '2026-09-02': 'Par' }, ferier: { u42: true, u7: false, u8: false, paaske: false } });
  const n = K.nySaeson(k);
  assert.deepEqual([n.titel, n.ugedag, n.forklaringer.par, n.visning, n.start, n.slut, n.ferier.u42, Object.keys(n.aftener).length], ['T', 2, 'x', 'kalender', '', '', false, 0]);
});

test('kalenderen går fra første til sidste måned, fem pr. side', () => {
  const s = K.kalenderSider(K.poster(onsdag()), onsdag());
  assert.deepEqual(s.map((x) => x.length), [5, 3]);
  assert.deepEqual([s[0][0], s[1][2]], [{ aar: 2026, mnd: 9 }, { aar: 2027, mnd: 4 }]);
});

test('almindelige ord efter et tal er ikke datoer, og 2/9 læses kun først på linjen', () => {
  assert.deepEqual(K.laesListe('4 novice par').poster, []);
  assert.deepEqual(K.laesListe('8 separate borde').poster, []);
  assert.deepEqual(K.laesListe('2/9\tParturnering\n9.9. Barometer').poster.map((p) => [p.dag, p.mnd, p.navn]), [[2, 9, 'Parturnering'], [9, 9, 'Barometer']]);
  assert.deepEqual(K.laesListe('16. sept.\t1/3').poster.map((p) => [p.dag, p.mnd, p.navn]), [[16, 9, '1/3']]);
});

test('valgt startdato og ugedag bevares, når en liste lægges ind', () => {
  const r = K.indsaet({ ...K.tomKladde(), ugedag: 3, start: '2027-09-02' }, '9. sep.\tPar\n16. sep.\tHold', idag);
  assert.deepEqual([r.kladde.ugedag, r.kladde.start, r.kladde.slut], [3, '2027-09-02', '2027-09-16']);
});

test('lange tekster afkortes, så kladden altid kan læses igen', () => {
  const k = K.indsaet(K.tomKladde(), `2. sep.\t${'n'.repeat(500)}\t${'b'.repeat(3000)}`, idag).kladde;
  assert.ok(K.fraFil(K.tilFil(k)));
});

test('holdturnering med imp får holdteksten', () => {
  assert.equal(K.indbygget('Holdturnering med imp-beregning'), K.INDBYGGEDE.hold);
});

test('forslag udfylder kun tomme spilleaftener, og teksten har program og forklaringer', () => {
  const k = onsdag({ aftener: { '2026-09-02': 'Sæsonstart' }, ferier: { u42: true, u7: false, u8: false, paaske: false } });
  const r = K.foreslaa(k, 'social');
  assert.equal(r.kladde.aftener['2026-09-02'], 'Sæsonstart');
  assert.equal(r.kladde.aftener['2026-10-14'], undefined);
  assert.equal(K.poster(r.kladde).filter((p) => p.slags === 'tom').length, 0);
  assert.equal(r.kladde.aftener['2026-09-09'], 'Parturnering (1 af 3)');
  assert.match(K.somTekst(r.kladde), /9\. sep\. 2026: Parturnering \(1 af 3\)[\s\S]*Turneringsformerne/);
});
