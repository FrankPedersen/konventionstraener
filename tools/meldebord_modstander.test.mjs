// Meldebordet, trin 3: Øst og Vest melder selv efter det naturlige regelsæt i meldebord/modstander.js.
// Kør fra repoets rod:  node --test tools/meldebord_modstander.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { naturligMelding, haandMaal } from '../meldebord/modstander.js';
import { lavBord, lovlige, slut, medAutoPas, paaTur, anvendBud, lavLink, laesLink, PLADSER } from '../meldebord/logik.js';
import { mulberry32 } from '../assets/mine/haender.js';

// En hånd som tekst "AKQ32.K4.Q32.J32" (spar.hjerter.ruder.klør) som talkort
const KORT = { A: 14, K: 13, Q: 12, J: 11, T: 10 };
function h(tekst) {
  return tekst.split('.').flatMap((farve, fi) => [...farve].map((t) => fi * 13 + (KORT[t] ?? Number(t)) - 2));
}
const meld = (hand, calls, giver = 'E', plads = 'E') => naturligMelding({ kort: h(hand), calls, giver, plads, lovlig: lovlige(calls, giver) });

test('hænderne i testen er 13 kort', () => {
  for (const x of ['AQ32.KJ4.Q32.K32', 'AKQ32.K4.Q32.J32']) assert.equal(h(x).length, 13);
  assert.equal(haandMaal(h('AQ32.KJ4.Q32.K32')).hp, 4 + 2 + 3 + 1 + 2 + 3);
});

test('åbninger', () => {
  assert.equal(meld('AQ32.KJ4.Q32.K32', []), '1NT');          // 15 hp jævn
  assert.equal(meld('AKQ32.K4.Q32.J32', []), '1NT');          // 15 hp, 5-2-3-3 er jævn
  assert.equal(meld('AKQ32.K4.Q3.J532', []), '1♠');           // 15 hp, 5-2-2-4
  assert.equal(meld('AK432.KQ432.3.32', []), '1♠');           // 5-5 i major: spar
  assert.equal(meld('K32.AQ432.K3.Q32', []), '1♥');           // 14 hp
  assert.equal(meld('K32.AQ3.KJ32.J32', []), '1♦');           // 14 hp, 4 ruder, 3 klør
  assert.equal(meld('K32.AQ3.KJ3.J432', []), '1♣');           // 14 hp, 3 ruder, 4 klør
  assert.equal(meld('A32.AQ3.KJ32.Q32', []), '1NT');          // 16 hp jævn
  assert.equal(meld('AK2.AQ3.KJ32.K32', []), '2NT');          // 20 hp jævn
  assert.equal(meld('KQJ932.32.432.32', []), '2♠');           // 6 hp, 6 spar
  assert.equal(meld('32.KQT932.Q32.32', []), '2♥');           // 7 hp, 6 hjerter
  assert.equal(meld('32.K932.Q32.J432', []), 'Pas');          // 6 hp uden 6-farve
});

test('indmeldinger og dobling', () => {
  // Nord giver og åbner 1♥; Øst melder
  assert.equal(meld('AQJ32.32.K32.432', ['1♥'], 'N'), '1♠');   // 10 hp, 5 spar
  assert.equal(meld('32.32.AKJ32.Q432', ['1♠'], 'N'), '2♦');   // 10 hp, 5 ruder på 2-trinnet
  assert.equal(meld('32.32.KJ932.Q432', ['1♠'], 'N'), 'Pas');  // 6 hp: for lidt på 2-trinnet
  assert.equal(meld('AQ32.K32.KJ3.Q32', ['1♥'], 'N'), '1NT');  // 15 hp jævn med hold i hjerter
  assert.equal(meld('AQ32.3.KJ32.Q432', ['1♥'], 'N'), 'X');    // 12 hp, singleton hjerter
  assert.equal(meld('AQ32.32.KJ32.432', ['1NT'], 'N'), 'Pas'); // over 1NT passer de
  assert.equal(meld('AQJ32.32.K32.432', ['3♥'], 'N'), 'Pas');  // over et spærrebud på 3-trinnet
});

test('svar på makker', () => {
  // Øst åbner 1♥, Syd passer, Vest svarer
  assert.equal(meld('K32.Q32.J432.432', ['1♥', 'Pas'], 'E', 'W'), '2♥');   // 6 hp og 3 hjerter
  assert.equal(meld('K32.Q32.AJ32.K32', ['1♥', 'Pas'], 'E', 'W'), '4♥');   // 13 hp og 3 hjerter
  assert.equal(meld('K32.32.J432.Q432', ['1♥', 'Pas'], 'E', 'W'), 'Pas');  // ingen støtte
  // Nord åbner 1♣, Øst dobler, Syd passer, Vest svarer i den længste farve
  assert.equal(meld('32.J5432.432.432', ['1♣', 'X', 'Pas'], 'N', 'W'), '1♥');
  // en plads melder højst én gang
  assert.equal(meld('AQJ32.32.K32.432', ['1♠', 'Pas', 'Pas', '2♥'], 'E', 'E'), 'Pas');
});

test('tilfældige borde: Øst og Vest melder altid lovligt, højst én gang hver, og linket bærer tilstanden', () => {
  const r = mulberry32(99);
  let meldte = 0;
  for (let i = 1; i <= 2000; i++) {
    const b = lavBord({ froe: i });
    const giver = PLADSER[i % 4];
    let t = { kort: b.kort, giver, nr: i, zone: 'None', maal: 'fri', designer: 'S', calls: medAutoPas([], giver, { auto: true }, b.kort), alerts: {}, hash: '', oev: { auto: true } };
    let skridt = 0;
    while (!slut(t.calls) && skridt++ < 60) {
      const p = paaTur(t.calls, giver);
      assert.ok(p === 'N' || p === 'S', 'kun Nord og Syd er tilbage på tur');
      const l = lovlige(t.calls, giver);
      const bud = r.int(3) ? 'Pas' : l[r.int(l.length)];
      t = anvendBud(t, p, bud);
      assert.ok(t, 'meldingen lægges på bordet');
    }
    assert.ok(slut(t.calls), 'meldingerne slutter');
    // Øst og Vests meldinger er lovlige i rækkefølgen, og hver melder højst én gang
    const gi = PLADSER.indexOf(giver);
    const antal = { E: 0, W: 0 };
    t.calls.forEach((c, j) => {
      const p = PLADSER[(gi + j) % 4];
      assert.ok(lovlige(t.calls.slice(0, j), giver).includes(c), `lovlig: ${t.calls.join(' ')}`);
      if ((p === 'E' || p === 'W') && c !== 'Pas') { antal[p]++; meldte++; }
    });
    assert.ok(antal.E <= 1 && antal.W <= 1, `højst én melding hver: ${t.calls.join(' ')}`);
    const l = laesLink('#' + lavLink(t));
    assert.deepEqual(l.tilstand.oev, { auto: true });
    assert.deepEqual(l.tilstand.calls, t.calls);
  }
  assert.ok(meldte > 500, `Øst og Vest meldte kun ${meldte} gange`);
});
