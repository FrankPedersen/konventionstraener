// Skiftevælgeren (docs/specs/SPEC-turneringsvaerktoej.md). Skemaerne er EBU's forslag til klubber
// ("Club Duplicate Pairs and Suggested Movements", læst 28. december 2026). Ingen DOM her.

// [type, spil pr. runde, runder, spil i brug (kun når ikke alle spilles), delebord og relæ]
const T = {
  4: [['howell', 3, 7], ['howell', 4, 7]],
  5: [['howell', 3, 9], ['mitchell', 5, 5]],
  6: [['howell', 2, 11], ['treQ', 3, 9], ['relae', 4, 6, 0, 'Bord 1 og 6 deler spil, og der er relæ mellem bord 3 og 4.'], ['dobbeltHes', 3, 8]],
  7: [['howell', 2, 13], ['mitchell', 4, 7], ['mitchell', 4, 6, 28], ['hesitation', 3, 8]],
  8: [['relae', 3, 8, 0, 'Bord 1 og 8 deler spil, og der er relæ mellem bord 4 og 5.'], ['skip', 3, 7, 24], ['hesitation', 3, 9], ['hesitation', 3, 8, 27]],
  9: [['mitchell', 3, 9], ['mitchell', 3, 8, 27]],
  10: [['skip', 3, 9, 30], ['skip', 3, 8, 30]],
  11: [['mitchell', 2, 11], ['mitchell', 3, 9, 33], ['mitchell', 3, 8, 33], ['hesitation', 2, 12]],
  12: [['relae', 2, 12, 0, 'Bord 1 og 12 deler spil, og der er relæ mellem bord 6 og 7.'], ['skip', 2, 11, 24], ['skip', 3, 8, 36], ['hesitation', 2, 13], ['hesitation', 2, 12, 26]],
};

export const TYPER = {
  howell: { navn: 'Howell', vindere: 1, kort: 'Parrene skifter både bord og retning efter et kort på bordet, og alle møder alle.', forkortetKort: 'Parrene skifter både bord og retning efter et kort på bordet. Forkortet møder ikke alle hinanden.' },
  treQ: { navn: '¾ Howell', vindere: 1, kort: 'Som Howell, men ikke alle par møder hinanden.' },
  mitchell: { navn: 'Mitchell', vindere: 2, kort: 'Nord-Syd bliver siddende. Øst-Vest går et bord op, og spillene går et bord ned.' },
  relae: { navn: 'Mitchell med delebord og relæ', vindere: 2, kort: 'Mitchell, hvor to borde deler spil, og et sæt venter på et relæbord midtvejs.' },
  skip: { navn: 'Skip Mitchell', vindere: 2, kort: 'Mitchell, hvor Øst-Vest springer et bord over efter halvdelen af runderne.' },
  hesitation: { navn: 'Hesitation Mitchell', vindere: 2, kort: 'Mitchell, hvor Øst-Vest ved det højeste bordnummer bliver en runde mere og sidder Nord-Syd, før de går til bord 1. Ved lige bordantal deles der spil.' },
  dobbeltHes: { navn: 'Double Hesitation Mitchell', vindere: 2, kort: 'Mitchell med to tøvende borde. Skiftekortene kommer fra turneringsprogrammet.' },
};

export const MIN_PAR = 4, MAKS_PAR = 40;
export const bordeFor = (par) => Math.ceil(par / 2);

/** Skemaerne for et antal par, uden hensyn til tiden. */
export function skemaer(par) {
  const borde = bordeFor(par);
  if (borde < 4) return [];
  if (T[borde]) return T[borde].map(([type, spil, runder, ibrug = 0, relae = '']) => ({ type, spil, runder, ibrug: ibrug || spil * runder, relae }));
  if (borde > 16) return [];
  // 13-16 borde: Mitchell med 2 spil pr. runde (skip ved lige bordantal), forkortet efter behov.
  const lige = borde % 2 === 0;
  const fuld = lige ? borde - 1 : borde;
  return [13, 12, 11].filter((r) => r <= fuld).map((runder) => ({ type: lige ? 'skip' : 'mitchell', spil: 2, runder, fuld, ibrug: borde * 2, relae: '' }));
}

/** Hvorfor der ikke er et skema, eller ''. */
export function ingenSkema(par) {
  if (par === 4) return 'Fire par er to hold: spil en holdkamp.';
  if (par < 7) return 'Kilden har ingen skemaer under 4 borde (7 par).';
  if (bordeFor(par) > 16) return 'Over 16 borde deles turneringen i to sektioner, hver med sit eget skema.';
  return '';
}

export const spilletid = (minutter, pause) => Math.max(0, minutter - pause);

/**
 * Forslag, der holder tiden. Et skema, der er for langt, forkortes ved at udelade runder til sidst
 * (mindst 18 spil). Rækkefølge: hele skemaer før forkortede, derefter flest spil pr. par.
 */
export function forslag({ par, minutter, pause, tempo }) {
  if (!(tempo > 0)) return [];
  const plads = spilletid(minutter, pause);
  const oversidder = par % 2 === 1;
  const ud = [];
  for (const s of skemaer(par)) {
    const maks = Math.floor(plads / (tempo * s.spil) + 1e-9);
    const runder = Math.min(s.runder, maks);
    if (runder < 1 || (runder < s.runder && runder * s.spil < 18)) continue;
    const antal = runder * s.spil;
    const fuldeRunder = s.fuld || s.runder;
    ud.push({
      ...s, runder, antal, fuldeRunder, forkortet: runder < fuldeRunder, oversidder,
      prPar: oversidder ? antal - s.spil : antal,
      minutter: Math.ceil(antal * tempo) + pause,
      pilskifte: TYPER[s.type].vindere === 2 ? (runder > 11 ? 2 : 1) : 0,
    });
  }
  const sete = new Set();
  return ud
    .map((f, i) => [f, i])
    .sort((a, b) => a[0].forkortet - b[0].forkortet || b[0].antal - a[0].antal || a[1] - b[1])
    .map((x) => x[0])
    .filter((f) => { const n = `${f.type}:${f.spil}:${f.runder}`; return sete.has(n) ? false : sete.add(n); });
}

export function klokken(start, minutter) {
  const m = /^(\d\d):(\d\d)$/.exec(start || '');
  if (!m) return '';
  const t = (+m[1] * 60 + +m[2] + minutter) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}.${String(t % 60).padStart(2, '0')}`;
}

/** To linjer, turneringslederen kan læse højt. */
export function tilSalen(par, f) {
  return `Vi er ${par} par og spiller ${f.runder} runder med ${f.spil} spil i hver. ` +
    (f.oversidder ? 'Der er en oversidder i hver runde, så tjek jeres næste bord, før I rejser jer.' : 'Tjek jeres næste bord, før I rejser jer.');
}
