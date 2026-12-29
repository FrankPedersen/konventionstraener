// Standardudspil i kortets kombinationer efter parrets egne svar (SPEC-systembygger-spoergsmaal.md, afsnittet Udspil).
// Lave kort følger aftaleteksterne i data/modspilsaftaler.json; honnørsekvenser er toppen eller Rusinow. En kombination,
// som aftalen eller kilderne ikke afgør, står tom. Tallet er kortets plads i kombinationen, fra venstre.
import { UDSPIL } from './dbf.js';

// Ens uanset aftalen: doubleton toppen, honnør tredje det laveste.
const FAELLES = { 'E K': 0, 'D B': 0, 'D x': 0, '10 x': 0, 'x x': 0, 'D x x': 2 };
const TOP = { 'E K x': 0, 'K D B': 0, 'K D x': 0, 'D B 10': 0, 'D B x': 0, 'B 10 9': 0, 'B 10 x': 0, '10 9 x': 0, 'K B 10': 1, 'K 10 9': 1 };
// Rusinow: den næsthøjeste af to i træk. Indre sekvenser (K B 10 og K 10 9) er ikke dækket af kilderne.
const RUSINOW = { 'E K x': 1, 'K D B': 1, 'K D x': 1, 'D B 10': 1, 'D B x': 1, 'B 10 9': 1, 'B 10 x': 1, '10 9 x': 1 };
// ALA mod sans: es og dame beder om kald, kongen om længde. Kombinationer uden for tabellen står tomme.
const ALA = { 'E K x': 0, 'K D B': 0, 'K D x': 1, 'D B 10': 0, 'B 10 9': 0 };
const LAVE = {
  'fjerde-hoejeste': { 'x x x': 0, 'x x x x': 3, 'D x x x': 3, 'D x x x x': 3 },
  'tredje-femte': { 'x x x': 2, '10 x x': 2, 'x x x x': 2, 'D x x x': 2, 'D x x x x': 4 },
  'anden-fjerde': { 'x x x': 1, '10 x x': 2, 'x x x x': 1, 'D x x x': 3, 'D x x x x': 3 },
  kompendiets: { 'x x x': 0, '10 x x': 1, 'x x x x': 1, 'D x x x': 3, 'D x x x x': 3 },
  attitude: { 'x x x': 0 },
};
const ATTITUDE = 'c'; // valg-id i felt 51 og 52; attitude har ingen metode i modspilsaftaler.json

/** Metoden i et felt: id'et efter skråstregen i valgets aftale; tom, når feltet har egen tekst eller ingen aftale. */
function metode(system, valgData, nr, standard) {
  const f = valgData.felter.find((x) => x.nr === nr), x = (system.valg || {})[f.id];
  if (!x || (!x.v?.length && !x.eget && !x.tomt)) return standard;
  const o = f.valg.find((y) => y.id === x.v?.[0]);
  return o?.aftale?.split('/')[1] || (o?.id === ATTITUDE ? 'attitude' : '');
}

/** Hvilken aftale knappen bruger: {lav, honnoer}. Uden svar bruges 4. højeste og top af sekvens. */
export function grundlag(system, valgData, hvor) {
  const h = metode(system, valgData, 67, 'top-af-sekvens');
  return {
    lav: metode(system, valgData, hvor === 'farve' ? 52 : 51, 'fjerde-hoejeste'),
    honnoer: !h ? '' : hvor === 'farve' ? (h === 'rusinow' ? 'rusinow' : 'top-af-sekvens') : h === 'ala-mod-sans' ? 'ala-mod-sans' : 'top-af-sekvens',
  };
}

/** Tabellen {'række-spalte': kortets plads} for de kombinationer, aftalen afgør. */
export function standardudspil(system, valgData, hvor) {
  const g = grundlag(system, valgData, hvor);
  const regler = { ...(g.honnoer ? { 'top-af-sekvens': TOP, rusinow: RUSINOW, 'ala-mod-sans': ALA }[g.honnoer] : {}), ...(LAVE[g.lav] || {}), ...FAELLES };
  if (g.lav === 'kompendiets') delete regler['10 x']; // fra en tier er det næsthøjeste; en doubleton nævnes ikke
  if (g.honnoer === 'ala-mod-sans') delete regler['E K']; // ALA-tabellen nævner kun E K med flere kort
  const ud = {};
  UDSPIL.forEach((rk, r) => rk.forEach((k, s) => { if (regler[k] !== undefined) ud[`${r}-${s}`] = regler[k]; }));
  return ud;
}
