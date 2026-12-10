// Meldebordet: kort og point er altid rigtige (Franks ønske 10. december 2026). Uafhængig optælling (ikke logik.js' egne
// hjælpere) af mange borde med tilfældige rammer og af sitets konventioners startrammer.
// Kør fra repoets rod:  node --test tools/meldebord_kort.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lavBord, hpAf, moensterAf, kodUddeling, afkodUddeling, haenderFraKort, PLADSER } from '../meldebord/logik.js';
import { mulberry32 } from '../assets/mine/haender.js';

const FARVER = ['S', 'H', 'D', 'C'];
const PUNKT = { 14: 4, 13: 3, 12: 2, 11: 1 };

// Talkort 0–51: farven er kort / 13 (S H D C), valøren kort % 13 + 2.
function optael(kort) {
  const L = [0, 0, 0, 0];
  let hp = 0;
  for (const c of kort) { L[Math.floor(c / 13)]++; hp += PUNKT[(c % 13) + 2] ?? 0; }
  const s = [...L].sort((a, b) => a - b).join('');
  return { L, hp, jaevn: ['3334', '2344', '2335'].includes(s) };
}

function holder(ramme, o) {
  if (!ramme) return true;
  for (let i = 0; i < 4; i++) {
    const t = String(ramme.laengder?.[FARVER[i]] ?? '').trim();
    if (!t) continue;
    const n = parseInt(t.replace(/\D/g, ''), 10);
    if (t.endsWith('+') && o.L[i] < n) return false;
    if ((t.endsWith('-') || t.startsWith('-')) && o.L[i] > n) return false;
    if (/^\d+$/.test(t) && o.L[i] !== n) return false;
  }
  if (ramme.hpFra !== '' && ramme.hpFra != null && o.hp < Number(ramme.hpFra)) return false;
  if (ramme.hpTil !== '' && ramme.hpTil != null && o.hp > Number(ramme.hpTil)) return false;
  if (ramme.jaevn && !o.jaevn) return false;
  return true;
}

function tjekBord(b, rammer, hvad) {
  const alle = PLADSER.flatMap((p) => b.kort[p]);
  assert.equal(alle.length, 52, `${hvad}: 52 kort`);
  assert.equal(new Set(alle).size, 52, `${hvad}: intet kort to gange`);
  assert.ok(alle.every((c) => Number.isInteger(c) && c >= 0 && c <= 51), `${hvad}: kun kort 0–51`);
  for (const p of PLADSER) {
    assert.equal(b.kort[p].length, 13, `${hvad}: ${p} har 13 kort`);
    const o = optael(b.kort[p]);
    const h = b.haender[p];
    assert.deepEqual(FARVER.map((f) => h[f].length), o.L, `${hvad}: ${p}s hånd svarer til kortene`);
    assert.equal(hpAf(h), o.hp, `${hvad}: ${p}s hp`);
    assert.equal(moensterAf(h), o.L.join('-'), `${hvad}: ${p}s fordeling`);
    assert.ok(holder(rammer[p], o), `${hvad}: ${p} holder rammerne ${JSON.stringify(rammer[p])}, fik ${o.L.join('-')} ${o.hp} hp`);
  }
  // linket bærer de samme kort
  const tilbage = afkodUddeling(kodUddeling(b.kort));
  for (const p of PLADSER) assert.deepEqual([...tilbage[p]].sort((x, y) => x - y), [...b.kort[p]].sort((x, y) => x - y), `${hvad}: linket, ${p}`);
  assert.deepEqual(haenderFraKort(b.kort), b.haender, `${hvad}: hænderne fra kortene`);
}

function tilfaeldigRamme(r) {
  const laengder = {};
  for (const f of FARVER) {
    const n = r.int(8);
    laengder[f] = ['', '', '', `${n}`, `${n}+`, `${n}-`][r.int(6)];
  }
  const fra = r.int(3) ? '' : String(r.int(20));
  const til = r.int(3) ? '' : String(Number(fra || 0) + r.int(15));
  return { laengder, hpFra: fra, hpTil: til, jaevn: r.int(6) === 0 };
}

test('tusind borde med tilfældige rammer: 52 forskellige kort, 13 hver, og længder og hp holder', () => {
  const r = mulberry32(2026);
  let borde = 0;
  for (let i = 0; i < 1000; i++) {
    const rammer = { S: tilfaeldigRamme(r), N: tilfaeldigRamme(r), E: r.int(3) ? null : tilfaeldigRamme(r), W: r.int(3) ? null : tilfaeldigRamme(r) };
    const b = lavBord({ froe: i + 1, syd: rammer.S, nord: rammer.N, oest: rammer.E, vest: rammer.W, maksForsoeg: 60000 });
    if (b.fejl) continue;
    tjekBord(b, rammer, `bord ${i + 1}`);
    borde++;
  }
  assert.ok(borde > 300, `kun ${borde} borde kunne trækkes`);
});

test('sitets konventioner: startrammerne holder for alle fire hænder', () => {
  const data = JSON.parse(readFileSync(new URL('../data/sitets-konventioner.json', import.meta.url), 'utf8'));
  const ramme = (x) => (x ? { laengder: Object.fromEntries(FARVER.map((f) => [f, x[f] ?? ''])), hpFra: x.hp?.[0] ?? '', hpTil: x.hp?.[1] ?? '', jaevn: !!x.jaevn } : null);
  for (const k of data.konventioner) {
    const rammer = { S: ramme(k.start.S), N: ramme(k.start.N), E: ramme(k.start.E), W: ramme(k.start.W) };
    for (let i = 1; i <= 100; i++) {
      const b = lavBord({ froe: i, syd: rammer.S, nord: rammer.N, oest: rammer.E, vest: rammer.W });
      assert.ok(!b.fejl, `${k.id}: rammerne kan trækkes`);
      tjekBord(b, rammer, `${k.id} bord ${i}`);
    }
  }
});

test('hp tælles 4-3-2-1 for E, K, D og B og intet andet', () => {
  assert.equal(hpAf({ S: [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2], H: [], D: [], C: [] }), 10);
  assert.equal(hpAf({ S: [14, 2, 3], H: [14, 4, 5], D: [14, 6, 7], C: [14, 13, 12, 11] }), 4 * 4 + 3 + 2 + 1);
  assert.equal(hpAf({ S: [10, 9, 8], H: [7, 6, 5], D: [4, 3, 2], C: [10, 9, 8, 7] }), 0);
});
