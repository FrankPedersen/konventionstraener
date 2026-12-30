// Systembygger: status, niveau, konflikter, validering og eksport (SPEC-systembygger.md).
// ES-modul, der også kører i Node (tools/systembygger.test.mjs). Ingen adgang til siden eller lageret.

import { UDSPIL } from './udspilstabel.js';

export const FORMAT = 'systembygger/1';
export const MAX_SVAR = 2000;
const NAVNEFELTER = ['spiller1', 'spiller2', 'navn1', 'navn2', 'turnering', 'division', 'holdnr', 'land', 'kategori'];

export const BLUFF = ['aldrig', 'sjældent', 'ofte'];
/** "a sjældent, b aldrig" ud fra afkrydsningen på Start; tom, når intet er krydset af. */
export const bluffTekst = (system) => [['a', 'spiller1'], ['b', 'spiller2']].filter(([, k]) => BLUFF.includes(system.bluff?.[k])).map(([n, k]) => `${n} ${system.bluff[k]}`).join(', ');

export function tomtSystem() {
  return { format: FORMAT, navne: { spiller1: '', spiller2: '' }, svar: {}, moduler: [] };
}

/** DBf-nummeret for spiller1/spiller2. Ældre filer har pladsholderne "Spiller 1" og "Spiller 2", som ikke er numre. */
export const dbfNummer = (system, k) => { const v = String((system.navne || {})[k] || '').trim(); return /^(Spiller [12]|Makker [12]|Mig)$/.test(v) ? '' : v; };

const udfyldt = (v) => typeof v === 'string' && v.trim() !== '';

/** Udfyldte og samlede rubrikker, procent, tal pr. niveau og de tomme rubrikker med de vigtigste først. */
export function status(system, rubrikker, tomme = new Set()) {
  const niveauer = {};
  for (let n = 1; n <= 5; n++) niveauer[n] = { udfyldt: 0, i_alt: 0 };
  let u = 0;
  const mangler = [];
  rubrikker.forEach((r, i) => {
    const ok = udfyldt(system.svar[r.id]) || tomme.has(r.id);
    niveauer[r.niveau].i_alt++;
    if (ok) { u++; niveauer[r.niveau].udfyldt++; } else mangler.push({ id: r.id, dbf: r.dbf, niveau: r.niveau, vigtig: r.vigtig ?? 9, raekke: i });
  });
  mangler.sort((a, b) => a.vigtig - b.vigtig || a.raekke - b.raekke);
  const i_alt = rubrikker.length;
  return { udfyldt: u, i_alt, pct: i_alt ? Math.round((100 * u) / i_alt) : 0, niveauer, mangler: mangler.map(({ id, dbf, niveau }) => ({ id, dbf, niveau })) };
}

/** Medianen af de valgte modulers niveau, afrundet op; advarsler for moduler mindst 3 trin over medianen. */
export function niveau(valgte, moduler) {
  const valgt = valgte.map((id) => moduler.find((m) => m.id === id)).filter(Boolean);
  if (!valgt.length) return { niveau: 0, advarsler: [] };
  const n = valgt.map((m) => m.niveau).sort((a, b) => a - b);
  const mid = n.length >> 1;
  const med = Math.ceil(n.length % 2 ? n[mid] : (n[mid - 1] + n[mid]) / 2);
  return { niveau: med, advarsler: valgt.filter((m) => m.niveau - med >= 3).map((m) => ({ id: m.id, titel: m.titel, niveau: m.niveau })) };
}

/** Moduler, der bruger samme plads. */
export function konflikter(valgte, moduler) {
  const pr = {};
  for (const id of valgte) {
    const m = moduler.find((x) => x.id === id);
    if (m) (pr[m.plads] ||= []).push(m.id);
  }
  return Object.entries(pr).filter(([, ids]) => ids.length > 1).map(([plads, ids]) => ({ plads, moduler: ids }));
}

/** Fejltekster for et system; tom liste, når det er gyldigt. Indholdet bruges kun som tekst. */
export function validerSystem(s, rubrikker, moduler, valgData) {
  const fejl = [];
  if (!s || typeof s !== 'object' || Array.isArray(s)) return ['Filen er ikke et system.'];
  if (s.format !== FORMAT) fejl.push('Ukendt format.');
  const ids = new Set(rubrikker.map((r) => r.id));
  if (!s.svar || typeof s.svar !== 'object' || Array.isArray(s.svar)) fejl.push('Svarene mangler.');
  else {
    for (const [k, v] of Object.entries(s.svar)) {
      if (!ids.has(k)) fejl.push(`Ukendt rubrik: ${k}.`);
      else if (typeof v !== 'string') fejl.push(`Svaret i ${k} er ikke tekst.`);
      else if (v.length > MAX_SVAR) fejl.push(`Svaret i ${k} er for langt.`);
    }
  }
  const mids = new Set(moduler.map((m) => m.id));
  if (!Array.isArray(s.moduler)) fejl.push('Modulerne mangler.');
  else for (const id of s.moduler) if (!mids.has(id)) fejl.push(`Ukendt modul: ${String(id).slice(0, 40)}.`);
  if (s.navne !== undefined) {
    if (!s.navne || typeof s.navne !== 'object') fejl.push('Navnene er ugyldige.');
    else for (const [k, v] of Object.entries(s.navne)) if (!NAVNEFELTER.includes(k) || typeof v !== 'string' || v.length > 100) fejl.push(`Ugyldigt navn: ${k}.`);
  }
  if (s.bluff !== undefined) {
    if (!s.bluff || typeof s.bluff !== 'object') fejl.push('Bluff-afkrydsningen er ugyldig.');
    else for (const [k, v] of Object.entries(s.bluff)) if (!['spiller1', 'spiller2'].includes(k) || !BLUFF.includes(v)) fejl.push('Ugyldig bluff-afkrydsning.');
  }
  if (s.udspil !== undefined) {
    const gyldig = (o) => o && typeof o === 'object' && Object.entries(o).every(([k, v]) => /^[0-6]-[0-2]$/.test(k) && Number.isInteger(v) && v >= 0 && v <= 4);
    if (!s.udspil || typeof s.udspil !== 'object' || !Object.entries(s.udspil).every(([k, o]) => (k === 'farve' || k === 'sans') && gyldig(o))) fejl.push('Udspillene er ugyldige.');
  }
  if (s.valg !== undefined) fejl.push(...validerValg(s.valg, valgData));
  return fejl;
}

const MAX_EGET = 200;
const OVERFLOW = 35;

function validerValg(valg, valgData) {
  const fejl = [];
  if (!valg || typeof valg !== 'object' || Array.isArray(valg)) return ['Valgene er ugyldige.'];
  if (!valgData) return fejl;
  const felter = new Map(valgData.felter.map((f) => [f.id, f]));
  for (const [fid, x] of Object.entries(valg)) {
    const f = felter.get(fid);
    if (!f) { fejl.push(`Ukendt felt: ${fid.slice(0, 20)}.`); continue; }
    if (!x || typeof x !== 'object' || !Array.isArray(x.v)) { fejl.push(`Valget i ${fid} er ugyldigt.`); continue; }
    const ids = new Set(f.valg.map((o) => o.id));
    for (const v of x.v) if (!ids.has(v)) fejl.push(`Ukendt valg i ${fid}.`);
    if (new Set(x.v).size !== x.v.length) fejl.push(`Dobbelt valg i ${fid}.`);
    if (!f.multi && x.v.length > 1) fejl.push(`Kun ét valg er tilladt i ${fid}.`);
    for (const v of x.v) for (const u of (f.valg.find((o) => o.id === v)?.udelukker || [])) if (x.v.includes(u)) fejl.push(`Valgene i ${fid} kan ikke vælges sammen.`);
    for (const k of ['tomt', 'udenLille']) if (x[k] !== undefined && typeof x[k] !== 'boolean') fejl.push(`Ugyldigt mærke i ${fid}.`);
    if (x.tomt && (!kanVaereTom(f) || x.v.length || String(x.eget || '').trim())) fejl.push(`Feltet ${fid} kan ikke være tomt.`);
    if (x.eget !== undefined && (typeof x.eget !== 'string' || x.eget.length > MAX_EGET)) fejl.push(`Eget valg i ${fid} er ugyldigt eller for langt.`);
  }
  return fejl;
}

/** Flytter valg, som har fået et andet spørgsmål (valgData.flyttet), i et gemt system eller en fil. Kaldes før validerSystem.
 *  Et besvaret spørgsmål beholder sit svar; er der ikke plads nogen af de nye steder, skrives aftalen til som egen tekst. */
export function flytValg(s, valgData) {
  const valg = s?.valg;
  if (!valg || typeof valg !== 'object' || Array.isArray(valg)) return s;
  for (const [fra, til] of Object.entries(valgData.flyttet || {})) {
    const fid = fra.slice(0, 3), id = fra.slice(3), gl = valg[fid];
    if (!gl || !Array.isArray(gl.v) || !gl.v.includes(id)) continue;
    gl.v = gl.v.filter((v) => v !== id);
    if (!gl.v.length && !String(gl.eget || '').trim()) delete valg[fid];
    const steder = til.map((t) => ({ f: valgData.felter.find((f) => f.id === t.slice(0, 3)), v: t.slice(3) }));
    let staar = false;
    for (const { f, v } of steder) {
      const x = valg[f.id];
      if (!x || (Array.isArray(x.v) && !x.v.length && !x.tomt && !String(x.eget || '').trim())) { valg[f.id] = { v: [v], eget: '' }; staar = true; }
      else if (Array.isArray(x.v) && x.v.includes(v)) staar = true;
      else if (f.multi && Array.isArray(x.v) && !x.tomt) { x.v.push(v); staar = true; }
    }
    if (staar) continue;
    const { f, v } = steder[0], x = valg[f.id], tekst = f.valg.find((o) => o.id === v).kort;
    const ny = [String(x.eget || '').trim(), tekst].filter(Boolean).join('; ');
    if (ny.length <= MAX_EGET && !String(x.eget || '').includes(tekst)) { x.eget = ny; delete x.tomt; }
  }
  return s;
}

/** Linjerne, som et felt med `naar` skriver i nu: tom, når ingen af åbningerne er valgt. */
const aabneLinjer = (f, system) => f.naar.filter(([id, valg, , ord]) => {
  const x = (system.valg || {})[id];
  return x && ((x.v || []).some((v) => valg.includes(v)) || (ord && String(x.eget || '').toLowerCase().includes(ord)));
}).map((n) => n[2]);
/** Et felt med `naar` stilles kun, når åbningen, det hører til, er valgt (fx 2NT-svaret på en svag 2-åbning). */
export const synligt = (f, system) => !f.naar || aabneLinjer(f, system).length > 0;
const linjerFor = (f, o, system) => (f.naar ? aabneLinjer(f, system) : [o?.maal || f.maal].flat());

/** Vælger et svar og udfylder de ubesvarede felter, som hører til samme konvention (fx de andre meldinger i Brozel). */
export function udfyldSaet(system, valgData, saet) {
  if (!saet) return [];
  const nye = [];
  for (const f of valgData.felter) {
    const x = (system.valg || {})[f.id];
    const o = f.valg.find((y) => y.saet === saet);
    if (!o || f.multi || !synligt(f, system) || (x && (x.tomt || x.v?.length || x.eget?.trim()))) continue;
    (system.valg ||= {})[f.id] = { v: [o.id], eget: '' };
    nye.push(f);
  }
  return nye;
}

/** Valgene pr. felt i feltets rækkefølge: valgte valg, Eget valg, kortTekst (til kortet), dokTekst (til dokumentet) og overløb. */
export function valgLinjer(system, valgData) {
  const ud = [];
  for (const f of valgData.felter) {
    const x = (system.valg || {})[f.id];
    if (!x || !synligt(f, system)) continue;
    const valgte = f.valg.filter((o) => (x.v || []).includes(o.id));
    const eget = typeof x.eget === 'string' ? x.eget.trim() : '';
    if (!valgte.length && !eget) continue;
    ud.push({
      felt: f, valgte, eget,
      kortTekst: [...valgte.map((o) => o.kort), ...(eget ? [eget] : [])].join('; '),
      dokTekst: [...valgte.map((o) => o.dok), ...(eget ? [eget] : [])].join(' '),
      overflow: eget.length > OVERFLOW,
    });
  }
  return ud;
}

/** Rubrikkernes tekst: valgenes kortTekst først, derefter det, parret selv har skrevet i guiden. */
export function effektiveSvar(system, valgData, rubrikker) {
  const ud = {};
  for (const [k, v] of Object.entries(system.svar || {})) if (udfyldt(v)) ud[k] = v.trim();
  const ids = new Set(rubrikker.map((r) => r.id));
  const bluff = bluffTekst(system);
  if (bluff && ids.has('bluff-hyppighed')) ud['bluff-hyppighed'] = [bluff, ud['bluff-hyppighed']].filter(Boolean).join('\n');
  const fraValg = {};
  for (const l of valgLinjer(system, valgData)) {
    const dele = [...l.valgte.map((o) => [o.kort, linjerFor(l.felt, o, system)]), ...(l.eget ? [[l.eget, linjerFor(l.felt, null, system)]] : [])];
    for (const [tekst, maal] of dele) for (const m of maal) if (ids.has(m)) (fraValg[m] ||= []).push(tekst);
  }
  // Systemets navn står først i linjen Grundsystem; ellers kommer valgene før parrets egen tekst.
  for (const [k, t] of Object.entries(fraValg)) ud[k] = (k === 'grundsystem' ? [ud[k], t.join('; ')] : [t.join('; '), ud[k]]).filter(Boolean).join('\n');
  // Rubrikker, der følger af svarene, når parret ikke selv har skrevet dem.
  for (const l of valgLinjer(system, valgData)) for (const o of l.valgte) for (const [k, v] of Object.entries(o.ekstra || {})) if (ids.has(k)) ud[k] ||= v;
  for (const [k, v] of Object.entries(udspilsKort(system))) if (ids.has(k)) ud[k] ||= v;
  return ud;
}

const HONNOER = { E: 'es', K: 'konge', D: 'dame', B: 'bonde', 10: 'tier', 9: 'ni' };
/** Hvad hvert udspil er fra, efter markeringerne i udspilstabellen: {'udkort-es-farve': 'EK, EKx'}. Et lille udspillet kort skrives X: xXxx er det næsthøjeste. */
export function udspilsKort(system) {
  const ud = {};
  for (const hvor of ['farve', 'sans']) for (const [k, i] of Object.entries(system.udspil?.[hvor] || {})) {
    const [r, s] = k.split('-').map(Number), kort = UDSPIL[r]?.[s]?.split(' ');
    if (!kort?.[i]) continue;
    const navn = HONNOER[kort[i]] || (i === kort.length - 1 ? 'lavt' : 'hojt');
    (ud[`udkort-${navn}-${hvor}`] ||= []).push(kort.map((x, n) => (n === i && x === 'x' ? 'X' : x)).join(''));
  }
  return Object.fromEntries(Object.entries(ud).map(([k, l]) => [k, l.join(', ')]));
}

/** Felt 1–3 (grundsystem, mindste styrke og 1NT) udfyldes altid; alle andre kan markeres som tomme. */
export const kanVaereTom = (felt) => felt.nr > 3;
/** DBf's turneringsbestemmelser § 113 B: alle rubrikker om meldinger og modspil udfyldes, når parret har en aftale. Felt 1–3 har alle par en aftale om. */
export const feltMaerke = (felt) => (kanVaereTom(felt) ? 'Obligatorisk, hvis I har en aftale' : 'Obligatorisk');
const erTom = (system, f) => (system.valg || {})[f.id]?.tomt === true;

/** Rubrikker, hvor alle tilhørende felter er markeret som tomme. De tæller ikke som mangler. */
export function tommeRubrikker(system, valgData) {
  const pr = {};
  const besvaret = new Set(valgLinjer(system, valgData).map((l) => l.felt.id));
  for (const f of valgData.felter) if (synligt(f, system) && !(f.valgfri && !besvaret.has(f.id) && !erTom(system, f))) pr[f.maal] = (pr[f.maal] ?? true) && erTom(system, f);
  return new Set(Object.keys(pr).filter((k) => pr[k]));
}

/** Systemet uden de valg, der er taget af det lille systemkort. Det, parret selv har skrevet i guiden, bliver stående. */
export function tilLilleKort(system) {
  if (!system.valg) return system;
  return { ...system, valg: Object.fromEntries(Object.entries(system.valg).filter(([, x]) => !x.udenLille)) };
}

export function valgStatus(system, valgData) {
  const med = valgData.felter.filter((f) => !f.valgfri && synligt(f, system));
  const besvaret = new Set(valgLinjer(system, valgData).map((l) => l.felt.id));
  return { besvaret: med.filter((f) => erTom(system, f) || besvaret.has(f.id)).length, i_alt: med.length };
}

/** Oversigtsarket: alle felter efter sektion med valgets kortTekst (tom, når feltet ikke er besvaret) og valgets type. */
export function oversigt(system, valgData) {
  const pr = new Map(valgLinjer(system, valgData).map((l) => [l.felt.id, l]));
  const grupper = [];
  for (const f of valgData.felter) {
    let g = grupper.find((x) => x.sektion === f.sektion);
    if (!g) grupper.push((g = { sektion: f.sektion, navn: f.sektionsnavn, rader: [] }));
    const l = pr.get(f.id);
    g.rader.push({ nr: f.nr, rubrik: f.rubrik, tekst: l ? l.kortTekst : '', type: l && l.valgte[0] ? l.valgte[0].type : '', overflow: l ? l.overflow : false });
  }
  return grupper;
}

const md = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\r?\n/g, ' ');

/** Systemet som Markdown; al tekst gøres sikker, så der aldrig står rå HTML. */
export function tilMarkdown(system, rubrikker, valgData) {
  const numre = ['spiller1', 'spiller2'].map((k) => dbfNummer(system, k)).filter(Boolean);
  const ud = [`# Systemaftale${numre.length ? `: DBf-nr. ${md(numre.join(' og '))}` : ''}`, ''];
  if (valgData) {
    let del = '';
    for (const l of valgLinjer(system, valgData)) {
      if (l.felt.dokumentdel !== del) { del = l.felt.dokumentdel; ud.push(`## ${md(del)}`, ''); }
      ud.push(`- **${l.felt.nr}. ${md(l.felt.rubrik)}:** ${md(l.dokTekst)}`);
    }
    if (del) ud.push('');
  }
  if (bluffTekst(system)) ud.push(`**Bluff:** ${md(bluffTekst(system))}`, '');
  let gruppe = '';
  for (const r of rubrikker) {
    const v = system.svar[r.id];
    if (!udfyldt(v)) continue;
    if (r.gruppe !== gruppe) { gruppe = r.gruppe; ud.push(`## ${md(gruppe)}`, ''); }
    ud.push(`- **${md(r.dbf)}:** ${md(v.trim())}`);
  }
  return ud.join('\n') + '\n';
}

/** Rækkerne til Bilag A: modulernes alerteringer fra kortene. `kort` er en funktion fra kort-id til kortet. */
export function alerteringer(valgte, moduler, kort, ekstra = []) {
  const ud = [];
  const set = new Set();
  for (const id of valgte) {
    const m = moduler.find((x) => x.id === id);
    if (!m || !m.kort) continue;
    const k = kort(m.kort);
    if (k && k.alert && !set.has(m.kort)) { set.add(m.kort); ud.push({ modul: m.id, titel: m.titel, alert: k.alert }); }
  }
  for (const id of ekstra) {
    const k = set.has(id) ? null : kort(id);
    if (k && k.alert) { set.add(id); ud.push({ modul: id, titel: k.navn, alert: k.alert }); }
  }
  return ud;
}
