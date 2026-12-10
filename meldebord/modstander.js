// Meldebordet: Øst og Vest melder selv efter et lille naturligt regelsæt (SPEC-meldebord.md, trin 3; Franks valg
// 10. december 2026). ES-modul, der også kører i Node. Reglerne er bevidst enkle og forsigtige: hvor ingen regel
// passer, passer pladsen. Meldingerne er altid lovlige (de prøves mod lovlige() før de gives).
//
// Åbning (ingen har meldt endnu):
//   15–17 hp jævn 1NT · 20–21 hp jævn 2NT · 12+ hp: 5+ i major 1♥/1♠ (spar ved 5-5), ellers den længste minor
//   (1♦ ved 4-4, 1♣ ved 3-3) · 6–10 hp med 6 hjerter eller spar: svag 2♥/2♠ · ellers pas
// Indmelding (modstanderne har åbnet i en farve på 1- eller 2-trinnet, og egen side har intet meldt):
//   15–18 hp jævn med hold i deres farve 1NT (kun over et 1-bud) · 5+ farve: på 1-trinnet med 8–16 hp, på
//   2-trinnet med 10–16 hp · 12+ hp, højst 2 i deres farve og mindst 3 i hver af de andre: oplysningsdobling · ellers pas
// Svar (makker har meldt):
//   makker doblede: den længste farve, de ikke har meldt, så billigt som muligt op til 2-trinnet
//   makker meldte en farve: 6–10 hp og 3+ i major / 4+ i minor: hæv et trin (højst 3-trinnet); 11+ hp og 3+ i
//   makkers major: 4 i majoren
// Alt andet: pas. Hver plads melder højst én gang selv; bagefter passer den.

const FARVER = ['S', 'H', 'D', 'C'];
const BENAEVNELSE = { S: '♠', H: '♥', D: '♦', C: '♣' };
const TEGN_FARVE = { '♠': 'S', '♥': 'H', '♦': 'D', '♣': 'C' };
const RANG = ['♣', '♦', '♥', '♠', 'NT'];
const PLADSER = ['N', 'E', 'S', 'W'];
const PUNKT = { 14: 4, 13: 3, 12: 2, 11: 1 };

/** Målene for 13 talkort (0–51, farven kort / 13 i rækkefølgen S H D C, valøren kort % 13 + 2). */
export function haandMaal(kort) {
  const L = { S: 0, H: 0, D: 0, C: 0 };
  const v = { S: [], H: [], D: [], C: [] };
  let hp = 0;
  for (const c of kort) {
    const f = FARVER[Math.floor(c / 13)];
    const val = (c % 13) + 2;
    L[f]++;
    v[f].push(val);
    hp += PUNKT[val] ?? 0;
  }
  const s = FARVER.map((f) => L[f]).sort((a, b) => a - b).join('');
  return { L, v, hp, jaevn: ['3334', '2344', '2335'].includes(s) };
}

/** Hold i farven: es, Kx, Dxx eller Bxxx (som stop() i Mine konventioner). */
function hold(m, f) {
  const v = m.v[f];
  const n = m.L[f];
  return v.includes(14) || (v.includes(13) && n >= 2) || (v.includes(12) && n >= 3) || (v.includes(11) && n >= 4);
}

const vaerdi = (b) => (/^[1-7]/.test(b) ? Number(b[0]) * 5 + RANG.indexOf(b.slice(1)) : 0);
const farveAf = (b) => TEGN_FARVE[b.slice(-1)] ?? null;
const billigst = (f, over) => {
  for (let n = 1; n <= 7; n++) if (vaerdi(`${n}${BENAEVNELSE[f]}`) > over) return `${n}${BENAEVNELSE[f]}`;
  return null;
};

/**
 * Den melding, pladsen giver efter regelsættet. kort: pladsens 13 talkort; calls: alle meldinger fra giver; lovlig: de
 * lovlige meldinger nu (fra lovlige() i logik.js). Giver altid en af de lovlige meldinger.
 */
export function naturligMelding({ kort, calls, giver, plads, lovlig }) {
  const m = haandMaal(kort);
  const gi = PLADSER.indexOf(giver);
  const hvem = (i) => PLADSER[(gi + i) % 4];
  const makker = PLADSER[(PLADSER.indexOf(plads) + 2) % 4];
  const egen = (p) => p === plads || p === makker;
  const meldt = calls.map((c, i) => ({ c, p: hvem(i) })).filter((x) => x.c !== 'Pas');
  const ok = (b) => (b && lovlig.includes(b) ? b : 'Pas');
  const sidsteBud = [...meldt].reverse().find((x) => vaerdi(x.c) > 0);
  const over = sidsteBud ? vaerdi(sidsteBud.c) : 0;

  // Hver plads melder højst én gang selv.
  if (meldt.some((x) => x.p === plads)) return 'Pas';

  // Åbning
  if (!meldt.length) {
    if (m.jaevn && m.hp >= 15 && m.hp <= 17) return ok('1NT');
    if (m.jaevn && m.hp >= 20 && m.hp <= 21) return ok('2NT');
    if (m.hp >= 12) {
      if (m.L.S >= 5 && m.L.S >= m.L.H) return ok('1♠');
      if (m.L.H >= 5) return ok('1♥');
      return ok(m.L.D > m.L.C || (m.L.D === 4 && m.L.C === 4) ? '1♦' : '1♣');
    }
    if (m.hp >= 6 && m.hp <= 10) {
      if (m.L.S === 6) return ok('2♠');
      if (m.L.H === 6) return ok('2♥');
    }
    return 'Pas';
  }

  const makkersMeldinger = meldt.filter((x) => x.p === makker);
  // Svar på makker
  if (makkersMeldinger.length) {
    const mk = makkersMeldinger[makkersMeldinger.length - 1].c;
    if (mk === 'X') {
      const deres = new Set(meldt.filter((x) => !egen(x.p)).map((x) => farveAf(x.c)).filter(Boolean));
      const f = FARVER.filter((x) => !deres.has(x)).sort((a, b) => m.L[b] - m.L[a] || FARVER.indexOf(a) - FARVER.indexOf(b))[0];
      const b = f ? billigst(f, over) : null;
      return b && Number(b[0]) <= 2 ? ok(b) : 'Pas';
    }
    const f = farveAf(mk);
    if (!f) return 'Pas';
    const major = f === 'S' || f === 'H';
    if (m.hp >= 11 && major && m.L[f] >= 3) return ok(`4${BENAEVNELSE[f]}`);
    if (m.hp >= 6 && m.hp <= 10 && m.L[f] >= (major ? 3 : 4)) {
      const b = billigst(f, over);
      return b && Number(b[0]) <= 3 && Number(b[0]) === Number(mk[0]) + 1 ? ok(b) : 'Pas';
    }
    return 'Pas';
  }

  // Indmelding: modstanderne har åbnet, og egen side har intet meldt
  const deres = meldt.filter((x) => !egen(x.p));
  if (!deres.length || deres.some((x) => vaerdi(x.c) === 0) || !sidsteBud || egen(sidsteBud.p)) return 'Pas';
  const df = farveAf(sidsteBud.c);
  if (!df || Number(sidsteBud.c[0]) > 2) return 'Pas';
  const niveau1 = Number(sidsteBud.c[0]) === 1;
  if (niveau1 && m.jaevn && m.hp >= 15 && m.hp <= 18 && hold(m, df)) return ok('1NT');
  const lang = FARVER.filter((f) => f !== df && m.L[f] >= 5).sort((a, b) => m.L[b] - m.L[a] || FARVER.indexOf(a) - FARVER.indexOf(b))[0];
  if (lang) {
    const b = billigst(lang, over);
    const n = b ? Number(b[0]) : 9;
    if ((n === 1 && m.hp >= 8 && m.hp <= 16) || (n === 2 && m.hp >= 10 && m.hp <= 16)) return ok(b);
  }
  const deresFarver = new Set(deres.map((x) => farveAf(x.c)).filter(Boolean));
  if (m.hp >= 12 && m.L[df] <= 2 && FARVER.filter((f) => !deresFarver.has(f)).every((f) => m.L[f] >= 3)) return ok('X');
  return 'Pas';
}
