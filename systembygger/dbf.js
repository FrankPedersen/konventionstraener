// Det lille systemkort: egen tegning med samme rubrikker og mål som DBf's lille kort (SPEC-systembygger-dbf-lille.md).
// Alle mål er i punkt på et A4-ark (595 × 842). Ren data og ren tekstsamling; tegningen sker i app.js.
import { effektiveSvar, dbfNummer, tilLilleKort } from './logik.js';

export const ARK = { b: 595, h: 842 };
export const KORT_AFSTAND = 400; // kort nr. 2 står så meget lavere
// Vandrette linjer; række i går fra Y[i] til Y[i+1].
export const Y = [52.7, 65, 77, 89, 101, 113.2, 125.2, 137.2, 149.2, 161.3, 173.5, 185.5, 197.5, 209.7, 221.7, 233.7, 245.7, 257.9, 269.9, 281.9, 293.9, 306.2, 318.2, 330.2, 342.2, 354.4, 366.4, 377.9];
const V = 95.6, MIDT = 195.9, DELER = 296.2, HV = 298.1, H = 499.3;

// Åbningerne til venstre: [mærke, første række, antal rækker, tekststart, åbninger i cellen]
const AABNINGER = [['1♣', 4, 2, 114, ['1c']], ['1♦', 6, 2, 114, ['1d']], ['1♥/♠', 8, 3, 122, ['1h', '1s']], ['1UT', 11, 2, 118, ['1nt']], ['2♣', 13, 2, 114, ['2c']],
  ['2♦', 15, 1, 114, ['2d']], ['2♥', 16, 1, 114, ['2h']], ['2♠', 17, 1, 114, ['2s']], ['2UT', 18, 1, 118, ['2nt']], ['3/4 i farve', 19, 1, 136, ['3c', '3d', '3h', '3s', '4c', '4d', '4h', '4s']], ['3UT', 20, 1, 118, ['3nt']]];
// Nederst til venstre: [mærke, første række, antal rækker, tekststart, rubrikker]
const NEDERST = [['Spec. dobl.', 21, 2, 137, ['specielle-doblinger', 'oplysningsdobling']], ['Slemkonv.', 23, 2, 136, ['slemkonventioner']], ['Øvr. konv.', 25, 2, 134, ['vigtige-oplysninger', 'kravsituationer', 'aabent-forsvar']]];
// Højre side: [mærke, række, antal rækker, tekststart, rubrikker]
const HOEJRE = [['1UT', 1, 1, 317, ['indmelding-1nt']], ['svar', 2, 1, 320, ['indmelding-1nt-svar']], ['Simpel indmelding', 3, 1, 365, ['indmeldinger']], ['Direkte overmelding', 4, 2, 371, ['cuebid']],
  ['Majorspring', 6, 1, 343, ['springindmeldinger']], ['Minorspring', 7, 1, 343, ['minorspring']], ['Mod 1UT', 8, 2, 337, ['mod-sans']], ['Mod Multi 2♦', 10, 1, 347, ['mod-multi']], ['Mod svag 2-åbn.', 11, 1, 361, ['mod-spaerreaabning']],
  ['Mod svag 3/4-åbn.', 12, 1, 367, ['mod-spaer-34']], ['Øvr. konv.', 13, 1, 338, ['efter-od', 'mod-kunstige']], ['1. udspil mod farve', 14, 1, 367, ['udspil-farve', 'udspil-farve-makker']], ['1. udspil mod UT', 15, 1, 361, ['udspil-sans', 'udspil-sans-makker']],
  ['Senere udspil', 16, 1, 350, ['udspil-senere', 'udspil-senere-makker']], ['Kald', 17, 1, 320, ['sig-farve-1-makker', 'sig-sans-1-makker']], ['Markering', 18, 1, 338, ['sig-beskrivelse']],
  ['1. afkast', 19, 1, 332, ['sig-farve-1-afkast', 'sig-sans-1-afkast']], ['Farveskift', 20, 1, 337, ['farveskift']]];
export const UDSPIL = [['E K', 'B 10 x', 'D x'], ['E K x', '10 9 x', '10 x'], ['K D B', 'K B 10', 'x x'], ['K D x', 'K 10 9', 'x x x'], ['D B 10', 'D x x', 'x x x x'], ['D B x', '10 x x', 'D x x x'], ['B 10 9', 'D B', 'D x x x x']];

const boks = (x0, x1, række, antal) => ({ x: x0, y: Y[række], b: x1 - x0, h: Y[række + antal] - Y[række] });

/** Felterne på kortet: mærker (fortrykt tekst) og celler, der udfyldes. */
export function felter() {
  const celler = [];
  for (const [m, r, n, x, åbn] of AABNINGER) {
    celler.push({ navn: m + ' åbning', ...boks(x, MIDT - 1, r, n), rubrikker: åbn.map((a) => `aab-${a}-besk`) });
    celler.push({ navn: m + ' svar', ...boks(MIDT + 1.5, DELER - 1, r, n), rubrikker: åbn.flatMap((a) => [`aab-${a}-svar`, `aab-${a}-videre`, `aab-${a}-forhaand`]) });
  }
  for (const [m, r, n, x, rubrikker] of NEDERST) celler.push({ navn: m, ...boks(x, DELER - 1, r, n), rubrikker });
  for (const [m, r, n, x, rubrikker] of HOEJRE) if (rubrikker.length) celler.push({ navn: m, ...boks(x, m === '1UT' ? 428 : H - 1, r, n), rubrikker });
  celler.push({ navn: '4. hånd', ...boks(459, H - 1, 1, 1), rubrikker: ['indmelding-4haand'] });
  celler.push({ navn: 'Grundsystem', ...boks(161, DELER - 1, 1, 1), rubrikker: ['grundsystem'] });
  celler.push({ navn: 'a', ...boks(107, MIDT - 1, 0, 1), rubrikker: [], person: 'spiller1' });
  celler.push({ navn: 'b', ...boks(206, DELER - 1, 0, 1), rubrikker: [], person: 'spiller2' });
  for (const c of celler) Object.assign(c, { x: c.x + 0.2, y: c.y + 0.6, b: c.b - 0.4, h: c.h - 1.2 });
  return { celler, aabninger: AABNINGER, nederst: NEDERST, hoejre: HOEJRE, x: { V, MIDT, DELER, HV, H } };
}

/** Den linje på det lille kort, hvor en rubrik står, fx "1UT, konventionelle svar"; tom, når den ikke har en plads. */
export function kortLinje(rubrik) {
  const c = felter().celler.find((x) => x.rubrikker.includes(rubrik));
  if (!c) return '';
  return c.navn.replace(/ åbning$/, ', åbningsmeldinger').replace(/ svar$/, ', konventionelle svar').replace(/^svar$/, '1UT, svar');
}

/** Teksten i hver celle (gentagelser mellem rubrikkerne skrives én gang) og de udfyldte rubrikker uden plads på kortet. */
export function kortTekster(system, valgData, rubrikker) {
  const svar = effektiveSvar(tilLilleKort(system), valgData, rubrikker);
  const brugt = new Set();
  // Afkrydsningen fra Start står i kortets bluff-felter; kun egen tekst om hyppigheden mangler plads.
  if (!String(system.svar?.['bluff-hyppighed'] || '').trim()) brugt.add('bluff-hyppighed');
  const celler = felter().celler.map((c) => {
    for (const r of c.rubrikker) brugt.add(r);
    if (c.person) {
      const nr = dbfNummer(system, c.person);
      return { ...c, tekst: nr && `DBf-nr. ${nr}` };
    }
    const dele = c.rubrikker.flatMap((r) => (svar[r] || '').split(/\n|; /)).map((t) => t.trim()).filter(Boolean);
    return { ...c, tekst: [...new Set(dele)].join('; ') };
  });
  // Længde, kunstig og negativ dobling er det store korts kolonner; på det lille kort står de i beskrivelsen.
  const udenPlads = rubrikker.filter((r) => svar[r.id] && !brugt.has(r.id) && !/-(min|kunstig|negdbl)$/.test(r.id)).map((r) => r.dbf);
  return { celler, udenPlads };
}
