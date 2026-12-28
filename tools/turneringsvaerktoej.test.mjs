// node --test tools/turneringsvaerktoej.test.mjs  (docs/specs/SPEC-turneringsvaerktoej.md)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { forslag, skemaer, ingenSkema, klokken, MIN_PAR, MAKS_PAR } from '../assets/skifte-kerne.mjs';

test('intet forslag overskrider tiden', () => {
  for (let par = MIN_PAR; par <= MAKS_PAR; par++) for (const minutter of [90, 120, 150, 195, 240]) for (const tempo of [6.5, 7.5, 8.5]) for (const pause of [0, 20]) {
    for (const f of forslag({ par, minutter, pause, tempo })) {
      assert.ok(f.minutter <= minutter + 0.99, `${par} par ${minutter} min: ${f.type} ${f.minutter}`);
      assert.ok(f.antal === f.runder * f.spil && f.runder <= f.fuldeRunder);
      assert.ok(!f.forkortet || f.antal >= 18);
      if (par > 24 && par <= 32) assert.equal(f.forkortet, f.runder < (Math.ceil(par / 2) % 2 ? Math.ceil(par / 2) : Math.ceil(par / 2) - 1));
    }
  }
});
test('hvert antal par har enten skemaer eller en forklaring', () => {
  for (let par = MIN_PAR; par <= MAKS_PAR; par++) assert.ok(skemaer(par).length ? !ingenSkema(par) : ingenSkema(par), String(par));
});
test('EBU: 6 borde har ¾ Howell 9 x 3 og delebord 6 x 4', () => {
  const s = skemaer(12);
  assert.ok(s.some((x) => x.type === 'treQ' && x.spil === 3 && x.runder === 9));
  assert.ok(s.some((x) => x.type === 'relae' && x.spil === 4 && x.runder === 6));
});
test('oversidder og spil pr. par', () => {
  const f = forslag({ par: 13, minutter: 240, pause: 20, tempo: 7.5 })[0];
  assert.equal(f.oversidder, true);
  assert.equal(f.prPar, f.antal - f.spil);
});
test('pilskifte i to runder over 11 runder', () => {
  const f = forslag({ par: 24, minutter: 240, pause: 0, tempo: 7.5 }).find((x) => x.runder > 11);
  assert.equal(f.pilskifte, 2);
});
test('sluttidspunkt', () => {
  assert.equal(klokken('19:00', 195), '22.15');
  assert.equal(klokken('', 195), '');
});
