// Enhedstest af assets/mine/trae.js og træningen af en gren (docs/specs/SPEC-meldetrae.md).
// Kør fra repoets rod:  node --test tools/mine_trae.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { byggTrae, vej, grenSituationer, ukendtHaand, samletKrav, overstyringer, traenbar, kendteGrupper } from '../assets/mine/trae.js';
import { lavGrenOpgaver, lavOpgaverDele } from '../assets/mine/byg.js';
import { evaluer } from '../assets/mine/regler.js';
import { fraKort } from '../assets/mine/side.js';

const json = (sti) => JSON.parse(readFileSync(new URL(`../${sti}`, import.meta.url), 'utf8'));
const stayman = () => json('data/mine-skabeloner/stayman.json');
const born = (n) => [...n.born.values()].map((b) => b.bud);

test('Stayman-skabelonen giver 1NT → 2♣ → 2♦, 2♥ og 2♠', () => {
  const { rod, noder } = byggTrae([stayman()]);
  assert.deepEqual(born(rod), ['1NT']);
  assert.deepEqual(born(noder.get('vi:1NT')), ['Pas', '2♣', '2NT', '3NT']);
  assert.deepEqual(born(noder.get('vi:1NT.vi:2♣')), ['2♦', '2♥', '2♠']);
  assert.deepEqual(vej(noder.get('vi:1NT.vi:2♣.vi:2♥')).map((n) => n.bud), ['1NT', '2♣', '2♥']);
});

test('kopien af 2/1-kortet samles under 1♥ og 1♠ og ikke i løse situationer', () => {
  const { konvention } = fraKort(json('data/kort/grundsystem-2-over-1.json'));
  assert.ok(konvention.situationer.length > 40);
  assert.deepEqual(born(byggTrae([konvention]).rod).sort(), ['1♠', '1♥'].sort());
});

test('modpartens pas er ikke en node, andre meldinger er', () => {
  const k = { id: 'x', situationer: [
    { id: 'a', auction: [['Makker', '1♥'], ['Modstander', '1♠'], ['Dig', '?']], regler: [{ bud: '2♥', hvis: {} }] }] };
  const { noder } = byggTrae([k]);
  assert.ok(noder.has('vi:1♥.de:1♠.vi:2♥'));
});

test('grenens opgaver har facit fra reglerne, og hver situation er med (1.000 frø)', () => {
  const k = stayman();
  const { noder } = byggTrae([k]);
  const grupper = grenSituationer(noder.get('')).trae.map((n) => n.dele);
  assert.equal(grupper.length, 2);
  for (let froe = 1; froe <= 1000; froe++) {
    const o = lavGrenOpgaver(grupper, { froe });
    assert.equal(o.length, 8);
    assert.equal(new Set(o.map((x) => x.gruppe)).size, 2);
    for (const x of o) {
      const u = evaluer(x.situation, x.haand);
      assert.equal(u.bud, x.svar);
      assert.ok(x.muligheder.includes(x.svar));
    }
  }
});

test('en tom betingelse tæller med, en ikke-udfyldt gør ikke', () => {
  const sit = (regler) => ({ id: 'x', situationer: [{ id: 'a', auction: [['Dig', '?']], regler }] });
  const node = (regler) => byggTrae([sit(regler)]).noder.get('');
  assert.deepEqual(traenbar(node([{ bud: '1♠', hvis: { S: [5, null] } }, { bud: 'Pas', hvis: {} }])), { ok: true, udenBetingelser: 0 });
  assert.deepEqual(traenbar(node([{ bud: '1♠', hvis: { S: [5, null] } }, { bud: 'Pas', hvis: null }])), { ok: false, udenBetingelser: 1 });
});

test('ukendt hånd nævner den tidligere melding', () => {
  const k = stayman();
  const dele = [{ konvention: k, situation: k.situationer[1] }];
  assert.equal(ukendtHaand(dele), null);
  k.situationer[1].forudsaetning = null;
  assert.equal(ukendtHaand(dele), '1NT');
  assert.equal(ukendtHaand([{ konvention: k, situation: k.situationer[0] }]), null);
});

test('samme krav vises én gang, og den snævreste grænse gælder', () => {
  const { led, konflikt } = samletKrav([{ gruppe: { hp: [15, 17] }, arvet: true }, { gruppe: { hp: [16, null] }, arvet: false }]);
  assert.deepEqual(led, [{ k: 'hp', v: [16, 17], arvet: false }]);
  assert.deepEqual(konflikt, []);
  assert.deepEqual(samletKrav([{ gruppe: { hp: [15, 17] }, arvet: true }, { gruppe: { hp: [14, null] }, arvet: false }]).led[0].v, [15, 17]);
  assert.deepEqual(samletKrav([{ gruppe: { hp: [15, 17] }, arvet: true }, { gruppe: { hp: [null, 10] }, arvet: false }]).konflikt, ['hp']);
  const k = stayman();
  assert.equal(kendteGrupper(k, k.situationer[1])[0].arvet, false);
});

test('en sjælden melding fryser ikke delingen', () => {
  const k = { id: 'x', situationer: [{ id: 'a', auction: [['Dig', '?']], regler: [{ bud: '2♣', hvis: {} }, { bud: '2♦', hvis: { hp: [0, 3] } }] }] };
  const dele = byggTrae([k]).noder.get('').dele;
  const start = performance.now();
  assert.equal(lavGrenOpgaver(Array(8).fill(dele), { froe: 1 }).length, 8);
  assert.ok(performance.now() - start < 1500);
});

test('en konvention uden forudsætning giver stadig advarslen, og ens konventioner intet mærke', () => {
  const a = stayman();
  const b = stayman();
  b.id = 'b';
  b.situationer[1].forudsaetning = null;
  assert.equal(ukendtHaand([{ konvention: a, situation: a.situationer[1] }, { konvention: b, situation: b.situationer[1] }]), '1NT');
  for (const k of [a, b]) k.situationer[0].regler.splice(2, 0, { bud: '2♣', viser: 'y', hvis: {} });
  b.id = 'b';
  assert.deepEqual(overstyringer(byggTrae([a, b]).noder.get('vi:1NT.vi:2♣')), []);
});

test('to konventioner med samme melding og forskellig tekst giver et mærke, og den øverste vinder', () => {
  const a = stayman();
  const b = stayman();
  b.id = 'puppet';
  b.navn = 'Puppet';
  b.situationer[0].regler[1].viser = 'Puppet';
  const node = byggTrae([a, b]).noder.get('vi:1NT.vi:2♣');
  assert.deepEqual(overstyringer(node).map((u) => [u.taber.navn, u.vinder.navn]), [['Puppet', 'Stayman']]);
  assert.deepEqual(overstyringer(byggTrae([a, stayman()]).noder.get('vi:1NT.vi:2♣')), []);
  const r = lavOpgaverDele(byggTrae([a, b]).noder.get('vi:1NT').dele, { froe: 7 });
  assert.ok(r.opgaver.every((o) => o.konvention === a));
});
