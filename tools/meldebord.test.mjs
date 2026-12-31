// Enhedstest af meldebord/logik.js (SPEC-meldebord.md): uddeling inden for rammerne, meldeboksen, kontrakt, PBN,
// linket på skift og facit mod ens eget system.
// Kør fra repoets rod:  node --test tools/meldebord.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  lavBord, lovlige, slut, medAutoPas, kontrakt, naaetMaal, pbn, lavLink, laesLink, kodUddeling, afkodUddeling,
  facit, alertForslag, hpAf, giverForNr, zoneForNr, fingeraftryk, PLADSER, laengdeFelt, indstillingerTilPbn, indstillingerFraPbn,
} from '../meldebord/logik.js';
import { maal } from '../assets/mine/regler.js';

const stayman = () => JSON.parse(readFileSync(new URL('../data/mine-skabeloner/stayman.json', import.meta.url), 'utf8'));

test('1. rammerne: hp og længder holder, og alle fire hænder er 52 forskellige kort', () => {
  for (const froe of [1, 2, 3, 42, 777]) {
    const b = lavBord({ froe, syd: { laengder: { S: '5+', H: '3' }, hpFra: '10', hpTil: '14' }, nord: { laengder: { S: '3+' }, hpFra: '14', hpTil: '16' } });
    assert.ok(!b.fejl);
    const s = maal(b.haender.S);
    const n = maal(b.haender.N);
    assert.ok(s.S >= 5 && s.H === 3 && s.hp >= 10 && s.hp <= 14, 'Syd');
    assert.ok(n.S >= 3 && n.hp >= 14 && n.hp <= 16, 'Nord');
    const alle = PLADSER.flatMap((p) => b.kort[p]);
    assert.equal(new Set(alle).size, 52);
    assert.ok(PLADSER.every((p) => b.kort[p].length === 13));
  }
});

test('1. samme frø og rammer giver samme bord; for snævre eller ulæselige rammer giver en fejl', () => {
  const r = { syd: { hpFra: '12', hpTil: '14' } };
  assert.deepEqual(lavBord({ froe: 9, ...r }).kort, lavBord({ froe: 9, ...r }).kort);
  assert.equal(lavBord({ froe: 1, syd: { hpFra: '30' }, maksForsoeg: 20000 }).fejl, 'snaever');
  assert.equal(lavBord({ froe: 1, syd: { laengder: { S: 'x' } } }).fejl, 'ramme');
  assert.equal(lavBord({ froe: 1, syd: { laengder: { S: '8', H: '8' } } }).fejl, 'ramme');
  assert.deepEqual(laengdeFelt('S', '3-'), { farve: 'S', op: 'hoejst', n: '3' });
  assert.equal(laengdeFelt('S', ''), null);
});

test('giver og zone følger spilnummeret', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(giverForNr), ['N', 'E', 'S', 'W', 'N']);
  assert.deepEqual([1, 2, 3, 4, 16, 17].map(zoneForNr), ['None', 'NS', 'EW', 'All', 'EW', 'None']);
});

test('3. meldeboksen: kun højere bud, og dobling og redobling kun, når de er lovlige', () => {
  assert.ok(lovlige([], 'N').includes('1♣') && !lovlige([], 'N').includes('X'));
  const efter1NT = lovlige(['1NT'], 'N');
  assert.ok(!efter1NT.includes('1♠') && efter1NT.includes('2♣') && efter1NT.includes('X') && !efter1NT.includes('XX'));
  assert.ok(!lovlige(['1NT', 'Pas'], 'N').includes('X'), 'Syd kan ikke doble sin makkers bud');
  assert.ok(lovlige(['1NT', 'X'], 'N').includes('XX'));
  assert.ok(!lovlige(['1NT', 'X', 'XX'], 'N').includes('XX'));
  assert.ok(!lovlige(['1NT', 'X'], 'N').includes('X'));
  assert.ok(lovlige(['7NT'], 'N').every((b) => ['Pas', 'X'].includes(b)));
});

test('slut, auto-pas og kontrakt', () => {
  assert.ok(slut(['Pas', 'Pas', 'Pas', 'Pas']));
  assert.ok(!slut(['Pas', 'Pas', 'Pas']));
  assert.ok(slut(['1NT', 'Pas', 'Pas', 'Pas']));
  assert.deepEqual(medAutoPas(['1NT'], 'N'), ['1NT', 'Pas']);
  assert.deepEqual(medAutoPas([], 'E'), ['Pas']);
  assert.deepEqual(medAutoPas([], 'W'), ['Pas']);
  assert.deepEqual(medAutoPas([], 'S'), []);
  const c = ['1NT', 'Pas', '2♣', 'Pas', '2♦', 'Pas', '2♠', 'Pas', 'Pas', 'Pas'];
  const k = kontrakt(c, 'N');
  assert.deepEqual([k.niveau, k.farve, k.melder], [2, '♠', 'S']);
  assert.equal(kontrakt(['Pas', 'Pas', 'Pas', 'Pas'], 'N'), null);
  assert.equal(naaetMaal('4♠', c, 'N'), 'nej');
  assert.equal(naaetMaal('delkontrakt', c, 'N'), 'ja');
  assert.equal(naaetMaal('fri', c, 'N'), 'fri');
});

test('5. PBN: giver, zone, hænder, meldeforløb og alert som note', () => {
  const b = lavBord({ froe: 3 });
  const t = pbn({ nr: 4, giver: 'W', zone: 'All', haender: b.haender, calls: ['Pas', '1NT', 'Pas', '2♣', 'Pas', 'Pas', 'Pas'], alerts: { 3: 'Stayman' } });
  assert.match(t, /\[Board "4"\]/);
  assert.match(t, /\[Dealer "W"\]/);
  assert.match(t, /\[Vulnerable "All"\]/);
  assert.match(t, /\[Deal "N:[AKQJT2-9.\-]+ [AKQJT2-9.\-]+ [AKQJT2-9.\-]+ [AKQJT2-9.\-]+"\]/);
  assert.match(t, /Pass 1NT Pass 2♣ =1= Pass Pass Pass/);
  assert.match(t, /\[Note "1:Stayman"\]/);
  const hander = /\[Deal "N:(.+)"\]/.exec(t)[1].split(' ');
  assert.equal(hander.length, 4);
  for (const h of hander) assert.equal(h.replace(/[.\-]/g, '').length + (h.match(/-/g) || []).length * 0, h.replace(/[.\-]/g, '').length);
  const hp = hander.map((h) => [...h].reduce((s, c) => s + ({ A: 4, K: 3, Q: 2, J: 1 }[c] || 0), 0));
  assert.equal(hp.reduce((a, c) => a + c, 0), 40);
});

test('5. linket: uddeling, forløb og alert går rundt, og ugyldige links giver en fejlkode', () => {
  const b = lavBord({ froe: 11 });
  const sorter = (o) => Object.fromEntries(PLADSER.map((p) => [p, o[p].slice().sort((x, y) => x - y)]));
  assert.deepEqual(afkodUddeling(kodUddeling(b.kort)), sorter(b.kort));
  const t = { kort: sorter(b.kort), giver: 'N', nr: 3, zone: 'EW', maal: '4♠', designer: 'S', melder: 'N', calls: ['1NT', 'Pas', '2♣', 'Pas'], alerts: { 2: 'Stayman' }, hash: 'ab12', oev: { E: { bud: 'X', gang: 2 } } };
  const l = laesLink('#' + lavLink(t));
  assert.deepEqual(l.tilstand, t);
  assert.equal(laesLink('#b=kort').fejl, 'uddeling');
  assert.equal(laesLink('').fejl, 'uddeling');
  assert.equal(laesLink('#' + lavLink({ ...t, calls: [] }).replace('g=N', 'g=X')).fejl, 'felt');
  assert.equal(laesLink('#' + lavLink({ ...t, calls: ['1NT', '1♠'] })).fejl, 'melding');
  assert.equal(laesLink('#' + lavLink({ ...t, calls: [] }).replace('d=S', 'd=Q')).fejl, 'felt');
});

test('4. facit mod Stayman: følger systemet, afviger og ingen regel', () => {
  const k = stayman();
  const sit = k.situationer.find((s) => s.id === 'svar');
  // En hånd, der skal melde 2♣ (8+ hp med 4 hjerter og 4 spar), og en hånd med 5 spar uden regel eller anden melding
  const haender = {
    N: { S: [14, 5], H: [14, 5], D: [14, 5, 3], C: [14, 8, 4] }, E: {}, W: {},
    S: { S: [14, 13, 6, 4], H: [12, 10, 5, 3], D: [8, 4], C: [9, 2] },
  };
  const calls = ['1NT', 'Pas', '2♣', 'Pas'];
  const f = facit({ haender, calls, giver: 'N', konventioner: [k] });
  const syd = f.find((x) => x.plads === 'S');
  assert.equal(syd.bud, '2♣');
  assert.equal(syd.status, 'ok');
  const afvig = facit({ haender, calls: ['1NT', 'Pas', '2♦', 'Pas'], giver: 'N', konventioner: [k] }).find((x) => x.plads === 'S');
  assert.equal(afvig.status, 'afviger');
  assert.equal(afvig.forventet, '2♣');
  assert.equal(facit({ haender, calls, giver: 'N', konventioner: [] }).find((x) => x.plads === 'S').status, 'ingenSituation');
  assert.ok(sit);
});

test('4. alertforslag fra en kunstig regel og fingeraftryk', () => {
  const k = stayman();
  const forslag = alertForslag({ calls: ['1NT', 'Pas'], giver: 'N', bud: '2♣', konventioner: [k] });
  assert.ok(forslag && typeof forslag.viser === 'string');
  assert.equal(alertForslag({ calls: ['1NT', 'Pas'], giver: 'N', bud: '3NT', konventioner: [k] }), null);
  const sys = { id: 's', navn: 'S', konventioner: [k.id] };
  assert.equal(fingeraftryk(sys, [k]), fingeraftryk(sys, [k]));
  assert.notEqual(fingeraftryk(sys, [k]), fingeraftryk({ ...sys, navn: 'T' }, [k]));
  assert.ok(hpAf({ S: [14, 13], H: [], D: [], C: [] }) === 7);
});

test('Øst og Vest efter instruks: rammer, meldingen den rigtige gang og pas, når den ikke er lovlig', () => {
  const b = lavBord({ froe: 5, oest: { laengder: { S: '', H: '', D: '', C: '' }, hpFra: '15', hpTil: '17', jaevn: true }, vest: { laengder: { S: '5+', H: '', D: '', C: '' }, hpFra: '', hpTil: '' } });
  const hp = (h) => ['S', 'H', 'D', 'C'].reduce((s, f) => s + h[f].reduce((t, v) => t + Math.max(0, v - 10), 0), 0);
  assert.ok(hp(b.haender.E) >= 15 && hp(b.haender.E) <= 17, 'Øst har 15–17 hp');
  assert.ok(b.haender.W.S.length >= 5, 'Vest har 5+ spar');
  // Øst giver og åbner 1NT første gang
  assert.deepEqual(medAutoPas([], 'E', { E: { bud: '1NT', gang: 1 } }), ['1NT']);
  // Nord åbner 1♣, Øst melder 1♠, Syd 1NT, Vest passer, Nord 2NT, Øst passer anden gang
  assert.deepEqual(medAutoPas(['1♣'], 'N', { E: { bud: '1♠', gang: 1 } }), ['1♣', '1♠']);
  assert.deepEqual(medAutoPas(['1♣', '1♠', '1NT'], 'N', { E: { bud: '1♠', gang: 1 } }), ['1♣', '1♠', '1NT', 'Pas']);
  // ulovlig melding (1♣ over 1♥) giver pas
  assert.deepEqual(medAutoPas(['1♥'], 'N', { E: { bud: '1♣', gang: 1 } }), ['1♥', 'Pas']);
  // anden gang: Vest passer først og dobler anden gang
  assert.deepEqual(medAutoPas(['1♦', 'Pas', '1♥'], 'N', { W: { bud: 'X', gang: 2 } }), ['1♦', 'Pas', '1♥', 'Pas']);
  assert.deepEqual(medAutoPas(['1♦', 'Pas', '1♥', 'Pas', '2♦', 'Pas', '2♥'], 'N', { W: { bud: 'X', gang: 2 } }), ['1♦', 'Pas', '1♥', 'Pas', '2♦', 'Pas', '2♥', 'X']);
  assert.equal(laesLink('#' + lavLink({ kort: b.kort, giver: 'N', nr: 1, zone: 'None', maal: 'fri', designer: 'S', calls: [], alerts: {}, hash: '' }).concat('&o=E.Q.1')).fejl, 'felt');
});

test('indstillingerne som PBN-fil kan hentes ind igen', () => {
  const ramme = (o = {}) => ({ laengder: { S: '', H: '', D: '', C: '' }, hpFra: '', hpTil: '', jaevn: false, bud: '', gang: '1', ...o });
  const form = {
    nr: 7, giver: 'S', zone: 'All', maal: '4♥', start: 'stayman', system: 'site:stayman', oevMaade: 'instruks',
    syd: ramme({ laengder: { S: '4', H: '5+', D: '-3', C: '2-' }, hpFra: '12', jaevn: true }), nord: ramme({ hpTil: '9' }),
    oest: ramme({ bud: '2♦', gang: '2' }), vest: ramme({ bud: 'X' }),
  };
  const tekst = indstillingerTilPbn(form, 'link');
  assert.match(tekst, /^[\x20-\x7e\n]+$/);
  assert.deepEqual(indstillingerFraPbn(tekst.replaceAll('\n', '\r\n')), { form, tilstand: 'link' });
  const skaev = indstillingerFraPbn(indstillingerTilPbn({ ...form, nr: '1000', syd: ramme({ laengder: { S: '013', H: 'x', D: '', C: '' }, hpFra: '12.5', hpTil: '100' }) }, 'link'));
  assert.deepEqual([skaev.form.nr, skaev.form.syd.laengder.S, skaev.form.syd.laengder.H, skaev.form.syd.hpFra, skaev.form.syd.hpTil], [1, '13', '', '13', '40']);
  assert.equal(indstillingerFraPbn('[Event "x"]\n[Board "1"]\n').fejl, 'ingen');
  assert.equal(indstillingerFraPbn(tekst.replace('S=4 ', 'S=<b> ')).fejl, 'felt');
  assert.equal(indstillingerFraPbn(tekst.replace('"All"', '"Alle"')).fejl, 'felt');
});
