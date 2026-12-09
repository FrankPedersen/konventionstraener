// Mine konventioner: situation-bygger og træning (PLAN-situationsbygger.md, opgave N). Rene hjælpere uden DOM, så de også
// kører i Node: felterne i formularen → betingelser i minekonv/1, et hul → udfyldte felter og 8 træningsopgaver ud fra
// reglerne. Formatet ændres ikke; formularen skriver de samme led som mærkerne i editoren.
import { kompilerSituation, udfald, maal, maalFraKort, forudsaetning as arvetForudsaetning } from './regler.js';
import { kortgiver, haandFraKort, mulberry32 } from './haender.js';
import { HP_BAAND } from './huljaeger.js';

export const OPGAVER = 8;
const FARVER = ['S', 'H', 'D', 'C'];
const tal = (v) => (v === '' || v == null || Number.isNaN(Number(v)) ? null : Math.round(Number(v)));

/** Felterne { hpFra, hpTil, laengder: [{ farve, op: 'min'|'praecis'|'hoejst', n }], type: 'alle'|'jaevn'|'ujaevn' } som en betingelse.
 *  Er ingen felter udfyldt, bliver det {} (passer alle hænder). Samme farve to gange: den sidste gælder. */
export function hvisFraFelter(f) {
  const hvis = {};
  const lo = tal(f.hpFra);
  const hi = tal(f.hpTil);
  if (lo != null || hi != null) hvis.hp = [lo, hi];
  for (const l of f.laengder || []) {
    const n = tal(l.n);
    if (!FARVER.includes(l.farve) || n == null) continue;
    hvis[l.farve] = l.op === 'praecis' ? [n, n] : l.op === 'hoejst' ? [null, n] : [n, null];
  }
  if (f.type === 'jaevn') hvis.jaevn = true;
  if (f.type === 'ujaevn') hvis.jaevn = false;
  return hvis;
}

/** En hulklasse (hp-bånd og lange farver) som felter: hp-båndet og "mindst n" i hver lang farve. Fordelingsmønstret tages
 *  ikke med, for en regel for præcis 5-4-3-1 er for snæver; reglen dækker dermed flere hænder end klassen. */
export function felterFraHul(c) {
  return {
    hpFra: c.hp[0] > 0 ? String(c.hp[0]) : '',
    hpTil: c.hp[1] == null ? '' : String(c.hp[1]),
    laengder: Object.entries(c.lange || {}).map(([farve, n]) => ({ farve, op: 'min', n: String(n) })),
    type: 'alle',
  };
}

/** Hulklassen for en hånd { S, H, D, C } (til "Luk hullet" i træningen). */
export function hulFraHaand(haand) {
  const x = maal(haand);
  const b = HP_BAAND.find(([lo, hi]) => x.hp >= lo && (hi === null || x.hp <= hi));
  const lange = {};
  [0, 1, 2, 3].filter((f) => x.L[f] >= 4).sort((a, c) => x.L[c] - x.L[a] || a - c).forEach((f) => { lange[FARVER[f]] = x.L[f]; });
  return { hp: b, lange };
}

/** Træningsopgaver for én situation: hænder, der følger forudsætningen og ikke er uden for, og facit er reglen, der passer
 *  først. Meldingerne fordeles nogenlunde jævnt, så de sjældne ikke drukner. Hænder uden regel (huller) er ikke
 *  opgaver, men samles i huller (op til 3) med en lille tæller. Giver fejl: 'faa-regler' (under to udfyldte regler) eller
 *  'ingen' (ingen hænder fundet). */
export function lavOpgaver(konvention, situationId, { froe = Date.now() >>> 0, antal = OPGAVER, maksForsoeg = 300000 } = {}) {
  const sit = (konvention.situationer || []).find((s) => s.id === situationId);
  if (!sit) return { fejl: 'ingen', opgaver: [], huller: [], muligheder: [] };
  const k = kompilerSituation(sit, { forudsaetning: arvetForudsaetning(konvention, sit.id) });
  const regler = sit.regler || [];
  const udfyldt = regler.map((r, i) => (k.regler[i] ? i : -1)).filter((i) => i >= 0);
  const muligheder = [];
  for (const i of udfyldt) if (!muligheder.includes(regler[i].bud)) muligheder.push(regler[i].bud);
  if (muligheder.length < 2) return { fejl: 'faa-regler', opgaver: [], huller: [], muligheder };
  const giv = kortgiver(froe);
  const loft = Math.ceil(antal / muligheder.length) + 1;
  const optalt = {};
  const opgaver = [];
  const ekstra = [];
  const huller = [];
  let hul = 0;
  let set = 0;
  for (let f = 0; f < maksForsoeg && opgaver.length < antal; f++) {
    const kort = giv();
    const u = udfald(k, maalFraKort(kort));
    if (u.udfald === 'hul') {
      set++;
      hul++;
      if (huller.length < 3) huller.push(haandFraKort(kort));
      continue;
    }
    if (u.udfald !== 'melding') continue;
    set++;
    const r = regler[u.regel];
    const o = { haand: haandFraKort(kort), svar: u.bud, regel: u.regel, viser: r.viser ?? '', kunstig: !!r.kunstig, hvis: r.hvis };
    if ((optalt[u.bud] || 0) < loft) { optalt[u.bud] = (optalt[u.bud] || 0) + 1; opgaver.push(o); } else if (ekstra.length < antal) ekstra.push(o);
  }
  while (opgaver.length < antal && ekstra.length) opgaver.push(ekstra.shift());
  // Blandet med frøet (Fisher–Yates), så de sjældne meldinger ikke altid kommer til sidst.
  const rng = mulberry32((froe ^ 0x9e3779b9) >>> 0);
  for (let i = opgaver.length - 1; i > 0; i--) {
    const j = rng.int(i + 1);
    [opgaver[i], opgaver[j]] = [opgaver[j], opgaver[i]];
  }
  return { fejl: opgaver.length ? null : 'ingen', opgaver, huller, muligheder, hulAndel: set ? hul / set : 0 };
}
