// Udfyldningssiderne (SPEC-systembygger-spoergsmaal.md). Ren data; kører også i Node.
import { felter, UDSPIL } from './dbf.js';
import { valgLinjer, synligt } from './logik.js';

// felt = valgfelternes numre i den rækkefølge, de stilles; linjer = cellerne på det lille kort, hvis tekst hører til siden.
export const SIDER = [
  { id: 'minor', kort: 'System og minor', titel: 'Grundsystem, 1♣ og 1♦', jer: true, felt: [1, 2, 57, 90, 59, 58, 60, 23, 81, 13, 88, 24, 30, 32], linjer: ['Grundsystem', '1♣ åbning', '1♣ svar', '1♦ åbning', '1♦ svar'] },
  { id: 'major', kort: '1♥ og 1♠', titel: '1♥ og 1♠ med svar', felt: [14, 15, 82, 16, 17, 18, 19, 25, 91, 26, 28, 31, 75], linjer: ['1♥ åbning', '1♠ åbning', '1♥/♠ svar'] },
  { id: 'ut', kort: '1NT', titel: '1NT-åbningen med svar', felt: [3, 4, 20, 29, 33, 36, 94], linjer: ['1UT åbning', '1UT svar'] },
  { id: 'hoej', kort: '2♣ og højere', titel: '2♣ og højere, og slem', felt: [5, 21, 79, 6, 72, 86, 87, 7, 8, 71, 93, 73, 9, 22, 10, 11, 12, 27, 74], linjer: ['2♣ åbning', '2♣ svar', '2♦ åbning', '2♦ svar', '2♥ åbning', '2♥ svar', '2♠ åbning', '2♠ svar', '2UT åbning', '2UT svar', '3/4 i farve åbning', '3/4 i farve svar', '3UT åbning', '3UT svar', 'Slemkonv.'] },
  { id: 'indgreb', kort: 'De melder ind', titel: 'Når modstanderne melder ind', felt: [34, 97, 39, 85, 35, 37, 38, 40, 92, 41, 76], linjer: ['Spec. dobl.', 'Øvr. konv.'] },
  { id: 'forsvar', kort: 'I melder ind', titel: 'Jeres indmeldinger og forsvar', felt: [80, 77, 47, 61, 62, 96, 42, 95, 48, 50, 63, 44, 45, 46, 78, 64, 49, 43, 83, 65, 84, 89], linjer: ['1UT', 'svar', '4. hånd', 'Simpel indmelding', 'Direkte overmelding', 'Majorspring', 'Minorspring', 'Mod 1UT', 'Mod Multi 2♦', 'Mod svag 2-åbn.', 'Mod svag 3/4-åbn.'] },
  { id: 'udspil', kort: 'Udspil', titel: 'Udspil og markering', udspil: true, felt: [52, 51, 67, 98, 99, 70, 68, 55, 69, 54, 53, 56, 66], linjer: ['1. udspil mod farve', '1. udspil mod UT', 'Senere udspil', 'Kald', 'Markering', '1. afkast', 'Farveskift'] },
];

// Kortet har to celler, der begge hedder "Øvr. konv." (venstre og højre side); begge hører til siden med indgreb.
const celler = () => felter().celler.filter((c) => c.rubrikker.length);
/** Alle de linjer, et felt kan skrive i. */
export const maalFor = (f) => [f.maal, ...(f.naar || []).map((n) => n[2]), ...f.valg.flatMap((o) => o.maal || [])];

/** Tekstfelterne på en side: hver linjes første rubrik, når linjen intet valgfelt har, og rubrikker med tekst i. */
export function tekstfelter(side, system, valgData) {
  const maal = new Set(valgData.felter.filter((f) => synligt(f, system)).flatMap(maalFor));
  const ud = [];
  for (const c of celler().filter((x) => side.linjer.includes(x.navn))) {
    c.rubrikker.forEach((r, i) => {
      const harTekst = String((system.svar || {})[r] || '').trim() !== '';
      if (harTekst || (i === 0 && !c.rubrikker.some((x) => maal.has(x)))) ud.push({ linje: c.navn, rubrik: r });
    });
  }
  return ud;
}

export const KOMBINATIONER = UDSPIL.flat().length;
export const udenBluff = (system) => ['spiller1', 'spiller2'].filter((k) => !system.bluff?.[k]).length;
export const antalUdspil = (system, hvor) => Object.keys(system.udspil?.[hvor] || {}).length;
const besvaret = (f, system, valgData) => (system.valg || {})[f.id]?.tomt === true || valgLinjer(system, valgData).some((l) => l.felt.id === f.id);

/** Sidens rækker i den rækkefølge, de stilles: spillerne, valgfelterne, udspilstabellerne og tekstfelterne. mangler: tæller med i det, der mangler; ubesvaret: kan stilles af sig selv. */
export function raekker(side, system, valgData) {
  const ud = [];
  if (side.jer) ud.push({ id: 'jer', type: 'jer', mangler: udenBluff(system) > 0 });
  for (const n of side.felt) {
    const f = valgData.felter.find((x) => x.nr === n);
    if (!synligt(f, system)) continue;
    const tom = !besvaret(f, system, valgData);
    ud.push({ id: 'f' + n, type: 'felt', felt: f, mangler: tom && !f.valgfri, ubesvaret: tom });
  }
  if (side.udspil) for (const [hvor, navn] of [['farve', 'Udspillet kort mod farve'], ['sans', 'Udspillet kort mod sans']]) ud.push({ id: 'u-' + hvor, type: 'udspil', hvor, navn, mangler: antalUdspil(system, hvor) < KOMBINATIONER });
  for (const t of tekstfelter(side, system, valgData)) ud.push({ id: 't-' + t.rubrik, type: 'tekst', ...t, mangler: false });
  return ud.map((r) => ({ ...r, ubesvaret: r.ubesvaret ?? r.mangler }));
}

/** Antal spørgsmål på siden, der mangler et svar. */
export const mangler = (side, system, valgData) => raekker(side, system, valgData).filter((r) => r.mangler).length;
/** Antal spørgsmål i alt, som tæller med, på alle sider. */
export const spoergsmaal = (system, valgData) => SIDER.reduce((n, s) => n + raekker(s, system, valgData).filter((r) => r.type !== 'tekst' && !r.felt?.valgfri).length, 0);

/** Det næste ubesvarede spørgsmål efter `id`; findes der intet efter, det første på siden, der mangler. */
export function naeste(side, system, valgData, id) {
  const l = raekker(side, system, valgData), i = l.findIndex((r) => r.id === id);
  return (l.slice(i + 1).find((r) => r.ubesvaret) || l.slice(0, Math.max(i, 0)).find((r) => r.mangler))?.id || '';
}
