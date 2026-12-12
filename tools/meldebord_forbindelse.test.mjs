// Enhedstest af meldebord/forbindelse.js (SPEC-meldebord.md, session 2): vært og gæst over et falsk PeerJS-net.
// Kør fra repoets rod:  node --test tools/meldebord_forbindelse.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lavBord, medAutoPas, slut } from '../meldebord/logik.js';
import { Vaert, Gaest, lavRumkode, gyldigKode, renKode, renNavn, gyldigFraVaert, gaestTilstand, bordBesked } from '../meldebord/forbindelse.js';
import { lavFalskNet } from './falsk-peer.mjs';

const vent = (ms) => new Promise((r) => setTimeout(r, ms));
const venterPaa = async (f, ms = 3000) => { const s = Date.now(); while (!f()) { if (Date.now() - s > ms) throw new Error('ventede forgæves'); await vent(10); } };

function nytBord(giver = 'N') {
  const b = lavBord({ froe: 123, syd: { hpFra: '10', hpTil: '14' }, nord: { hpFra: '15', hpTil: '17' } });
  return { kort: b.kort, giver, nr: 1, zone: 'None', maal: '3NT', designer: 'S', calls: medAutoPas([], giver), alerts: {}, hash: 'ab' };
}

function par(kanal) {
  const net = lavFalskNet(kanal);
  const kode = lavRumkode();
  const v = { t: nytBord(), status: [], ting: [] };
  const g = { t: null, status: [], beskeder: [] };
  v.vaert = new Vaert({ net, kode, navn: 'Designer', hent: () => v.t, saet: (t) => { v.t = t; }, status: (s, d) => v.status.push(d ? `${s}:${d}` : s) }).start();
  const lavGaest = (navn = 'Makker') => new Gaest({ net, kode, navn, hent: () => g.t, status: (s, d) => g.status.push(d ? `${s}:${d}` : s),
    besked: (d) => { g.beskeder.push(d); if (d.t === 'bord') g.t = gaestTilstand(d); else g.t = { ...g.t, calls: d.calls, alerts: d.alerts, ...(d.t === 'slut' ? { kort: d.kort, maal: d.maal } : {}) }; } }).start();
  return { net, kode, v, g, lavGaest };
}

test('rumkoden har 8 tegn uden tvetydige tegn', () => {
  for (let i = 0; i < 200; i++) { const k = lavRumkode(); assert.ok(gyldigKode(k), k); assert.ok(!/[01OIL]/.test(k)); }
  assert.equal(renKode(' k7q4-m2x9 '), 'K7Q4M2X9');
  assert.ok(!gyldigKode('1234'));
  assert.equal(renNavn('<b>Makker 1</b> med et meget langt navn her'), 'bMakker 1/b med et m');
});

test('2. gæsten får kun sin egen hånd og ikke målet; navnene udveksles', async () => {
  const { v, g, lavGaest } = par('t1');
  await venterPaa(() => v.status.includes('venter'));
  const gaest = lavGaest();
  await venterPaa(() => g.beskeder.some((d) => d.t === 'bord'));
  const bord = g.beskeder.find((d) => d.t === 'bord');
  assert.equal(bord.plads, 'N');
  assert.deepEqual(bord.kort, v.t.kort.N);
  assert.equal(JSON.stringify(bord).includes('3NT'), false, 'målet sendes ikke');
  for (const p of ['E', 'S', 'W']) assert.ok(!JSON.stringify(bord.kort).includes(JSON.stringify(v.t.kort[p])));
  assert.equal(bord.navne.S, 'Designer');
  assert.equal(v.vaert.gaestNavn, 'Makker');
  assert.ok(v.status.includes('forbundet') && g.status.includes('forbundet'));
  gaest.luk(); v.vaert.luk();
});

test('6. et helt spil live: gæstens melding afgøres af værten, Alert skjult for makker, slut med alle hænder', async () => {
  const { v, g, lavGaest } = par('t2');
  await venterPaa(() => v.status.includes('venter'));
  const gaest = lavGaest();
  await venterPaa(() => g.t);
  gaest.meld('1NT');
  await venterPaa(() => v.t.calls.length === 2);
  assert.deepEqual(v.t.calls, ['1NT', 'Pas']);
  // Værten (Syd) melder 2♣ med Alert; gæsten får tilstanden uden forklaringen
  const { anvendBud } = await import('../meldebord/logik.js');
  v.t = anvendBud(v.t, 'S', '2♣', 'Stayman');
  v.vaert.sendTilstand();
  await venterPaa(() => g.t.calls.length === 4);
  assert.deepEqual(g.t.alerts, {}, 'makker ser ikke Alert under meldingerne');
  // Ulovlig og ikke-på-tur afvises; tilstanden sendes igen uændret
  gaest.meld('1♠');
  await vent(80);
  assert.equal(v.t.calls.length, 4);
  gaest.meld('2♦');
  await venterPaa(() => v.t.calls.length === 6);
  v.t = anvendBud(v.t, 'S', '3NT');
  v.vaert.sendTilstand();
  await venterPaa(() => g.t.calls.length === 8);
  gaest.meld('Pas');
  await venterPaa(() => g.beskeder.some((d) => d.t === 'slut'));
  assert.ok(slut(v.t.calls));
  assert.deepEqual(g.t.kort, Object.fromEntries(Object.entries(v.t.kort).map(([p, k]) => [p, [...k]])));
  assert.equal(g.t.maal, '3NT');
  assert.equal(g.t.alerts[2], 'Stayman');
  gaest.luk(); v.vaert.luk();
});

test('en tredje browser får "fuldt", og en gæst, der falder fra, kan komme ind igen og får bordet igen', async () => {
  const { v, g, lavGaest } = par('t3');
  await venterPaa(() => v.status.includes('venter'));
  const gaest = lavGaest();
  await venterPaa(() => g.t);
  const tredje = { status: [] };
  const net = lavFalskNet('t3');
  const t3 = new Gaest({ net, kode: v.vaert.kode, hent: () => null, besked: () => { tredje.status.push('besked'); }, status: (s) => tredje.status.push(s) }).start();
  await venterPaa(() => tredje.status.includes('fuldt'));
  assert.ok(!tredje.status.includes('besked'));
  t3.luk();
  gaest.meld('1NT');
  await venterPaa(() => v.t.calls.length === 2);
  gaest.luk();
  await venterPaa(() => v.status.includes('afbrudt'));
  g.beskeder.length = 0;
  const igen = lavGaest();
  await venterPaa(() => g.beskeder.some((d) => d.t === 'bord'));
  assert.deepEqual(g.t.calls, ['1NT', 'Pas'], 'den genforbundne gæst får meldingerne indtil nu');
  igen.luk(); v.vaert.luk();
});

test('gæsten: rum, der ikke findes, giver peer-unavailable; ugyldige beskeder fra værten ignoreres', async () => {
  const net = lavFalskNet('t4');
  const st = [];
  const gaest = new Gaest({ net, kode: 'ABCDEFGH', hent: () => null, besked: () => {}, status: (s, d) => st.push(d ? `${s}:${d}` : s) }).start();
  await venterPaa(() => st.includes('fejl:peer-unavailable'));
  gaest.luk();
  const t = nytBord();
  const ok = bordBesked(t, 'N', {});
  assert.ok(gyldigFraVaert(ok));
  assert.ok(!gyldigFraVaert({ ...ok, kort: [1, 2, 3] }));
  assert.ok(!gyldigFraVaert({ ...ok, calls: ['1NT', '1♠'] }));
  assert.ok(!gyldigFraVaert({ ...ok, v: 2 }));
  const nu = gaestTilstand(ok);
  assert.ok(gyldigFraVaert({ t: 'tilstand', calls: ['1NT', 'Pas'], alerts: {} }, nu));
  assert.ok(!gyldigFraVaert({ t: 'tilstand', calls: ['1NT', 'Pas'], alerts: { 5: 'x' } }, nu));
  assert.ok(!gyldigFraVaert({ t: 'slut', kort: t.kort, maal: '3NT', calls: ['1NT', 'Pas'], alerts: {} }, nu), 'slut kræver, at meldingerne er slut');
  assert.ok(gyldigFraVaert({ t: 'slut', kort: t.kort, maal: '3NT', calls: ['1NT', 'Pas', 'Pas', 'Pas'], alerts: {} }, nu));
});

test('værten: optaget rumkode giver unavailable-id', async () => {
  const net = lavFalskNet('t5');
  const a = []; const b = [];
  const v1 = new Vaert({ net, kode: 'KODEKODE', hent: () => null, saet: () => {}, status: (s, d) => a.push(d ? `${s}:${d}` : s) }).start();
  await venterPaa(() => a.includes('venter'));
  const v2 = new Vaert({ net, kode: 'KODEKODE', hent: () => null, saet: () => {}, status: (s, d) => b.push(d ? `${s}:${d}` : s) }).start();
  await venterPaa(() => b.includes('fejl:unavailable-id'));
  v1.luk(); v2.luk();
});
