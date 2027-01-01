// Konventionsbygger: siden mine-konventioner.html (SPEC-mine-konventioner.md, session 3). Oversigten, editoren med
// huljægerens resultat og systemet efter mock-up'en i docs/specs/design/mine-konventioner/. ES-modul: hjælperne øverst
// (tekster, procenter, kopien fra et konventionskort, filerne) kører også i Node, og start() bygger siden i browseren.
// Teksterne står på dansk og engelsk som T(dansk, engelsk) efter assets/lang.js; brugerens egne tekster (navne, viser,
// noter) oversættes ikke. Huljægeren arbejder i bidder (huljaeger.js), så siden ikke låses.
import { valider, budVaerdi, naesteForloeb, foelger, FARVER, KONVENTION, SYSTEM } from './format.js';
import { forudsaetning as arvetForudsaetning } from './regler.js';
import { afproev, afproevSystem } from './huljaeger.js';
import { hvisFraFelter, felterFraHul, hulFraHaand, lavOpgaver, OPGAVER } from './byg.js';
import { skifterHtml, traeHtml, grenHtml, traeHandling, traeSoeg, traeEscape } from './trae-side.js';

export const LAGER = 'mine-konventioner:v1';
export const INFO = 'mine-konventioner:info';
export const AFPROEVET = 'mine-konventioner:afproevet';
export const SKABELONER = ['stayman', 'multi-2ru'];

const G = globalThis;
const erEn = () => G.LANG === 'en';
export const T = (da, eng) => (erEn() ? eng : da);
export const W = (w) => (typeof G.W === 'function' ? G.W(w) : w);
const SYM = { S: '♠', H: '♥', D: '♦', C: '♣' };
const BENAEVNELSER = ['♣', '♦', '♥', '♠', 'NT'];
// Spillerne regnes bagfra fra "?", hvor Dig melder: den sidste melding er modpartens, den før makkers og så videre.
const BAGFRA = ['Modstander', 'Makker', 'Modstander', 'Dig'];
const ROLLER = ['Åbner', 'Svarer', 'Indmelder', 'Fortsætter', 'Genåbner', 'Dobler'];
const GRAENSE = ['hp', 'sp', 'S', 'H', 'D', 'C', 'esser', 'kontroller'];
const S = (x) => JSON.stringify(x);
// Søjlens bredde som stil; skrevet uden skabelonstreng, så stavekontrollen ikke læser den som tekst.
const bredde = (andel) => 'width:' + Math.round(andel * 100) + '%';

// ---------- tekster ----------

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const suits = (s) => esc(s).replace(/[♠♥♦♣]/g, (c) => `<span class="su ${c === '♥' || c === '♦' ? 'su-h' : 'su-s'}">${c}</span>`);

/** Andelen som tekst: 0 og 100 uden decimaler, under 1 % med to decimaler, ellers én. */
export function pct(x, lang = erEn() ? 'en' : 'da') {
  const p = x * 100;
  const da = lang === 'da';
  const tal = (s) => (da ? `${s.replace('.', ',')} %` : `${s}%`);
  if (p === 0) return tal('0');
  if (p === 100) return tal('100');
  if (p < 0.01) return da ? 'under 0,01 %' : '<0.01%';
  if (p >= 99.95) return da ? 'over 99,9 %' : '>99.9%';
  return tal(p < 1 ? p.toFixed(2) : p.toFixed(1));
}

export const antal = (n) => Number(n).toLocaleString(erEn() ? 'en-GB' : 'da-DK');

function liste(dele, og) {
  return dele.length < 2 ? dele.join('') : `${dele.slice(0, -1).join(', ')} ${og} ${dele[dele.length - 1]}`;
}

/** Et bud som HTML med farvesymbolet; Pas, X og XX følger sproget. */
export function budHtml(bud) {
  if (bud === 'Pas' || bud === 'X' || bud === 'XX') return esc(W(bud));
  const m = /^([1-7])(♣|♦|♥|♠|NT)$/.exec(bud ?? '');
  if (!m) return esc(bud);
  return m[2] === 'NT' ? `${m[1]}NT` : `${m[1]}${suits(m[2])}`;
}

export function meldingHtml(bud, ekstra = '') {
  if (bud === '?') return `<span class="bc ask${ekstra}">?</span>`;
  const kl = bud === 'Pas' ? ' pas' : bud === 'X' ? ' dbl' : bud === 'XX' ? ' rdbl' : '';
  return `<span class="bc${kl}${ekstra}">${budHtml(bud)}</span>`;
}

export const forloebTekst = (auction) => (auction || []).map(([, m]) => (m === '?' ? '?' : W(m))).join(' – ');

export function auctionHtml(auction) {
  return (auction || []).map(([p, m]) => `<div class="slot"><span class="who">${esc(W(p))}</span>${meldingHtml(m, p === 'Modstander' && m !== 'Pas' && m !== '?' ? ' them' : '')}</div>`).join('');
}

const kortNavn = (v) => ({ 14: T('E', 'A'), 13: 'K', 12: T('D', 'Q'), 11: T('B', 'J') }[v] ?? String(v));
const honnoerNavn = (k) => ({ E: T('E', 'A'), K: 'K', D: T('D', 'Q'), B: T('B', 'J'), T: '10', 10: '10' }[k] ?? k);

/** En hånd { S, H, D, C } som "♠ K98 ♥ D ♦ D987 ♣ B9653". */
export function haandTekst(h) {
  return FARVER.map((f) => `${SYM[f]} ${(h?.[f] || []).map(kortNavn).join('') || '—'}`).join(' ');
}

function graense([lo, hi], enhed, fraNul) {
  if (lo == null && hi == null) return T(`${enhed}: ingen grænse`, `${enhed}: no limit`);
  if (lo == null) return fraNul ? `0–${hi} ${enhed}` : T(`højst ${hi} ${enhed}`, `at most ${hi} ${enhed}`);
  if (hi == null) return `${lo}+ ${enhed}`;
  return lo === hi ? `${lo} ${enhed}` : `${lo}–${hi} ${enhed}`;
}

function laengdeOrd([lo, hi]) {
  if (lo == null && hi == null) return T('en længde', 'any length');
  if (lo == null) return T(`højst ${hi}`, `at most ${hi}`);
  if (hi == null) return `${lo}+`;
  return lo === hi ? `${lo}` : `${lo}–${hi}`;
}

const sidste = (v) => (v[1] ?? v[0]);

/** Et led i regelsproget som kort tekst til mærkerne, fx "8+ hp", "højst 3 ♥" og "4 i ♥ eller ♠". */
export function ledTekst(k, v) {
  switch (k) {
    case 'hp': return graense(v, T('hp', 'HCP'), true);
    case 'sp': return graense(v, T('sp', 'support points'), true);
    case 'S': case 'H': case 'D': case 'C':
      if (v[0] === 0 && v[1] === 0) return T(`renonce i ${SYM[k]}`, `void in ${SYM[k]}`);
      return graense(v, SYM[k], false);
    case 'esser': return graense(v, sidste(v) === 1 ? T('es', 'ace') : T('esser', 'aces'), true);
    case 'kontroller': return graense(v, sidste(v) === 1 ? T('kontrol', 'control') : T('kontroller', 'controls'), true);
    case 'jaevn': return v ? T('jævn', 'balanced') : T('ujævn', 'unbalanced');
    case 'honnoer': {
      const kort = (v.kort || []).map(honnoerNavn).join(' ');
      return T(`${kort} i ${SYM[v.farve]}`, `${kort} in ${SYM[v.farve]}`);
    }
    case 'toppe': return T(`${v.min} af de ${v.af} øverste i ${SYM[v.farve]}`, `${v.min} of the top ${v.af} in ${SYM[v.farve]}`);
    case 'stop': return T(`med hold i ${SYM[v.farve]}`, `stopper in ${SYM[v.farve]}`);
    case 'enAf': {
      const eller = T('eller', 'or');
      const farver = liste((v.farver || []).map((f) => SYM[f]), eller);
      const l = laengdeOrd(v.laengde || [null, null]);
      return T(`${l} i ${farver}`, `${l} in ${farver}`);
    }
    case 'laengere':
      return v.lige ? T(`${SYM[v.farve]} mindst lige så lang som ${SYM[v.end]}`, `${SYM[v.farve]} at least as long as ${SYM[v.end]}`)
        : T(`${SYM[v.farve]} længere end ${SYM[v.end]}`, `${SYM[v.farve]} longer than ${SYM[v.end]}`);
    case 'enten': {
      const eller = T(' eller ', ' or ');
      return `(${(v || []).map(gruppeTekst).join(eller)})`;
    }
    case 'ikke': {
      const tekst = gruppeTekst(v);
      return T(`ikke ${tekst}`, `not ${tekst}`);
    }
    default: return `${k}: ${S(v)}`;
  }
}

/** En gruppe betingelser som tekst; {} er alle hænder. */
export function gruppeTekst(g) {
  if (g == null) return '';
  const dele = Object.entries(g).map(([k, v]) => ledTekst(k, v));
  return dele.length ? dele.join(', ') : T('alle hænder', 'all hands');
}

function chipTekst(g, k, alt) {
  if (k === 'alle') return T('alle hænder', 'all hands');
  const v = g?.[k];
  if (v === undefined) return '';
  if (k === 'enten') {
    const ord = Number(alt) === 0 ? T('enten', 'either') : T('eller', 'or');
    return `${ord}: ${gruppeTekst(v[alt])}`;
  }
  if (k === 'ikke') return `${T('ikke', 'not')}: ${gruppeTekst(v)}`;
  return ledTekst(k, v);
}

function ledNavn(k) {
  switch (k) {
    case 'hp': return T('+ hp', '+ HCP');
    case 'sp': return T('+ sp', '+ support points');
    case 'laengde': return T('+ længde', '+ length');
    case 'enAf': return T('+ én af farverne', '+ one of the suits');
    case 'jaevn': return T('+ jævn', '+ balanced');
    case 'esser': return T('+ esser', '+ aces');
    case 'kontroller': return T('+ kontroller', '+ controls');
    case 'honnoer': return T('+ honnør', '+ honour');
    case 'toppe': return T('+ toppe', '+ top honours');
    case 'stop': return T('+ stop', '+ stopper');
    case 'laengere': return T('+ længere end', '+ longer than');
    case 'enten': return T('+ enten … eller', '+ either … or');
    case 'ikke': return T('+ ikke', '+ not');
    case 'alle': return T('+ alle hænder', '+ all hands');
    default: return `+ ${k}`;
  }
}
const LED_KNAPPER = ['hp', 'sp', 'laengde', 'enAf', 'jaevn', 'esser', 'kontroller', 'honnoer', 'toppe', 'stop', 'laengere', 'enten', 'ikke'];

// ---------- meldeforløb og roller ----------

/** Meldingerne før "?" som meldeforløb med spillerne regnet bagfra, så Dig melder ved "?". */
export function forloebFraMeldinger(meldinger) {
  const n = meldinger.length;
  return [...meldinger.map((m, i) => [BAGFRA[(n - 1 - i) % 4], m]), ['Dig', '?']];
}

/** Meldingerne er slut: tre pas efter et bud eller fire pas fra start. */
export function forloebSlut(meldinger) {
  let pas = 0;
  for (let i = meldinger.length - 1; i >= 0 && meldinger[i] === 'Pas'; i--) pas++;
  return meldinger.some((m) => m !== 'Pas') ? pas >= 3 : pas >= 4;
}

const ALLE_BUD = ['Pas', 'X', 'XX', ...[1, 2, 3, 4, 5, 6, 7].flatMap((n) => BENAEVNELSER.map((b) => `${n}${b}`))];

function forloebLovligt(auction) {
  const fejl = valider({ skabelon: KONVENTION, id: 'x', situationer: [{ id: 'x', auction, regler: [] }] });
  return !fejl.some((f) => f.sti.startsWith('situationer[0].auction'));
}

/** De meldinger, der kan lægges til før "?" (meldeboksen). */
export function lovligeMeldinger(meldinger) {
  return ALLE_BUD.filter((b) => !forloebSlut([...meldinger, b]) && forloebLovligt(forloebFraMeldinger([...meldinger, b])));
}

/** De meldinger, en regel kan have ved "?" i forløbet. */
export function lovligeBud(auction) {
  if (forloebSlut((auction || []).slice(0, -1).map(([, m]) => m))) return [];
  return ALLE_BUD.filter((b) => {
    const fejl = valider({ skabelon: KONVENTION, id: 'x', situationer: [{ id: 'x', auction, regler: [{ bud: b, hvis: null }] }] });
    return !fejl.some((f) => f.sti.startsWith('situationer[0].regler[0].bud'));
  });
}

/** Rollen gættet ud fra forløbet: Åbner, Svarer, Indmelder eller Fortsætter. */
export function gaetRolle(auction) {
  const bud = (auction || []).slice(0, -1).filter(([, m]) => m !== 'Pas' && m !== '?');
  if (!bud.length || bud[0][0] === 'Dig') return 'Åbner';
  if (bud[0][0] === 'Makker') return 'Svarer';
  const vi = bud.filter(([p]) => p !== 'Modstander');
  return vi.length && vi[0][0] === 'Makker' ? 'Fortsætter' : 'Indmelder';
}

export function unikId(base, brugte) {
  const b = String(base || 'konvention').toLowerCase().replace(/[^a-z0-9æøå-]+/g, '-').replace(/^-+|-+$/g, '') || 'konvention';
  const s = new Set(brugte);
  if (!s.has(b)) return b;
  for (let i = 2; ; i++) if (!s.has(`${b}-${i}`)) return `${b}-${i}`;
}

function unikNavn(navn, brugte) {
  const s = new Set(brugte);
  if (!s.has(navn)) return navn;
  for (let i = 2; ; i++) if (!s.has(`${navn} (${i})`)) return `${navn} (${i})`;
}

/** FNV-1a over teksten: om en konvention er ændret siden afprøvningen. */
export function fnv(tekst) {
  let h = 0x811c9dc5;
  for (let i = 0; i < tekst.length; i++) h = Math.imul(h ^ tekst.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16);
}

// ---------- kopien fra et konventionskort ----------

/** Et kort i data/kort/ som konvention: kortets situation og hver fortsaettelse som situationer og hver melding som en
 *  regel med bud og viser, uden betingelser (hvis: null). En melding som "2♥ / 2♠" giver to regler; meldinger, der ikke
 *  er én bestemt melding (fx "Ny farve" eller "2M"), og situationer med et ugyldigt forløb springes over og står i
 *  sprunget. Følger en fortsaettelse efter en regel (Meldetræet), peger reglen på den med naeste. */
export function fraKort(kort) {
  const sprunget = [];
  const kilder = [{ auction: kort.situation?.auction, meldinger: kort.meldinger, navn: null },
    ...(kort.fortsaettelser || []).map((f) => ({ auction: f.auction, meldinger: f.meldinger, navn: f.titel ?? null }))];
  let situationer = [];
  kilder.forEach((k, i) => {
    const s = { id: `situation-${i + 1}` };
    if (k.navn) s.navn = k.navn;
    Object.assign(s, { auction: k.auction, rolle: Array.isArray(k.auction) ? gaetRolle(k.auction) : null, forudsaetning: null, udenFor: null, regler: [], bevidst: [] });
    for (const m of k.meldinger || []) {
      // { "gruppe": "Åbner" } er en overskrift i kortets tabel, ikke en melding.
      if (m.bud == null && m.gruppe) continue;
      const dele = String(m.bud ?? '').split('/').map((x) => x.trim()).filter(Boolean);
      if (!dele.length || !dele.every((b) => budVaerdi(b) !== null)) {
        sprunget.push(String(m.bud ?? '').trim() || '–');
        continue;
      }
      for (const b of dele) {
        if (s.regler.some((r) => r.bud === b)) { sprunget.push(b); continue; }
        s.regler.push({ bud: b, viser: m.viser ?? '', kunstig: false, naeste: null, hvis: null });
      }
    }
    situationer.push(s);
  });
  const konvention = { skabelon: KONVENTION, id: kort.id, navn: kort.navn ?? kort.id, noter: kort.kortfortalt ?? '', kilde: { kort: kort.id }, situationer };
  // Regler og situationer, som valideringen afviser, tages ud (fx en melding, der ikke er højere end forløbet).
  for (let gang = 0; gang < 5; gang++) {
    const fejl = valider(konvention);
    if (!fejl.length) break;
    const udSit = new Set();
    const udRegel = new Set();
    for (const f of fejl) {
      const m = /^situationer\[(\d+)\](?:\.regler\[(\d+)\])?/.exec(f.sti);
      if (!m) continue;
      if (m[2] !== undefined) udRegel.add(`${m[1]}:${m[2]}`);
      else udSit.add(Number(m[1]));
    }
    if (!udSit.size && !udRegel.size) break;
    situationer.forEach((s, i) => {
      s.regler = s.regler.filter((r, j) => {
        if (!udRegel.has(`${i}:${j}`)) return true;
        sprunget.push(r.bud);
        return false;
      });
    });
    situationer = situationer.filter((s, i) => {
      if (!udSit.has(i)) return true;
      // Hver melding i den udtagne situation tælles med blandt dem, der mangler.
      if (s.regler.length) sprunget.push(...s.regler.map((r) => r.bud));
      else sprunget.push(forloebTekst(Array.isArray(s.auction) ? s.auction : []));
      return false;
    });
    konvention.situationer = situationer;
  }
  const maal = new Set();
  for (const s of situationer) {
    for (const r of s.regler) {
      const t = situationer.find((x) => x !== s && !maal.has(x.id) && foelger(s.auction, r.bud, x.auction));
      if (t) { r.naeste = t.id; maal.add(t.id); }
    }
  }
  return { konvention, sprunget };
}

// ---------- filerne ----------

const erObjekt = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);

/** Læser en fil fra "Gem som fil" ({ konventioner, systemer }), en konvention (minekonv/1) eller et system
 *  (minsystem/1). Giver { konventioner, systemer, fejl }; fejl er tekster på det aktuelle sprog. */
export function laesFil(tekst) {
  let o;
  try { o = JSON.parse(tekst); } catch (e) {
    return { konventioner: [], systemer: [], fejl: [T(`Filen er ikke JSON (${e.message}).`, `The file is not JSON (${e.message}).`)] };
  }
  let konventioner = [];
  let systemer = [];
  if (erObjekt(o) && o.skabelon === KONVENTION) konventioner = [o];
  else if (erObjekt(o) && o.skabelon === SYSTEM) systemer = [o];
  else if (erObjekt(o) && o.skabelon === undefined && (Array.isArray(o.konventioner) || Array.isArray(o.systemer))) {
    konventioner = Array.isArray(o.konventioner) ? o.konventioner : [];
    systemer = Array.isArray(o.systemer) ? o.systemer : [];
  } else {
    return { konventioner: [], systemer: [], fejl: [T('Filen er hverken en konvention, et system eller en fil fra Gem som fil.', 'The file is neither a convention, a system nor a file from Save as file.')] };
  }
  const fejl = [];
  for (const [liste_, skabelon, ord] of [[konventioner, KONVENTION, T('Konventionen', 'The convention')], [systemer, SYSTEM, T('Systemet', 'The system')]]) {
    const set = new Set();
    liste_.forEach((x, i) => {
      const navn = erObjekt(x) ? (x.navn || x.id || i + 1) : i + 1;
      if (erObjekt(x) && x.skabelon !== skabelon) {
        fejl.push(T(`${ord} "${navn}" har ikke skabelonen ${skabelon}.`, `${ord} "${navn}" does not have the template ${skabelon}.`));
        return;
      }
      for (const f of valider(x)) fejl.push(`${ord} "${navn}": ${erEn() ? f.en : f.da}`);
      if (erObjekt(x) && set.has(x.id)) fejl.push(T(`${ord} "${navn}" står to gange i filen.`, `${ord} "${navn}" is in the file twice.`));
      if (erObjekt(x)) set.add(x.id);
    });
  }
  return { konventioner, systemer, fejl };
}

// ---------- siden ----------

let data = { konventioner: [], systemer: [] };
let lagerStatus = 'ok';
const ui = {
  valg: { kort: false, skabelon: false }, kortValgt: 'stayman', skabelonValgt: 'stayman', sysValgt: null,
  aabne: new Set(), led: null, ny: null, alt: null, visLed: new Set(), forloeb: false, besked: null,
  details: new Map(), infoAaben: true, infoRoert: false, rute: '', byg: null, traen: null,
};
const resultater = new Map();
let koersel = null;
let kortListe = null;
let kortFejl = false;
const kortCache = new Map();

function lagerHent(noegle) {
  try { return G.localStorage.getItem(noegle); } catch { lagerStatus = 'ingen'; return null; }
}
function lagerSaet(noegle, v) {
  try { G.localStorage.setItem(noegle, v); return true; } catch { lagerStatus = 'ingen'; return false; }
}
function laesLager() {
  const s = lagerHent(LAGER);
  if (s == null) return;
  try {
    const o = JSON.parse(s);
    data = {
      konventioner: Array.isArray(o?.konventioner) ? o.konventioner.filter(erObjekt) : [],
      systemer: Array.isArray(o?.systemer) ? o.systemer.filter(erObjekt) : [],
    };
  } catch { lagerStatus = 'laes'; }
}
function gem() { lagerSaet(LAGER, JSON.stringify(data)); }

function opsummeringer() {
  try { return JSON.parse(lagerHent(AFPROEVET) || '{}') || {}; } catch { return {}; }
}

const konvHash = (k) => fnv(S(k));
const sysHash = (s) => fnv(S([s, ...(s.konventioner || []).map((id) => data.konventioner.find((k) => k.id === id) ?? null)]));

function rute() {
  const h = new URLSearchParams(location.hash.replace(/^#/, ''));
  const trae = h.get('v') === 'trae';
  const gren = trae ? h.get('t') : null;
  if (h.get('k') != null) return { visning: 'konvention', id: h.get('k'), sit: h.get('s'), trae, gren };
  if (h.get('sys') != null) return { visning: 'system', id: h.get('sys'), trae, gren };
  return { visning: 'oversigt' };
}
export const konvLink = (id, sid) => `#k=${encodeURIComponent(id)}${sid ? `&s=${encodeURIComponent(sid)}` : ''}`;
export const sysLink = (id) => `#sys=${encodeURIComponent(id)}`;
function gaaTil(hash) {
  if ((location.hash || '#') === (hash || '#')) tegn();
  else location.hash = hash;
}

function aktuel() {
  const r = rute();
  if (r.visning !== 'konvention') return {};
  const k = data.konventioner.find((x) => x.id === r.id);
  if (!k) return { r };
  const sit = k.situationer || [];
  let i = sit.findIndex((s) => s.id === r.sit);
  if (i < 0) i = 0;
  return { r, k, i, s: sit[i] };
}

const hent = (o, sti) => sti.reduce((x, n) => (x == null ? undefined : x[n]), o);
function saet(o, sti, v) { hent(o, sti.slice(0, -1))[sti[sti.length - 1]] = v; }

const sitTitel = (s) => s?.navn || forloebTekst(s?.auction);
const knapSvg = (op) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="${op ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'}"/></svg>`;

function detailsAaben(noegle, standard) {
  return ui.details.has(noegle) ? ui.details.get(noegle) : standard;
}

// ---------- oversigten ----------

function infoHtml() {
  return `<details class="info" id="info" data-husk="info"${ui.infoAaben ? ' open' : ''}>
    <summary>ⓘ ${T('Sådan bruges Konventionsbygger', 'How to use Convention builder')}</summary>
    <ol>
      <li>${T('<strong>En konvention er regler.</strong> Hver situation er et meldeforløb, fx 1NT – Pas – ?, og en liste regler: en melding og de hænder, den viser (hp, længder, jævn, honnører …).',
    '<strong>A convention is rules.</strong> Each situation is an auction, e.g. 1NT – Pass – ?, and a list of rules: a call and the hands it shows (HCP, lengths, balanced, honours …).')}</li>
      <li>${T('<strong>Rækkefølgen afgør.</strong> Reglerne prøves oppefra, og den første, der passer, gælder. Pas er en regel som alle andre.',
    '<strong>The order decides.</strong> The rules are tried from the top, and the first one that fits applies. Pass is a rule like any other.')}</li>
      <li>${T('<strong>Uden for</strong> er hænder, der meldes med en anden konvention, fx 5+ i major med overføring. De tæller ikke som huller.',
    '<strong>Outside</strong> are hands that are bid with another convention, e.g. a 5+ card major with a transfer. They do not count as holes.')}</li>
      <li>${T('<strong>Gem og afprøv</strong> deler 50.000 tilfældige hænder og viser huller (hænder uden melding), overlap (hænder, der passer til flere regler) og døde regler.',
    '<strong>Save and test</strong> deals 50,000 random hands and shows holes (hands without a call), overlaps (hands that fit more than one rule) and dead rules.')}</li>
      <li>${T('<strong>Et system</strong> samler flere konventioner, fx Stayman og overføring, og viser, hvor de støder sammen.',
    '<strong>A system</strong> combines several conventions, e.g. Stayman and transfers, and shows where they collide.')}</li>
    </ol>
    <p>${T('<strong>Kopiér skabelon</strong> er et godt sted at starte. Alt gemmes kun i denne browser og sendes ingen steder hen; <strong>Gem som fil</strong> tager det med til en anden computer eller til makker.',
    '<strong>Copy template</strong> is a good place to start. Everything is stored only in this browser and sent nowhere; <strong>Save as file</strong> takes it to another computer or to partner.')}</p>
  </details>`;
}

function lagerBesked() {
  if (lagerStatus === 'ingen') {
    return `<p class="besked fejl" role="status">${T('Browseren gemmer ikke for denne side (fx i et privat vindue). Det, der laves her, findes kun, så længe fanen er åben; <strong>Gem som fil</strong> tager det med.',
      'The browser does not store anything for this page (e.g. in a private window). What is made here only exists while the tab is open; <strong>Save as file</strong> keeps it.')}</p>`;
  }
  if (lagerStatus === 'laes') {
    return `<p class="besked fejl" role="status">${T('Det gemte i browseren kunne ikke læses. Det, der gemmes nu, erstatter det.', 'What was stored in the browser could not be read. What is saved now replaces it.')}</p>`;
  }
  return '';
}

function beskedHtml() {
  if (!ui.besked) return '';
  return `<div class="besked${ui.besked.fejl ? ' fejl' : ''}" id="besked" role="status">${ui.besked.html}</div>`;
}

function maerker(o) {
  if (!o) return `<span class="maerke">${T('Ikke afprøvet', 'Not tested')}</span>`;
  if (o.foraeldet) return `<span class="maerke">${T('Ændret siden afprøvningen', 'Changed since the test')}</span>`;
  return (o.hul > 0 ? `<span class="maerke advarsel">${pct(o.hul)} ${T('huller', 'holes')}</span>` : `<span class="maerke ok">${T('Ingen huller', 'No holes')}</span>`)
    + (o.overlap > 0 ? `<span class="maerke advarsel">${o.overlap} ${o.overlap === 1 ? T('overlap', 'overlap') : T('overlap', 'overlaps')}</span>` : '');
}

function datoTekst(iso) {
  try { return new Date(iso).toLocaleDateString(erEn() ? 'en-GB' : 'da-DK', { day: 'numeric', month: 'short' }); } catch { return ''; }
}

function kildeTekst(k) {
  if (k.kilde?.skabelon) return T('Skabelon', 'Template');
  if (k.kilde?.kort) return T('Fra konventionskortet', 'From the convention card');
  return T('Egen', 'Own');
}

function oversigtHtml() {
  const op = opsummeringer();
  const opFor = (noegle, hash) => {
    const o = op[noegle];
    return o ? { ...o, foraeldet: o.hash !== hash } : null;
  };
  const konv = data.konventioner.map((k) => {
    const o = opFor(`k:${k.id}`, konvHash(k));
    const n = (k.situationer || []).length;
    const regler = (k.situationer || []).reduce((x, s) => x + (s.regler || []).length, 0);
    return `<a class="mk-kort" href="${konvLink(k.id)}" data-konvention="${esc(k.id)}">
      <span class="kilde">${kildeTekst(k)}${o ? ` · ${T('afprøvet', 'tested')} ${datoTekst(o.dato)}` : ''}</span>
      <span class="navn">${suits(k.navn || k.id)}</span>
      <span class="info-linje">${n} ${n === 1 ? T('situation', 'situation') : T('situationer', 'situations')} · ${regler} ${regler === 1 ? T('regel', 'rule') : T('regler', 'rules')}</span>
      <span class="maerker">${maerker(o)}</span></a>`;
  }).join('');
  const sys = data.systemer.map((s) => {
    const o = opFor(`s:${s.id}`, sysHash(s));
    const navne = (s.konventioner || []).map((id, i) => `${i + 1}. ${data.konventioner.find((k) => k.id === id)?.navn ?? id}`);
    return `<a class="mk-kort" href="${sysLink(s.id)}" data-system="${esc(s.id)}">
      <span class="navn">${suits(s.navn || s.id)}</span>
      <span class="info-linje">${navne.length ? suits(navne.join(' · ')) : T('Ingen konventioner endnu', 'No conventions yet')}</span>
      <span class="maerker">${maerker(o)}</span></a>`;
  }).join('');
  const kortValg = ui.valg.kort ? `<div class="valg" id="valgKort">
      <label>${T('Konventionskort', 'Convention card')}<select id="kortValg" data-felt="kortValg">${kortListe
    ? kortListe.map((k) => `<option value="${esc(k.id)}"${k.id === ui.kortValgt ? ' selected' : ''}>${esc(kortValgTekst(k))}</option>`).join('')
    : `<option value="">${T('Henter kortene …', 'Loading the cards …')}</option>`}</select></label>
      <div class="knapper"><button type="button" class="knap lille" id="kortKopier" data-handling="kopier-kort"${kortListe?.length ? '' : ' disabled'}>${T('Kopiér', 'Copy')}</button>
        <button type="button" class="knap lille tertiaer" data-handling="vis-kort">${T('Annullér', 'Cancel')}</button></div>
      <p class="res-note" id="kortAntal" aria-live="polite">${kortAntalTekst()}</p>
      <p class="res-note">${kortFejl ? T('Konventionskortene kunne ikke hentes. Siden skal åbnes via GitHub Pages eller en lokal webserver.', 'The convention cards could not be loaded. The page must be opened via GitHub Pages or a local web server.')
    : T('Kortets situationer og meldinger kopieres uden betingelser, så huljægeren viser 100 % huller, indtil betingelserne er skrevet ind.', 'The situations and calls of the card are copied without conditions, so the Gap finder shows 100% holes until the conditions are filled in.')}</p>
    </div>` : '';
  const skabelonValg = ui.valg.skabelon ? `<div class="valg" id="valgSkabelon">
      <label>${T('Skabelon', 'Template')}<select id="skabelonValg" data-felt="skabelonValg">${SKABELONER.map((id) => `<option value="${id}"${id === ui.skabelonValgt ? ' selected' : ''}>${id === 'stayman' ? 'Stayman' : 'Multi 2♦'}</option>`).join('')}</select></label>
      <div class="knapper"><button type="button" class="knap lille" id="skabelonKopier" data-handling="kopier-skabelon">${T('Kopiér', 'Copy')}</button>
        <button type="button" class="knap lille tertiaer" data-handling="vis-skabelon">${T('Annullér', 'Cancel')}</button></div>
      <p class="res-note">${T('Skabelonerne har betingelser på alle regler og er afprøvet mod trænerens puljer.', 'The templates have conditions on every rule and are tested against the trainer pools.')}</p>
    </div>` : '';
  return `<div class="oversigt">
    <div class="mk-hoved"><div class="mk-titel">
      <h1>${T('Konventionsbygger', 'Convention builder')}</h1>
      <p class="deck">${T('Konventionen beskrives som regler, og huljægeren afprøver dem på 50.000 hænder. Alt gemmes i denne browser og kan gemmes som fil.',
    'The convention is described as rules, and the Gap finder tests them on 50,000 hands. Everything is stored in this browser and can be saved as a file.')}</p>
    </div></div>
    ${lagerBesked()}
    ${infoHtml()}
    <div class="knapper">
      <button type="button" class="knap lille" id="nyKonvention" data-handling="ny-konvention">${T('Ny konvention', 'New convention')}</button>
      <button type="button" class="knap lille sekundaer" id="kopierKort" data-handling="vis-kort" aria-expanded="${ui.valg.kort}">${T('Kopiér fra konventionskort', 'Copy from convention card')}</button>
      <button type="button" class="knap lille sekundaer" id="kopierSkabelon" data-handling="vis-skabelon" aria-expanded="${ui.valg.skabelon}">${T('Kopiér skabelon', 'Copy template')}</button>
      <button type="button" class="knap lille tertiaer" id="hentFilKnap" data-handling="hent-fil">${T('Hent fra fil', 'Load from file')}</button>
      <button type="button" class="knap lille tertiaer" id="gemFil" data-handling="gem-fil">${T('Gem som fil', 'Save as file')}</button>
    </div>
    ${kortValg}${skabelonValg}${beskedHtml()}
    <section class="sektion" aria-labelledby="konvTitel">
      <h2 id="konvTitel">${T('Konventioner', 'Conventions')}</h2>
      ${konv ? `<div class="mk-grid">${konv}</div>` : `<p class="tom">${T('Ingen konventioner endnu. En ny konvention, en kopi af et konventionskort eller en skabelon kommer til at stå her.', 'No conventions yet. A new convention, a copy of a convention card or a template will appear here.')}</p>`}
    </section>
    <section class="sektion" aria-labelledby="sysTitel">
      <div class="sektion-hoved"><h2 id="sysTitel">${T('Systemer', 'Systems')}</h2>
        <button type="button" class="knap lille sekundaer" id="nytSystem" data-handling="nyt-system">${T('Nyt system', 'New system')}</button></div>
      ${sys ? `<div class="mk-grid">${sys}</div>` : `<p class="tom">${T('Ingen systemer endnu. Et system samler flere konventioner og viser, hvor de støder sammen.', 'No systems yet. A system combines several conventions and shows where they collide.')}</p>`}
    </section>
    <p class="fod-note">${T('<strong>Gem som fil</strong> giver én fil med alle konventioner og systemer. Træning mod egne regler findes under situationen; deling med makker sker foreløbig med filen.',
    '<strong>Save as file</strong> gives one file with all conventions and systems. Practising your own rules is under the situation; sharing with your partner is done with the file for now.')}</p>
  </div>`;
}

// ---------- betingelserne (mærker, knapper og formularer) ----------

function erUnder(p, sti) {
  return p.length > sti.length && sti.every((x, i) => p[i] === x);
}

/** Det led i gruppen ved sti, hvis formular er åben (også når en formular længere nede i enten/ikke er åben). */
function aabenLed(sti) {
  if (ui.led) {
    const p = JSON.parse(ui.led.sti);
    if (S(p) === S(sti)) return ui.led.led;
    if (erUnder(p, sti)) return p[sti.length];
  }
  if (ui.ny && ui.ny.type === 'alt') {
    const p = JSON.parse(ui.ny.sti);
    if (erUnder(p, sti)) return p[sti.length];
  }
  return null;
}

function chipsHtml(g, sti, { regel = false } = {}) {
  const st = S(sti);
  const aaben = aabenLed(sti);
  const knap = (k, alt) => `<button type="button" class="betingelse${k === 'alle' ? ' alle' : ''}" data-handling="chip" data-sti='${st}' data-led="${k}"${alt !== undefined ? ` data-alt="${alt}"` : ''} aria-expanded="${aaben === k}"><span class="chip-tekst">${suits(chipTekst(g, k, alt))}</span></button>`;
  if (g == null) return regel ? `<span class="betingelse mangler">${T('mangler betingelser', 'no conditions yet')}</span>` : '';
  const ud = [];
  for (const [k, v] of Object.entries(g)) {
    if (k === 'enten' && Array.isArray(v)) v.forEach((_, a) => ud.push(knap('enten', a)));
    else ud.push(knap(k));
  }
  if (!ud.length && regel) ud.push(knap('alle'));
  return ud.join('');
}

function ledKnapperHtml(sti, niveau, { alle = false, ny = false } = {}) {
  const led = LED_KNAPPER.filter((k) => niveau === 1 || (k !== 'enten' && k !== 'ikke'));
  if (alle) led.push('alle');
  return `<div class="led-knapper" data-niveau="${niveau}" ${ny ? 'data-ny' : 'data-sti'}='${S(sti)}'>${led.map((k) => `<button type="button" data-handling="led" data-led="${k}">${esc(ledNavn(k))}</button>`).join('')}</div>`;
}

function nyLedHtml(sti, tekst) {
  return `<div class="ny-led"><span class="lbl">${tekst}</span>${ledKnapperHtml(sti, 2, { ny: true })}</div>`;
}

function gruppeHtml(g, sti, niveau, { aktiv = false, regel = false, ekstra = '' } = {}) {
  const st = S(sti);
  let ud = `<div class="chips">${chipsHtml(g, sti, { regel })}${ekstra}</div>`;
  if (aktiv) ud += ledKnapperHtml(sti, niveau, { alle: regel && g == null });
  if (ui.ny && ui.ny.sti === st && ui.ny.type === 'enten') ud += nyLedHtml(sti, T('Det første led i enten … eller:', 'The first condition of either … or:'));
  if (ui.ny && ui.ny.sti === st && ui.ny.type === 'ikke') ud += nyLedHtml(sti, T('Det første led i ikke:', 'The first condition of not:'));
  const aaben = aabenLed(sti);
  if (aaben) ud += ledFormHtml(g, sti, aaben, niveau);
  return ud;
}

const farveValg = (felt, v, noegle) => `<select data-felt="${felt}" data-noegle="${esc(noegle)}">${FARVER.map((f) => `<option value="${f}"${f === v ? ' selected' : ''}>${SYM[f]}</option>`).join('')}</select>`;
const talFelt = (felt, v, noegle, lbl) => `<label>${lbl} <input type="number" min="0" max="40" inputmode="numeric" data-felt="${felt}" value="${v ?? ''}" data-noegle="${esc(noegle)}"></label>`;

function ledFormHtml(g, sti, led, niveau) {
  const st = S(sti);
  const v = g?.[led];
  const n = (felt) => `${st}|${led}|${felt}`;
  const fraTil = (vv) => `${talFelt('min', vv?.[0], n('min'), T('fra', 'from'))}${talFelt('max', vv?.[1], n('max'), T('til', 'to'))}`;
  let felter = '';
  if (led === 'alle') {
    felter = `<p class="note">${T('Reglen passer alle hænder, der ikke er taget af reglerne over den, fx den sidste regel for resten.', 'The rule fits every hand not taken by the rules above it, e.g. the last rule for the rest.')}</p>`;
  } else if (['hp', 'sp', 'esser', 'kontroller'].includes(led)) {
    felter = `<div class="rk"><strong>${esc(ledNavn(led).slice(2))}</strong>${fraTil(v)}</div><p class="note">${T('Et tomt felt er ingen grænse.', 'An empty field means no limit.')}</p>`;
  } else if (FARVER.includes(led)) {
    felter = `<div class="rk"><label>${T('Længde i', 'Length in')} ${farveValg('farve', led, n('farve'))}</label>${fraTil(v)}</div><p class="note">${T('Et tomt felt er ingen grænse; 0 til 0 er en renonce.', 'An empty field means no limit; 0 to 0 is a void.')}</p>`;
  } else if (led === 'enAf') {
    felter = `<div class="rk"><span>${T('Mindst én af', 'At least one of')}</span>${FARVER.map((f) => `<label><input type="checkbox" data-farve="${f}"${(v?.farver || []).includes(f) ? ' checked' : ''} data-noegle="${esc(n(f))}"> ${SYM[f]}</label>`).join('')}</div>
      <div class="rk"><span>${T('har længden', 'has the length')}</span>${fraTil(v?.laengde)}</div>`;
  } else if (led === 'jaevn') {
    felter = `<div class="rk"><label>${T('Hånden er', 'The hand is')} <select data-felt="jaevn" data-noegle="${esc(n('jaevn'))}"><option value="true"${v ? ' selected' : ''}>${T('jævn (4-3-3-3, 4-4-3-2 eller 5-3-3-2)', 'balanced (4-3-3-3, 4-4-3-2 or 5-3-3-2)')}</option><option value="false"${v ? '' : ' selected'}>${T('ujævn', 'unbalanced')}</option></select></label></div>`;
  } else if (led === 'honnoer') {
    felter = `<div class="rk"><label>${T('Farve', 'Suit')} ${farveValg('farve', v?.farve, n('farve'))}</label>${['E', 'K', 'D', 'B', 'T'].map((c) => `<label><input type="checkbox" data-kort="${c}"${(v?.kort || []).map(String).includes(c) || (c === 'T' && (v?.kort || []).map(String).includes('10')) ? ' checked' : ''} data-noegle="${esc(n(c))}"> ${honnoerNavn(c)}</label>`).join('')}</div>
      <p class="note">${T('Hånden har alle de valgte kort i farven.', 'The hand holds all the chosen cards in the suit.')}</p>`;
  } else if (led === 'toppe') {
    const af = v?.af ?? 3;
    felter = `<div class="rk"><label>${T('Mindst', 'At least')} <select data-felt="min" data-noegle="${esc(n('min'))}">${Array.from({ length: af + 1 }, (_, i) => `<option${i === v?.min ? ' selected' : ''}>${i}</option>`).join('')}</select></label>
      <label>${T('af de', 'of the top')} <select data-felt="af" data-noegle="${esc(n('af'))}">${[3, 4, 5].map((i) => `<option${i === af ? ' selected' : ''}>${i}</option>`).join('')}</select></label>
      <label>${T('øverste i', 'in')} ${farveValg('farve', v?.farve, n('farve'))}</label></div>
      <p class="note">${T('3 er E K D, 4 er også B, og 5 er også 10.', '3 is A K Q, 4 adds J, and 5 adds 10.')}</p>`;
  } else if (led === 'stop') {
    felter = `<div class="rk"><label>${T('Med hold i', 'Stopper in')} ${farveValg('farve', v?.farve, n('farve'))}</label></div><p class="note">${T('E; K + 1 kort; D + 2 kort; B + 3 kort.', 'A; K + 1 card; Q + 2 cards; J + 3 cards.')}</p>`;
  } else if (led === 'laengere') {
    felter = `<div class="rk">${farveValg('farve', v?.farve, n('farve'))}<label>${T('længere end', 'longer than')} ${farveValg('end', v?.end, n('end'))}</label>
      <label><input type="checkbox" data-felt="lige"${v?.lige ? ' checked' : ''} data-noegle="${esc(n('lige'))}"> ${T('eller lige så lang', 'or equally long')}</label></div>`;
  } else if ((led === 'enten' || led === 'ikke') && niveau >= 2) {
    felter = `<p class="note">${T('Indlejret for dybt til editoren; leddet vises som tekst og kan fjernes.', 'Nested too deep for the editor; the condition is shown as text and can be removed.')}</p>`;
  } else if (led === 'enten') {
    const alts = Array.isArray(v) ? v : [];
    const nySti = [...sti, 'enten'];
    felter = alts.map((alt, a) => `<div class="alt-ret"><span class="lbl">${a === 0 ? T('enten', 'either') : T('eller', 'or')}</span>${gruppeHtml(alt, [...sti, 'enten', a], 2, { aktiv: true })}
        <div><button type="button" class="linkknap" data-handling="slet-alt" data-sti='${S([...sti, 'enten', a])}'>${T('Fjern alternativet', 'Remove the alternative')}</button></div></div>`).join('')
      + (ui.ny && ui.ny.type === 'alt' && ui.ny.sti === S(nySti) ? nyLedHtml(nySti, T('Det første led i det nye alternativ:', 'The first condition of the new alternative:'))
        : `<div><button type="button" class="stiplet" data-handling="ny-alt" data-sti='${S(nySti)}' data-type="alt">${T('+ eller', '+ or')}</button></div>`);
  } else if (led === 'ikke') {
    felter = `<div class="alt-ret"><span class="lbl">${T('ikke', 'not')}</span>${gruppeHtml(v, [...sti, 'ikke'], 2, { aktiv: true })}</div>`;
  }
  return `<div class="led-form" data-led-form data-sti='${st}' data-led="${led}">${felter}
    <div class="rk"><button type="button" class="linkknap" data-handling="fjern-led">${T('Fjern', 'Remove')}</button><button type="button" class="linkknap" data-handling="luk-led">${T('Luk', 'Close')}</button></div></div>`;
}

function standardLed(k, g) {
  switch (k) {
    case 'laengde': {
      const f = FARVER.find((x) => !(x in (g || {}))) ?? 'S';
      return [f, [null, null]];
    }
    case 'hp': case 'sp': case 'esser': case 'kontroller': return [k, [null, null]];
    case 'enAf': return [k, { farver: ['S', 'H'], laengde: [4, null] }];
    case 'jaevn': return [k, true];
    case 'honnoer': return [k, { farve: 'S', kort: ['E'] }];
    case 'toppe': return [k, { farve: 'S', af: 3, min: 2 }];
    case 'stop': return [k, { farve: 'S' }];
    case 'laengere': return [k, { farve: 'D', end: 'C', lige: false }];
    default: return [k, null];
  }
}

/** En tom gruppe fjernes: et alternativ i enten, ikke-gruppen, eller (øverst) bliver null. */
function ryd(k, sti) {
  const g = hent(k, sti);
  if (g && Object.keys(g).length) return;
  const sidst = sti[sti.length - 1];
  const foer = sti[sti.length - 2];
  if (typeof sidst === 'number' && foer === 'enten') {
    const arr = hent(k, sti.slice(0, -1));
    arr.splice(sidst, 1);
    if (!arr.length) {
      const op = sti.slice(0, -2);
      delete hent(k, op).enten;
      ryd(k, op);
    }
  } else if (sidst === 'ikke') {
    const op = sti.slice(0, -1);
    delete hent(k, op).ikke;
    ryd(k, op);
  } else if (sidst === 'hvis' || sidst === 'forudsaetning' || sidst === 'udenFor') {
    saet(k, sti, null);
  }
}

/** "Uden for" står altid som { enten: [alternativ, …] } i editoren. */
function normaliserUdenFor(s) {
  const u = s.udenFor;
  if (u == null) return;
  const keys = Object.keys(u);
  if (!(keys.length === 1 && Array.isArray(u.enten))) s.udenFor = { enten: [u] };
}
function udenForAlternativer(u) {
  if (u == null) return [];
  const keys = Object.keys(u);
  return keys.length === 1 && Array.isArray(u.enten) ? u.enten : [u];
}
function forbered(k, sti) {
  if (sti[0] === 'situationer' && sti[2] === 'udenFor') normaliserUdenFor(k.situationer[sti[1]]);
}

function sikrGruppe(k, sti) {
  let g = hent(k, sti);
  if (g == null) { g = {}; saet(k, sti, g); }
  return g;
}

// ---------- editoren ----------

function meldeboksHtml(s) {
  const meldinger = (s.auction || []).slice(0, -1).map(([, m]) => m);
  const lovlige = new Set(lovligeMeldinger(meldinger));
  const knap = (b) => `<button type="button" data-handling="meld" data-bud="${b}"${lovlige.has(b) ? '' : ' disabled'} class="${b === 'Pas' ? 'pas' : b === 'X' ? 'dbl' : b === 'XX' ? 'rdbl' : ''}">${budHtml(b)}</button>`;
  return `<div class="meldeboks" role="group" aria-label="${T('Meldeboks', 'Bidding box')}">
    ${[1, 2, 3, 4, 5, 6, 7].map((n) => `<div class="mb-raekke">${BENAEVNELSER.map((b) => knap(`${n}${b}`)).join('')}</div>`).join('')}
    <div class="mb-raekke">${['Pas', 'X', 'XX'].map(knap).join('')}</div>
    <div class="knapper"><button type="button" class="stiplet" data-handling="fortryd-melding"${meldinger.length ? '' : ' disabled'}>${T('Fortryd', 'Undo')}</button>
      <button type="button" class="stiplet" data-handling="ryd-forloeb"${meldinger.length ? '' : ' disabled'}>${T('Ryd', 'Clear')}</button>
      <button type="button" class="knap lille" data-handling="ret-forloeb">${T('Færdig', 'Done')}</button></div>
    <p class="res-note">${T('Meldingerne lægges til før "?". Spillerne regnes bagfra: den sidste melding er modpartens, den før den makkers, og Dig melder ved "?".',
    'The calls are added before "?". The players are counted backwards: the last call is the opponent\'s, the one before it partner\'s, and You bid at "?".')}</p>
  </div>`;
}

function arvTekst(k, i) {
  const s = k.situationer[i];
  const veje = [];
  for (const p of k.situationer) {
    for (const r of p.regler || []) {
      if (r.naeste !== s.id) continue;
      for (const g of k.situationer) {
        for (const rr of g.regler || []) {
          if (rr.naeste === p.id) veje.push(T(`hænderne, der melder ${rr.bud} i ${sitTitel(g)}`, `the hands that bid ${rr.bud} in ${sitTitel(g)}`));
        }
      }
    }
  }
  return veje.length ? `${T('Arves:', 'Inherited:')} ${suits(liste(veje, T('eller', 'or')))}` : '';
}

function regelHtml(k, i, j, fejlRegler) {
  const s = k.situationer[i];
  const r = s.regler[j];
  const sti = ['situationer', i, 'regler', j];
  const aaben = ui.aabne.has(`${s.id}:${j}`);
  let ret = '';
  let fod = '';
  if (aaben) {
    const bud = lovligeBud(s.auction);
    if (!bud.includes(r.bud)) bud.unshift(r.bud);
    const brugt = new Set(s.regler.map((x) => x.bud));
    const naeste = r.naeste ? k.situationer.find((x) => x.id === r.naeste) : null;
    const nytForloeb = budVaerdi(r.bud) !== null ? naesteForloeb(s.auction, r.bud, 'Pas') : null;
    const kanNaeste = nytForloeb && !forloebSlut(nytForloeb.slice(0, -1).map(([, m]) => m));
    ret = `<div class="felt-rk">
        <label>${T('Melding', 'Call')}<select data-felt="bud" data-noegle="bud|${j}">${bud.map((b) => `<option value="${esc(b)}"${b === r.bud ? ' selected' : ''}${b !== r.bud && brugt.has(b) ? ' disabled' : ''}>${esc(W(b))}</option>`).join('')}</select></label>
        <label class="vis">${T('Viser', 'Shows')}<input type="text" data-felt="viser" value="${esc(r.viser ?? '')}" data-noegle="viser|${j}"></label>
        <label class="check"><input type="checkbox" data-felt="kunstig"${r.kunstig ? ' checked' : ''} data-noegle="kunstig|${j}"> ${T('Kunstig (alerteres)', 'Artificial (alerted)')}</label>
      </div>`;
    const fjernNaeste = `<button type="button" class="linkknap" data-handling="fjern-naeste" data-regel="${j}">${T('fjern', 'remove')}</button>`;
    let naesteDel = '';
    if (naeste) naesteDel = `<span>${T('Næste runde:', 'Next round:')} <a href="${konvLink(k.id, naeste.id)}">${suits(sitTitel(naeste))}</a></span>${fjernNaeste}`;
    else if (r.naeste) naesteDel = `<span>${T('Næste runde:', 'Next round:')} ${esc(r.naeste)} (${T('findes ikke', 'missing')})</span>${fjernNaeste}`;
    else if (kanNaeste) naesteDel = `<button type="button" class="stiplet" data-handling="naeste" data-regel="${j}">${T('+ Næste runde', '+ Next round')}</button>`;
    fod = `<div class="naeste">${naesteDel}<button type="button" class="linkknap" data-handling="slet-regel" data-regel="${j}">${T('Slet reglen', 'Delete the rule')}</button></div>`;
  }
  const gruppe = gruppeHtml(r.hvis, [...sti, 'hvis'], 1, { aktiv: aaben, regel: true });
  return `<div class="regel${aaben ? ' aaben' : ''}${fejlRegler.has(j) ? ' har-fejl' : ''}" data-regel="${j}">
    <span class="regel-nr">${j + 1}</span>
    <span class="regel-bud">${meldingHtml(r.bud, r.kunstig ? ' alert' : '')}</span>
    <div class="regel-midt">
      <button type="button" class="regel-aaben" data-handling="regel-aaben" data-regel="${j}" aria-expanded="${aaben}">${r.viser ? `<span class="tekst">${suits(r.viser)}</span>` : `<span class="ingen">${T('(ingen tekst)', '(no text)')}</span>`}</button>
      ${aaben ? `<div class="regel-ret">${ret}${gruppe}${fod}</div>` : gruppe}
    </div>
    <div class="regel-flyt">
      <button type="button" class="rund" data-handling="op" data-regel="${j}" aria-label="${T('Flyt op', 'Move up')}"${j === 0 ? ' disabled' : ''}>${knapSvg(true)}</button>
      <button type="button" class="rund" data-handling="ned" data-regel="${j}" aria-label="${T('Flyt ned', 'Move down')}"${j === s.regler.length - 1 ? ' disabled' : ''}>${knapSvg(false)}</button>
    </div>
  </div>`;
}

// ---------- situation-bygger og træning (opgave N) ----------

const NY_BYG = () => ({ hpFra: '', hpTil: '', laengder: [{ farve: 'S', op: 'min', n: '5' }], type: 'alle', bud: '', naeste: false, fraHul: '' });

function bygHtml(k, i) {
  const s = k.situationer[i];
  const b = ui.byg;
  if (!b) return `<div class="knapper"><button type="button" class="knap lille sekundaer" data-handling="byg-aaben">${T('+ Tilføj regel med felter', '+ Add rule with fields')}</button></div>`;
  const brugt = new Set((s.regler || []).map((x) => x.bud));
  const bud = lovligeBud(s.auction).filter((x) => !brugt.has(x));
  const nytForloeb = b.bud && budVaerdi(b.bud) !== null ? naesteForloeb(s.auction, b.bud, 'Pas') : null;
  const kanNaeste = nytForloeb && !forloebSlut(nytForloeb.slice(0, -1).map(([, m]) => m));
  const farveSel = (v, r) => `<select data-byg="farve" data-rk="${r}" aria-label="${T('Farve', 'Suit')}">${[['S', '♠'], ['H', '♥'], ['D', '♦'], ['C', '♣']].map(([f, sy]) => `<option value="${f}"${f === v ? ' selected' : ''}>${sy}</option>`).join('')}</select>`;
  const opSel = (v, r) => `<select data-byg="op" data-rk="${r}" aria-label="${T('Krav', 'Requirement')}">${[['min', T('mindst', 'at least')], ['praecis', T('præcis', 'exactly')], ['hoejst', T('højst', 'at most')]].map(([o, t]) => `<option value="${o}"${o === v ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
  const type = (v, t) => `<button type="button" class="chipknap${b.type === v ? ' valgt' : ''}" data-handling="byg-type" data-type="${v}" aria-pressed="${b.type === v}">${t}</button>`;
  return `<div class="byg" id="bygForm">
    <p class="boks-titel">${T('Regel med felter', 'Rule with fields')} <span>${T('– skriver de samme betingelser som mærkerne; reglen lægges nederst, så den kun rammer hænder, de andre regler ikke tager', '– writes the same conditions as the chips; the rule goes last, so it only catches hands the other rules do not take')}</span></p>
    ${b.fraHul ? `<p class="arv">${T('Udfyldt fra hullet:', 'Filled in from the hole:')} ${suits(b.fraHul)}. ${T('Mønstret er ikke med, så reglen dækker flere hænder end den ene klasse.', 'The pattern is left out, so the rule covers more hands than the one class.')}</p>` : ''}
    <div class="byg-raekke"><span class="byg-lbl">${T('Honnørpoint', 'High card points')}</span>
      <input type="number" inputmode="numeric" min="0" max="40" data-byg="hpFra" value="${esc(b.hpFra)}" aria-label="${T('hp fra', 'HCP from')}" placeholder="0"> ${T('til', 'to')}
      <input type="number" inputmode="numeric" min="0" max="40" data-byg="hpTil" value="${esc(b.hpTil)}" aria-label="${T('hp til', 'HCP to')}" placeholder="∞"> hp</div>
    ${b.laengder.map((l, r) => `<div class="byg-raekke"><span class="byg-lbl">${r === 0 ? T('Længde', 'Length') : T('og', 'and')}</span>${farveSel(l.farve, r)} ${opSel(l.op, r)}
      <input type="number" inputmode="numeric" min="0" max="13" data-byg="n" data-rk="${r}" value="${esc(l.n)}" aria-label="${T('antal kort', 'number of cards')}">
      <button type="button" class="linkknap" data-handling="byg-fjern-laengde" data-rk="${r}">${T('fjern', 'remove')}</button></div>`).join('')}
    <div class="byg-raekke"><button type="button" class="stiplet" data-handling="byg-laengde"${b.laengder.length >= 4 ? ' disabled' : ''}>${T('+ Længde', '+ Length')}</button></div>
    <div class="byg-raekke"><span class="byg-lbl">${T('Håndtype', 'Hand type')}</span>${type('alle', T('Alle', 'Any'))}${type('jaevn', T('Jævn', 'Balanced'))}${type('ujaevn', T('Ujævn', 'Unbalanced'))}</div>
    <div class="byg-raekke"><span class="byg-lbl">${T('Melding', 'Call')}</span>
      <select data-byg="bud" aria-label="${T('Melding', 'Call')}"><option value="">${T('Melding ikke valgt', 'No call chosen')}</option>${bud.map((x) => `<option value="${esc(x)}"${x === b.bud ? ' selected' : ''}>${esc(W(x))}</option>`).join('')}</select>
      ${kanNaeste ? `<label class="check"><input type="checkbox" data-byg="naeste"${b.naeste ? ' checked' : ''}> ${T('Fortsæt meldetræet herfra (næste runde)', 'Continue the auction tree from here (next round)')}</label>` : ''}</div>
    <p class="res-note" id="bygFejl" aria-live="polite">${b.fejl ? esc(b.fejl) : ''}</p>
    <div class="knapper"><button type="button" class="knap lille" data-handling="byg-tilfoej">${T('Tilføj reglen', 'Add the rule')}</button>
      <button type="button" class="knap lille tertiaer" data-handling="byg-luk">${T('Annullér', 'Cancel')}</button></div>
  </div>`;
}

function traenHtml(k, s) {
  const t = ui.traen;
  if (!t || t.sitId !== s.id) return '';
  const hoved = `<div class="res-hoved"><h2 id="traenTitel">${T('Træning i dine egne regler', 'Practising your own rules')}</h2><span class="res-note">${suits(sitTitel(s))}</span></div>`;
  const stop = `<button type="button" class="linkknap" data-handling="traen-stop">${T('Stop træningen', 'Stop practising')}</button>`;
  if (t.fejl) {
    const tekst = t.fejl === 'faa-regler' ? T('Situationen har brug for mindst to regler med betingelser, før der kan trænes.', 'The situation needs at least two rules with conditions before it can be practised.')
      : T('Der blev ikke fundet hænder, som reglerne giver en melding til.', 'No hands were found that the rules give a call.');
    return `<section class="panel traen" id="traen" aria-labelledby="traenTitel">${hoved}<p class="besked fejl">${tekst}</p><div>${stop}</div></section>`;
  }
  const hullerHtml = (ekstra) => (t.huller.length ? `<div class="traen-huller"><p class="res-note">${T(`Hænder, som reglerne ikke giver en melding til (${pct(t.hulAndel)} af de hænder, der blev set). De er ikke med som opgaver, fordi de ikke har noget facit.`, `Hands the rules give no call (${pct(t.hulAndel)} of the hands seen). They are not tasks, because they have no answer.`)}</p>
    ${t.huller.map((h, n) => `<div class="hulklasse"><div><span class="eksempel">${suits(haandTekst(h))}</span></div><button type="button" class="knap-kant" data-handling="traen-luk-hul" data-n="${n}">${T('Luk hullet', 'Close the hole')}</button></div>`).join('')}</div>` : ekstra || '');
  if (t.nr >= t.opgaver.length) {
    return `<section class="panel traen" id="traen" aria-labelledby="traenTitel">${hoved}
      <p class="traen-score"><strong>${t.rigtige} ${T('af', 'of')} ${t.opgaver.length}</strong> ${T('rigtige', 'correct')}</p>
      ${hullerHtml('')}
      <div class="knapper"><button type="button" class="knap lille" data-handling="traen-start">${T('Træn igen', 'Practise again')}</button>${stop}</div></section>`;
  }
  const o = t.opgaver[t.nr];
  const svaret = t.svar != null;
  const rigtigt = svaret && t.svar === o.svar;
  const knapper = t.muligheder.map((b) => {
    const kl = svaret ? (b === o.svar ? ' rigtig' : b === t.svar ? ' forkert' : '') : '';
    return `<button type="button" class="svarknap${kl}" data-handling="traen-svar" data-bud="${esc(b)}"${svaret ? ' disabled' : ''}>${budHtml(b)}</button>`;
  }).join('');
  const facit = svaret ? `<div class="besked${rigtigt ? '' : ' fejl'}" role="status"><p>${rigtigt ? T('Rigtigt.', 'Correct.') : T('Din regel giver', 'Your rule gives')} ${rigtigt ? '' : budHtml(o.svar)}${rigtigt ? '' : '.'}</p>
    <p>${budHtml(o.svar)} · ${suits(o.viser || T('(ingen tekst)', '(no text)'))} · ${suits(gruppeTekst(o.hvis))}</p></div>
    <div class="knapper"><button type="button" class="knap lille" data-handling="traen-videre">${t.nr + 1 >= t.opgaver.length ? T('Se resultatet', 'See the result') : T('Næste opgave', 'Next task')}</button></div>` : '';
  return `<section class="panel traen" id="traen" aria-labelledby="traenTitel">${hoved}
    <p class="res-note">${T('Opgave', 'Task')} ${t.nr + 1} ${T('af', 'of')} ${t.opgaver.length} · ${suits(forloebTekst(s.auction))}</p>
    <p class="opg-haand">${suits(haandTekst(o.haand))}</p>
    <p class="small">${T('Meldingen, som reglerne giver hånden:', 'The call your rules give this hand:')}</p>
    <div class="svarknapper">${knapper}</div>${facit}<div>${stop}</div></section>`;
}

function situationHtml(k, i, fejl) {
  const s = k.situationer[i];
  const base = ['situationer', i];
  const fejlRegler = new Set(fejl.map((f) => new RegExp(`^situationer\\[${i}\\]\\.regler\\[(\\d+)\\]`).exec(f.sti)).filter(Boolean).map((m) => Number(m[1])));
  const fuSti = [...base, 'forudsaetning'];
  const fuAktiv = ui.visLed.has(S(fuSti));
  const arv = arvTekst(k, i);
  const alts = udenForAlternativer(s.udenFor);
  const ufSti = [...base, 'udenFor'];
  const altSti = (a) => [...ufSti, 'enten', a];
  const aabenAlt = ui.alt ? JSON.parse(ui.alt) : null;
  const altAaben = aabenAlt && erUnder(aabenAlt, ufSti) ? aabenAlt[aabenAlt.length - 1] : null;
  return `<section class="panel sit-ret" data-situation="${esc(s.id)}" aria-labelledby="sitTitel">
    <div class="sit-top">
      <div class="sit-titel"><h2 id="sitTitel">${suits(sitTitel(s))}</h2>
        <div class="auction">${auctionHtml(s.auction)}</div>
        <div><button type="button" class="stiplet" data-handling="ret-forloeb" aria-expanded="${ui.forloeb}">${T('Ret meldeforløbet', 'Edit the auction')}</button></div></div>
      <div class="sit-fakta">
        <label>${T('Rolle', 'Role')}<input type="text" list="roller" data-felt="rolle" value="${esc(s.rolle ?? '')}" data-noegle="rolle"></label>
        <label>${T('Navn', 'Name')}<input type="text" data-felt="sit-navn" value="${esc(s.navn ?? '')}" placeholder="${esc(forloebTekst(s.auction))}" data-noegle="sit-navn"></label>
      </div>
    </div>
    ${ui.forloeb ? meldeboksHtml(s) : ''}
    <div class="boks" data-del="forudsaetning">
      <p class="boks-titel">${T('Forudsætning', 'Prerequisite')} <span>${T('– det, hånden allerede har vist; andre hænder deles ikke', '– what the hand has already shown; other hands are not dealt')}</span></p>
      ${arv ? `<p class="arv">${arv}</p>` : ''}
      ${gruppeHtml(s.forudsaetning, fuSti, 1, { aktiv: fuAktiv, ekstra: `${s.forudsaetning == null && !arv ? `<span class="res-note">${T('Ingen – alle hænder deles.', 'None – all hands are dealt.')}</span>` : ''}<button type="button" class="stiplet" data-handling="vis-led" data-sti='${S(fuSti)}' aria-expanded="${fuAktiv}">${T('+ Tilføj', '+ Add')}</button>` })}
    </div>
    <div class="boks" data-del="udenfor">
      <p class="boks-titel">${T('Uden for konventionen', 'Outside the convention')} <span>${T('– meldes med en anden konvention og tæller ikke som huller', '– bid with another convention and not counted as holes')}</span></p>
      <div class="chips">${alts.map((alt, a) => `<button type="button" class="betingelse" data-handling="alt" data-sti='${S(altSti(a))}' aria-expanded="${altAaben === a}"><span class="chip-tekst">${suits(gruppeTekst(alt))}</span></button>`).join('')}
        <button type="button" class="stiplet" data-handling="ny-alt" data-sti='${S(ufSti)}' data-type="udenfor">${T('+ Tilføj', '+ Add')}</button></div>
      ${ui.ny && ui.ny.type === 'udenfor' && ui.ny.sti === S(ufSti) ? nyLedHtml(ufSti, T('Det første led i det nye alternativ:', 'The first condition of the new alternative:')) : ''}
      ${altAaben !== null && alts[altAaben] ? `<div class="alt-ret">${gruppeHtml(alts[altAaben], altSti(altAaben), 2, { aktiv: true })}
        <div><button type="button" class="linkknap" data-handling="slet-alt" data-sti='${S(altSti(altAaben))}'>${T('Fjern alternativet', 'Remove the alternative')}</button></div></div>` : ''}
    </div>
    <div class="regler">
      <p class="small">${T('Reglerne prøves oppefra. Den første, der passer, gælder. En hånd, der ikke passer til nogen regel, er et hul.', 'The rules are tried from the top. The first one that fits applies. A hand that fits no rule is a hole.')}</p>
      ${(s.regler || []).map((_, j) => regelHtml(k, i, j, fejlRegler)).join('')}
      <div class="knapper"><button type="button" class="knap lille sekundaer" data-handling="tilfoej-regel">${T('+ Tilføj regel', '+ Add rule')}</button>
        <button type="button" class="knap lille tertiaer" data-handling="traen-start">${T('Træn denne situation', 'Practise this situation')}</button></div>
      ${bygHtml(k, i)}
    </div>
    <div class="knapper"><button type="button" class="knap lille fare" data-handling="slet-situation">${T('Slet situationen', 'Delete the situation')}</button></div>
  </section>`;
}

function fejlboksHtml(fejl) {
  const vis = fejl.slice(0, 8).map((f) => `<li>${suits(erEn() ? f.en : f.da)}</li>`).join('');
  const flere = fejl.length > 8 ? `<li>${T(`… og ${fejl.length - 8} mere`, `… and ${fejl.length - 8} more`)}</li>` : '';
  return `<strong>${fejl.length === 1 ? T('Konventionen har én fejl', 'The convention has one error') : T(`Konventionen har ${fejl.length} fejl`, `The convention has ${fejl.length} errors`)}</strong><ul>${vis}${flere}</ul>`;
}

function editorHtml(k, i) {
  const fejl = valider(k);
  const n = (k.situationer || []).length;
  const res = resultater.get(`k:${k.id}`);
  const frisk = res && res.hash === konvHash(k);
  const hulFor = (s) => {
    const r = frisk ? res.res.situationer.find((x) => x.id === s.id) : null;
    return r ? ` · ${r.daekning.hul > 0 ? `${pct(r.daekning.hul)} ${T('huller', 'holes')}` : T('ingen huller', 'no holes')}` : '';
  };
  const kilde = k.kilde?.skabelon ? T(`Kopieret fra skabelonen ${k.kilde.skabelon === 'multi-2ru' ? 'Multi 2♦' : 'Stayman'}`, `Copied from the template ${k.kilde.skabelon === 'multi-2ru' ? 'Multi 2♦' : 'Stayman'}`)
    : k.kilde?.kort ? `${T('Kopieret fra', 'Copied from')} <a href="kort/${encodeURIComponent(k.kilde.kort)}.html">${T('konventionskortet', 'the convention card')}</a>` : T('Egen konvention', 'Own convention');
  const s = k.situationer[i];
  return `<div class="editor">
    <div class="mk-hoved"><div class="mk-titel">
      <p class="eyebrow"><a href="#">${T('← Tilbage til Konventionsbygger', '← Back to the Convention builder')}</a></p>
      <h1 id="konvNavn">${suits(k.navn || k.id)}</h1>
      <p class="under">${kilde} · ${n} ${n === 1 ? T('situation', 'situation') : T('situationer', 'situations')} · ${lagerStatus === 'ok' ? T('gemt i denne browser', 'stored in this browser') : T('ikke gemt i browseren', 'not stored in the browser')}</p>
    </div>
    <div class="knapper"><button type="button" class="knap lille tertiaer" id="gemFilKonvention" data-handling="gem-fil-konvention">${T('Gem som fil', 'Save as file')}</button>
      <button type="button" class="knap lille" id="gemAfproev" data-handling="gem-afproev">${T('Gem og afprøv', 'Save and test')}</button></div></div>
    ${lagerBesked()}${beskedHtml()}${skifterHtml({ system: false, id: k.id }, false)}
    <details class="info lille" id="infoEditor" data-husk="infoEditor"${detailsAaben('infoEditor', false) ? ' open' : ''}>
      <summary>ⓘ ${T('Sådan bruges editoren', 'How to use the editor')}</summary>
      <p>${T('Reglerne prøves oppefra, og den første, der passer, gælder. En regel får betingelser med knapperne + hp, + længde osv.; <strong>+ enten … eller</strong> giver flere håndtyper til samme melding. <strong>+ Næste runde</strong> laver makkers situation efter meldingen. <strong>Gem og afprøv</strong> viser bagefter hullerne og overlappene under editoren.',
    'The rules are tried from the top, and the first one that fits applies. A rule gets conditions with the buttons + HCP, + length etc.; <strong>+ either … or</strong> gives several hand types for the same call. <strong>+ Next round</strong> makes partner\'s situation after the call. <strong>Save and test</strong> then shows the holes and the overlaps below the editor.')}</p>
    </details>
    <details class="navn-noter" data-husk="navn-noter"${detailsAaben('navn-noter', false) ? ' open' : ''}>
      <summary>${T('Navn og noter', 'Name and notes')}</summary>
      <div class="felter">
        <label>${T('Navn', 'Name')}<input type="text" data-felt="navn" value="${esc(k.navn ?? '')}" data-noegle="navn"></label>
        <label>${T('Noter', 'Notes')}<textarea data-felt="noter" data-noegle="noter">${esc(k.noter ?? '')}</textarea></label>
        <div class="knapper"><button type="button" class="knap lille fare" data-handling="slet-konvention">${T('Slet konventionen', 'Delete the convention')}</button></div>
      </div>
    </details>
    <div class="fejlboks" id="fejlboks" role="status"${fejl.length ? '' : ' hidden'}>${fejl.length ? fejlboksHtml(fejl) : ''}</div>
    <div class="ed-grid">
      <nav class="sit-liste" aria-label="${T('Situationer', 'Situations')}"><p class="lbl">${T('Situationer', 'Situations')}</p>
        ${(k.situationer || []).map((x, xi) => `<a class="sit" href="${konvLink(k.id, x.id)}" data-sit="${esc(x.id)}"${xi === i ? ' aria-current="page"' : ''}>
          <span class="t">${suits(sitTitel(x))}</span><span class="u">${suits(x.navn ? forloebTekst(x.auction) : W(x.rolle || ''))} · ${(x.regler || []).length} ${(x.regler || []).length === 1 ? T('regel', 'rule') : T('regler', 'rules')}${hulFor(x)}</span></a>`).join('')}
        <button type="button" class="stiplet" id="nySituation" data-handling="ny-situation">${T('+ Ny situation', '+ New situation')}</button>
      </nav>
      <div class="ed-hoejre">
        ${s ? situationHtml(k, i, fejl) : `<section class="panel sit-ret"><p class="tom">${T('Konventionen har ingen situationer endnu.', 'The convention has no situations yet.')}</p></section>`}
        ${s ? traenHtml(k, s) : ''}
        ${resultatHtml(`k:${k.id}`, { konvention: k, aktivSit: s?.id })}
      </div>
    </div>
    <datalist id="roller">${ROLLER.map((r) => `<option value="${esc(r)}">`).join('')}</datalist>
  </div>`;
}

// ---------- huljægerens resultat ----------

function resultatHtml(noegle, { konvention = null, system = null, aktivSit = null }) {
  const res = resultater.get(noegle);
  const status = koersel?.noegle === noegle ? 'koerer' : res ? 'faerdig' : ui.resFejl?.noegle === noegle ? 'fejl' : 'ingen';
  const hash = konvention ? konvHash(konvention) : system ? sysHash(system) : '';
  let indhold = '';
  if (status === 'koerer') {
    indhold = `<div class="fremdrift" id="fremdrift"><span id="fremdriftTekst">${T('Afprøver …', 'Testing …')}</span><div class="bar"><i style="${bredde(koersel.andel)}"></i></div>
      <div><button type="button" class="linkknap" data-handling="afbryd">${T('Afbryd', 'Stop')}</button></div></div>`;
  } else if (status === 'fejl') {
    indhold = `<p class="besked fejl">${ui.resFejl.html}</p>`;
  } else if (status === 'ingen') {
    indhold = `<p class="res-note">${system ? T('Resultatet kommer her efter <strong>Afprøv systemet</strong>: 50.000 tilfældige hænder pr. meldeforløb.', 'The result appears here after <strong>Test the system</strong>: 50,000 random hands per auction.')
      : T('Resultatet kommer her efter <strong>Gem og afprøv</strong>: 50.000 tilfældige hænder pr. situation.', 'The result appears here after <strong>Save and test</strong>: 50,000 random hands per situation.')}</p>`;
  } else {
    const foraeldet = res.hash !== hash ? `<p class="oplysning">${system ? T('Systemet eller dets konventioner er ændret siden afprøvningen; tallene gælder den forrige udgave.', 'The system or its conventions have changed since the test; the figures are for the previous version.')
      : T('Konventionen er ændret siden afprøvningen; tallene gælder den forrige udgave.', 'The convention has changed since the test; the figures are for the previous version.')}</p>` : '';
    const mangler = res.res.mangler?.length ? `<p class="oplysning">${T(`Ikke med, fordi de ikke findes længere: ${esc(res.res.mangler.join(', '))}.`, `Not included because they no longer exist: ${esc(res.res.mangler.join(', '))}.`)}</p>` : '';
    indhold = foraeldet + mangler + res.res.situationer.map((r, idx) => resSitHtml(r, idx, { konvention, system, aktivSit, froe: res.res.froe })).join('');
  }
  return `<section class="panel" id="resultat" data-status="${status}" aria-labelledby="resTitel">
    <div class="res-hoved"><h2 id="resTitel">${T('Huljægeren', 'Gap finder')}</h2>${res && status === 'faerdig' ? `<span class="res-note">${T('Afprøvet', 'Tested')} ${datoTekst(res.dato)}</span>` : ''}</div>
    ${indhold}
  </section>`;
}

function resSitHtml(r, idx, { konvention, system, aktivSit, froe }) {
  const sit = konvention ? (konvention.situationer || []).find((x) => x.id === r.id) : null;
  const titel = system ? forloebTekst(r.auction) : sit ? sitTitel(sit) : r.id;
  const noegle = system ? `res:${system.id}:${idx}` : `res:${konvention.id}:${r.id}`;
  const aaben = detailsAaben(noegle, system ? idx === 0 : r.id === aktivSit);
  const attr = system ? `data-gruppe="${idx}"` : `data-sit="${esc(r.id)}"`;
  const max = Math.max(0, ...r.regler.map((x) => x.andel));
  const navne = system ? ` (${esc(liste([...new Set(r.regler.map((x) => x.navn))], T('og', 'and')))})` : '';
  const doede = r.regler.filter((x) => x.doed && x.udfyldt);
  const synlige = r.overlap.filter((o) => !o.bevidst);
  const bevidstO = r.overlap.filter((o) => o.bevidst);
  const navn = (i) => (system ? ` <span class="konv">${esc(r.regler[i].navn)}</span>` : '');
  const doedTekst = doede.length ? doede.map((x) => {
    const af = x.tagesAf.map((i) => budHtml(r.regler[i].bud));
    return `${budHtml(x.bud)}${system ? ` (${esc(x.navn)})` : ''} ${T('er død', 'is dead')}${af.length ? ` – ${T('tages af', 'taken by')} ${liste(af, T('og', 'and'))}` : ''}`;
  }).join(' · ') : T('Ingen døde regler', 'No dead rules');
  const udenOrd = system ? T('uden for dit system', 'outside your system') : T('uden for konventionen', 'outside the convention');
  const antalTekst = `${T(`Afprøvet på ${antal(r.antal)} hænder`, `Tested on ${antal(r.antal)} hands`)}${r.graenseNaaet ? T(' (forudsætningen er snæver)', ' (the prerequisite is narrow)') : ''} · ${T('frø', 'seed')} ${froe}`;
  return `<details class="res-sit" ${attr} data-husk="${esc(noegle)}"${aaben ? ' open' : ''}>
    <summary>${suits(titel)}${navne} · ${pct(r.daekning.melding)} ${T('har en melding', 'have a call')} · ${pct(r.daekning.hul)} ${T('huller', 'holes')}</summary>
    <div class="res-indhold">
      <p class="res-antal">${antalTekst}</p>
      ${r.advarsel ? `<p class="oplysning">${T(`Kun ${antal(r.antal)} hænder opfylder forudsætningen efter ${antal(r.forsoeg)} forsøg, så tallene er usikre.`, `Only ${antal(r.antal)} hands meet the prerequisite after ${antal(r.forsoeg)} attempts, so the figures are uncertain.`)}</p>` : ''}
      <div class="tal-grid">
        <div class="tal" data-tal="melding"><span class="tal-v">${pct(r.daekning.melding)}</span><span class="tal-l">${T('har en melding', 'have a call')}</span></div>
        <div class="tal hul" data-tal="hul"><span class="tal-v">${pct(r.daekning.hul)}</span><span class="tal-l">${T('huller – ingen regel passer', 'holes – no rule fits')}</span></div>
        <div class="tal" data-tal="udenFor"><span class="tal-v">${pct(r.daekning.udenFor)}</span><span class="tal-l">${udenOrd}</span></div>
      </div>
      <div class="res-del"><h3>${T('Hænder pr. regel', 'Hands per rule')}</h3>
        ${r.regler.map((x, i) => `<div class="fordeling-rk" data-regel="${i}"><span class="fb">${meldingHtml(x.bud)}${navn(i)}${x.udfyldt ? '' : `<span class="mangler">${T('mangler betingelser', 'no conditions yet')}</span>`}</span>
          <div class="bar"><i style="${bredde(max > 0 ? x.andel / max : 0)}"></i></div><span class="pct">${pct(x.andel)}</span></div>`).join('')}
        <p class="res-note">${doedTekst} · ${synlige.length ? `${synlige.length} ${synlige.length === 1 ? T('overlap', 'overlap') : T('overlap', 'overlaps')}` : T('ingen overlap', 'no overlaps')}</p>
      </div>
      <div class="res-del"><h3>${T('Hullerne, største klasser først', 'The holes, largest classes first')}</h3>
        ${r.hulklasser.length ? r.hulklasser.map((c, i) => `<div class="hulklasse" data-i="${i}"><div><span class="hul-linje"><span class="hul-tekst">${suits(erEn() ? c.tekstEn : c.tekst)}</span> · ${pct(c.andel)}</span>
          <span class="eksempel">${T('Fx', 'E.g.')} ${suits(haandTekst(c.eksempel))}</span></div>
          <div class="hul-knapper">${konvention ? `<button type="button" class="knap-kant fyldt" data-handling="luk-hul" data-res="${idx}" data-i="${i}">${T('Luk hullet', 'Close the hole')}</button>` : ''}<button type="button" class="knap-kant" data-handling="bevidst-hul" data-res="${idx}" data-i="${i}">${T('Markér som bevidst', 'Mark as intended')}</button></div></div>`).join('')
    : `<p class="res-note">${r.hulBevidst.length ? T('Ingen andre huller end dem, der er markeret som bevidste.', 'No holes other than those marked as intended.') : T('Ingen huller.', 'No holes.')}</p>`}
        ${r.hulAndreKlasser > 0 ? `<p class="res-note">${T(`Andre huller: ${pct(r.hulAndre)} fordelt på ${r.hulAndreKlasser} klasser`, `Other holes: ${pct(r.hulAndre)} spread over ${r.hulAndreKlasser} classes`)}</p>` : ''}
      </div>
      <div class="res-del"><h3>${system ? T('Overlap mellem reglerne', 'Overlaps between the rules') : T('Overlap', 'Overlaps')}</h3>
        ${system ? `<p class="res-note">${T('Hænderne passer til to regler. Rækkefølgen i systemet afgør, hvilken melding der gælder.', 'The hands fit two rules. The order in the system decides which call applies.')}</p>` : ''}
        ${synlige.length ? synlige.map((o) => `<div class="overlap" data-par="${o.regler[0]}-${o.regler[1]}"><div>
          <span class="overlap-linje"><span class="overlap-vinder">${meldingHtml(o.bud[0])}${navn(o.regler[0])}</span><span>${T('vinder over', 'beats')}</span><span class="overlap-taber">${meldingHtml(o.bud[1])}${navn(o.regler[1])}</span><span>· <span class="pct">${pct(o.andel)}</span></span></span>
          <span class="eksempel">${T('Fx', 'E.g.')} ${suits(haandTekst(o.eksempel))}</span></div>
          <button type="button" class="knap-kant" data-handling="bevidst-overlap" data-res="${idx}" data-par="${o.regler[0]}-${o.regler[1]}">${T('Markér som bevidst', 'Mark as intended')}</button></div>`).join('')
    : `<p class="res-note">${T('Ingen overlap.', 'No overlaps.')}</p>`}
      </div>
      ${r.hulBevidst.length || bevidstO.length ? `<details class="bevidst" data-husk="${esc(noegle)}:bevidst"${detailsAaben(`${noegle}:bevidst`, false) ? ' open' : ''}><summary>${T('Markeret som bevidst', 'Marked as intended')} (${r.hulBevidst.length + bevidstO.length})</summary><div class="liste">
        ${r.hulBevidst.map((c, i) => `<div class="hulklasse"><div><span class="hul-linje">${suits(erEn() ? c.tekstEn : c.tekst)} · ${pct(c.andel)}</span></div><button type="button" class="knap-kant" data-handling="fjern-bevidst-hul" data-res="${idx}" data-i="${i}">${T('Fjern markeringen', 'Remove the mark')}</button></div>`).join('')}
        ${bevidstO.map((o) => `<div class="overlap"><div><span class="overlap-linje">${meldingHtml(o.bud[0])}${navn(o.regler[0])} <span>${T('vinder over', 'beats')}</span> ${meldingHtml(o.bud[1])}${navn(o.regler[1])} · ${pct(o.andel)}</span></div><button type="button" class="knap-kant" data-handling="fjern-bevidst-overlap" data-res="${idx}" data-par="${o.regler[0]}-${o.regler[1]}">${T('Fjern markeringen', 'Remove the mark')}</button></div>`).join('')}
      </div></details>` : ''}
    </div>
  </details>`;
}

// ---------- systemet ----------

function systemHtml(sys) {
  const ids = sys.konventioner || [];
  const rest = data.konventioner.filter((k) => !ids.includes(k.id));
  if (!rest.some((k) => k.id === ui.sysValgt)) ui.sysValgt = rest[0]?.id ?? null;
  return `<div class="editor">
    <div class="mk-hoved"><div class="mk-titel">
      <p class="eyebrow"><a href="#">${T('← Tilbage til Konventionsbygger', '← Back to the Convention builder')}</a></p>
      <h1 id="sysNavn">${suits(sys.navn || sys.id)}</h1>
      <p class="under">${T('Et system lægger situationer med samme meldeforløb sammen. Den øverste konvention vinder.', 'A system combines situations with the same auction. The convention at the top wins.')}</p>
    </div>
    <div class="knapper"><button type="button" class="knap lille" id="afproevSystem" data-handling="afproev-system"${ids.length ? '' : ' disabled'}>${T('Afprøv systemet', 'Test the system')}</button></div></div>
    ${lagerBesked()}${beskedHtml()}${skifterHtml({ system: true, id: sys.id }, false)}
    <div class="sys-grid">
      <section class="panel sys-venstre" aria-labelledby="kvTitel">
        <div class="felter" style="margin:0"><label>${T('Navn', 'Name')}<input type="text" data-felt="sys-navn" value="${esc(sys.navn ?? '')}" data-noegle="sys-navn"></label></div>
        <h3 id="kvTitel">${T('Konventioner i rækkefølge', 'Conventions in order')}</h3>
        ${ids.map((id, i) => {
    const k = data.konventioner.find((x) => x.id === id);
    return `<div class="sys-konv" data-i="${i}" data-konvention="${esc(id)}"><span class="nr">${i + 1}</span>
          <span class="navn">${k ? `<a href="${konvLink(k.id)}">${suits(k.navn || k.id)}</a>` : `${esc(id)} (${T('findes ikke', 'missing')})`}</span>
          <span class="sys-knapper">
          <button type="button" class="rund" data-handling="flyt-op" aria-label="${T('Flyt op', 'Move up')}"${i === 0 ? ' disabled' : ''}>${knapSvg(true)}</button>
          <button type="button" class="rund" data-handling="flyt-ned" aria-label="${T('Flyt ned', 'Move down')}"${i === ids.length - 1 ? ' disabled' : ''}>${knapSvg(false)}</button>
          <button type="button" class="rund" data-handling="fjern-fra-system" aria-label="${T('Fjern fra systemet', 'Remove from the system')}">×</button></span></div>`;
  }).join('') || `<p class="res-note">${T('Systemet har ingen konventioner endnu.', 'The system has no conventions yet.')}</p>`}
        ${rest.length ? `<div class="sys-tilfoej"><select id="tilfoejKonvention" data-felt="tilfoejKonvention" aria-label="${T('Konvention', 'Convention')}">${rest.map((k) => `<option value="${esc(k.id)}"${k.id === ui.sysValgt ? ' selected' : ''}>${esc(k.navn || k.id)}</option>`).join('')}</select>
          <button type="button" class="stiplet" id="tilfoejKonventionKnap" data-handling="tilfoej-konvention">${T('+ Tilføj konvention', '+ Add convention')}</button></div>`
    : `<p class="res-note">${data.konventioner.length ? T('Alle konventionerne er med i systemet.', 'All the conventions are in the system.') : T('Der er ingen konventioner at lægge i systemet endnu.', 'There are no conventions to put in the system yet.')}</p>`}
        <div class="knapper"><button type="button" class="knap lille fare" data-handling="slet-system">${T('Slet systemet', 'Delete the system')}</button></div>
      </section>
      <div class="sys-hoejre systemet">${resultatHtml(`s:${sys.id}`, { system: sys })}</div>
    </div>
  </div>`;
}

// ---------- tegning ----------

function tegn() {
  const v = document.getElementById('visning');
  const r = rute();
  const fokus = document.activeElement?.dataset?.noegle;
  let html;
  let titel = T('Konventionsbygger', 'Convention builder');
  if (r.visning === 'konvention') {
    const { k, i } = aktuel();
    html = k ? (r.trae ? traeSideHtml(ejerAf(r), r) : editorHtml(k, i)) : ikkeFundet(T('Konventionen findes ikke i denne browser.', 'The convention does not exist in this browser.'));
    if (k) titel = `${k.navn || k.id} — ${titel}`;
  } else if (r.visning === 'system') {
    const s = data.systemer.find((x) => x.id === r.id);
    html = s ? (r.trae ? traeSideHtml(ejerAf(r), r) : systemHtml(s)) : ikkeFundet(T('Systemet findes ikke i denne browser.', 'The system does not exist in this browser.'));
    if (s) titel = `${s.navn || s.id} — ${titel}`;
  } else html = oversigtHtml();
  v.innerHTML = html;
  document.title = `${titel} — ${T('Konventionstræner', 'Convention trainer')}`;
  document.documentElement.dataset.visning = r.visning;
  if (fokus) {
    const el = [...v.querySelectorAll('[data-noegle]')].find((x) => x.dataset.noegle === fokus);
    if (el) el.focus({ preventScroll: true });
  }
  document.documentElement.dataset.mine = 'klar';
}

/** Konventionen eller systemet, som træet viser, med konventionerne i rækkefølge. */
function ejerAf(r) {
  if (r.visning === 'konvention') {
    const k = data.konventioner.find((x) => x.id === r.id);
    return k ? { system: false, id: k.id, navn: k.navn || k.id, konventioner: [k] } : null;
  }
  const s = data.systemer.find((x) => x.id === r.id);
  return s ? { system: true, id: s.id, navn: s.navn || s.id, konventioner: (s.konventioner || []).map((id) => data.konventioner.find((k) => k.id === id)).filter(Boolean) } : null;
}

function traeSideHtml(ejer, r) {
  if (r.gren != null) return grenHtml(ejer, ejer.konventioner, r.gren);
  return `<div class="editor"><div class="mk-hoved"><div class="mk-titel">
      <p class="eyebrow"><a href="#">${T('← Tilbage til Konventionsbygger', '← Back to the Convention builder')}</a></p>
      <h1>${suits(ejer.navn)}</h1>
      <p class="under">${ejer.system ? `${T('System', 'System')} · ${ejer.konventioner.length ? suits(ejer.konventioner.map((k) => k.navn || k.id).join(T(' over ', ' over '))) : T('Ingen konventioner endnu', 'No conventions yet')}` : T('Konvention', 'Convention')}</p>
    </div></div>${lagerBesked()}${skifterHtml(ejer, true)}${traeHtml(ejer, ejer.konventioner)}</div>`;
}

function ikkeFundet(tekst) {
  return `<div class="mk-hoved"><div class="mk-titel"><p class="eyebrow"><a href="#">${T('← Tilbage til Konventionsbygger', '← Back to the Convention builder')}</a></p>
    <h1>${T('Konventionsbygger', 'Convention builder')}</h1><p class="deck">${tekst}</p></div></div>`;
}

function opdaterChips() {
  const { k } = aktuel();
  if (!k) return;
  for (const el of document.querySelectorAll('#visning .betingelse[data-sti]')) {
    const g = hent(k, JSON.parse(el.dataset.sti));
    const t = el.querySelector('.chip-tekst');
    if (!t) continue;
    t.innerHTML = suits(el.dataset.handling === 'alt' ? gruppeTekst(g) : chipTekst(g, el.dataset.led, el.dataset.alt));
  }
  opdaterFejl(k);
}

function opdaterFejl(k) {
  const fejl = valider(k);
  const boks = document.getElementById('fejlboks');
  if (boks) {
    boks.hidden = !fejl.length;
    boks.innerHTML = fejl.length ? fejlboksHtml(fejl) : '';
  }
  const { i } = aktuel();
  const regler = new Set(fejl.map((f) => new RegExp(`^situationer\\[${i}\\]\\.regler\\[(\\d+)\\]`).exec(f.sti)).filter(Boolean).map((m) => Number(m[1])));
  for (const el of document.querySelectorAll('#visning .regel[data-regel]')) el.classList.toggle('har-fejl', regler.has(Number(el.dataset.regel)));
}

// ---------- handlinger ----------

function nulstilEditor() {
  ui.aabne.clear();
  ui.led = null;
  ui.ny = null;
  ui.alt = null;
  ui.visLed.clear();
  ui.forloeb = false;
  ui.byg = null;
  ui.traen = null;
}

function nySituation(k, auction, navn) {
  const s = { id: unikId('situation', (k.situationer || []).map((x) => x.id)) };
  if (navn) s.navn = navn;
  return Object.assign(s, { auction, rolle: gaetRolle(auction), forudsaetning: null, udenFor: null, regler: [], bevidst: [] });
}

function hentNed(navn, tekst) {
  const url = URL.createObjectURL(new Blob([tekst], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = navn;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function spoerg(tekst, knapper) {
  const d = document.getElementById('spoerg');
  d.innerHTML = `<p id="spoergTekst">${tekst}</p><div class="knapper">${knapper.map(([svar, navn, kl]) => `<button type="button" class="knap lille ${kl || 'sekundaer'}" data-svar="${svar}">${esc(navn)}</button>`).join('')}</div>`;
  return new Promise((ok) => {
    const slut = (v) => {
      d.removeEventListener('click', klik);
      d.removeEventListener('cancel', annuller);
      if (d.open) d.close();
      ok(v);
    };
    const klik = (e) => { const b = e.target.closest('[data-svar]'); if (b) slut(b.dataset.svar); };
    const annuller = (e) => { e.preventDefault(); slut('annuller'); };
    d.addEventListener('click', klik);
    d.addEventListener('cancel', annuller);
    if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
  });
}

// Kortets linje i rullelisten: navnet og antallet af meldinger, der ikke kommer med i kopien. Kort form, så tallet
// også kan ses i den lukkede liste på en telefon.
function kortValgTekst({ navn, kopieres, mangler }) {
  if (!mangler) return navn;
  if (!kopieres) return `${navn} · ${T(`alle ${mangler} mangler`, `all ${mangler} missing`)}`;
  return `${navn} · ${mangler} ${T('mangler', 'missing')}`;
}

// Det valgte korts tal under listen, hvor et langt navn ellers kan skjule dem.
function kortAntalTekst() {
  const k = kortListe?.find((x) => x.id === ui.kortValgt);
  if (!k) return '';
  const { kopieres: n, mangler: m } = k;
  const med = n === 1 ? T('1 melding kopieres', '1 call is copied') : T(`${n} meldinger kopieres`, `${n} calls are copied`);
  return m ? `${med}, ${m} ${T('mangler', 'missing')}.` : `${med}.`;
}

async function hentKortListe() {
  try {
    const filer = await (await fetch('data/kort/index.json')).json();
    const kort = await Promise.all(filer.map((f) => fetch(`data/kort/${f}`).then((r) => r.json())));
    for (const k of kort) kortCache.set(k.id, k);
    kortListe = kort.filter((k) => k.type === 'melding' && k.situation?.auction).map((k) => {
        const { konvention, sprunget } = fraKort(k);
        const kopieres = konvention.situationer.reduce((n, s) => n + s.regler.length, 0);
        return { id: k.id, navn: k.navn || k.id, kopieres, mangler: sprunget.length };
      })
      .sort((a, b) => a.navn.localeCompare(b.navn, 'da'));
    if (!kortListe.some((k) => k.id === ui.kortValgt)) ui.kortValgt = kortListe[0]?.id;
  } catch {
    kortListe = [];
    kortFejl = true;
  }
}

async function kopierKort() {
  const id = document.getElementById('kortValg')?.value || ui.kortValgt;
  const kort = kortCache.get(id);
  if (!kort) return;
  const { konvention, sprunget } = fraKort(kort);
  konvention.id = unikId(kort.id, data.konventioner.map((k) => k.id));
  konvention.navn = unikNavn(konvention.navn, data.konventioner.map((k) => k.navn));
  data.konventioner.push(konvention);
  gem();
  ui.valg.kort = false;
  const n = sprunget.length;
  const liste_ = suits(sprunget.join(', '));
  ui.besked = n ? {
    html: n === 1 ? T(`Kopieret fra konventionskortet. Én melding på kortet er ikke én bestemt melding og er ikke med: ${liste_}.`, `Copied from the convention card. One call on the card is not one specific call and is left out: ${liste_}.`)
      : T(`Kopieret fra konventionskortet. ${n} meldinger på kortet er ikke én bestemt melding og er ikke med: ${liste_}.`, `Copied from the convention card. ${n} calls on the card are not one specific call and are left out: ${liste_}.`),
  } : null;
  nulstilEditor();
  gaaTil(konvLink(konvention.id));
}

async function kopierSkabelon() {
  const id = document.getElementById('skabelonValg')?.value || ui.skabelonValgt;
  try {
    const t = await (await fetch(`data/mine-skabeloner/${id}.json`)).json();
    t.id = unikId(t.id, data.konventioner.map((k) => k.id));
    t.navn = unikNavn(t.navn, data.konventioner.map((k) => k.navn));
    t.kilde = { ...(t.kilde || {}), skabelon: id };
    data.konventioner.push(t);
    gem();
    ui.valg.skabelon = false;
    ui.besked = null;
    nulstilEditor();
    gaaTil(konvLink(t.id));
  } catch {
    ui.besked = { fejl: true, html: T('Skabelonen kunne ikke hentes. Siden skal åbnes via GitHub Pages eller en lokal webserver.', 'The template could not be loaded. The page must be opened via GitHub Pages or a local web server.') };
    tegn();
  }
}

async function importer(tekst) {
  const r = laesFil(tekst);
  if (r.fejl.length) {
    ui.besked = { fejl: true, html: `${T('Filen kunne ikke hentes:', 'The file could not be loaded:')}<ul>${r.fejl.slice(0, 8).map((f) => `<li>${suits(f)}</li>`).join('')}${r.fejl.length > 8 ? `<li>${T(`… og ${r.fejl.length - 8} mere`, `… and ${r.fejl.length - 8} more`)}</li>` : ''}</ul>` };
    tegn();
    return;
  }
  const sammeK = r.konventioner.filter((k) => data.konventioner.some((x) => x.id === k.id));
  const sammeS = r.systemer.filter((s) => data.systemer.some((x) => x.id === s.id));
  let svar = 'erstat';
  if (sammeK.length || sammeS.length) {
    const navne = [...sammeK, ...sammeS].map((x) => `"${esc(x.navn || x.id)}"`);
    svar = await spoerg(T(`Filen har samme id som det, der allerede er gemt i denne browser: ${suits(liste(navne, 'og'))}. Skal det gemte erstattes, eller skal begge beholdes?`,
      `The file has the same id as what is already stored in this browser: ${suits(liste(navne, 'and'))}. Should the stored one be replaced, or should both be kept?`),
    [['erstat', T('Erstat', 'Replace'), ''], ['begge', T('Behold begge', 'Keep both'), 'sekundaer'], ['annuller', T('Annullér', 'Cancel'), 'tertiaer']]);
    if (svar === 'annuller') return;
  }
  if (svar === 'begge') {
    const nyId = new Map();
    const brugte = data.konventioner.map((k) => k.id);
    for (const k of r.konventioner) {
      if (!data.konventioner.some((x) => x.id === k.id)) continue;
      const id = unikId(k.id, [...brugte, ...r.konventioner.map((x) => x.id)]);
      brugte.push(id);
      nyId.set(k.id, id);
      k.id = id;
      k.navn = unikNavn(k.navn || id, data.konventioner.map((x) => x.navn));
    }
    for (const s of r.systemer) {
      s.konventioner = (s.konventioner || []).map((id) => nyId.get(id) ?? id);
      if (data.systemer.some((x) => x.id === s.id)) {
        s.id = unikId(s.id, [...data.systemer.map((x) => x.id), ...r.systemer.map((x) => x.id)]);
        s.navn = unikNavn(s.navn || s.id, data.systemer.map((x) => x.navn));
      }
    }
  }
  for (const k of r.konventioner) {
    const i = data.konventioner.findIndex((x) => x.id === k.id);
    if (i >= 0) data.konventioner[i] = k; else data.konventioner.push(k);
  }
  for (const s of r.systemer) {
    const i = data.systemer.findIndex((x) => x.id === s.id);
    if (i >= 0) data.systemer[i] = s; else data.systemer.push(s);
  }
  gem();
  const nk = r.konventioner.length;
  const ns = r.systemer.length;
  ui.besked = { html: T(`Hentet fra filen: ${nk} ${nk === 1 ? 'konvention' : 'konventioner'} og ${ns} ${ns === 1 ? 'system' : 'systemer'}.`, `Loaded from the file: ${nk} ${nk === 1 ? 'convention' : 'conventions'} and ${ns} ${ns === 1 ? 'system' : 'systems'}.`) };
  tegn();
}

function gemOpsummering(noegle, res, hash) {
  const op = opsummeringer();
  op[noegle] = {
    dato: new Date().toISOString(),
    hash,
    hul: Math.max(0, ...res.situationer.map((r) => r.daekning.hul)),
    overlap: res.situationer.reduce((n, r) => n + r.overlap.filter((o) => !o.bevidst).length, 0),
  };
  lagerSaet(AFPROEVET, JSON.stringify(op));
}

function opdaterFremdrift() {
  if (!koersel) return;
  const el = document.getElementById('fremdrift');
  if (!el) return;
  el.querySelector('i').setAttribute('style', bredde(koersel.andel));
  el.querySelector('#fremdriftTekst').textContent = koersel.af > 1
    ? T(`Afprøver ${koersel.situation + 1} af ${koersel.af} …`, `Testing ${koersel.situation + 1} of ${koersel.af} …`) : T('Afprøver …', 'Testing …');
}

/** Kører huljægeren uden at låse siden: en ny kørsel afbryder den forrige, og resultatet vises, når det er færdigt. */
async function koer(noegle, hash, fn) {
  if (koersel) koersel.ctrl.abort();
  const ctrl = new AbortController();
  koersel = { noegle, ctrl, andel: 0, situation: 0, af: 1 };
  ui.resFejl = null;
  resultater.delete(noegle);
  tegn();
  let tegnet = false;
  try {
    const res = await fn({
      signal: ctrl.signal,
      fremdrift: (f) => {
        if (koersel?.ctrl !== ctrl) return;
        koersel.andel = (f.situation + f.andel) / f.af;
        koersel.situation = f.situation;
        koersel.af = f.af;
        if (!tegnet) {
          tegnet = true;
          requestAnimationFrame(() => { tegnet = false; opdaterFremdrift(); });
        }
      },
    });
    if (koersel?.ctrl !== ctrl) return;
    resultater.set(noegle, { res, hash, dato: new Date().toISOString() });
    gemOpsummering(noegle, res, hash);
    koersel = null;
    tegn();
  } catch (e) {
    if (ctrl.signal.aborted) return;
    koersel = null;
    ui.resFejl = { noegle, html: T(`Huljægeren stoppede med en fejl: ${esc(e.message)}`, `The Gap finder stopped with an error: ${esc(e.message)}`) };
    tegn();
  }
}

function afproevKonvention(k) {
  const fejl = valider(k);
  if (fejl.length) {
    ui.resFejl = { noegle: `k:${k.id}`, html: T('Konventionen har fejl, der rettes først (listen står øverst).', 'The convention has errors that must be fixed first (the list is at the top).') };
    resultater.delete(`k:${k.id}`);
    tegn();
    return;
  }
  const kopi = JSON.parse(S(k));
  koer(`k:${k.id}`, konvHash(k), (valg) => afproev(kopi, valg));
}

function afproevSys(s) {
  const kopi = JSON.parse(S(s));
  const konv = JSON.parse(S(data.konventioner.filter((k) => (s.konventioner || []).includes(k.id))));
  const fejl = konv.flatMap((k) => valider(k).map((f) => `${k.navn || k.id}: ${erEn() ? f.en : f.da}`));
  if (fejl.length) {
    ui.resFejl = { noegle: `s:${s.id}`, html: `${T('Konventionerne har fejl, der rettes først:', 'The conventions have errors that must be fixed first:')} ${suits(fejl.slice(0, 3).join(' · '))}` };
    resultater.delete(`s:${s.id}`);
    tegn();
    return;
  }
  koer(`s:${s.id}`, sysHash(s), (valg) => afproevSystem(kopi, konv, valg));
}

/** Markér som bevidst og fjern markeringen: posten står i situationens bevidst, og resultatet afprøves igen. */
function bevidst(el, fjern) {
  const r = rute();
  const noegle = r.visning === 'system' ? `s:${r.id}` : `k:${r.id}`;
  const res = resultater.get(noegle)?.res;
  if (!res) return;
  const rs = res.situationer[Number(el.dataset.res)];
  if (!rs) return;
  const sitFor = (kid) => data.konventioner.find((k) => k.id === kid)?.situationer?.find((s) => (r.visning === 'system' ? S(s.auction) === S(rs.auction) : s.id === rs.id));
  const ens = (a, b) => S(Object.entries(a || {}).sort()) === S(Object.entries(b || {}).sort());
  if (el.dataset.handling.endsWith('hul')) {
    const c = (fjern ? rs.hulBevidst : rs.hulklasser)[Number(el.dataset.i)];
    if (!c) return;
    const post = { hul: { hp: c.hp, moenster: c.moenster, lange: c.lange } };
    if (fjern) {
      for (const kid of rs.konventioner) {
        const s = sitFor(kid);
        if (s?.bevidst) s.bevidst = s.bevidst.filter((b) => !(b.hul && b.hul.moenster === c.moenster && S(b.hul.hp) === S(c.hp) && ens(b.hul.lange, c.lange)));
      }
    } else {
      const s = sitFor(rs.konventioner[0]);
      if (!s) return;
      (s.bevidst ||= []).push(post);
    }
  } else {
    const [i, j] = el.dataset.par.split('-').map(Number);
    const a = rs.regler[i].bud;
    const b = rs.regler[j].bud;
    if (fjern) {
      for (const kid of rs.konventioner) {
        const s = sitFor(kid);
        if (s?.bevidst) s.bevidst = s.bevidst.filter((x) => !(Array.isArray(x.overlap) && ((x.overlap[0] === a && x.overlap[1] === b) || (x.overlap[0] === b && x.overlap[1] === a))));
      }
    } else {
      const s = sitFor(rs.regler[i].konvention);
      if (!s) return;
      (s.bevidst ||= []).push({ overlap: [a, b] });
    }
  }
  gem();
  if (r.visning === 'system') {
    const s = data.systemer.find((x) => x.id === r.id);
    if (s) afproevSys(s);
  } else {
    const { k } = aktuel();
    if (k) afproevKonvention(k);
  }
}

/** Peger reglen rr i situation i på næste runde: en eksisterende situation med det forløb eller en ny. */
function opretNaeste(k, i, rr) {
  const s = k.situationer[i];
  const a = naesteForloeb(s.auction, rr.bud, 'Pas');
  const findes = k.situationer.find((x) => S(x.auction) === S(a));
  if (findes) rr.naeste = findes.id;
  else {
    const ns = nySituation(k, a, `${W(gaetRolle(a))} ${T('efter', 'after')} ${rr.bud}`);
    k.situationer.splice(i + 1, 0, ns);
    rr.naeste = ns.id;
  }
}

/** Åbner formularen med felterne udfyldt fra en hulklasse eller en hånd i situationen sid; går til situationen, hvis den ikke er åben. */
function aabenByg(k, sid, c, tekst) {
  ui.byg = { ...NY_BYG(), ...felterFraHul(c), fraHul: tekst };
  if (!ui.byg.laengder.length) ui.byg.laengder = [{ farve: 'S', op: 'min', n: '5' }];
  const link = konvLink(k.id, sid);
  gaaTil(link);
  requestAnimationFrame(() => document.getElementById('bygForm')?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
}

function startTraening(k, s) {
  const r = lavOpgaver(k, s.id, { froe: (Date.now() ^ Math.floor(Math.random() * 2 ** 31)) >>> 0 });
  ui.traen = { sitId: s.id, nr: 0, svar: null, rigtige: 0, opgaver: r.opgaver, huller: r.huller, muligheder: r.muligheder, hulAndel: r.hulAndel || 0, fejl: r.fejl };
}

async function handling(h, el) {
  const r = rute();
  if (r.trae) {
    const ejer = ejerAf(r);
    if (ejer && traeHandling(h, el, { ejer, tegn, gaaTil })) return;
  }
  const { k, i, s } = aktuel();
  const regel = el.dataset.regel !== undefined ? Number(el.dataset.regel) : null;
  switch (h) {
    // Oversigten
    case 'vis-kort':
      ui.valg.kort = !ui.valg.kort;
      tegn();
      if (ui.valg.kort && !kortListe) { await hentKortListe(); tegn(); }
      return;
    case 'vis-skabelon': ui.valg.skabelon = !ui.valg.skabelon; tegn(); return;
    case 'kopier-kort': await kopierKort(); return;
    case 'kopier-skabelon': await kopierSkabelon(); return;
    case 'hent-fil': document.getElementById('hentFil').click(); return;
    case 'gem-fil': hentNed('mine-konventioner.json', `${JSON.stringify(data, null, 1)}\n`); return;
    case 'ny-konvention': {
      const nk = { skabelon: KONVENTION, id: unikId('konvention', data.konventioner.map((x) => x.id)), navn: unikNavn(T('Ny konvention', 'New convention'), data.konventioner.map((x) => x.navn)), noter: '', kilde: null, situationer: [] };
      nk.situationer.push(nySituation(nk, [['Dig', '?']], ''));
      data.konventioner.push(nk);
      gem();
      ui.besked = null;
      nulstilEditor();
      ui.nyForloeb = true;
      gaaTil(konvLink(nk.id));
      return;
    }
    case 'nyt-system': {
      const ns = { skabelon: SYSTEM, id: unikId('system', data.systemer.map((x) => x.id)), navn: unikNavn(T('Nyt system', 'New system'), data.systemer.map((x) => x.navn)), konventioner: [] };
      data.systemer.push(ns);
      gem();
      ui.besked = null;
      gaaTil(sysLink(ns.id));
      return;
    }
    // Systemet
    case 'afproev-system': case 'flyt-op': case 'flyt-ned': case 'fjern-fra-system': case 'tilfoej-konvention': case 'slet-system': {
      const sys = data.systemer.find((x) => x.id === r.id);
      if (!sys) return;
      const ids = sys.konventioner;
      const ri = Number(el.closest('.sys-konv')?.dataset.i);
      if (h === 'afproev-system') { afproevSys(sys); return; }
      if (h === 'flyt-op' && ri > 0) [ids[ri - 1], ids[ri]] = [ids[ri], ids[ri - 1]];
      if (h === 'flyt-ned' && ri < ids.length - 1) [ids[ri + 1], ids[ri]] = [ids[ri], ids[ri + 1]];
      if (h === 'fjern-fra-system') ids.splice(ri, 1);
      if (h === 'tilfoej-konvention') {
        const id = document.getElementById('tilfoejKonvention')?.value;
        if (id && !ids.includes(id)) ids.push(id);
      }
      if (h === 'slet-system') {
        const svar = await spoerg(T(`Systemet "${esc(sys.navn || sys.id)}" slettes fra denne browser. Konventionerne bliver.`, `The system "${esc(sys.navn || sys.id)}" is deleted from this browser. The conventions stay.`),
          [['slet', T('Slet systemet', 'Delete the system'), 'fare'], ['annuller', T('Annullér', 'Cancel'), 'tertiaer']]);
        if (svar !== 'slet') return;
        data.systemer = data.systemer.filter((x) => x !== sys);
        gem();
        gaaTil('');
        return;
      }
      gem();
      tegn();
      return;
    }
    case 'afbryd':
      if (koersel) { koersel.ctrl.abort(); koersel = null; }
      tegn();
      return;
    case 'bevidst-hul': case 'bevidst-overlap': bevidst(el, false); return;
    case 'fjern-bevidst-hul': case 'fjern-bevidst-overlap': bevidst(el, true); return;
    default: break;
  }
  if (!k) return;
  // Editoren
  switch (h) {
    case 'gem-afproev': gem(); afproevKonvention(k); return;
    case 'gem-fil-konvention': hentNed(`${k.id}.json`, `${JSON.stringify(k, null, 1)}\n`); return;
    case 'slet-konvention': {
      const svar = await spoerg(T(`Konventionen "${esc(k.navn || k.id)}" slettes fra denne browser og fjernes fra systemerne.`, `The convention "${esc(k.navn || k.id)}" is deleted from this browser and removed from the systems.`),
        [['slet', T('Slet konventionen', 'Delete the convention'), 'fare'], ['annuller', T('Annullér', 'Cancel'), 'tertiaer']]);
      if (svar !== 'slet') return;
      data.konventioner = data.konventioner.filter((x) => x !== k);
      for (const sys of data.systemer) sys.konventioner = (sys.konventioner || []).filter((id) => id !== k.id);
      gem();
      gaaTil('');
      return;
    }
    case 'ny-situation': {
      const ns = nySituation(k, [['Dig', '?']], '');
      k.situationer.push(ns);
      gem();
      nulstilEditor();
      ui.nyForloeb = true;
      gaaTil(konvLink(k.id, ns.id));
      return;
    }
    default: break;
  }
  if (!s) return;
  switch (h) {
    case 'slet-situation': {
      const svar = await spoerg(T(`Situationen "${suits(sitTitel(s))}" slettes med sine regler.`, `The situation "${suits(sitTitel(s))}" is deleted with its rules.`),
        [['slet', T('Slet situationen', 'Delete the situation'), 'fare'], ['annuller', T('Annullér', 'Cancel'), 'tertiaer']]);
      if (svar !== 'slet') return;
      k.situationer.splice(i, 1);
      for (const x of k.situationer) for (const rr of x.regler || []) if (rr.naeste === s.id) rr.naeste = null;
      gem();
      nulstilEditor();
      gaaTil(konvLink(k.id, k.situationer[0]?.id));
      return;
    }
    case 'ret-forloeb': ui.forloeb = !ui.forloeb; tegn(); return;
    case 'meld': case 'fortryd-melding': case 'ryd-forloeb': {
      const gammel = s.auction;
      let meldinger = (s.auction || []).slice(0, -1).map(([, m]) => m);
      if (h === 'meld') meldinger.push(el.dataset.bud);
      if (h === 'fortryd-melding') meldinger = meldinger.slice(0, -1);
      if (h === 'ryd-forloeb') meldinger = [];
      s.auction = forloebFraMeldinger(meldinger);
      if (!s.rolle || s.rolle === gaetRolle(gammel)) s.rolle = gaetRolle(s.auction);
      gem();
      tegn();
      return;
    }
    case 'byg-aaben': ui.byg = NY_BYG(); tegn(); return;
    case 'byg-luk': ui.byg = null; tegn(); return;
    case 'byg-type': if (ui.byg) { ui.byg.type = el.dataset.type; tegn(); } return;
    case 'byg-laengde': if (ui.byg && ui.byg.laengder.length < 4) { ui.byg.laengder.push({ farve: 'H', op: 'min', n: '4' }); tegn(); } return;
    case 'byg-fjern-laengde': if (ui.byg) { ui.byg.laengder.splice(Number(el.dataset.rk), 1); tegn(); } return;
    case 'byg-tilfoej': {
      const b = ui.byg;
      if (!b) return;
      if (!b.bud) { b.fejl = T('Meldingen er ikke valgt.', 'No call is chosen.'); tegn(); return; }
      const lo = b.hpFra === '' ? null : Number(b.hpFra);
      const hi = b.hpTil === '' ? null : Number(b.hpTil);
      if (lo != null && hi != null && lo > hi) { b.fejl = T('hp fra er større end hp til.', 'HCP from is greater than HCP to.'); tegn(); return; }
      const rr = { bud: b.bud, viser: '', kunstig: false, naeste: null, hvis: hvisFraFelter(b) };
      (s.regler ||= []).push(rr);
      if (b.naeste) opretNaeste(k, i, rr);
      const nr = s.regler.length - 1;
      ui.byg = null;
      ui.aabne.add(`${s.id}:${nr}`);
      ui.besked = { html: T(`Reglen ${budHtml(rr.bud)} er tilføjet nederst. Teksten under Viser står tom; afprøvningen kører igen.`, `The rule ${budHtml(rr.bud)} was added at the bottom. The Shows text is empty; the test runs again.`) };
      gem();
      afproevKonvention(k);
      return;
    }
    case 'luk-hul': {
      const r2 = rute();
      const res = resultater.get(`k:${r2.id}`)?.res;
      const rs = res?.situationer[Number(el.dataset.res)];
      const c = rs?.hulklasser[Number(el.dataset.i)];
      if (!c) return;
      aabenByg(k, rs.id, c, erEn() ? c.tekstEn : c.tekst);
      return;
    }
    case 'traen-start': startTraening(k, s); tegn(); requestAnimationFrame(() => document.getElementById('traen')?.scrollIntoView({ behavior: 'smooth', block: 'start' })); return;
    case 'traen-stop': ui.traen = null; tegn(); return;
    case 'traen-svar': {
      const t = ui.traen;
      if (!t || t.svar != null) return;
      t.svar = el.dataset.bud;
      if (t.svar === t.opgaver[t.nr].svar) t.rigtige++;
      tegn();
      return;
    }
    case 'traen-videre': { const t = ui.traen; if (t) { t.nr++; t.svar = null; tegn(); } return; }
    case 'traen-luk-hul': {
      const t = ui.traen;
      const hh = t?.huller[Number(el.dataset.n)];
      if (!hh) return;
      const c = hulFraHaand(hh);
      ui.traen = null;
      aabenByg(k, s.id, c, haandTekst(hh));
      return;
    }
    case 'tilfoej-regel': {
      const brugt = new Set((s.regler || []).map((x) => x.bud));
      const bud = lovligeBud(s.auction).find((b) => !brugt.has(b)) ?? 'Pas';
      (s.regler ||= []).push({ bud, viser: '', kunstig: false, naeste: null, hvis: null });
      ui.aabne.add(`${s.id}:${s.regler.length - 1}`);
      gem();
      tegn();
      return;
    }
    case 'regel-aaben': {
      const key = `${s.id}:${regel}`;
      if (ui.aabne.has(key)) ui.aabne.delete(key); else ui.aabne.add(key);
      tegn();
      return;
    }
    case 'op': case 'ned': {
      const j = h === 'op' ? regel - 1 : regel + 1;
      if (j < 0 || j >= s.regler.length) return;
      [s.regler[j], s.regler[regel]] = [s.regler[regel], s.regler[j]];
      const a = ui.aabne.has(`${s.id}:${regel}`);
      const b = ui.aabne.has(`${s.id}:${j}`);
      ui.aabne.delete(`${s.id}:${regel}`);
      ui.aabne.delete(`${s.id}:${j}`);
      if (a) ui.aabne.add(`${s.id}:${j}`);
      if (b) ui.aabne.add(`${s.id}:${regel}`);
      ui.led = null;
      ui.ny = null;
      gem();
      tegn();
      return;
    }
    case 'slet-regel':
      s.regler.splice(regel, 1);
      ui.aabne = new Set([...ui.aabne].filter((x) => !x.startsWith(`${s.id}:`)));
      ui.led = null;
      ui.ny = null;
      gem();
      tegn();
      return;
    case 'naeste': {
      opretNaeste(k, i, s.regler[regel]);
      gem();
      tegn();
      return;
    }
    case 'fjern-naeste': s.regler[regel].naeste = null; gem(); tegn(); return;
    case 'vis-led': {
      const st = el.dataset.sti;
      if (ui.visLed.has(st)) ui.visLed.delete(st); else ui.visLed.add(st);
      tegn();
      return;
    }
    case 'chip': {
      const st = el.dataset.sti;
      const led = el.dataset.led;
      ui.ny = null;
      ui.led = ui.led && ui.led.sti === st && ui.led.led === led ? null : { sti: st, led };
      tegn();
      return;
    }
    case 'alt': {
      forbered(k, JSON.parse(el.dataset.sti));
      ui.ny = null;
      ui.led = null;
      ui.alt = ui.alt === el.dataset.sti ? null : el.dataset.sti;
      gem();
      tegn();
      return;
    }
    case 'ny-alt': {
      const st = el.dataset.sti;
      forbered(k, JSON.parse(st));
      ui.led = el.dataset.type === 'alt' ? ui.led : null;
      ui.alt = null;
      ui.ny = ui.ny && ui.ny.sti === st ? null : { sti: st, type: el.dataset.type };
      tegn();
      return;
    }
    case 'slet-alt': {
      const sti = JSON.parse(el.dataset.sti);
      forbered(k, sti);
      const arr = hent(k, sti.slice(0, -1));
      arr.splice(sti[sti.length - 1], 1);
      if (!arr.length) {
        const op = sti.slice(0, -2);
        delete hent(k, op).enten;
        ryd(k, op);
      }
      ui.alt = null;
      ui.led = null;
      gem();
      tegn();
      return;
    }
    case 'led': {
      const boks = el.closest('.led-knapper');
      const led = el.dataset.led;
      if (boks.hasAttribute('data-ny')) {
        opretNy(k, led);
      } else {
        const sti = JSON.parse(boks.dataset.sti);
        forbered(k, sti);
        const st = S(sti);
        const g0 = hent(k, sti);
        if (led === 'alle') {
          saet(k, sti, {});
          ui.led = { sti: st, led: 'alle' };
        } else if (led === 'enten') {
          if (g0?.enten) { ui.led = { sti: st, led: 'enten' }; ui.ny = { sti: S([...sti, 'enten']), type: 'alt' }; } else { ui.led = null; ui.ny = { sti: st, type: 'enten' }; }
        } else if (led === 'ikke') {
          if (g0?.ikke) { ui.led = { sti: st, led: 'ikke' }; ui.ny = null; } else { ui.led = null; ui.ny = { sti: st, type: 'ikke' }; }
        } else {
          const g = sikrGruppe(k, sti);
          const [noegle, vaerdi] = standardLed(led, g);
          if (!(noegle in g)) g[noegle] = vaerdi;
          ui.ny = null;
          ui.led = { sti: st, led: noegle };
        }
      }
      gem();
      tegn();
      return;
    }
    case 'fjern-led': case 'luk-led': {
      const form = el.closest('[data-led-form]');
      const sti = JSON.parse(form.dataset.sti);
      const led = form.dataset.led;
      if (h === 'fjern-led') {
        forbered(k, sti);
        if (led === 'alle') saet(k, sti, null);
        else {
          const g = hent(k, sti);
          if (g) delete g[led];
          ryd(k, sti);
        }
        gem();
      }
      ui.led = null;
      ui.ny = null;
      tegn();
      return;
    }
    default: break;
  }
}

/** Det første led i et nyt alternativ, en ny enten … eller eller en ny ikke (ui.ny). */
function opretNy(k, led) {
  const ny = ui.ny;
  if (!ny) return;
  const sti = JSON.parse(ny.sti);
  forbered(k, sti);
  const [noegle, vaerdi] = standardLed(led, {});
  if (ny.type === 'udenfor') {
    const s = hent(k, sti.slice(0, -1));
    if (s.udenFor == null) s.udenFor = { enten: [] };
    s.udenFor.enten.push({ [noegle]: vaerdi });
    const altSti = [...sti, 'enten', s.udenFor.enten.length - 1];
    ui.alt = S(altSti);
    ui.led = { sti: S(altSti), led: noegle };
  } else if (ny.type === 'alt') {
    const arr = hent(k, sti);
    arr.push({ [noegle]: vaerdi });
    ui.led = { sti: S([...sti, arr.length - 1]), led: noegle };
  } else if (ny.type === 'enten') {
    const g = sikrGruppe(k, sti);
    g.enten = [{ [noegle]: vaerdi }];
    ui.led = { sti: S([...sti, 'enten', 0]), led: noegle };
  } else if (ny.type === 'ikke') {
    const g = sikrGruppe(k, sti);
    g.ikke = { [noegle]: vaerdi };
    ui.led = { sti: S([...sti, 'ikke']), led: noegle };
  }
  ui.ny = null;
}

const tal = (x) => {
  if (x.value === '') return null;
  const n = parseInt(x.value, 10);
  return Number.isFinite(n) ? Math.max(0, n) : null;
};

/** Et felt i en formular til et led. Valg og afkrydsning tegner siden igen; tal opdaterer mærkerne på stedet. */
function ledFelt(form, el) {
  const { k } = aktuel();
  if (!k) return false;
  const sti = JSON.parse(form.dataset.sti);
  forbered(k, sti);
  const g = hent(k, sti);
  const led = form.dataset.led;
  if (!g || !(led in g)) return false;
  const felt = el.dataset.felt;
  const v = g[led];
  if (GRAENSE.includes(led)) {
    if (felt === 'min') g[led] = [tal(el), v[1]];
    else if (felt === 'max') g[led] = [v[0], tal(el)];
    else if (felt === 'farve' && el.value !== led) {
      if (el.value in g) {
        el.value = led;
        return false;
      }
      g[el.value] = v;
      delete g[led];
      ui.led = { sti: form.dataset.sti, led: el.value };
      return true;
    }
    return false;
  }
  if (led === 'enAf') {
    if (el.dataset.farve) { v.farver = FARVER.filter((f) => form.querySelector(`input[data-farve="${f}"]`)?.checked); return true; }
    if (felt === 'min') v.laengde = [tal(el), v.laengde?.[1] ?? null];
    if (felt === 'max') v.laengde = [v.laengde?.[0] ?? null, tal(el)];
    return false;
  }
  if (led === 'jaevn') { g.jaevn = el.value === 'true'; return true; }
  if (led === 'honnoer') {
    if (felt === 'farve') v.farve = el.value;
    if (el.dataset.kort) v.kort = ['E', 'K', 'D', 'B', 'T'].filter((c) => form.querySelector(`input[data-kort="${c}"]`)?.checked);
    return true;
  }
  if (led === 'toppe') {
    if (felt === 'farve') v.farve = el.value;
    if (felt === 'af') { v.af = Number(el.value); v.min = Math.min(v.min, v.af); }
    if (felt === 'min') v.min = Number(el.value);
    return true;
  }
  if (led === 'stop') { v.farve = el.value; return true; }
  if (led === 'laengere') {
    if (felt === 'farve') v.farve = el.value;
    if (felt === 'end') v.end = el.value;
    if (felt === 'lige') v.lige = el.checked;
    return true;
  }
  return false;
}

function felt(el) {
  const form = el.closest('[data-led-form]');
  if (form) {
    const igen = ledFelt(form, el);
    gem();
    if (igen) tegn(); else opdaterChips();
    return;
  }
  const r = rute();
  const { k, s } = aktuel();
  const regelEl = el.closest('.regel');
  const rr = regelEl && s ? s.regler[Number(regelEl.dataset.regel)] : null;
  switch (el.dataset.felt) {
    case 'kortValg': ui.kortValgt = el.value; document.getElementById('kortAntal').textContent = kortAntalTekst(); return;
    case 'skabelonValg': ui.skabelonValgt = el.value; return;
    case 'tilfoejKonvention': ui.sysValgt = el.value; return;
    case 'sys-navn': {
      const sys = data.systemer.find((x) => x.id === r.id);
      if (!sys) return;
      sys.navn = el.value;
      gem();
      const h1 = document.getElementById('sysNavn');
      if (h1) h1.innerHTML = suits(el.value || sys.id);
      return;
    }
    default: break;
  }
  if (!k) return;
  switch (el.dataset.felt) {
    case 'navn': {
      k.navn = el.value;
      gem();
      const h1 = document.getElementById('konvNavn');
      if (h1) h1.innerHTML = suits(el.value || k.id);
      return;
    }
    case 'noter': k.noter = el.value; gem(); return;
    case 'rolle': if (s) { s.rolle = el.value || null; gem(); } return;
    case 'sit-navn': {
      if (!s) return;
      if (el.value) s.navn = el.value; else delete s.navn;
      gem();
      const h2 = document.getElementById('sitTitel');
      if (h2) h2.innerHTML = suits(sitTitel(s));
      const a = [...document.querySelectorAll('#visning a.sit')].find((x) => x.dataset.sit === s.id);
      if (a) a.querySelector('.t').innerHTML = suits(sitTitel(s));
      return;
    }
    case 'bud': if (rr) { rr.bud = el.value; gem(); tegn(); } return;
    case 'viser': {
      if (!rr) return;
      rr.viser = el.value;
      gem();
      const knap = regelEl.querySelector('.regel-aaben');
      if (knap) knap.innerHTML = el.value ? `<span class="tekst">${suits(el.value)}</span>` : `<span class="ingen">${T('(ingen tekst)', '(no text)')}</span>`;
      return;
    }
    case 'kunstig': if (rr) { rr.kunstig = el.checked; gem(); tegn(); } return;
    default: break;
  }
}

export function start() {
  const visning = document.getElementById('visning');
  const r0 = rute();
  laesLager();
  const info = lagerHent(INFO);
  // Info-boksen er åben ved første besøg og derefter lukket; brugerens eget valg huskes (Franks valg 13).
  ui.infoAaben = info == null ? true : info === 'aaben';
  if (info == null) lagerSaet(INFO, 'lukket');
  ui.rute = `${r0.visning}|${r0.id ?? ''}|${r0.sit ?? ''}|${r0.trae ? `t${r0.gren ?? ''}` : ''}`;

  visning.addEventListener('click', (e) => {
    // "Ret reglen" i træet: reglen står åben, når editoren vises.
    const regelLink = e.target.closest('[data-regel-link]');
    if (regelLink) ui.aabnEfter = regelLink.dataset.regelLink;
    if (e.target.closest('summary')?.parentElement?.id === 'info') ui.infoRoert = true;
    const el = e.target.closest('[data-handling]');
    if (!el || el.disabled) return;
    e.preventDefault();
    handling(el.dataset.handling, el);
  });
  const bygFelt = (el) => {
    const b = ui.byg;
    if (!b) return;
    const k = el.dataset.byg;
    const r = Number(el.dataset.rk);
    const v = el.type === 'checkbox' ? el.checked : el.value;
    if (k === 'farve' || k === 'op' || k === 'n') b.laengder[r][k] = v; else b[k] = v;
    b.fejl = '';
    if (k === 'bud') tegn();
    else { const f = document.getElementById('bygFejl'); if (f) f.textContent = ''; }
  };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && rute().trae) traeEscape(tegn); });
  visning.addEventListener('input', (e) => {
    if (e.target.id === 'traeSoeg') { const ejer = ejerAf(rute()); if (ejer) traeSoeg(e.target.value, ejer.konventioner); return; }
    if (e.target.dataset?.byg !== undefined) { if (e.target.tagName !== 'SELECT' && e.target.type !== 'checkbox') bygFelt(e.target); return; }
    const el = e.target;
    if (!el.dataset.felt || el.type === 'checkbox' || el.tagName === 'SELECT') return;
    felt(el);
  });
  visning.addEventListener('change', (e) => {
    if (e.target.dataset?.byg !== undefined) { bygFelt(e.target); return; }
    const el = e.target;
    if (!(el.dataset.felt || el.dataset.farve || el.dataset.kort)) return;
    if (el.type === 'checkbox' || el.tagName === 'SELECT') felt(el);
  });
  visning.addEventListener('toggle', (e) => {
    const d = e.target;
    const noegle = d.dataset?.husk;
    if (!noegle) return;
    ui.details.set(noegle, d.open);
    if (noegle === 'info') {
      ui.infoAaben = d.open;
      if (ui.infoRoert) lagerSaet(INFO, d.open ? 'aaben' : 'lukket');
    }
  }, true);
  document.getElementById('hentFil').addEventListener('change', async (e) => {
    const fil = e.target.files?.[0];
    if (!fil) return;
    const tekst = await fil.text();
    e.target.value = '';
    if (rute().visning !== 'oversigt') { ui.besked = null; }
    await importer(tekst);
  });
  window.addEventListener('hashchange', () => {
    const r = rute();
    const ny = `${r.visning}|${r.id ?? ''}|${r.sit ?? ''}|${r.trae ? `t${r.gren ?? ''}` : ''}`;
    if (ny !== ui.rute) {
      const [gv, gid] = ui.rute.split('|');
      if (gv !== r.visning || gid !== (r.id ?? '')) {
        ui.besked = r.visning === 'konvention' && gv === 'oversigt' ? ui.besked : null;
        if (koersel) { koersel.ctrl.abort(); koersel = null; }
        nulstilEditor();
      } else {
        nulstilEditor();
      }
      ui.rute = ny;
    }
    if (ui.nyForloeb) { ui.forloeb = true; ui.nyForloeb = false; }
    if (ui.aabnEfter) ui.aabne.add(ui.aabnEfter);
    tegn();
    if (ui.aabnEfter) {
      ui.aabnEfter = null;
      document.querySelector('#visning .regel.aaben')?.scrollIntoView({ block: 'center' });
    } else if (r.trae) {
      window.scrollTo(0, 0);
      document.querySelector('#visning .node.valgt')?.scrollIntoView({ block: 'start' });
    }
  });
  tegn();
}

if (typeof document !== 'undefined' && document.getElementById('visning')) start();
