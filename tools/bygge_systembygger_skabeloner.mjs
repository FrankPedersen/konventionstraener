// Bygger grundsystemernes skabeloner i systembygger/data/skabeloner/ (SPEC-systembygger-grundsystemer.md).
// Indholdet er skrevet af efter sitets systemkort data/kort/grundsystem-*.json. Det, et kort ikke siger,
// står tomt. Ændres et kort, rettes skabelonen her, og scriptet køres igen:
//   node tools/bygge_systembygger_skabeloner.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const felter = JSON.parse(readFileSync(new URL('../systembygger/data/valg.json', import.meta.url), 'utf8')).felter;

// valg: feltnummer → valg-id ('a', 'b', …) eller {eget: 'tekst på højst 35 tegn'}
function skabelon(navn, { valg, svar, moduler = [] }) {
  const v = {};
  for (const [nr, x] of Object.entries(valg)) {
    const f = felter.find((y) => y.nr === Number(nr));
    v[f.id] = typeof x === 'string' ? { v: [x], eget: '' } : { v: [], eget: x.eget };
  }
  for (const [k, t] of Object.entries(svar)) if (!t) delete svar[k];
  const s = { format: 'systembygger/1', navne: { spiller1: 'Spiller 1', spiller2: 'Spiller 2' }, svar, moduler, valg: v };
  writeFileSync(new URL(`../systembygger/data/skabeloner/${navn}.json`, import.meta.url), JSON.stringify(s, null, 1) + '\n');
}
const EGET = (eget) => ({ eget });

// Ens for begge majorfarver: længde, beskrivelse, svar og videre forløb.
const major = (farve, k, besk, svar, videre, min = '5') => ({
  [`aab-${k}-min`]: min, [`aab-${k}-besk`]: besk, [`aab-${k}-svar`]: svar, [`aab-${k}-videre`]: videre,
});

// ---------- 2 over 1 ----------
const svar21 = (m) => `0–5 hp Pas; 2${m} 6–9 hp, 3+ trumf; 3${m} 10–12 hp, 4–5 trumf, invit; 2NT Jacoby; splinter 11–14 hp; ${m === '♥' ? '1♠ 6+ hp; ' : ''}1NT 6–12 hp, forcerende; ny farve på 2-trinnet 13+ hp, udgangskrav.`;
const videre21 = 'Åbners genmelding i trin: 12–15, 16–18 og 19+. Med fit tælles kortfarverne med, og 4 i major kræver 26 point. Svarer: 6–9 melder af, 10–12 inviterer, 13+ går til udgang.';
skabelon('2-over-1', {
  moduler: ['splinter', 'jacoby-2nt'],
  valg: { 1: 'b', 2: 'a', 3: 'a', 4: 'a', 14: 'b', 15: 'a', 16: 'a', 17: 'a', 26: EGET('4. farve: kunstig, udgangskrav'), 31: 'a', 32: EGET('Revers: 17+ hp, rundekrav') },
  svar: {
    grundsystem: '2 over 1 game force med 5-korts major. 1NT-svaret på 1♥/1♠ er forcerende.',
    ...major('♥', '1h', '12–21 hp, 5+ kort. Jævn 15–17 hp åbnes 1NT.', svar21('♥'), videre21),
    ...major('♠', '1s', '12–21 hp, 5+ kort. Jævn 15–17 hp åbnes 1NT.', svar21('♠'), videre21),
    'aab-1nt-besk': '15–17 hp, jævn; kan have en 5-korts major.',
  },
});

// ---------- Center-system ----------
const svarC = (m) => `0–5 hp Pas; 2${m} 6–9 hp, 3+ trumf; 3${m} 10–12 hp, 4+ trumf, invit; 4${m} 13–15 hp; ny farve på 1-trinnet 6+ hp, på 2-trinnet 10+ hp (rundekrav), spring 16+ hp; 1NT 6–9 hp.`;
const videreC = 'Svag åbner melder af, mellem inviterer, stærk går videre. Med fit tælles kortfarverne med, og 4 i major kræver 26 point. Svarer: 6–9 melder af, 10–12 inviterer, 13+ går til udgang.';
const beskC = '12–21 hp; den længste farve, den højeste 5-farve eller den laveste 4-farve.';
skabelon('center-system', {
  valg: { 1: 'c', 2: 'a', 3: 'a', 4: 'a', 5: 'a', 9: 'a', 14: 'c', 15: 'a', 16: 'b', 18: EGET('Spring i ny farve: 16+, krav'), 26: EGET('4. farve: kunstig, udgangskrav') },
  svar: {
    grundsystem: 'Center-system (Sven Gerlith). 1 i farve 12–21 hp, 1NT 15–17, 2NT 20–21, 2♣ 22+.',
    'aab-1c-min': '4', 'aab-1c-besk': beskC,
    'aab-1d-min': '4', 'aab-1d-besk': beskC,
    ...major('♥', '1h', beskC, svarC('♥'), videreC, '4'),
    ...major('♠', '1s', beskC, svarC('♠'), videreC, '4'),
    'aab-1nt-besk': '15–17 hp, jævn.',
    'aab-2c-kunstig': 'Ja', 'aab-2c-besk': '22+ hp uanset fordeling; udgangskrav.',
    'aab-2nt-besk': '20–21 hp, jævn.',
  },
});

// ---------- Dansk Bridge Standard ----------
const svarD = (m) => `0–5 hp Pas; 2${m} 6–9 hp, ${m === '♥' ? '4+' : '3+'} trumf; 3${m} 12–15 hp, 4+ trumf; ${m === '♥' ? '1♠ 6+ hp; ' : ''}1NT 6–9 hp, ikke krav; ny farve på 2-trinnet 10+ hp, rundekrav; 2NT 10–12 hp uden 5-farve.`;
const videreD = 'Åbners 2. melding: 12–15 melder af, 16–17 inviterer, 18+ går videre. Med fit tælles kortfarverne med, og 4 i major kræver 26 point. Svarer: 6–9 melder af, 10–12 inviterer, 13+ udgang eller fjerde farve.';
skabelon('dansk-bridge-standard', {
  valg: { 1: EGET('1♥ lover 4+ kort, 1♠ 5+ kort'), 14: 'c', 15: EGET('2♥: 4+ trumf, 2♠: 3+ trumf'), 16: 'b', 17: EGET('2NT: 10–12 hp uden 5-farve'), 26: EGET('4. farve: kunstig, udgangskrav') },
  svar: {
    grundsystem: 'Dansk Bridge Standard. 1♥ lover 4+ kort, 1♠ 5+ kort.',
    ...major('♥', '1h', '4+ kort.', svarD('♥'), videreD, '4'),
    ...major('♠', '1s', '5+ kort.', svarD('♠'), videreD),
  },
});

// ---------- Nordisk Standard ----------
const svarN = (m) => `0–5 hp Pas; 2${m} 6–9 htp; 3${m} 10–12 htp, invit; 4${m} 13+ htp; ${m === '♥' ? '1♠ 6+ hp; ' : ''}ny farve på 2-trinnet 11+ hp, rundekrav; 1NT 6–10 hp, afvisende; 2NT 11–12; 3NT 13–15.`;
const videreN = 'Åbners 2. melding: 12–15, 16–18 og 19–21 hp. Efter 1NT passer en jævn hånd med 12–14. Svarer: 6–9 melder af, 10–12 inviterer, 13–15 går til udgang. Fjerde farve er rundekrav.';
skabelon('nordisk-standard', {
  valg: { 1: EGET('5-korts major i 1♥ og 1♠'), 2: 'a', 14: EGET('1NT: 6–10 hp, afvisende'), 15: 'a', 16: EGET('2-over-1: 11+ hp, rundekrav'), 17: 'b', 19: 'a', 25: 'a', 26: EGET('4. farve: kunstig, rundekrav'), 32: EGET('Revers: 17–18 hp, krav i en runde') },
  svar: {
    grundsystem: 'Nordisk Standard, her med 5-korts major. DBf’s oversigt tillader også åbning på 4 kort.',
    ...major('♥', '1h', '12–21 hp, 5+ kort.', svarN('♥'), videreN),
    ...major('♠', '1s', '12–21 hp, 5+ kort.', svarN('♠'), videreN),
  },
});

// ---------- Præcisionsklør ----------
const svarP = (m) => `0–7 hp Pas; 2${m} 8–10 hp, 3+ trumf; 3${m} 10–12 hp, invit; 2NT Jacoby; splinter 13+ hp; 3NT 13–15 hp, 3 trumf; ${m === '♥' ? '1♠ 8+ hp; ' : ''}1NT 8–12 hp, semi-krav; ny farve på 2-trinnet 12+ hp, udgangskrav.`;
skabelon('praecisionskloer', {
  valg: { 1: EGET('Præcisionsklør: stærk 1♣, 1♥/1♠ 5+'), 2: EGET('11 hp'), 3: EGET('1NT: 13–15 hp'), 4: 'a', 5: EGET('2♣: 11–15 hp, lang klør'), 6: EGET('2♦: 11–15 hp, højst 1 ruder'), 7: EGET('2♥: svag to, 6+ kort, 6–10 hp'), 8: EGET('2♠: svag to, 6+ kort, 6–10 hp'), 9: 'c', 14: 'a', 15: 'a', 16: EGET('2-over-1: 12+ hp, udgangskrav'), 17: 'a', 19: EGET('3NT: 13–15 hp, præcis 3 trumf'), 31: 'a' },
  svar: {
    grundsystem: 'Præcisionsklør: 1♣ er kunstig og stærk (16+ hp), 1NT 13–15, 1♥/1♠ 5+ kort og 11–15 hp.',
    'aab-1c-kunstig': 'Ja', 'aab-1c-besk': '16+ hp, enhver fordeling undtagen jævn 22–24; alerteres.',
    'aab-1c-svar': '1♦ 0–7 hp; 1♥/1♠ og 2♣/2♦ 8+ hp, 5+ kort; 1NT 8–10; 2NT 11–13 eller 16+; 3NT 14–15; 2♥/2♠ 4–7 hp, 6+ kort.',
    'aab-1c-videre': 'Efter 1♦: 1♥/1♠ og 2♣/2♦ 16–21 (ikke krav), 1NT 16–19, 2NT 20–21, 3NT 25–27, spring 22+ (udgangskrav).',
    'aab-1d-min': '2', 'aab-1d-besk': '11–15 hp; 2+ ruder, ingen 5-korts major og ikke en af de andre åbninger.',
    ...major('♥', '1h', '11–15 hp, 5+ kort.', svarP('♥'), ''), // åbners genmelding står ikke på kortet
    ...major('♠', '1s', '11–15 hp, 5+ kort.', svarP('♠'), ''),
    'aab-1nt-besk': '13–15 hp, jævn; kan have en 5-korts major.',
    'aab-2c-min': '5', 'aab-2c-besk': '11–15 hp; 6+ klør, eller 5 klør og en 4-korts major med 2+ ruder; alerteres.',
    'aab-2d-kunstig': 'Ja', 'aab-2d-besk': '11–15 hp; 0–1 ruder (4-4-1-4, 4-4-0-5, 4-3-1-5, 3-4-1-5); alerteres.',
    'aab-2h-min': '6', 'aab-2h-besk': 'Svag to: 6–10 hp, 6+ hjerter.',
    'aab-2s-min': '6', 'aab-2s-besk': 'Svag to: 6–10 hp, 6+ spar.',
    'aab-2nt-besk': '22–24 hp, jævn.',
  },
});

// ---------- Polsk klør ----------
skabelon('polsk-klor', {
  valg: { 1: EGET('Polsk klør: flertydig 1♣, 1♥/1♠ 5+'), 3: 'a', 4: EGET('1NT: jævn uden 5-farve') },
  svar: {
    grundsystem: 'Polsk klør: 1♣ er flertydig, 1NT 15–17, 1♥/1♠ 5+ kort og 12–17 hp.',
    'aab-1c-kunstig': 'Ja', 'aab-1c-besk': 'Svag jævn 12–14 uden 5-korts major, klør 15–17, eller enhver hånd med 18+ hp; alerteres.',
    'aab-1c-svar': '1♦ afventende; 1♥/1♠ 7+ hp; 1NT 8–10; 2♣/2♦ 12+ (udgangskrav); 2♠ 13+; 2NT 11–12; 3♣/3♦ 9–11; 3♥/3♠ 0–6, 7+ kort.',
    'aab-1c-videre': 'Efter 1♦: 1♥/1♠ kan være jævn 12–14 med 3 kort; 1NT 18–20; 2♣ 15+ klør; 2♥/2♠ 20+; 2NT 21–23.',
    'aab-1d-min': '4', 'aab-1d-besk': '12–17 hp; 5+ ruder (ikke jævn), eller 4-4-4-1 med singleton klør.',
    'aab-1h-min': '5', 'aab-1h-besk': '12–17 hp, 5+ hjerter.',
    'aab-1s-min': '5', 'aab-1s-besk': '12–17 hp, 5+ spar.',
    'aab-1nt-besk': '15–17 hp, jævn uden 5-farve.',
  },
});
