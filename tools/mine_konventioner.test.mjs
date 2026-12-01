// Enhedstest af assets/mine/ ud over accepttest 1–7 (SPEC-mine-konventioner.md): forudsætningen, der arves gennem naeste,
// dobling og redobling i valideringen, hvis: null og {}, bevidst og afbrydelse.
// Kør fra repoets rod:  node --test tools/mine_konventioner.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { valider, naesteForloeb, foelger } from '../assets/mine/format.js';
import { evaluer, forudsaetning, kompiler, maal } from '../assets/mine/regler.js';
import { delHaender } from '../assets/mine/haender.js';
import { afproev } from '../assets/mine/huljaeger.js';

const laes = (sti) => JSON.parse(readFileSync(new URL(sti, import.meta.url), 'utf8'));
const stayman = () => laes('../data/mine-skabeloner/stayman.json');
const koder = (o) => valider(o).map((f) => f.kode);

// Stayman med tre runder: svarers 2♣, åbners 2♥ og svarers næste melding, hvor forudsætningen arves fra 2♣.
function treRunder() {
  const k = stayman();
  const aabner = k.situationer.find((s) => s.id === 'aabner');
  aabner.regler.find((r) => r.bud === '2♥').naeste = 'svar2';
  k.situationer.push({
    id: 'svar2', auction: naesteForloeb(aabner.auction, '2♥'), rolle: 'Svarer', forudsaetning: null, udenFor: null,
    regler: [{ bud: '4♥', viser: 'Udgang', hvis: { H: [4, null], hp: [10, null] } }, { bud: '3♥', viser: 'Invit', hvis: { H: [4, null] } },
      { bud: '2NT', viser: 'Invit uden fit', hvis: { hp: [null, 9] } }, { bud: '3NT', viser: 'Udgang uden fit', hvis: {} }],
    bevidst: [],
  });
  return k;
}

test('skabelonerne peger videre med naeste, og forløbet følger', () => {
  const k = stayman();
  const [svar, aabner] = k.situationer;
  assert.equal(svar.regler[1].naeste, 'aabner');
  assert.ok(foelger(svar.auction, '2♣', aabner.auction));
  assert.ok(!foelger(svar.auction, '2♦', aabner.auction));
  // Dig og Makker skal bytte plads
  assert.ok(!foelger(svar.auction, '2♣', aabner.auction.map(([p, m]) => [p === 'Dig' ? 'Makker' : p === 'Makker' ? 'Dig' : p, m])));
  assert.deepEqual(koder(treRunder()), []);
});

test('forudsætningen arves fra den samme hånds regel to situationer oppe', () => {
  const k = treRunder();
  const svar = k.situationer[0];
  // Åbners svar har ingen regel med samme hånd i konventionen: kun den skrevne forudsætning
  assert.deepEqual(forudsaetning(k, 'aabner'), { hp: [15, 17], jaevn: true });
  assert.equal(forudsaetning(k, 'svar'), null);
  const arvet = forudsaetning(k, 'svar2');
  const holder = kompiler(arvet);
  // På tilfældige hænder holder den arvede forudsætning netop for de hænder, der melder 2♣ i svaret
  for (const h of delHaender({ froe: 7, antal: 20000 }).haender) {
    assert.equal(holder(maal(h)), evaluer(svar, h).bud === '2♣');
  }
  const r = delHaender({ froe: 7, antal: 500, forudsaetning: arvet });
  assert.equal(r.haender.length, 500);
  assert.ok(r.haender.every((h) => evaluer(svar, h).bud === '2♣'));
});

test('huljægeren deler hænderne i den tredje runde efter den arvede forudsætning', async () => {
  const res = await afproev(treRunder(), { antal: 2000 });
  const s = res.situationer.find((x) => x.id === 'svar2');
  assert.equal(s.antal, 2000);
  assert.equal(s.daekning.hul, 0);
  assert.equal(s.daekning.melding, 1);
});

test('dobling og redobling er kun lovlige mod modpartens bud', () => {
  const k = (auction, bud) => ({ skabelon: 'minekonv/1', id: 'x', situationer: [{ id: 's', auction, regler: [{ bud, hvis: {} }] }] });
  assert.deepEqual(koder(k([['Makker', '1NT'], ['Modstander', 'X'], ['Dig', '?']], 'XX')), []);
  assert.deepEqual(koder(k([['Modstander', '1♥'], ['Makker', 'X'], ['Modstander', 'Pas'], ['Dig', '?']], '1♠')), []);
  assert.deepEqual(koder(k([['Makker', '1NT'], ['Modstander', 'Pas'], ['Dig', '?']], 'X')), ['melding']);
  assert.deepEqual(koder(k([['Makker', '1NT'], ['Modstander', 'XX'], ['Dig', '?']], 'Pas')), ['melding']);
  assert.deepEqual(koder(k([['Modstander', '1♥'], ['Dig', '?']], 'XX')), ['melding']);
  assert.deepEqual(koder(k([['Makker', '1NT'], ['Modstander', '?'], ['Dig', '?']], 'Pas')), ['melding']);
});

test('ugyldige værdier og systemer', () => {
  const k = (hvis) => ({ skabelon: 'minekonv/1', id: 'x', situationer: [{ id: 's', auction: [['Dig', '?']], regler: [{ bud: '1♣', hvis }] }] });
  assert.deepEqual(koder(k({ hp: 8 })), ['vaerdi']);
  assert.deepEqual(koder(k({ toppe: { farve: 'D', af: 3, min: 4 } })), ['graenser']);
  assert.deepEqual(koder(k({ enAf: { farver: ['H', 'X'], laengde: [4, null] } })), ['vaerdi']);
  assert.deepEqual(koder(k({ enten: [{ hp: [5, 3] }, { hcp: [1, 2] }] })), ['graenser', 'ukendt-led']);
  assert.deepEqual(koder(k(null)), []);
  assert.deepEqual(koder({ skabelon: 'minsystem/1', id: 's', konventioner: ['a', 'b', 'a'] }), ['id']);
  assert.deepEqual(koder({ skabelon: 'minsystem/1', konventioner: [] }), ['id']);
  for (const f of valider(k({ hp: 8 }))) assert.ok(f.da && f.en && f.da !== f.en && f.sti);
});

test('hvis: null passer ingen hånd, og hvis: {} passer alle', async () => {
  const k = { skabelon: 'minekonv/1', id: 'x', navn: 'X', situationer: [{ id: 's', auction: [['Dig', '?']],
    regler: [{ bud: '1♣', hvis: null }, { bud: 'Pas', hvis: {} }] }] };
  const s = (await afproev(k, { antal: 1000 })).situationer[0];
  assert.deepEqual(s.regler.map((r) => [r.andel, r.doed, r.udfyldt]), [[0, true, false], [1, false, true]]);
  assert.deepEqual(s.daekning, { melding: 1, hul: 0, udenFor: 0 });
});

test('bevidste huller og overlap står for sig', async () => {
  const k = stayman();
  const svar = k.situationer[0];
  const foer = (await afproev({ ...k, situationer: [svar] }, { antal: 5000 })).situationer[0];
  const stoerst = foer.hulklasser[0];
  svar.bevidst = [{ hul: { hp: stoerst.hp, moenster: stoerst.moenster, lange: stoerst.lange } }];
  assert.deepEqual(koder(k), []);
  const efter = (await afproev({ ...k, situationer: [svar] }, { antal: 5000 })).situationer[0];
  assert.deepEqual(efter.hulBevidst.map((c) => c.tekst), [stoerst.tekst]);
  assert.ok(!efter.hulklasser.some((c) => c.tekst === stoerst.tekst));
  const sum = (l) => l.reduce((a, c) => a + c.andel, 0);
  assert.ok(Math.abs(sum(efter.hulklasser) + efter.hulAndre + sum(efter.hulBevidst) - efter.daekning.hul) < 1e-12);
  const o = laes('./fixtures/mine/overlap.json');
  o.situationer[0].bevidst = [{ overlap: ['2♥', '2♣'] }];
  const r = (await afproev(o, { antal: 5000 })).situationer[0];
  assert.deepEqual(r.overlap.filter((x) => x.bevidst).map((x) => x.bud), [['2♣', '2♥']]);
});

test('hulklassens tekst på dansk og engelsk', async () => {
  const s = (await afproev(stayman(), { antal: 5000 })).situationer[0];
  for (const c of s.hulklasser) {
    assert.match(c.tekst, /^\d-\d-\d-\d med .+, \d+(–\d+|\+) hp$/);
    assert.match(c.tekstEn, /^\d-\d-\d-\d with .+, \d+(–\d+|\+) HCP$/);
  }
});

test('afprøvningen kan afbrydes', async () => {
  const styring = new AbortController();
  styring.abort(new Error('stop'));
  const m = laes('../data/mine-skabeloner/multi-2ru.json');
  await assert.rejects(afproev(m, { antal: 50000, maksForsoeg: 1000000, signal: styring.signal, fremdrift: () => {} }));
});
