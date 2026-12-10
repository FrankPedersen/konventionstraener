// Accepttest af data/sitets-konventioner.json (Meldebordet, trin 1): de oversatte regler giver samme svar som
// regelmotoren (dealer/regelmotor.py) og som trænernes puljer. Kør fra repoets rod:
//   python3 tools/build_sitets_konventioner.py && node --test tools/sitets_konventioner.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { kompilerSituation, kompiler, maal, udfald } from '../assets/mine/regler.js';
import { valider } from '../assets/mine/format.js';

const data = JSON.parse(readFileSync(new URL('../data/sitets-konventioner.json', import.meta.url), 'utf8'));
const SVAR = { melding: null, hul: 'HUL', udenFor: 'UDEN FOR', forudsaetning: 'UDEN FOR' };

function svarFor(s, haand) {
  const u = udfald(kompilerSituation(s), maal(haand));
  return u.udfald === 'melding' ? u.bud : SVAR[u.udfald];
}

test('filen er bygget af de nuværende kilder', () => {
  const ny = execFileSync('python3', ['-c', 'import json,sys;sys.path.insert(0,"tools");import build_sitets_konventioner as b;print(json.dumps(b.byg(),ensure_ascii=False))'], { encoding: 'utf8' });
  assert.deepEqual(data, JSON.parse(ny), 'kør python3 tools/build_sitets_konventioner.py');
});

test('hver konvention er gyldig minekonv/1 (bortset fra samme melding i flere regler)', () => {
  for (const k of data.konventioner) {
    const fejl = valider(k).filter((f) => f.kode !== 'samme-melding');
    assert.deepEqual(fejl.map((f) => `${f.sti}: ${f.da}`), [], k.id);
    assert.ok(k.start && k.start.giver, `${k.id} mangler start`);
  }
});

test('reglerne giver puljens rigtige svar', () => {
  let n = 0;
  for (const k of data.konventioner) {
    const pulje = JSON.parse(readFileSync(new URL(`../pools/${k.id}.json`, import.meta.url), 'utf8'));
    for (const h of pulje.hands) {
      const s = k.situationer.find((x) => x.id === h.situation);
      if (!s) continue;
      // Skabelonerne (Stayman, Multi) har egne situations-id; de tjekkes i Mine konventioners egne test.
      assert.equal(svarFor(s, h.hand), h.correct, `${k.id}/${h.situation}: ${JSON.stringify(h.hand)}`);
      n++;
    }
  }
  assert.ok(n > 300, `kun ${n} hænder tjekket`);
});

test('reglerne giver regelmotorens svar på tilfældige hænder', () => {
  const ud = JSON.parse(execFileSync('python3', ['tools/sitets_konventioner_svar.py', '1500'], { encoding: 'utf8', maxBuffer: 1 << 28 }));
  let n = 0;
  for (const [noegle, liste] of Object.entries(ud)) {
    const [kid, sid] = noegle.split('/');
    const s = data.konventioner.find((k) => k.id === kid).situationer.find((x) => x.id === sid);
    for (const { hand, svar } of liste) {
      assert.equal(svarFor(s, hand), svar, `${noegle}: ${JSON.stringify(hand)}`);
      n++;
    }
  }
  assert.ok(n > 10000);
});

test('slemmålene (kontrol, nøglekort, spild, dame, trumftoppe) giver regelmotorens svar', () => {
  const { haender, led } = JSON.parse(execFileSync('python3', ['tools/sitets_konventioner_svar.py', 'led'], { encoding: 'utf8', maxBuffer: 1 << 28 }));
  const m = haender.map((h) => maal(h));
  let n = 0;
  for (const { tekst, hvis, svar } of led) {
    const f = kompiler(hvis);
    m.forEach((x, i) => { assert.equal(f(x), svar[i], `${tekst}: ${JSON.stringify(haender[i])}`); n++; });
  }
  assert.ok(n > 100000);
});
