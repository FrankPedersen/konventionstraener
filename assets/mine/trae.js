// Mine konventioner: meldetræet (docs/specs/SPEC-meldetrae.md). Træet gemmes ikke; det udregnes af situationernes
// meldeforløb. Rene hjælpere uden DOM, så de også kører i Node.
// En node er én melding. Forløbet kobles efter side (vi/de) og ikke efter "Dig"/"Makker", og modpartens pas er ikke
// en node. "dele" er [{ konvention, situation }] i systemets rækkefølge, som i huljægeren.
import { forudsaetning as arvetForudsaetning } from './regler.js';

const side = (spiller) => (spiller === 'Modstander' ? 'de' : 'vi');
const GRAENSER = ['hp', 'sp', 'S', 'H', 'D', 'C', 'esser', 'kontroller'];
const S = (x) => JSON.stringify(x);

/** Meldingerne før "?" som [side, melding] uden modpartens pas. */
export function sti(auction) {
  return (auction || []).slice(0, -1).map(([p, m]) => [side(p), m]).filter(([s, m]) => !(s === 'de' && m === 'Pas'));
}

const nyNode = (noegle, sd, bud, forrige) => ({ noegle, side: sd, bud, forrige, born: new Map(), regler: [], dele: [] });

function barn(node, sd, bud) {
  const n = `${sd}:${bud}`;
  let b = node.born.get(n);
  if (!b) node.born.set(n, (b = nyNode(node.noegle ? `${node.noegle}.${n}` : n, sd, bud, node)));
  return b;
}

/** Træet for en eller flere konventioner i rækkefølge. Giver { rod, noder: Map(nøgle → node) }. */
export function byggTrae(konventioner) {
  const rod = nyNode('', null, null, null);
  const noder = new Map([['', rod]]);
  const gaa = (node, sd, bud) => {
    const b = barn(node, sd, bud);
    noder.set(b.noegle, b);
    return b;
  };
  for (const konvention of konventioner) {
    for (const situation of konvention.situationer || []) {
      const a = situation.auction;
      if (!Array.isArray(a) || !a.length) continue;
      let node = rod;
      for (const [sd, bud] of sti(a)) node = gaa(node, sd, bud);
      node.dele.push({ konvention, situation });
      const sd = side(a[a.length - 1][0]);
      (situation.regler || []).forEach((regel, index) => gaa(node, sd, regel.bud).regler.push({ konvention, situation, regel, index }));
    }
  }
  return { rod, noder };
}

/** Noderne fra roden (uden roden) til og med node. */
export function vej(node) {
  const ud = [];
  for (let n = node; n && n.forrige; n = n.forrige) ud.unshift(n);
  return ud;
}

/** Noden selv og alle under den. */
export function gren(node) {
  const ud = [node];
  for (const b of node.born.values()) ud.push(...gren(b));
  return ud;
}

/** Reglerne i en del, der har betingelser. */
const udfyldte = (d) => (d.situation.regler || []).filter((r) => r.hvis != null);

/** Om situationen i noden kan trænes: mindst to forskellige meldinger blandt reglerne med betingelser.
 *  udenBetingelser er antallet af regler, der ikke er med, fordi betingelserne ikke er udfyldt. */
export function traenbar(node) {
  const bud = new Set();
  let uden = 0;
  for (const d of node.dele) {
    for (const r of udfyldte(d)) bud.add(r.bud);
    uden += (d.situation.regler || []).length - udfyldte(d).length;
  }
  return { ok: bud.size >= 2, udenBetingelser: uden };
}

/** Situationerne i grenen under noden (også nodens egne): de trænbare og de andre. */
export function grenSituationer(node) {
  const alle = gren(node).filter((n) => n.dele.length);
  return { trae: alle.filter((n) => traenbar(n).ok), ikke: alle.filter((n) => !traenbar(n).ok) };
}

/** Det, konventionerne selv siger om den hånd, der melder i situationen: dens egen forudsætning og de regler, den har
 *  meldt tidligere i træet (to situationer oppe via naeste). Hver post er { gruppe, arvet }. */
export function kendteGrupper(konvention, situation, besoegt = new Set()) {
  if (besoegt.has(situation.id)) return [];
  besoegt.add(situation.id);
  const ud = situation.forudsaetning ? [{ gruppe: situation.forudsaetning, arvet: false }] : [];
  const situationer = konvention.situationer || [];
  const veje = [];
  for (const p of situationer) {
    if (!(p.regler || []).some((r) => r.naeste === situation.id)) continue;
    for (const g of situationer) for (const r of g.regler || []) if (r.naeste === p.id) veje.push([g, r]);
  }
  // Fører flere forløb hertil, vises kun det, der er skrevet på situationen selv.
  if (veje.length === 1) {
    const [g, r] = veje[0];
    if (r.hvis) ud.push({ gruppe: r.hvis, arvet: true });
    ud.push(...kendteGrupper(konvention, g, besoegt).map((x) => ({ gruppe: x.gruppe, arvet: true })));
  }
  return ud;
}

/** Hånden har meldt før, men intet i konventionen siger, hvad meldingen viste: den tidligere melding, ellers null. */
export function ukendtHaand(dele) {
  const a = dele[0]?.situation.auction;
  if (!a || a.length < 5) return null;
  // Én konvention uden forudsætning er nok: dens regler får enhver hånd, de andre ikke tager.
  const med = dele.filter((d) => udfyldte(d).length);
  const ukendt = (med.length ? med : dele).some((d) => arvetForudsaetning(d.konvention, d.situation.id) == null);
  return ukendt ? a[a.length - 5][1] : null;
}

/** Lægger grupperne sammen til ét sæt betingelser: den snævreste grænse gælder, så samme krav kun står én gang.
 *  Giver { led: [{ k, v, arvet }], konflikt: [k] }; arvet er sand, når leddet alene kommer fra tidligere meldinger,
 *  og konflikt er de led, hvor kravene ikke kan holde på én gang. */
export function samletKrav(grupper) {
  const graenser = new Map();
  const andre = new Map();
  const konflikt = [];
  for (const { gruppe, arvet } of grupper) {
    for (const [k, v] of Object.entries(gruppe || {})) {
      if (GRAENSER.includes(k)) {
        const g = graenser.get(k) ?? { lo: null, hi: null, arvetLo: true, arvetHi: true };
        const [lo, hi] = v;
        if (lo != null && (g.lo == null || lo > g.lo || (lo === g.lo && !arvet))) { g.lo = lo; g.arvetLo = arvet; }
        if (hi != null && (g.hi == null || hi < g.hi || (hi === g.hi && !arvet))) { g.hi = hi; g.arvetHi = arvet; }
        graenser.set(k, g);
      } else if (k === 'jaevn' && andre.has('jaevn') && andre.get('jaevn').v !== v) {
        konflikt.push('jaevn');
      } else {
        const n = k === 'jaevn' ? k : `${k}|${S(v)}`;
        const f = andre.get(n);
        if (!f) andre.set(n, { k, v, arvet });
        else if (!arvet) f.arvet = false;
      }
    }
  }
  const led = [];
  for (const [k, g] of graenser) {
    if (g.lo != null && g.hi != null && g.lo > g.hi) konflikt.push(k);
    const arvet = (g.lo == null || g.arvetLo) && (g.hi == null || g.arvetHi);
    led.push({ k, v: [g.lo, g.hi], arvet });
  }
  led.push(...andre.values());
  return { led, konflikt };
}

/** Konventioner i noden, der siger noget andet om samme melding end den øverste: [{ taber, vinder }] med konventionerne. */
export function overstyringer(node) {
  const [foerste, ...resten] = node.regler;
  if (!foerste) return [];
  // Hver konventions samlede tekster og betingelser for meldingen sammenlignes med vinderens.
  const saet = (k) => S(node.regler.filter((x) => x.konvention === k).map((x) => S([x.regel.viser ?? '', x.regel.hvis ?? null])).sort());
  const vinder = foerste.konvention;
  return [...new Set(resten.map((x) => x.konvention))].filter((k) => k !== vinder && saet(k) !== saet(vinder))
    .map((taber) => ({ taber, vinder }));
}
