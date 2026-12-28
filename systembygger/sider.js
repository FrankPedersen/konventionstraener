// De 8 udfyldningssider (SPEC-systembygger-sider.md). Ren data; kører også i Node.
import { felter, UDSPIL } from './dbf.js';
import { valgLinjer } from './logik.js';

// felt = valgfelternes numre i visningsrækkefølge; linjer = cellerne på det lille kort, hvis tekst hører til siden.
export const SIDER = [
  { id: 'minor', kort: 'System og minor', titel: 'Grundsystem, 1♣ og 1♦', felt: [1, 2, 57, 59, 58, 60, 23, 13, 24, 30, 32], linjer: ['Grundsystem', '1♣ åbning', '1♣ svar', '1♦ åbning', '1♦ svar'] },
  { id: 'major', kort: '1♥ og 1♠', titel: '1♥ og 1♠ med svar', felt: [14, 15, 16, 17, 18, 19, 25, 26, 28, 31], linjer: ['1♥ åbning', '1♠ åbning', '1♥/♠ svar'] },
  { id: 'ut', kort: '1NT', titel: '1NT-åbningen med svar', felt: [3, 4, 20, 29, 33, 36], linjer: ['1UT åbning', '1UT svar'] },
  { id: 'hoej', kort: '2♣ og højere', titel: '2♣ og højere, og slem', felt: [5, 21, 6, 7, 8, 10, 9, 22, 11, 12, 27], linjer: ['2♣ åbning', '2♣ svar', '2♦ åbning', '2♦ svar', '2♥ åbning', '2♥ svar', '2♠ åbning', '2♠ svar', '2UT åbning', '2UT svar', '3/4 i farve åbning', '3/4 i farve svar', '3UT åbning', '3UT svar', 'Slemkonv.'] },
  { id: 'indgreb', kort: 'De melder ind', titel: 'Når modstanderne melder ind', felt: [34, 37, 35, 38, 39, 40, 41], linjer: ['Spec. dobl.', 'Øvr. konv.'] },
  { id: 'forsvar', kort: 'I melder ind', titel: 'Jeres indmeldinger og forsvar', felt: [47, 61, 62, 42, 48, 50, 63, 44, 45, 46, 64, 49, 43, 65], linjer: ['1UT', 'svar', '4. hånd', 'Simpel indmelding', 'Direkte overmelding', 'Majorspring', 'Minorspring', 'Mod 1UT', 'Mod Multi 2♦', 'Mod svag 2-åbn.', 'Mod svag 3/4-åbn.'] },
  { id: 'udspil', kort: 'Udspil', titel: 'Udspil og markering', felt: [52, 51, 55, 54, 53, 56, 66], linjer: ['1. udspil mod farve', '1. udspil mod UT', 'Senere udspil', 'Kald', 'Markering', '1. afkast', 'Farveskift'] },
  { id: 'navne', kort: 'Navne og bluff', titel: 'Navne og bluff', felt: [], linjer: [] },
];

// Kortet har to celler, der begge hedder "Øvr. konv." (venstre og højre side); begge vises på siden med indgreb.
const celler = () => felter().celler.filter((c) => c.rubrikker.length);

/** Tekstfelterne på en side: hver linjes første rubrik, når linjen intet valgfelt har, og rubrikker med tekst i. */
export function tekstfelter(side, system, valgData) {
  const maal = new Set(valgData.felter.map((f) => f.maal));
  const ud = [];
  for (const c of celler().filter((x) => side.linjer.includes(x.navn))) {
    c.rubrikker.forEach((r, i) => {
      const harTekst = String((system.svar || {})[r] || '').trim() !== '';
      if (harTekst || (i === 0 && !c.rubrikker.some((x) => maal.has(x)))) ud.push({ linje: c.navn, rubrik: r });
    });
  }
  return ud;
}

const KOMBINATIONER = UDSPIL.flat().length;
/** Antal udspilstabeller (mod farve, mod UT), hvor ikke alle kombinationer er markeret. */
const tomTabel = (system) => ['farve', 'sans'].filter((k) => Object.keys(system.udspil?.[k] || {}).length < KOMBINATIONER).length;

/** Antal ubesvarede valgfelter på siden, på udspilssiden også de ufærdige tabeller; på navnesiden antal spillere uden bluffmarkering. */
export function mangler(side, system, valgData) {
  if (side.id === 'navne') return ['spiller1', 'spiller2'].filter((k) => !system.bluff?.[k]).length;
  const besvaret = new Set(valgLinjer(system, valgData).map((l) => l.felt.nr));
  return valgData.felter.filter((f) => side.felt.includes(f.nr) && !besvaret.has(f.nr) && !(system.valg || {})[f.id]?.tomt).length
    + (side.id === 'udspil' ? tomTabel(system) : 0);
}
