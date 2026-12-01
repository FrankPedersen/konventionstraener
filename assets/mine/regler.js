// Mine konventioner: evaluatoren (SPEC-mine-konventioner.md). Giver den melding, reglerne siger, for en hånd i en situation.
// ES-modul, der også kører i Node. Uden for prøves før reglerne, og reglerne prøves oppefra; den første, der passer, gælder.
//   forudsaetning: null  holder altid
//   udenFor: null        rammer ingen hånd
//   hvis: null           passer ingen hånd ("mangler betingelser"); hvis: {} passer alle hænder
import { FARVER, KORTNAVNE } from './format.js';

const FARVE = { S: 0, H: 1, D: 2, C: 3 };
// Honnørpoint 4-3-2-1 efter valøren minus 2 (2 … es)
const HP = [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 4];
// Kortfarvepoint for renonce, singleton og doubleton (sp_of i dealer/core.py)
const KORT_SP = [5, 3, 1];
const BIT = (v) => 1 << (v - 2);
const ES = BIT(14);
const KONGE = BIT(13);
const DAME = BIT(12);
const BONDE = BIT(11);

/** Tallene, regelsproget bruger. L er længderne og m valørerne som bits pr. farve, begge i rækkefølgen S H D C. */
class Maal {
  constructor(L, m, hp, esser, kontroller) {
    this.L = L;
    this.m = m;
    this.S = L[0];
    this.H = L[1];
    this.D = L[2];
    this.C = L[3];
    this.hp = hp;
    this.esser = esser;
    this.kontroller = kontroller;
    let sp = hp;
    let min = 13;
    let max = 0;
    let doubletons = 0;
    for (let f = 0; f < 4; f++) {
      const n = L[f];
      if (n < 3) sp += KORT_SP[n];
      if (n < min) min = n;
      if (n > max) max = n;
      if (n === 2) doubletons++;
    }
    this.sp = sp;
    // 4-3-3-3, 4-4-3-2 og 5-3-3-2 (BALANCED i dealer/stayman.py)
    this.jaevn = min >= 2 && max <= 5 && doubletons <= 1;
  }
}

/** Målene for en hånd { S, H, D, C } med valørerne 2–14 som i puljerne. */
export function maal(haand) {
  const L = [0, 0, 0, 0];
  const m = [0, 0, 0, 0];
  let hp = 0;
  let esser = 0;
  let kontroller = 0;
  for (let f = 0; f < 4; f++) {
    const kort = haand[FARVER[f]] || [];
    L[f] = kort.length;
    for (const v of kort) {
      m[f] |= BIT(v);
      hp += HP[v - 2];
      if (v === 14) { esser++; kontroller += 2; } else if (v === 13) kontroller++;
    }
  }
  return new Maal(L, m, hp, esser, kontroller);
}

/** Målene for 13 kort som tal 0–51: farven er kort / 13 (S H D C) og valøren kort % 13 + 2. */
export function maalFraKort(kort) {
  const L = [0, 0, 0, 0];
  const m = [0, 0, 0, 0];
  let hp = 0;
  let esser = 0;
  let kontroller = 0;
  for (let i = 0; i < kort.length; i++) {
    const f = (kort[i] / 13) | 0;
    const r = kort[i] % 13;
    L[f]++;
    m[f] |= 1 << r;
    hp += HP[r];
    if (r === 12) { esser++; kontroller += 2; } else if (r === 11) kontroller++;
  }
  return new Maal(L, m, hp, esser, kontroller);
}

const ALTID = () => true;
const ALDRIG = () => false;

function antalBits(x) {
  let n = 0;
  for (let y = x; y; y &= y - 1) n++;
  return n;
}

function graense(hent, [lo, hi]) {
  if (lo == null && hi == null) return ALTID;
  if (lo == null) return (x) => hent(x) <= hi;
  if (hi == null) return (x) => hent(x) >= lo;
  return (x) => { const v = hent(x); return v >= lo && v <= hi; };
}

function kompilerLed(k, v) {
  switch (k) {
    case 'hp': return graense((x) => x.hp, v);
    case 'sp': return graense((x) => x.sp, v);
    case 'esser': return graense((x) => x.esser, v);
    case 'kontroller': return graense((x) => x.kontroller, v);
    case 'S': case 'H': case 'D': case 'C': {
      const f = FARVE[k];
      return graense((x) => x.L[f], v);
    }
    case 'jaevn': return v ? (x) => x.jaevn : (x) => !x.jaevn;
    case 'honnoer': {
      const f = FARVE[v.farve];
      const skal = v.kort.reduce((s, c) => s | BIT(KORTNAVNE[c]), 0);
      return (x) => (x.m[f] & skal) === skal;
    }
    case 'toppe': {
      // de af øverste honnører: 3 = E K D, 4 = også B
      const f = FARVE[v.farve];
      const top = ((1 << v.af) - 1) << (13 - v.af);
      return (x) => antalBits(x.m[f] & top) >= v.min;
    }
    case 'stop': {
      const f = FARVE[v.farve];
      return (x) => {
        const s = x.m[f];
        const n = x.L[f];
        return (s & ES) !== 0 || ((s & KONGE) !== 0 && n >= 2) || ((s & DAME) !== 0 && n >= 3) || ((s & BONDE) !== 0 && n >= 4);
      };
    }
    case 'enAf': {
      const fs = v.farver.map((f) => FARVE[f]);
      const [lo, hi] = v.laengde;
      return (x) => fs.some((f) => (lo == null || x.L[f] >= lo) && (hi == null || x.L[f] <= hi));
    }
    case 'laengere': {
      const a = FARVE[v.farve];
      const b = FARVE[v.end];
      return v.lige ? (x) => x.L[a] >= x.L[b] : (x) => x.L[a] > x.L[b];
    }
    case 'enten': {
      const fs = v.map((g) => kompiler(g) ?? ALDRIG);
      return (x) => { for (let i = 0; i < fs.length; i++) if (fs[i](x)) return true; return false; };
    }
    case 'ikke': {
      const f = kompiler(v) ?? ALDRIG;
      return (x) => !f(x);
    }
    default:
      throw new Error(`ukendt led ${k}`);
  }
}

/** En gruppe betingelser som en funktion af målene, eller null for null. Alle led skal holde; {} holder altid. */
export function kompiler(gruppe) {
  if (gruppe == null) return null;
  const led = Object.entries(gruppe).map(([k, v]) => kompilerLed(k, v));
  if (led.length === 0) return ALTID;
  if (led.length === 1) return led[0];
  return (x) => { for (let i = 0; i < led.length; i++) if (!led[i](x)) return false; return true; };
}

/** En situation som funktioner: fore (forudsætningen), uden (uden for) og regler, alle null, hvor feltet er null. */
export function kompilerSituation(situation, { forudsaetning = situation.forudsaetning } = {}) {
  const regler = situation.regler || [];
  return {
    fore: kompiler(forudsaetning),
    uden: kompiler(situation.udenFor),
    regler: regler.map((r) => kompiler(r.hvis)),
    bud: regler.map((r) => r.bud),
  };
}

/** Udfaldet for målene x i en kompileret situation. */
export function udfald(k, x) {
  if (k.fore && !k.fore(x)) return { udfald: 'forudsaetning', bud: null, regel: null };
  if (k.uden && k.uden(x)) return { udfald: 'udenFor', bud: null, regel: null };
  for (let i = 0; i < k.regler.length; i++) {
    if (k.regler[i] && k.regler[i](x)) return { udfald: 'melding', bud: k.bud[i], regel: i };
  }
  return { udfald: 'hul', bud: null, regel: null };
}

// En situation kompileres én gang pr. objekt. Siden ændrer derfor ikke en situation, efter den er evalueret, men giver
// evaluer en ny kopi (eller bruger kompilerSituation og udfald selv).
const kompileret = new WeakMap();

/** evaluer(situation, haand) → { udfald, bud, regel }: udfald er "forudsaetning" (forudsætningen holder ikke),
 *  "udenFor", "melding" (bud og regel er den første regel, der passer, og dens indeks) eller "hul". */
export function evaluer(situation, haand) {
  let k = kompileret.get(situation);
  if (!k) {
    k = kompilerSituation(situation);
    kompileret.set(situation, k);
  }
  return udfald(k, maal(haand));
}

/** En gruppe, der holder, når alle grupperne holder; null springes over, og ingen grupper giver null. */
export function og(...grupper) {
  const g = grupper.filter((x) => x != null);
  if (g.length === 0) return null;
  if (g.length === 1) return g[0];
  return { enten: [g[0]], ikke: { enten: g.slice(1).map((x) => ({ ikke: x })) } };
}

function foraeldre(situationer, id) {
  const ud = [];
  for (const p of situationer) (p.regler || []).forEach((r, i) => { if (r.naeste === id) ud.push([p, i]); });
  return ud;
}

/** De hænder i situationen g, der ender ved regel j: g's forudsætning, ikke uden for, ingen regel over j og regel j.
 *  En regel uden betingelser (hvis: null) siger intet om hånden og springes over. */
function meldtRegel(konvention, g, j, besoegt) {
  const over = (g.regler || []).slice(0, j).map((r) => r.hvis).filter((h) => h != null);
  return og(
    arvetForudsaetning(konvention, g.id, besoegt),
    g.udenFor != null ? { ikke: g.udenFor } : null,
    over.length ? { ikke: { enten: over } } : null,
    g.regler[j].hvis ?? null,
  );
}

function arvetForudsaetning(konvention, id, besoegt) {
  const situationer = konvention.situationer || [];
  const s = situationer.find((x) => x.id === id);
  if (!s) return null;
  if (besoegt.has(id)) return s.forudsaetning ?? null;
  besoegt.add(id);
  // Samme hånd to situationer oppe: situationen før er makkers, og situationen før den er hånden selv.
  const veje = [];
  for (const [p] of foraeldre(situationer, id)) {
    for (const [g, j] of foraeldre(situationer, p.id)) veje.push(meldtRegel(konvention, g, j, besoegt));
  }
  const arvet = veje.length === 0 ? null : veje.length === 1 ? veje[0] : { enten: veje };
  return og(s.forudsaetning ?? null, arvet);
}

/** Forudsætningen i situationen med id i konventionen: situationens egen forudsætning og, når situationen nås via
 *  naeste fra makkers situation, som selv nås via naeste fra en regel med samme hånd, de hænder, der melder den regel
 *  (Begreberne: forudsætningen arves fra den samme hånds regel to situationer oppe). */
export function forudsaetning(konvention, id) {
  return arvetForudsaetning(konvention, id, new Set());
}
