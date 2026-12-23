// Gentag dine fejl (docs/specs/SPEC-gentag-fejl.md): node --test tools/fejl.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { Fejl } = createRequire(import.meta.url)('../assets/fejl.js');

const type = { k: 'stayman', s: 'svar', c: '2♣' };
const n = Fejl.noegle(type);
const kl = (d, t = 12) => new Date(2026, 11, d, t).getTime();
const lager = (start = {}) => ({ data: { ...start }, getItem(k) { return this.data[k] ?? null; }, setItem(k, v) { this.data[k] = v; }, removeItem(k) { delete this.data[k]; } });

test('dagen skifter kl. 04', () => {
  assert.equal(Fejl.dag(kl(24, 3)), '2026-12-23');
  assert.equal(Fejl.dag(kl(24, 4)), '2026-12-24');
  assert.equal(Fejl.dag(kl(31), 1), '2027-01-01');
});

test('forkert, derefter 1, 3 og 7 dage, og så ude', () => {
  const i = {};
  assert.deepEqual(Fejl.svar(i, type, false, false, kl(1)), { status: 'igen', dage: 1 });
  assert.equal(i[n].due, '2026-12-02');
  assert.deepEqual(Fejl.svar(i, type, true, false, kl(2)), { status: 'igen', dage: 3 });
  assert.equal(i[n].due, '2026-12-05');
  assert.deepEqual(Fejl.svar(i, type, true, false, kl(5)), { status: 'igen', dage: 7 });
  assert.equal(i[n].due, '2026-12-12');
  assert.deepEqual(Fejl.svar(i, type, true, false, kl(12)), { status: 'ude' });
  assert.deepEqual(i, {});
});

test('rigtigt før forfald, med hjælp og uden post rykker ikke', () => {
  const i = {};
  assert.equal(Fejl.svar(i, type, true, false, kl(1)), null);
  Fejl.svar(i, type, false, false, kl(1));
  assert.equal(Fejl.svar(i, type, true, false, kl(1, 13)), null);
  assert.deepEqual(Fejl.svar(i, type, true, true, kl(2)), { status: 'hint' });
  assert.equal(i[n].box, 1);
  assert.equal(i[n].due, '2026-12-02');
});

test('forkert igen begynder forfra', () => {
  const i = {};
  Fejl.svar(i, type, false, false, kl(1));
  Fejl.svar(i, type, true, false, kl(2));
  Fejl.svar(i, type, false, false, kl(5));
  assert.equal(i[n].box, 1);
  assert.equal(i[n].due, '2026-12-06');
});

test('forfaldne: ældste først og kun den valgte profil', () => {
  const i = {};
  Fejl.svar(i, { ...type, c: 'a' }, false, false, kl(3));
  Fejl.svar(i, { ...type, c: 'b' }, false, false, kl(1), ['turnering']);
  Fejl.svar(i, { ...type, c: 'c' }, false, false, kl(10));
  assert.deepEqual(Fejl.forfaldne(i, kl(5)).map((p) => p.c), ['b', 'a']);
  assert.deepEqual(Fejl.forfaldne(i, kl(5), 'klub').map((p) => p.c), ['a']);
});

test('ødelagte data, ugyldige poster og ingen lagring', () => {
  assert.deepEqual(Fejl.laes(lager({ 'fejl:v1': '{' })), {});
  assert.deepEqual(Fejl.laes(lager({ 'fejl:v1': '{"items":{"x":{"k":1}}}' })), {});
  const laast = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); }, removeItem() { throw new Error('x'); } };
  assert.deepEqual(Fejl.laes(laast), {});
  assert.equal(Fejl.gem(laast, {}), false);
  Fejl.glem(laast);
});

test('gem holder loftet og kan læses igen', () => {
  const i = {}, l = lager();
  for (let x = 0; x < Fejl.LOFT + 5; x++) Fejl.svar(i, { ...type, c: 'c' + x }, false, false, kl(1) + x);
  assert.equal(Fejl.gem(l, i), true);
  const ud = Fejl.laes(l);
  assert.equal(Object.keys(ud).length, Fejl.LOFT);
  assert.equal(ud[Fejl.noegle({ ...type, c: 'c0' })], undefined);
});
