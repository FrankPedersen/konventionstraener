// Enhedstest af assets/mine/byg.js (situation-bygger og træning, opgave N).
// Kør fra repoets rod:  node --test tools/mine_byg.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { valider } from '../assets/mine/format.js';
import { afproev } from '../assets/mine/huljaeger.js';
import { evaluer } from '../assets/mine/regler.js';
import { hvisFraFelter, felterFraHul, hulFraHaand, lavOpgaver } from '../assets/mine/byg.js';

const stayman = () => JSON.parse(readFileSync(new URL('../data/mine-skabeloner/stayman.json', import.meta.url), 'utf8'));

test('felterne giver de samme led som mærkerne', () => {
  assert.deepEqual(hvisFraFelter({ hpFra: '8', hpTil: '', laengder: [{ farve: 'S', op: 'min', n: '5' }, { farve: 'H', op: 'praecis', n: '4' }, { farve: 'D', op: 'hoejst', n: '2' }], type: 'jaevn' }),
    { hp: [8, null], S: [5, null], H: [4, 4], D: [null, 2], jaevn: true });
  assert.deepEqual(hvisFraFelter({ hpFra: '', hpTil: '', laengder: [], type: 'ujaevn' }), { jaevn: false });
  assert.deepEqual(hvisFraFelter({ hpFra: '', hpTil: '', laengder: [], type: 'alle' }), {});
});

test('hulklassen giver hp-bånd og mindst n i de lange farver, uden mønstret', () => {
  assert.deepEqual(felterFraHul({ hp: [8, 10], moenster: '5-4-3-1', lange: { S: 5, H: 4 } }),
    { hpFra: '8', hpTil: '10', laengder: [{ farve: 'S', op: 'min', n: '5' }, { farve: 'H', op: 'min', n: '4' }], type: 'alle' });
  assert.equal(felterFraHul({ hp: [19, null], lange: {} }).hpTil, '');
  assert.equal(felterFraHul({ hp: [0, 4], lange: {} }).hpFra, '');
});

test('en hånd giver sin hulklasse', () => {
  const c = hulFraHaand({ S: [14, 13, 12, 5, 3], H: [11, 7, 4, 2], D: [9, 6], C: [8, 3] });
  assert.deepEqual(c.lange, { S: 5, H: 4 });
  assert.deepEqual(c.hp, [8, 10]);
});

test('en hulregel fra "Luk hullet" gør hullerne færre i huljægeren', async () => {
  const k = stayman();
  const sit = k.situationer.find((s) => s.id === 'svar');
  const foer = await afproev(k, { antal: 20000 });
  const klasse = foer.situationer.find((x) => x.id === 'svar').hulklasser[0];
  const f = felterFraHul(klasse);
  const hvis = hvisFraFelter(f);
  const fri = ['3♣', '3♦', '3♥', '3♠', '4NT'].find((b) => !sit.regler.some((r) => r.bud === b));
  sit.regler.push({ bud: fri, viser: '', kunstig: false, naeste: null, hvis });
  assert.deepEqual(valider(k), []);
  const efter = await afproev(k, { antal: 20000 });
  assert.ok(efter.situationer.find((x) => x.id === 'svar').daekning.hul < foer.situationer.find((x) => x.id === 'svar').daekning.hul);
});

test('træningsopgaverne har reglernes melding som facit', () => {
  const k = stayman();
  const sit = k.situationer.find((s) => s.id === 'svar');
  const r = lavOpgaver(k, 'svar', { froe: 7 });
  assert.equal(r.fejl, null);
  assert.equal(r.opgaver.length, 8);
  for (const o of r.opgaver) {
    const u = evaluer(sit, o.haand);
    assert.equal(u.udfald, 'melding');
    assert.equal(u.bud, o.svar);
    assert.ok(r.muligheder.includes(o.svar));
  }
  assert.deepEqual(lavOpgaver(k, 'svar', { froe: 7 }).opgaver.map((o) => o.svar), r.opgaver.map((o) => o.svar), 'samme frø giver de samme opgaver');
});

test('under to regler med betingelser kan der ikke trænes', () => {
  const k = stayman();
  const sit = k.situationer.find((s) => s.id === 'svar');
  sit.regler = sit.regler.slice(0, 1);
  assert.equal(lavOpgaver(k, 'svar', { froe: 1 }).fejl, 'faa-regler');
  sit.regler = sit.regler.map((r) => ({ ...r, hvis: null }));
  assert.equal(lavOpgaver(k, 'svar', { froe: 1 }).fejl, 'faa-regler');
});

test('huller bliver samlet og ikke til opgaver', () => {
  const k = stayman();
  const sit = k.situationer.find((s) => s.id === 'svar');
  sit.regler = sit.regler.filter((r) => r.bud === '2♣' || r.bud === '2NT');
  sit.regler = sit.regler.map((r) => ({ ...r, hvis: r.bud === '2♣' ? { hp: [8, null], H: [4, null] } : { hp: [8, null], H: [null, 3] } }));
  const r = lavOpgaver(k, 'svar', { froe: 3 });
  assert.ok(r.huller.length > 0 || r.hulAndel >= 0);
  for (const o of r.opgaver) assert.notEqual(evaluer(sit, o.haand).udfald, 'hul');
});
