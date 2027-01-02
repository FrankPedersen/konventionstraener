// Meld hele forløbet: data og regler (docs/specs/SPEC-meld-hele-forloebet.md). Køres med node --test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';

const F = createRequire(import.meta.url)('../grundsystemer/forloeb-logik.js');
const laes = (f) => JSON.parse(readFileSync(new URL('../' + f, import.meta.url), 'utf8'));
const data = laes('data/forloeb-2-over-1.json');
const pulje = laes('pools/grundsystem-2-over-1.json');
const HP = { A: 4, K: 3, Q: 2, J: 1 };
const hp = (h) => [...h].reduce((s, c) => s + (HP[c] || 0), 0);

test('datafilen er bygget af den nuværende regelfil (ellers: python3 tools/bygge_forloeb.py)', () => {
  const regler = readFileSync(new URL('../dealer/regler/grundsystem-2-over-1.yaml', import.meta.url), 'utf8').replace(/\r/g, '');
  assert.equal(data.regler, createHash('sha256').update(regler).digest('hex'));
});

test('hvert spil har fire hænder med 13 kort og 52 forskellige', () => {
  for (const s of data.spil) {
    const kort = s.haender.flatMap((h) => h.split('.').flatMap((f, i) => [...f].map((r) => i + r)));
    assert.equal(kort.length, 52, 'spil ' + s.id);
    assert.equal(new Set(kort).size, 52, 'spil ' + s.id);
  }
});

test('Øst og Vest har ingen hånd til en indmelding og passer', () => {
  for (const s of data.spil) {
    for (const h of [s.haender[1], s.haender[3]]) {
      const p = hp(h);
      assert.ok(p < 12 && (p < 11 || Math.max(...h.split('.').map((f) => f.length)) < 5), 'spil ' + s.id);
    }
    s.meld.forEach((b, i) => { if (['E', 'W'].includes(F.plads(s, i))) assert.equal(b, 'Pas', 'spil ' + s.id); });
  }
});

test('meldeforløbet er lovligt og slutter med tre passer', () => {
  for (const s of data.spil) {
    s.meld.forEach((b, i) => { if (b !== 'Pas') assert.ok(F.vaerdi(b) >= F.lavest(s.meld.slice(0, i)), 'spil ' + s.id + ' melding ' + i); });
    assert.deepEqual(s.meld.slice(-3), ['Pas', 'Pas', 'Pas'], 'spil ' + s.id);
  }
});

test('mindst to egne valg, og hvert valg kan forklares og findes i trænerens pulje', () => {
  const typer = new Set(pulje.hands.map((h) => h.situation + '|' + h.correct));
  for (const s of data.spil) {
    const valg = F.valg(s);
    assert.ok(valg.length >= 2, 'spil ' + s.id);
    assert.equal(s.forkl.length, s.meld.length);
    for (const i of valg) {
      const f = s.forkl[i];
      assert.ok(f && f.s && f.v && f.en, 'spil ' + s.id + ' melding ' + i);
      // ellers fjerner traener.html typen igen fra Dine fejl
      if (!f.ny) assert.ok(typer.has(f.s + '|' + s.meld[i]), 'spil ' + s.id + ': ' + f.s + ' ' + s.meld[i]);
    }
  }
});

test('en runde har otte spil, fire i hver rolle, og de usete først', () => {
  const set = data.spil.filter((s) => s.rolle === 'svarer').slice(0, 10).map((s) => s.id);
  const r = F.runde(data.spil, set, Math.random);
  assert.equal(r.length, F.PR_RUNDE);
  assert.equal(new Set(r.map((s) => s.id)).size, F.PR_RUNDE);
  assert.equal(r.filter((s) => s.rolle === 'svarer').length, F.PR_RUNDE / 2);
  assert.ok(r.every((s) => !set.includes(s.id)));
});

test('den bedre kontrakt kan meldes efter åbningen', () => {
  for (const s of data.spil.filter((x) => x.slut.bedre)) {
    const { bud, melder } = s.slut.bedre;
    const aabning = s.meld[0];
    const aabner = s.rolle === 'aabner' ? 'S' : 'N';
    assert.ok(F.vaerdi(bud) >= F.vaerdi(aabning), 'spil ' + s.id + ': ' + bud + ' efter ' + aabning);
    // åbningens farve spilles altid af åbneren, og selve åbningsmeldingen kun af ham
    if (bud.slice(1) === aabning.slice(1)) assert.equal(melder, aabner, 'spil ' + s.id);
  }
});
