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
export function lavOpgaver(konvention, situationId, valg) {
  const situation = (konvention.situationer || []).find((s) => s.id === situationId);
  if (!situation) return { fejl: 'ingen', opgaver: [], huller: [], muligheder: [] };
  return lavOpgaverDele([{ konvention, situation }], valg);
}

/** Som lavOpgaver, men for samme meldeforløb i flere konventioner, [{ konvention, situation }] i systemets rækkefølge.
 *  Som i huljægeren: en konvention er med for hånden, når dens forudsætning holder, og hånden ikke er uden for; den
 *  første regel, der passer, gælder. Hver opgave har konventionen og situationen, reglen kommer fra. */
export function lavOpgaverDele(dele, { froe = Date.now() >>> 0, antal = OPGAVER, maksForsoeg = 300000, nokEfter = Infinity } = {}) {
  const kd = dele.map((d) => ({ ...d, k: kompilerSituation(d.situation, { forudsaetning: arvetForudsaetning(d.konvention, d.situation.id) }) }));
  const muligheder = [];
  for (const d of kd) {
    (d.situation.regler || []).forEach((r, i) => { if (d.k.regler[i] && !muligheder.includes(r.bud)) muligheder.push(r.bud); });
  }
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
    // Med nokEfter stopper delingen, når der er opgaver nok, også selv om en sjælden melding ikke er fundet.
    if (f >= nokEfter && opgaver.length + ekstra.length >= antal) break;
    const kort = giv();
    const x = maalFraKort(kort);
    let u = null;
    let d = null;
    let iHul = false;
    for (const del of kd) {
      const ud = udfald(del.k, x);
      if (ud.udfald === 'hul') iHul = true;
      if (ud.udfald === 'melding') { u = ud; d = del; break; }
    }
    if (!u) {
      if (!iHul) continue;
      set++;
      hul++;
      if (huller.length < 3) huller.push(haandFraKort(kort));
      continue;
    }
    set++;
    const r = d.situation.regler[u.regel];
    const o = { haand: haandFraKort(kort), svar: u.bud, regel: u.regel, viser: r.viser ?? '', kunstig: !!r.kunstig, hvis: r.hvis,
      konvention: d.konvention, situation: d.situation };
    if ((optalt[u.bud] || 0) < loft) { optalt[u.bud] = (optalt[u.bud] || 0) + 1; opgaver.push(o); } else if (ekstra.length < antal) ekstra.push(o);
  }
  while (opgaver.length < antal && ekstra.length) opgaver.push(ekstra.shift());
  // Blandet med frøet (Fisher–Yates), så de sjældne meldinger ikke altid kommer til sidst.
  bland(opgaver, mulberry32((froe ^ 0x9e3779b9) >>> 0));
  return { fejl: opgaver.length ? null : 'ingen', opgaver, huller, muligheder, hulAndel: set ? hul / set : 0 };
}

function bland(liste, rng) {
  for (let i = liste.length - 1; i > 0; i--) {
    const j = rng.int(i + 1);
    [liste[i], liste[j]] = [liste[j], liste[i]];
  }
  return liste;
}

/** Træningen af en gren (SPEC-meldetrae.md): grupper er én liste af dele pr. situation. Der gives antal opgaver i alt,
 *  med mindst én pr. situation; er der flere situationer end antal, vælges de tilfældigt. Hver opgave har desuden
 *  gruppe (nummeret i grupper) og muligheder (situationens meldinger). */
export function lavGrenOpgaver(grupper, { froe = Date.now() >>> 0, antal = OPGAVER } = {}) {
  const rng = mulberry32(froe);
  const raekke = bland(grupper.map((_, i) => i), rng);
  const puljer = [];
  for (const i of raekke) {
    if (puljer.length >= antal) break;
    const r = lavOpgaverDele(grupper[i], { froe: rng.uint32(), antal: OPGAVER, maksForsoeg: 100000, nokEfter: 5000 });
    if (r.opgaver.length) puljer.push({ gruppe: i, muligheder: r.muligheder, opgaver: r.opgaver });
  }
  const opgaver = [];
  for (let n = 0; opgaver.length < antal && puljer.some((p) => p.opgaver.length > n); n++) {
    for (const p of puljer) {
      if (opgaver.length < antal && p.opgaver[n]) opgaver.push({ ...p.opgaver[n], gruppe: p.gruppe, muligheder: p.muligheder });
    }
  }
  return bland(opgaver, rng);
}
