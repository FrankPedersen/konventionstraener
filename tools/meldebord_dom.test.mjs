// Accepttest for SPEC-meldebord-dom.md: pointtabellen og dommen med den rigtige wasm. node --test tools/meldebord_dom.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { point, bedste, dom, kunPas, andreFordelinger, hjemI, ddsPbn, loesStik } from '../meldebord/dom.js';

const lav = createRequire(import.meta.url)('../meldebord/dds/compiled.js');
const dds = await lav();
dds._dds_init();
const stik = (kort, farve, melder) => loesStik(dds, ddsPbn(kort), farve, melder);

const k = (niveau, farve, dobling = 0) => ({ niveau, farve, dobling });

test('point efter tabellen', () => {
  for (const [kontrakt, n, zone, forventet] of [
    [k(1, 'NT'), 7, false, 90], [k(3, 'NT'), 9, false, 400], [k(3, 'NT'), 10, true, 630], [k(4, '♠'), 10, false, 420],
    [k(4, '♥'), 11, true, 650], [k(5, '♦'), 11, false, 400], [k(2, '♣'), 9, false, 110], [k(6, '♠'), 12, false, 980],
    [k(6, 'NT'), 12, true, 1440], [k(7, '♠'), 13, true, 2210], [k(7, '♣'), 13, false, 1440],
    [k(2, '♠', 1), 8, false, 470], [k(1, 'NT', 1), 8, false, 280], [k(2, '♥', 1), 9, true, 870], [k(1, '♣', 2), 7, false, 230],
    [k(4, '♠'), 9, false, -50], [k(4, '♠'), 8, true, -200], [k(3, 'NT', 1), 8, false, -100], [k(3, 'NT', 1), 5, false, -800],
    [k(3, 'NT', 1), 6, true, -800], [k(3, 'NT', 2), 7, true, -1000], [k(3, 'NT', 2), 5, false, -1600],
  ]) assert.equal(point(kontrakt, n, zone), forventet, `${JSON.stringify(kontrakt)} ${n} ${zone}`);
});

const tom = { N: 6, S: 6 };

test('bedste kontrakt: laveste trin pr. benævnelse, lige gode nævnes begge, og intet hjem er pas', () => {
  const b = bedste({ '♣': tom, '♦': { N: 11, S: 11 }, '♥': tom, '♠': tom, NT: { N: 8, S: 9 } }, false);
  assert.equal(b.score, 400);
  assert.deepEqual(b.liste.map((x) => [x.niveau, x.farve, x.melder]), [[5, '♦', 'S'], [3, 'NT', 'S']]);
  assert.deepEqual(bedste({ '♣': tom, '♦': tom, '♥': tom, '♠': tom, NT: tom }, true), { score: 0, liste: [] });
});

// Nord har alle spar, Øst alle hjerter, Syd alle ruder, Vest alle klør.
const farve = (f) => Array.from({ length: 13 }, (_, i) => f * 13 + i);
const BORD = { N: farve(0), E: farve(1), S: farve(2), W: farve(3) };

test('wasm: spilførerens stik', () => {
  assert.equal(stik(BORD, '♠', 'N'), 13);
  assert.equal(stik(BORD, '♥', 'N'), 0);
  assert.equal(stik(BORD, '♥', 'E'), 13);
  assert.equal(stik(BORD, 'NT', 'S'), 0);
});

test('dommen over egen og modstandernes kontrakt', async () => {
  const d = await dom({ kort: BORD, calls: ['4♠', 'Pas', 'Pas', 'Pas'], giver: 'N', zone: 'NS' }, stik);
  assert.equal(d.stik, 13);
  assert.equal(d.score, 710);
  assert.deepEqual(d.bedste.liste.map((x) => `${x.niveau}${x.farve}${x.melder}`), ['7♠S']);
  assert.equal(d.forskel, 2210 - 710);
  const e = await dom({ kort: BORD, calls: ['Pas', '4♥', 'Pas', 'Pas', 'Pas'], giver: 'N', zone: 'None' }, stik);
  assert.equal(e.score, -510);
  const p = await dom({ kort: BORD, calls: ['Pas', 'Pas', 'Pas', 'Pas'], giver: 'N', zone: 'None' }, stik);
  assert.deepEqual([p.kontrakt, p.score], [null, 0]);
});

test('de andre fordelinger er de samme hver gang og lader Nord og Syd være', async () => {
  assert.equal(kunPas(['1♠', 'Pas', '2♠', 'Pas'], 'N'), true);
  assert.equal(kunPas(['1♠', 'X'], 'N'), false);
  assert.equal(kunPas(['1♥', 'Pas'], 'E'), false);
  const a = andreFordelinger(BORD);
  assert.deepEqual(a, andreFordelinger(BORD));
  assert.equal(a.length, 20);
  for (const b of a) assert.equal(new Set([...b.N, ...b.E, ...b.S, ...b.W]).size, 52);
  assert.equal(await hjemI({ niveau: 7, farve: '♠', melder: 'N' }, a.slice(0, 3), stik), 3);
});
