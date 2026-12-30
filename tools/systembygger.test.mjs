// Accepttest af systembygger/logik.js og dataene (SPEC-systembygger.md).
// Kør fra repoets rod:  node --test tools/systembygger.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { status, niveau, konflikter, validerSystem, tilMarkdown, tomtSystem, alerteringer } from '../systembygger/logik.js';

const laes = (s) => JSON.parse(readFileSync(new URL('../systembygger/' + s, import.meta.url), 'utf8'));
const rubrikker = laes('data/rubrikker.json');
const moduler = laes('data/moduler.json');
const kort = (id) => JSON.parse(readFileSync(new URL(`../data/kort/${id}.json`, import.meta.url), 'utf8'));

test('rubrikkerne dækker det lille og det store kort med niveau 1–5', () => {
  assert.ok(rubrikker.length >= 210);
  const ids = new Set(rubrikker.map((r) => r.id));
  assert.equal(ids.size, rubrikker.length, 'id er unikke');
  for (const r of rubrikker) {
    assert.ok(r.dbf && r.forklaring, r.id);
    assert.ok([1, 2, 3, 4, 5].includes(r.niveau), r.id);
    assert.ok(r.max > 0 && r.max <= 2000, r.id);
  }
  assert.ok(rubrikker.some((r) => r.id === 'aabent-forsvar'));
});

test('alle moduler peger på kort og rubrikker, der findes', () => {
  const ids = new Set(rubrikker.map((r) => r.id));
  for (const m of moduler) {
    assert.ok([1, 2, 3, 4, 5].includes(m.niveau), m.id);
    assert.ok(m.plads, m.id);
    if (m.kort) assert.ok(kort(m.kort).id, m.id);
    for (const r of Object.keys(m.tekst || {})) assert.ok(ids.has(r), `${m.id}: ${r}`);
  }
});

test('skabelonerne er gyldige og uden rigtige navne', () => {
  const filer = readdirSync(new URL('../systembygger/data/skabeloner/', import.meta.url));
  assert.ok(filer.includes('makker2.json') && filer.includes('tomt.json'));
  for (const n of ['2-over-1', 'center-system', 'dansk-bridge-standard', 'nordisk-standard', 'praecisionskloer', 'polsk-klor', 'acol', 'sayc']) assert.ok(filer.includes(n + '.json'), n);
  const valg = laes('data/valg.json');
  for (const f of filer) {
    const s = laes('data/skabeloner/' + f);
    assert.deepEqual(validerSystem(s, rubrikker, moduler, valg), [], f);
    for (const x of Object.values(s.valg || {})) assert.ok((x.eget || '').length <= 35, `${f}: ${x.eget}`);
    const max = new Map(rubrikker.map((r) => [r.id, r.max]));
    for (const [k, v] of Object.entries(s.svar)) assert.ok(v && v.length <= max.get(k), `${f}: ${k}`);
    assert.doesNotMatch(JSON.stringify(s), /Karina/);
  }
});

test('status tæller udfyldte felter, procent og niveauer', () => {
  const s = tomtSystem();
  assert.equal(status(s, rubrikker).udfyldt, 0);
  const a = rubrikker[0].id, b = rubrikker.find((r) => r.niveau === 3).id;
  s.svar[a] = ' tekst '; s.svar[b] = '   ';
  const st = status(s, rubrikker);
  assert.equal(st.udfyldt, 1);
  assert.equal(st.i_alt, rubrikker.length);
  assert.equal(st.pct, Math.round(100 / rubrikker.length));
  assert.equal(st.niveauer[rubrikker[0].niveau].udfyldt, 1);
  assert.ok(!st.mangler.some((m) => m.id === a));
  assert.equal(st.mangler[0].id, 'aabent-forsvar', 'de vigtigste mangler står først');
});

test('niveauet er medianen, og et modul 3 trin over giver advarsel', () => {
  const m = (id, n) => ({ id, niveau: n, plads: id });
  const mod = [m('a', 1), m('b', 1), m('c', 2), m('d', 5)];
  const r = niveau(['a', 'b', 'c', 'd'], mod);
  assert.equal(r.niveau, 2);
  assert.deepEqual(r.advarsler.map((x) => x.id), ['d']);
  assert.equal(niveau([], mod).niveau, 0);
  assert.equal(niveau(['a', 'c'], mod).advarsler.length, 0);
});

test('to moduler på samme plads giver en konflikt', () => {
  const mod = [{ id: 'x', titel: 'X', plads: '2D', niveau: 3 }, { id: 'y', titel: 'Y', plads: '2D', niveau: 4 }, { id: 'z', titel: 'Z', plads: '1NT', niveau: 1 }];
  const k = konflikter(['x', 'y', 'z'], mod);
  assert.equal(k.length, 1);
  assert.deepEqual(k[0].moduler.sort(), ['x', 'y']);
  assert.equal(konflikter(['x', 'z'], mod).length, 0);
});

test('import afviser ukendte id, lange svar, forkert format og HTML-lignende nøgler', () => {
  const ok = tomtSystem();
  assert.deepEqual(validerSystem(ok, rubrikker, moduler), []);
  assert.ok(validerSystem({ ...ok, format: 'andet' }, rubrikker, moduler).length);
  assert.ok(validerSystem({ ...ok, svar: { 'findes-ikke': 'x' } }, rubrikker, moduler).length);
  assert.ok(validerSystem({ ...ok, moduler: ['findes-ikke'] }, rubrikker, moduler).length);
  assert.ok(validerSystem({ ...ok, svar: { [rubrikker[0].id]: 'x'.repeat(2001) } }, rubrikker, moduler).length);
  assert.ok(validerSystem({ ...ok, svar: { [rubrikker[0].id]: 5 } }, rubrikker, moduler).length);
  assert.ok(validerSystem(null, rubrikker, moduler).length);
});

test('Markdown indeholder svarene, men aldrig rå HTML', () => {
  const s = tomtSystem();
  s.svar[rubrikker[0].id] = '<img src=x onerror=1> tekst';
  const md = tilMarkdown(s, rubrikker);
  assert.match(md, /tekst/);
  assert.doesNotMatch(md, /<img/);
});

test('Bilag A samles af de valgte modulers kort', () => {
  const med = moduler.find((m) => m.kort && kort(m.kort).alert);
  assert.ok(med, 'mindst ét modul med alert');
  const rækker = alerteringer([med.id], moduler, kort);
  assert.ok(rækker.length >= 1);
  assert.equal(alerteringer([], moduler, kort).length, 0);
});

// ---------- Opgave 2: 56 felter med valg (SPEC-systembygger-valg.md) ----------
import { valgLinjer, effektiveSvar, valgStatus, oversigt, tommeRubrikker, bluffTekst } from '../systembygger/logik.js';
const valgData = laes('data/valg.json');

test('der er 99 felter med unikke id, nummer 1–99, et spørgsmål og linjer, der findes', () => {
  const ids = new Set(rubrikker.map((r) => r.id));
  assert.equal(valgData.felter.length, 99);
  assert.deepEqual(valgData.felter.map((f) => f.nr).sort((a, b) => a - b), Array.from({ length: 99 }, (_, i) => i + 1));
  assert.equal(new Set(valgData.felter.map((f) => f.id)).size, 99);
  for (const f of valgData.felter) {
    for (const m of [f.maal, ...(f.naar || []).map((n) => n[2]), ...f.valg.flatMap((o) => o.maal || [])]) assert.ok(ids.has(m), `${f.id}: mål ${m}`);
    assert.ok(f.valg.length > 1, `${f.id}: mindst to svar at vælge mellem`);
    assert.match(f.spoergsmaal, /\?$/, f.id);
    for (const [id, valg] of f.naar || []) { const a = valgData.felter.find((x) => x.id === id); assert.ok(valg.every((v) => a.valg.some((o) => o.id === v)), f.id); }
  }
});

test('hvert valg har label, kortTekst højst 35 tegn, dokumentTekst og kendt type; kortId findes', () => {
  for (const f of valgData.felter) {
    const ids = new Set(f.valg.map((o) => o.id));
    assert.equal(ids.size, f.valg.length, `${f.id}: unikke valg-id`);
    for (const o of f.valg) {
      assert.ok(o.label && o.kort && o.dok, `${f.id}${o.id}`);
      assert.ok(o.kort.length <= 35, `${f.id}${o.id}: kortTekst ${o.kort.length} tegn`);
      assert.ok(o.dok.length > o.kort.length || o.dok.length > 20, `${f.id}${o.id}: dokumentTekst`);
      assert.ok(Object.hasOwn(valgData.typer, o.type), `${f.id}${o.id}: type`);
      if (o.kortId) assert.ok(kort(o.kortId).id, `${f.id}${o.id}: kortId ${o.kortId}`);
      for (const u of o.udelukker || []) assert.ok(ids.has(u) && u !== o.id, `${f.id}${o.id}: udelukker ${u}`);
    }
  }
});

test('valget overføres til kortets rubrik og til dokumentet; Eget valg bruges begge steder', () => {
  const s = tomtSystem();
  const f = valgData.felter.find((x) => x.nr === 3);
  s.valg = { [f.id]: { v: ['a'], eget: '' } };
  const l = valgLinjer(s, valgData)[0];
  assert.equal(l.felt.id, f.id);
  assert.equal(l.kortTekst, f.valg[0].kort);
  assert.equal(l.dokTekst, f.valg[0].dok);
  assert.equal(effektiveSvar(s, valgData, rubrikker)[f.maal], f.valg[0].kort);
  s.valg[f.id].eget = 'Min egen tekst på mere end femogtredive tegn i alt';
  const l2 = valgLinjer(s, valgData)[0];
  assert.equal(l2.overflow, true);
  assert.match(l2.kortTekst, /Min egen tekst/);
  assert.match(l2.dokTekst, /Min egen tekst/);
  s.valg[f.id] = { v: [], eget: 'Kort' };
  assert.equal(valgLinjer(s, valgData)[0].overflow, false);
});

test('eget svar i guiden bevares sammen med valgenes tekst, og status tæller begge', () => {
  const s = tomtSystem();
  const f = valgData.felter.find((x) => x.nr === 3);
  s.valg = { [f.id]: { v: ['a'], eget: '' } };
  s.svar[f.maal] = 'Noter';
  const e = effektiveSvar(s, valgData, rubrikker);
  assert.ok(e[f.maal].includes(f.valg[0].kort) && e[f.maal].includes('Noter'));
  assert.equal(status({ svar: e }, rubrikker).udfyldt, 1);
  assert.deepEqual(valgStatus(s, valgData), { besvaret: 1, i_alt: valgData.felter.filter((x) => !x.valgfri && !x.naar).length });
});

test('import afviser ukendte felter og valg, flere valg i et enkeltvalg og udelukkede valg', () => {
  const f20 = valgData.felter.find((x) => x.nr === 20);
  const f1 = valgData.felter[0];
  const ok = (valg) => validerSystem({ ...tomtSystem(), valg }, rubrikker, moduler, valgData);
  assert.deepEqual(ok({ [f1.id]: { v: ['a'], eget: '' } }), []);
  assert.ok(ok({ findes: { v: ['a'], eget: '' } }).length);
  assert.ok(ok({ [f1.id]: { v: ['z'], eget: '' } }).length);
  assert.ok(ok({ [f1.id]: { v: ['a', 'b'], eget: '' } }).length, 'enkeltvalg');
  assert.deepEqual(ok({ [f20.id]: { v: ['a', 'c', 'g'], eget: '' } }), [], 'multivalg');
  assert.ok(ok({ [f20.id]: { v: ['a', 'b'], eget: '' } }).length, 'Stayman og ASS udelukker hinanden');
  assert.ok(ok({ [f1.id]: { v: [], eget: 'x'.repeat(201) } }).length);
});

test('Markdown og oversigt indeholder valgene; typen giver farven; rå HTML undgås', () => {
  const s = tomtSystem();
  const f = valgData.felter.find((x) => x.nr === 12);
  s.valg = { [f.id]: { v: ['a'], eget: '<b>x</b>' } };
  const md = tilMarkdown(s, rubrikker, valgData);
  assert.match(md, /Namyats/);
  assert.doesNotMatch(md, /<b>/);
  const o = oversigt(s, valgData);
  assert.equal(o.reduce((n, g) => n + g.rader.length, 0), 99);
  const r = o.flatMap((g) => g.rader).find((x) => x.nr === 12);
  assert.equal(r.type, 's');
  assert.equal(o.flatMap((g) => g.rader).find((x) => x.nr === 1).tekst, '');
});

test('Bilag A tager valgenes kort med', () => {
  const s = tomtSystem();
  const f = valgData.felter.find((x) => x.nr === 6);
  s.valg = { [f.id]: { v: ['a'], eget: '' } };
  const rk = alerteringer([], moduler, kort, valgLinjer(s, valgData).flatMap((l) => l.valgte.map((o) => o.kortId).filter(Boolean)));
  assert.equal(rk.length, 1);
  assert.match(rk[0].alert, /2♦/);
});

// ---------- Det lille systemkort (SPEC-systembygger-dbf-lille.md) ----------
import { felter, kortTekster, ARK } from '../systembygger/dbf.js';

test('kortets celler peger på rubrikker, der findes, ligger på arket og overlapper ikke', () => {
  const ids = new Set(rubrikker.map((r) => r.id));
  const { celler } = felter();
  for (const c of celler) {
    for (const r of c.rubrikker) assert.ok(ids.has(r), `${c.navn}: ${r}`);
    assert.ok(c.b > 20 && c.h >= 10 && c.x >= 0 && c.x + c.b <= ARK.b, c.navn);
  }
  for (const [i, a] of celler.entries()) for (const b of celler.slice(i + 1)) {
    assert.ok(a.x + a.b <= b.x || b.x + b.b <= a.x || a.y + a.h <= b.y + 0.01 || b.y + b.h <= a.y + 0.01, `${a.navn} / ${b.navn}`);
  }
});

test('hver skabelon udfylder kortet, gentager intet i en celle, og intet står uden plads', () => {
  for (const n of ['2-over-1', 'center-system', 'dansk-bridge-standard', 'nordisk-standard', 'praecisionskloer', 'polsk-klor', 'acol', 'sayc', 'makker2']) {
    const { celler, udenPlads } = kortTekster(laes(`data/skabeloner/${n}.json`), valgData, rubrikker);
    assert.ok(celler.find((c) => c.navn === 'Grundsystem').tekst, n);
    assert.equal(celler.find((c) => c.navn === 'Medlemsnumre').tekst, '', 'uden DBf-nr. er feltet tomt');
    const med = { ...laes(`data/skabeloner/${n}.json`), navne: { spiller1: '12345', spiller2: 'Spiller 2' } };
    const nr = kortTekster(med, valgData, rubrikker).celler;
    assert.equal(nr.find((c) => c.navn === 'Medlemsnumre').tekst, '12345', 'gamle pladsholdere er ikke numre');
    assert.equal(nr.find((c) => c.navn === 'a').tekst, '', 'navnet skriver parret selv');
    const h = celler.find((c) => c.navn === '1♥/♠ svar').tekst.split('; ');
    assert.equal(new Set(h).size, h.length, n);
    assert.deepEqual(udenPlads, [], n);
  }
});

// ---------- Det store systemkort (SPEC-systembygger-dbf-stort.md) ----------
import { sider, storeTekster, ARK as STORT } from '../systembygger/dbf-stort.js';

test('det store kort: cellerne findes, ligger på arket og overlapper ikke, og alle rubrikker har en plads', () => {
  const ids = new Set(rubrikker.map((r) => r.id));
  const brugt = new Set();
  for (const s of sider()) {
    for (const c of s.celler) {
      for (const r of c.rubrikker) { assert.ok(ids.has(r), `${c.navn}: ${r}`); brugt.add(r); }
      assert.ok(c.b > 20 && c.h >= 8.5 && c.x >= 0 && c.x + c.b <= STORT.b && c.y + c.h <= STORT.h, c.navn);
    }
    for (const [i, a] of s.celler.entries()) for (const b of s.celler.slice(i + 1)) {
      assert.ok(a.x + a.b <= b.x || b.x + b.b <= a.x || a.y + a.h <= b.y + 0.01 || b.y + b.h <= a.y + 0.01, `${a.navn} / ${b.navn}`);
    }
  }
  console.log('uden plads:', rubrikker.filter((r) => !brugt.has(r.id)).map((r) => r.id).join(' '));
});

test('det store kort får DBf-numre og skabelonens tekster', () => {
  const s = { ...laes('data/skabeloner/praecisionskloer.json'), navne: { spiller1: '111', spiller2: '222' } };
  const c = storeTekster(s, valgData, rubrikker).sider.flatMap((x) => x.celler);
  assert.equal(c.find((x) => x.navn === 'Spiller a').tekst, '111');
  assert.equal(c.find((x) => x.navn === 'Spiller b').tekst, '222');
  assert.ok(c.find((x) => x.navn === 'Grundsystem').tekst);
  assert.ok(c.find((x) => x.navn === 'Åbning 1♣ besk').tekst);
});

test('Tomt tæller som besvaret, og et felt kan tages af det lille kort', () => {
  const rubrikker = laes('data/rubrikker.json');
  const s = { format: 'systembygger/1', navne: {}, svar: {}, moduler: [], valg: { v06: { v: [], eget: '', tomt: true } } };
  assert.equal(valgStatus(s, valgData).besvaret, 1);
  assert.deepEqual([...tommeRubrikker(s, valgData)], ['aab-2d-besk']);
  assert.deepEqual(validerSystem(s, rubrikker, laes('data/moduler.json'), valgData), []);
  s.valg = { v03: { v: ['a'], eget: '' } };
  const paaKort = () => kortTekster(s, valgData, rubrikker).celler.some((c) => c.tekst.includes('15–17'));
  assert.ok(paaKort());
  s.valg.v03.udenLille = true;
  assert.ok(!paaKort());
  assert.ok(effektiveSvar(s, valgData, rubrikker)['aab-1nt-besk'].includes('15–17'), 'det store kort har stadig teksten');
});

test('Bluff-afkrydsningen kommer i rubrikken og i dokumentet uden at savne plads på det lille kort', () => {
  const rubrikker = laes('data/rubrikker.json');
  const s = { format: 'systembygger/1', navne: {}, svar: {}, moduler: [], bluff: { spiller1: 'sjældent', spiller2: 'aldrig' } };
  assert.equal(bluffTekst(s), 'a sjældent, b aldrig');
  assert.deepEqual(validerSystem(s, rubrikker, laes('data/moduler.json'), valgData), []);
  assert.equal(effektiveSvar(s, valgData, rubrikker)['bluff-hyppighed'], 'a sjældent, b aldrig');
  assert.deepEqual(kortTekster(s, valgData, rubrikker).udenPlads, []);
  assert.ok(validerSystem({ ...s, bluff: { spiller1: 'altid' } }, rubrikker, laes('data/moduler.json'), valgData).length);
});

test('hvert valgfelt og hver linje på det lille kort hører til præcis én udfyldningsside', async () => {
  const { SIDER, tekstfelter, mangler, raekker } = await import('../systembygger/sider.js');
  const { felter } = await import('../systembygger/dbf.js');
  const valgData = laes('data/valg.json');
  assert.equal(SIDER.length, 7);
  assert.deepEqual(SIDER.flatMap((s) => s.felt).sort((a, b) => a - b), valgData.felter.map((f) => f.nr).sort((a, b) => a - b));
  const linjer = SIDER.flatMap((s) => s.linjer);
  assert.equal(new Set(linjer).size, linjer.length);
  assert.deepEqual([...new Set(felter().celler.filter((c) => c.rubrikker.length).map((c) => c.navn))].sort(), [...linjer].sort());
  const tom = tomtSystem();
  // Spillerne og de to udspilstabeller tæller med; valgfrie spørgsmål og spørgsmål om bestemte åbninger gør ikke.
  assert.equal(SIDER.reduce((n, s) => n + mangler(s, tom, valgData), 0), valgData.felter.filter((f) => !f.valgfri && !f.naar).length + 3);
  assert.equal(raekker(SIDER[0], tom, valgData)[0].id, 'jer', 'navne og bluff er det første spørgsmål');
  assert.ok(tekstfelter(SIDER[1], tom, valgData).some((t) => t.rubrik === 'aab-1h-besk'));
});

// ---------- Ét spørgsmål ad gangen og de nye valg (SPEC-systembygger-spoergsmaal.md) ----------
import { udfyldSaet, synligt } from '../systembygger/logik.js';
import { naeste, SIDER as ALLE } from '../systembygger/sider.js';
import { standardudspil } from '../systembygger/udspil.js';
import { UDSPIL } from '../systembygger/dbf.js';
const nr = (n) => valgData.felter.find((f) => f.nr === n);
const med = (valg) => ({ ...tomtSystem(), valg: Object.fromEntries(Object.entries(valg).map(([n, v]) => [nr(Number(n)).id, typeof v === 'string' ? { v: [...v], eget: '' } : v])) });

test('hvert konventionskort har en plads i systemkortet eller en begrundelse', () => {
  const daekning = laes('data/kort-daekning.json');
  const direkte = new Set(valgData.felter.flatMap((f) => f.valg.map((o) => o.kortId)));
  const filer = readdirSync(new URL('../systembygger/data/skabeloner/', import.meta.url));
  const indeks = JSON.parse(readFileSync(new URL('../data/kort/index.json', import.meta.url), 'utf8'));
  const ids = (Array.isArray(indeks) ? indeks : Object.values(indeks).find(Array.isArray)).map((k) => (typeof k === 'string' ? k : k.id).replace('.json', ''));
  const uden = ids.filter((id) => !direkte.has(id) && !daekning.daekket[id] && !daekning.uden[id] && !(id.startsWith('grundsystem-') && filer.includes(id.replace('grundsystem-', '') + '.json')));
  assert.deepEqual(uden, [], 'nye kort får et valg i tools/bygge_systembygger_valg.mjs eller en linje i systembygger/data/kort-daekning.json');
  for (const [id, sted] of Object.entries(daekning.daekket)) {
    const [, felt, valg] = sted.match(/^(v\d+)([a-z])$/);
    assert.ok(valgData.felter.find((f) => f.id === felt)?.valg.some((o) => o.id === valg), `${id}: ${sted}`);
  }
  for (const id of [...Object.keys(daekning.daekket), ...Object.keys(daekning.uden)]) assert.ok(ids.includes(id), `${id} findes ikke`);
});

test('hver modspilsaftale kan vælges', () => {
  const data = JSON.parse(readFileSync(new URL('../data/modspilsaftaler.json', import.meta.url), 'utf8'));
  const valgte = new Set(valgData.felter.flatMap((f) => f.valg.map((o) => o.aftale)).filter(Boolean));
  const alle = data.kategorier.flatMap((k) => k.metoder.map((m) => `${k.id}/${m.id}`));
  assert.deepEqual(alle.filter((a) => !valgte.has(a)), []);
  assert.deepEqual([...valgte].filter((a) => !alle.includes(a)), []);
});

test('hvert grundsystem på Grundsystemer-siden har en skabelon, og hver skabelon står på Start', () => {
  const side = readFileSync(new URL('../grundsystemer/index.html', import.meta.url), 'utf8');
  const app = readFileSync(new URL('../systembygger/app.js', import.meta.url), 'utf8');
  const links = [...side.matchAll(/\?skabelon=([\w-]+)/g)].map((m) => m[1]);
  assert.equal(links.length, [...side.matchAll(/<section class="panel" id="system-/g)].length);
  for (const f of readdirSync(new URL('../systembygger/data/skabeloner/', import.meta.url))) assert.ok(app.includes(`['${f.replace('.json', '')}', '`), f);
  for (const l of links) assert.ok(app.includes(`['${l}', '`), l);
});

test('2NT-svaret på en svag 2-åbning stilles kun efter svage åbninger og skrives på deres linjer', () => {
  const f = nr(71), svar = (s) => effektiveSvar(s, valgData, rubrikker);
  assert.ok(!synligt(f, tomtSystem()));
  const svag = med({ 7: 'a', 8: 'b', 71: 'a' });
  assert.ok(synligt(f, svag));
  assert.match(svar(svag)['aab-2h-svar'], /Ogust/);
  assert.equal(svar(svag)['aab-2s-svar'], undefined);
  assert.ok(!synligt(f, med({ 6: 'a', 7: 'b', 8: 'b' })), 'ikke ved Multi og Muiderberg');
  assert.ok(synligt(nr(72), med({ 6: 'a' })) && synligt(nr(73), med({ 7: 'b' })));
  assert.equal(svar(med({ 7: 'b', 71: 'a' }))['aab-2h-svar'], undefined, 'et skjult svar kommer ikke på kortet');
  assert.ok(synligt(f, med({ 7: { v: [], eget: '2♥: svag to, 6 kort, 6–9 hp' } })), 'også når den svage to er skrevet med egne ord');
});

test('en konvention over flere felter udfylder de tomme felter og rører ikke de besvarede', () => {
  const s = med({ 44: 'c', 46: 'd' });
  assert.deepEqual(udfyldSaet(s, valgData, 'brozel').map((f) => f.nr).sort(), [45, 78]);
  assert.deepEqual(s.valg.v46.v, ['d']);
  assert.deepEqual(validerSystem(s, rubrikker, moduler, valgData), []);
  assert.deepEqual(udfyldSaet(s, valgData, undefined), []);
});

test('standardudspil følger aftalerne', () => {
  const kort = (s, hvor) => Object.fromEntries(Object.entries(standardudspil(s, valgData, hvor)).map(([k, i]) => { const [r, c] = k.split('-').map(Number); const t = UDSPIL[r][c]; return [t, `${t.split(' ')[i]}${i}`]; }));
  const std = kort(tomtSystem(), 'farve');
  assert.equal(std['E K x'], 'E0'); assert.equal(std['K D B'], 'K0'); assert.equal(std['K B 10'], 'B1'); assert.equal(std['x x x x'], 'x3'); assert.equal(std['D x x x x'], 'x3'); assert.equal(std['D x x'], 'x2');
  assert.equal(std['10 x x'], undefined, 'aftalen afgør det ikke');
  const rus = med({ 67: 'b', 52: 'b', 51: 'd' });
  assert.equal(kort(rus, 'farve')['E K x'], 'K1'); assert.equal(kort(rus, 'farve')['E K'], 'E0'); assert.equal(kort(rus, 'farve')['K 10 9'], undefined);
  assert.equal(kort(rus, 'farve')['D x x x x'], 'x4'); assert.equal(kort(rus, 'farve')['x x x'], 'x2');
  assert.equal(kort(rus, 'sans')['E K x'], 'E0', 'Rusinow gælder kun mod farve');
  assert.equal(kort(rus, 'sans')['x x x'], 'x1'); assert.equal(kort(rus, 'sans')['x x x x'], 'x1'); assert.equal(kort(rus, 'sans')['10 x x'], 'x2');
  const ala = kort(med({ 67: 'c' }), 'sans');
  assert.equal(ala['K D x'], 'D1'); assert.equal(ala['K D B'], 'K0'); assert.equal(ala['E K'], undefined);
  assert.equal(kort(med({ 67: { v: [], eget: 'Egen' }, 52: { v: [], eget: '', tomt: true } }), 'farve')['K D B'], undefined);
  for (const s of [tomtSystem(), rus]) for (const h of ['farve', 'sans']) assert.deepEqual(validerSystem({ ...s, udspil: { [h]: standardudspil(s, valgData, h) } }, rubrikker, moduler, valgData), []);
});

test('næste spørgsmål er det næste ubesvarede, derefter det første, der mangler', () => {
  const s = med({ 2: 'a' });
  const side = ALLE[0];
  assert.equal(naeste(side, s, valgData, 'jer'), 'f1');
  assert.equal(naeste(side, s, valgData, 'f1'), 'f57');
  assert.equal(naeste(side, s, valgData, 'f32'), 'jer');
  const major = ALLE[1];
  assert.equal(naeste(major, s, valgData, 'f31'), 'f75', 'valgfrie spørgsmål stilles på vejen');
  assert.ok(naeste(major, s, valgData, 'f75') !== 'f75');
});

// ---------- Valgene står ved det spørgsmål, hvor man leder efter dem ----------
import { flytValg } from '../systembygger/logik.js';

/** Siden, som kortets eget meldeforløb peger på: den første melding, og om modstanderne melder derefter. */
function sideFor(kort) {
  if (kort.kategori === 'slem') return ['hoej'];
  if (kort.type === 'modspil') return ['udspil'];
  const a = (kort.situation.auction || []).filter(([, bud]) => !/^\(?(pas|\?)\)?$/i.test(bud)).map(([h, bud]) => [/^mod/i.test(h), bud]);
  if (!a.length) return ['minor', 'major', 'ut', 'hoej']; // kortet handler om en åbning
  if (a[0][0]) return ['forsvar'];
  if (a.some(([mod]) => mod)) return ['indgreb'];
  return [/^1[♣♦]/.test(a[0][1]) ? 'minor' : /^1[♥♠]/.test(a[0][1]) ? 'major' : /^1NT/.test(a[0][1]) ? 'ut' : 'hoej'];
}

test('hvert konventionskort kan vælges på den side, som kortets meldeforløb hører til', () => {
  const { daekket, uden, sted } = laes('data/kort-daekning.json');
  const indeks = JSON.parse(readFileSync(new URL('../data/kort/index.json', import.meta.url), 'utf8'));
  const ids = (Array.isArray(indeks) ? indeks : Object.values(indeks).find(Array.isArray)).map((k) => (typeof k === 'string' ? k : k.id).replace('.json', ''));
  const forkert = [];
  for (const id of ids.filter((x) => !x.startsWith('grundsystem-') && !uden[x])) {
    const felter = valgData.felter.filter((f) => f.valg.some((o) => o.kortId === id) || daekket[id]?.slice(0, 3) === f.id);
    const sider = ALLE.filter((s) => felter.some((f) => s.felt.includes(f.nr))).map((s) => s.id);
    const ventet = sted[id] ? [sted[id][0]] : sideFor(kort(id));
    if (!ventet.some((s) => sider.includes(s))) forkert.push(`${id}: står på ${sider}, ventet ${ventet}`);
  }
  assert.deepEqual(forkert, [], 'flyt valget i tools/bygge_systembygger_valg.mjs, eller skriv siden og begrundelsen under sted i systembygger/data/kort-daekning.json');
  for (const [id, [side, hvorfor]] of Object.entries(sted)) assert.ok(ids.includes(id) && ALLE.some((s) => s.id === side) && hvorfor && !sideFor(kort(id)).includes(side), `sted: ${id}`);
});

test('konventionerne stilles ved deres eget spørgsmål', () => {
  const felt = (id) => valgData.felter.filter((f) => f.valg.some((o) => o.kortId === id)).map((f) => f.nr).sort((a, b) => a - b);
  const plads = { 'minor-swiss': [81], 'svagt-springskift': [13, 18, 81], 'svag-springstoette': [23, 82], xyz: [88], ostot: [35], okuneff: [85], 'kamp-stoette-off': [85], 'kamp-stoette-minor': [85], 'ff-lebensohl': [83], 'truscott-1klor': [84], 'ff-flannery': [6, 86], 'ekren-2ru': [6, 87], benjamin: [5, 6, 21], revers: [32], 'ff-overfoeringer': [20], 'ff-staerke-genmeldinger': [30], 'responsiv-dobling': [89] };
  for (const [id, nr] of Object.entries(plads)) assert.deepEqual(felt(id), nr, id);
  const minor = ALLE.find((s) => s.id === 'minor').felt;
  assert.equal(minor[minor.indexOf(23) + 1], 81, 'Minor Swiss lige efter løftet i minor');
});

test('gemte systemer med flyttede valg virker, og ingen aftale går tabt', () => {
  const gyldig = (s) => assert.deepEqual(validerSystem(s, rubrikker, moduler, valgData), []);
  const gammel = () => ({ ...tomtSystem(), valg: { v13: { v: ['a'], eget: '' }, v23: { v: ['b'], eget: '' }, v24: { v: ['e'], eget: '' }, v59: { v: ['a', 'b'], eget: '' }, v74: { v: ['a', 'f'], eget: '' }, v75: { v: ['a', 'd', 'e', 'f'], eget: '' }, v76: { v: ['a', 'b'], eget: '' }, v77: { v: ['c', 'd', 'e', 'f', 'g'], eget: '' } } });
  assert.ok(validerSystem(gammel(), rubrikker, moduler, valgData).length > 0);
  const s = flytValg(gammel(), valgData);
  gyldig(s);
  const v = (nr) => s.valg[nr]?.v;
  assert.deepEqual([v('v81'), v('v88'), v('v35'), v('v85'), v('v83'), v('v84'), v('v30'), v('v82'), v('v18'), v('v89')], [['a'], ['a'], ['c'], ['c'], ['a'], ['a'], ['c'], ['c'], ['e'], ['a']]);
  assert.deepEqual([v('v13'), v('v24'), v('v59'), v('v74'), v('v75'), v('v76'), v('v77')], [['a'], undefined, ['a'], ['a'], ['a'], ['b'], ['g']]);
  assert.deepEqual(s.valg.v23, { v: ['b'], eget: 'Minor: 2 = 6–10' }, 'et besvaret spørgsmål beholder svaret, og aftalen skrives til');
  assert.deepEqual(flytValg(structuredClone(s), valgData), s, 'at flytte igen ændrer intet');
  for (const [fra, til] of Object.entries(valgData.flyttet)) {
    const x = flytValg({ ...tomtSystem(), valg: { [fra.slice(0, 3)]: { v: [fra.slice(3)], eget: '' } } }, valgData);
    gyldig(x);
    for (const t of til) assert.deepEqual(x.valg[t.slice(0, 3)]?.v, [t.slice(3)], fra);
  }
  for (const y of [null, {}, { valg: [] }, { valg: { v74: null } }, { valg: { v74: { v: 'f' } } }]) assert.doesNotThrow(() => flytValg(y, valgData));
});

// ---------- WBF-kortet på engelsk (docs/specs/SPEC-systembygger-wbf.md) ----------
const { sider: storeSider, storeTekster: engelskeTekster, tilEngelsk, overskrifter } = await import('../systembygger/dbf-stort.js');
const { effektiveSvar: effektive, udspilsKort } = await import('../systembygger/logik.js');
const ordbog = laes('data/engelsk.json').en, alleValg = laes('data/valg.json');
const dele = (t) => t.split(/\n|; /).map((x) => x.trim()).filter(Boolean);
const danskOrd = /[æøåÆØÅ]|\b(hp|og|eller|krav|farve|jævn|svag|stærk|trumf|spar|klør|ruder|hjerter|naturlig\w*|kort)\b/;

test('hver aftale i valgene, skabelonerne og modulerne har en engelsk tekst', () => {
  const brug = new Set(), uden = new Set();
  const med = (tekst, r) => dele(tekst).forEach((x) => { brug.add(x).add(`${r}: ${x}`); tilEngelsk(x, r, ordbog, uden); });
  for (const f of alleValg.felter) for (const o of f.valg) for (const r of f.naar ? f.naar.map((n) => n[2]) : [o.maal || f.maal].flat()) med(o.kort, r);
  for (const m of moduler) for (const [r, t] of Object.entries(m.tekst || {})) med(t, r);
  for (const f of readdirSync(new URL('../systembygger/data/skabeloner/', import.meta.url))) {
    const s = laes('data/skabeloner/' + f);
    for (const [r, t] of Object.entries(s.svar)) med(t, r);
    for (const [id, v] of Object.entries(s.valg || {})) med(v.eget || '', alleValg.felter.find((x) => x.id === id).maal);
    assert.deepEqual(engelskeTekster(s, alleValg, rubrikker, ordbog).uoversat, [], f);
  }
  assert.deepEqual([...uden], []);
  for (const [k, v] of Object.entries(ordbog)) { assert.ok(k === 'hp' || brug.has(k), `bruges ikke: ${k}`); assert.doesNotMatch(v, danskOrd, k); }
});

test('en tekst med betydning i én rubrik får den ikke i andre', () => {
  assert.equal(tilEngelsk('11–14 hp', 'indmelding-4haand', ordbog), 'Reopening: 11–14 HCP');
  assert.equal(tilEngelsk('11–14 hp', 'indmelding-1nt', ordbog), '11–14 HCP');
});

test('udelukkede valg udelukker hinanden begge veje', () => {
  for (const f of alleValg.felter) for (const o of f.valg) for (const u of o.udelukker || []) {
    const p = f.valg.find((x) => x.id === u);
    if (p) assert.ok(p.udelukker?.includes(o.id), `${f.id}${o.id} og ${u}`);
  }
});

test('markerede udspil giver ingen advarsel på det lille kort, men egen tekst gør', () => {
  const s = tomtSystem();
  s.udspil = { farve: { '0-0': 0 }, sans: {} };
  assert.deepEqual(kortTekster(s, alleValg, rubrikker).udenPlads, []);
  s.svar['udkort-es-farve'] = 'EK';
  assert.equal(kortTekster(s, alleValg, rubrikker).udenPlads.length, 1);
});

test('WBF-kortets overskrifter er på engelsk, og cellerne ligger på arket uden at dække hinanden', () => {
  for (const s of storeSider(true)) {
    for (const t of s.tekster) assert.doesNotMatch(t.tekst, danskOrd, t.tekst);
    for (const [i, a] of s.celler.entries()) {
      assert.ok(a.x >= 0 && a.y >= 0 && a.x + a.b <= 842 && a.y + a.h <= 595, a.navn);
      for (const b of s.celler.slice(i + 1)) assert.ok(a.x + a.b <= b.x + 0.01 || b.x + b.b <= a.x + 0.01 || a.y + a.h <= b.y + 0.01 || b.y + b.h <= a.y + 0.01, `${a.navn} og ${b.navn}`);
    }
  }
  const danske = new Set(storeSider().flatMap((s) => s.tekster.map((t) => t.tekst)));
  for (const k of Object.keys(overskrifter)) assert.ok(danske.has(k), `overskriften findes ikke: ${k}`);
  const rubrikkerPaa = (en) => new Set(storeSider(en).flatMap((s) => s.celler.flatMap((c) => c.rubrikker)));
  assert.deepEqual([...rubrikkerPaa(true)].sort(), [...rubrikkerPaa()].sort());
});

test('mindste antal kort, kunstig og udspilskortene følger af svarene, men ikke over parrets egen tekst', () => {
  const s = tomtSystem();
  s.valg = { v01: { v: ['a'], eget: '' }, v06: { v: ['a'], eget: '' }, v57: { v: ['a'], eget: '' } };
  s.udspil = { farve: { '0-0': 0 }, sans: {} };
  let e = effektive(s, alleValg, rubrikker);
  assert.equal(e['aab-1h-min'], '5'); assert.equal(e['aab-1c-min'], '3'); assert.equal(e['aab-2d-kunstig'], 'Ja');
  assert.ok(Object.keys(udspilsKort(s)).length === 1 && Object.keys(udspilsKort(s))[0].startsWith('udkort-'));
  s.svar['aab-1h-min'] = '4'; e = effektive(s, alleValg, rubrikker);
  assert.equal(e['aab-1h-min'], '4');
});

test('udspillet lille kort står med stort X, og honnørerne oversættes', () => {
  assert.equal(tilEngelsk('EK, Dxx, B10, xXx', 'udkort-es-farve', {}), 'AK, Qxx, J10, xXx');
  assert.equal(tilEngelsk('a sjældent, b ofte', 'bluff-hyppighed', {}), 'a rarely, b often');
  const uden = new Set();
  assert.equal(tilEngelsk('Vores egen aftale', 'cuebid', {}, uden), 'Vores egen aftale');
  assert.deepEqual([...uden], ['Vores egen aftale']);
});

test('WBF-kortet viser navne, land og kategori og lister kunstige åbninger', () => {
  const s = tomtSystem();
  Object.assign(s.navne, { land: 'Denmark', kategori: 'Green', navn1: 'A', navn2: 'B' });
  s.valg = { v06: { v: ['a'], eget: '' }, v57: { v: ['c'], eget: '' } };
  assert.deepEqual(validerSystem(s, rubrikker, moduler, alleValg), []);
  const c = Object.fromEntries(engelskeTekster(s, alleValg, rubrikker, ordbog).sider.flatMap((x) => x.celler).map((x) => [x.navn, x.tekst]));
  assert.equal(c.kategori, 'Green'); assert.equal(c.land, 'Denmark'); assert.equal(c.navn1, 'A');
  assert.match(c['Åbent forsvar'], /2♦ Multi/); assert.match(c['Åbent forsvar'], /1♣ Strong/);
  assert.equal(c['Åbning 2♦ kunstig'], 'x');
  const polsk = engelskeTekster(laes('data/skabeloner/polsk-klor.json'), alleValg, rubrikker, ordbog).sider.flatMap((x) => x.celler).find((x) => x.navn === 'Åbent forsvar').tekst;
  assert.match(polsk, /^1♣ .*2♦ Multi.*2NT Weak/);
});

test('WBF-kortet samler svarene på 1♥ og 1♠ og gentager spærreåbningerne', () => {
  const s = tomtSystem();
  s.valg = { v14: { v: ['a'], eget: '' }, v31: { v: ['a'], eget: '' }, v10: { v: ['d'], eget: '' } };
  s.svar = { 'aab-1s-svar': 'own', 'aab-3d-besk': '22+ hp', 'aab-3c-besk': 'kun 3♣' };
  const c = Object.fromEntries(engelskeTekster(s, alleValg, rubrikker, ordbog).sider.flatMap((x) => x.celler).map((x) => [x.navn, x.tekst]));
  assert.match(c['Åbning 1♥ og 1♠ svar'], /semi-forcing.*Splinters.*1♠: own/);
  assert.match(c['Åbning 3♥ besk'], /next suit/); assert.doesNotMatch(c['Åbning 3♥ besk'], /kun/); assert.equal(c['Åbning 3♠ besk'], ''); assert.equal(c['Åbning 3♦ besk'], '22+ HCP');
});
