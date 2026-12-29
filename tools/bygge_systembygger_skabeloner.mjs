// Bygger grundsystemernes skabeloner i systembygger/data/skabeloner/ (SPEC-systembygger-grundsystemer.md).
// Indholdet er skrevet af efter sitets systemkort data/kort/grundsystem-*.json. Det, et kort ikke siger,
// står tomt. Ændres et kort, rettes skabelonen her, og scriptet køres igen:
//   node tools/bygge_systembygger_skabeloner.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const felter = JSON.parse(readFileSync(new URL('../systembygger/data/valg.json', import.meta.url), 'utf8')).felter;

// valg: feltnummer → valg-id ('a', 'b', …), en liste af dem eller {eget: 'tekst på højst 35 tegn'} (evt. med valg: [...]).
// Svar ud over systemkortets står under en linje med kilden; en kilde, der tier om et spørgsmål, giver intet svar.
function skabelon(navn, { valg, svar, moduler = [], udenLille = [] }) {
  const v = {};
  for (const [nr, x] of Object.entries(valg)) {
    const f = felter.find((y) => y.nr === Number(nr));
    v[f.id] = typeof x === 'string' || Array.isArray(x) ? { v: [x].flat(), eget: '' } : { v: x.valg || [], eget: x.eget };
  }
  // Felter, der er taget af det lille kort, så cellen ved 1♥ og 1♠ ikke får mindre skrift end nødvendigt.
  for (const nr of udenLille) v[felter.find((y) => y.nr === nr).id].udenLille = true;
  for (const [k, t] of Object.entries(svar)) if (!t) delete svar[k];
  const s = { format: 'systembygger/1', navne: { spiller1: '', spiller2: '' }, svar, moduler, valg: v };
  writeFileSync(new URL(`../systembygger/data/skabeloner/${navn}.json`, import.meta.url), JSON.stringify(s, null, 1) + '\n');
}
const EGET = (eget) => ({ eget });

// Ens for begge majorfarver: længde, beskrivelse, svar og videre forløb.
const major = (farve, k, besk, svar, videre, min = '5') => ({
  [`aab-${k}-min`]: min, [`aab-${k}-besk`]: besk, [`aab-${k}-svar`]: svar, [`aab-${k}-videre`]: videre,
});

// Teksterne er korte, så de kan stå på det lille systemkort, og gentager ikke det, valgene allerede skriver dér.
// M er majoren.

// ---------- 2 over 1 ----------
const m21 = (k) => major('', k, '5+, 12–21', 'Splinter 11–14', 'Trin 12–15/16–18/19+; revers 17+');
skabelon('2-over-1', {
  udenLille: [25],
  moduler: ['splinter', 'jacoby-2nt'],
  valg: {
    // Fra Wikipedia, 2/1 game forcing, læst 29. december 2026.
    13: EGET('Spring i ny farve: svagt'), 23: 'a', 25: 'a', 1: 'b', 2: 'a', 3: 'a', 4: 'a', 14: 'b', 15: 'a', 16: 'a', 17: 'a', 26: EGET('4. farve: kunstig, udgangskrav'), 31: 'a', 82: 'a' },
  svar: { grundsystem: '2 over 1 game force', ...m21('1h'), ...m21('1s') },
});

// ---------- Center-system ----------
const mC = (k) => major('', k, '4+, 12–21', '4M 13–15; 1-o-1 6+', 'Svag/mellem/stærk', '4');
skabelon('center-system', {
  udenLille: [25],
  valg: {
    // Fra Sven Gerlith, Centersystemet (Offensive og defensive meldinger), læst 29. december 2026.
    57: EGET('Længste farve, 12–21 hp'), 58: EGET('Længste farve, 12–21 hp'), 6: EGET('Svag to: god 6-farve, højst 11 hp'), 7: EGET('Svag to: god 6-farve, højst 11 hp'), 8: EGET('Svag to: god 6-farve, højst 11 hp'), 20: ['a', 'c'], 21: EGET('2♦: svag; ny farve 8+'), 22: ['a', 'c'], 23: EGET('2: 6–9 hp, 3: 10–12, 4+ trumf'), 59: EGET('1NT 6–9, 2NT 10–12, 3NT 13–15'), 60: EGET('1NT 6–9, 2NT 10–12, 3NT 13–15'), 25: 'a', 27: 'c', 47: 'c', 48: EGET('Springindmelding: højst 11 hp'), 61: 'a', 63: 'a', 80: 'b', 1: 'c', 2: 'a', 3: 'a', 4: 'a', 5: 'a', 9: 'a', 14: 'c', 15: 'a', 16: 'b', 18: EGET('Spring i ny farve: 16+, krav'), 26: EGET('4. farve: kunstig, udgangskrav'), 82: EGET('3M: 10–12') },
  svar: {
    grundsystem: 'Center-system (Gerlith)',
    'aab-1c-min': '4',
    'aab-1d-min': '4',
    ...mC('1h'), ...mC('1s'),
    'aab-2c-kunstig': 'Ja', 'aab-2c-besk': '22+ hp',
  },
});

// ---------- Dansk Bridge Standard ----------
const mD = (k, besk, min) => major('', k, besk, '', 'Trin 12–15/16–17/18+', min);
skabelon('dansk-bridge-standard', {
  udenLille: [25],
  valg: {
    // Fra Torben Erlandsson, Dansk Bridge Standard (rev. 2009), læst 29. december 2026.
    2: 'a', 3: 'a', 4: 'a', 5: EGET('Kunstig: 22+ jævn el. 20+ klør'), 6: EGET('Stærk: 20+, lang ruder'), 7: EGET('Stærk: 20+, lang hjerter'), 8: EGET('Stærk: 20+, lang spar'), 9: 'a', 57: EGET('Længste farve; 4-farver nedefra'), 58: EGET('Længste farve; 4-farver nedefra'), 20: ['a', 'g'], 23: EGET('Løft til 2 viser 6–9 hp'), 25: 'a', 27: 'c', 32: EGET('Revers: udgangskrav'), 1: EGET('1♥ lover 4+ kort, 1♠ 5+ kort'), 14: 'c', 15: EGET('2♥: 4+ trumf, 2♠: 3+ trumf'), 16: 'b', 17: EGET('2NT: 10–12 hp uden 5-farve'), 26: EGET('4. farve: kunstig, udgangskrav'), 82: EGET('3M: 12–15, 4+ trumf') },
  svar: { grundsystem: 'Dansk Bridge Standard', ...mD('1h', '♥ 4+', '4'), ...mD('1s', '♠ 5+', '5') },
});

// ---------- Nordisk Standard ----------
const mN = (k) => major('', k, '5+, 12–21', '4M 13+ htp', 'Trin 12–15/16–18/19–21; revers 17–18');
skabelon('nordisk-standard', {
  valg: {
    // Fra Danmarks Bridgeforbunds folder Systemoversigt Nordisk Standard, læst 29. december 2026.
    3: 'a', 4: 'a', 5: EGET('Eneste krav'), 6: 'b', 7: EGET('Svag to: 6-farve, 6–11 hp'), 8: EGET('Svag to: 6-farve, 6–11 hp'), 9: 'a', 57: EGET('Længste farve, 12–21 hp'), 58: EGET('Længste farve, 12–21 hp'), 20: {valg: ['a', 'c'], eget: '3♣/3♦: 6-farve, 2 tophonnører'}, 21: EGET('Svaret på 2♣ er altid 2♦'), 22: ['a', 'c'], 71: EGET('2NT og ny farve: rundekrav'), 23: 'b', 59: EGET('1NT 6–10, 2NT 11–12, 3NT 13–15'), 60: EGET('1NT 6–10, 2NT 11–12, 3NT 13–15'), 27: 'c', 47: 'c', 48: EGET('Springindmelding: svag, spærrende'), 51: 'b', 52: 'b', 53: 'b', 54: 'b', 63: 'a', 67: 'a', 68: 'b', 80: EGET('11–17 hp og god 5-farve'), 1: EGET('5-korts major i 1♥ og 1♠'), 2: 'a', 14: EGET('1NT: 6–10 hp, afvisende'), 15: 'a', 16: EGET('2-over-1: 11+ hp, rundekrav'), 17: 'b', 19: 'a', 25: 'a', 26: EGET('4. farve: kunstig, rundekrav'), 82: EGET('3M: 10–12 htp') },
  svar: { grundsystem: 'Nordisk Standard', ...mN('1h'), ...mN('1s') },
});

// ---------- Præcisionsklør ----------
// Åbners genmelding efter svar på 1♥/1♠ står ikke på systemkortet.
const mP = (k) => major('', k, '5+, 11–15', 'Splinter 13+', '');
skabelon('praecisionskloer', {
  valg: {
    // Fra Joe Hildebrand, Our Precision, læst 29. december 2026.
    57: 'c', 58: 'c', 11: 'a', 20: {valg: ['c'], eget: '2♣: Puppet Stayman'}, 22: ['b', 'c', 'e'], 71: 'a', 59: EGET('1♦ er negativt: 0–7 hp'), 1: EGET('Præcisionsklør: stærk 1♣, 1♥/1♠ 5+'), 2: EGET('11 hp'), 3: EGET('1NT: 13–15 hp'), 4: 'a', 5: EGET('2♣: 11–15 hp, lang klør'), 6: EGET('2♦: 11–15 hp, højst 1 ruder'), 7: EGET('2♥: svag to, 6+ kort, 6–10 hp'), 8: EGET('2♠: svag to, 6+ kort, 6–10 hp'), 9: 'c', 14: 'a', 15: 'a', 16: EGET('2-over-1: 12+ hp, udgangskrav'), 17: 'a', 19: EGET('3NT: 13–15 hp, præcis 3 trumf'), 31: 'a', 82: EGET('3M: 10–12') },
  svar: {
    grundsystem: 'Præcisionsklør',
    'aab-1c-kunstig': 'Ja', 'aab-1c-besk': 'ikke jævn 22–24',
    'aab-1c-svar': '8+ 5-farve; 1NT 8–10; 2NT 11–13/16+; 3NT 14–15',
    'aab-1c-videre': 'Efter 1♦: 22+ springer',
    'aab-1d-min': '2', 'aab-1d-besk': '11–15, 2+ ruder',
    ...mP('1h'), ...mP('1s'),
    'aab-2h-min': '6', 'aab-2s-min': '6', 'aab-2c-min': '5', 'aab-2d-kunstig': 'Ja',
  },
});

// ---------- Polsk klør ----------
skabelon('polsk-klor', {
  valg: {
    // Fra WJ 2005 (K. Jassem m.fl.), Wikipedia (Polish Club) og jdh8, hvor de er enige, læst 29. december 2026.
    5: EGET('Klør: 6+ eller 5+ med 4-farve major'), 6: 'a', 9: 'd', 11: 'a', 20: ['a', 'c'], 1: EGET('Polsk klør: flertydig 1♣, 1♥/1♠ 5+'), 3: 'a', 4: EGET('1NT: jævn uden 5-farve') },
  svar: {
    grundsystem: 'Polsk klør',
    'aab-1c-kunstig': 'Ja', 'aab-1c-besk': '12–14 jævn, klør 15–17 el. 18+',
    'aab-1c-svar': '1♦ afv.; 1M 7+; 1NT 8–10; 2m 12+ GF',
    'aab-1c-videre': 'Efter 1♦: 1M 12–14; 1NT 18–20',
    'aab-1d-min': '4', 'aab-1d-besk': '12–17, 5+ ruder',
    'aab-1h-min': '5', 'aab-1h-besk': '12–17, 5+',
    'aab-1s-min': '5', 'aab-1s-besk': '12–17, 5+',
  },
});

// ---------- ACOL ----------
const mA = (k) => major('', k, '4+, 12–19', '', 'Trin 12–15/16–18/19+', '4');
skabelon('acol', {
  udenLille: [18, 25, 26, 31],
  valg: {
    // Fra EBU, Bridge for All Acol, Level 2 System File (2014), læst 29. december 2026.
    11: 'a', 13: 'a', 18: EGET('Stærkt spring: 16+ hp'), 21: EGET('2♦: negativt, svag hånd'), 22: {valg: ['a', 'c'], eget: '3♠: Baron'}, 71: 'b', 24: 'd', 25: 'a', 26: 'a', 27: 'c', 29: 'a', 31: 'a', 33: 'b', 34: 'a', 35: 'a', 36: 'd', 37: 'a', 42: 'a', 44: 'a', 45: 'a', 46: 'd', 47: 'b', 48: EGET('Springindmelding: 12–16, 6-farve'), 51: 'a', 52: 'a', 53: 'c', 54: 'c', 55: 'a', 56: 'a', 61: 'a', 62: 'a', 63: 'b', 65: 'a', 67: 'a', 68: 'a', 74: ['a'], 75: ['a'], 76: ['f'], 78: 'e', 80: 'a', 84: EGET('Mod stærk 1♣: X major, 1NT minor'), 89: ['a', 'b'],
    1: 'c', 2: 'a', 57: EGET('4+ klør, 12–19 hp'), 58: EGET('4+ ruder, 12–19 hp'), 3: 'b', 4: 'b', 5: EGET('2♣: kunstig, 23+ hp'),
    6: EGET('2♦: svag to, 6 kort, 6–9 hp'), 7: EGET('2♥: svag to, 6 kort, 6–9 hp'), 8: EGET('2♠: svag to, 6 kort, 6–9 hp'), 9: EGET('2NT: 20–22 hp, jævn'),
    14: 'c', 15: 'b', 16: 'b', 17: 'b', 19: EGET('3NT: 13–15 hp, jævn med hold'), 20: ['a', 'c'], 23: 'b',
    59: EGET('1NT 8–9, 2NT 11–12, 3NT 13–15'), 60: EGET('1NT 6–9, 2NT 11–12, 3NT 13–15'), 32: 'a', 82: 'a',
  },
  svar: { grundsystem: 'ACOL', 'aab-1c-min': '4', 'aab-1d-min': '4', ...mA('1h'), ...mA('1s') },
});

// ---------- SAYC ----------
const mS = (k) => major('', k, '5+, 12–21', '', 'Trin 12–15/16–18/19+');
skabelon('sayc', {
  udenLille: [18, 25],
  valg: {
    // Fra ACBL's SAYC-hæfte (gengivet på sao.ru), læst 29. december 2026.
    18: EGET('Stærkt spring: sleminvit'), 21: 'a', 22: ['a', 'c', 'e'], 71: 'b', 25: 'a', 27: 'c', 34: 'a', 36: 'c', 37: 'a', 42: 'a', 47: 'a', 48: EGET('Springindmelding: som åbning'), 53: 'c', 54: 'c', 63: 'a', 65: EGET('Dobling: oplysning under udgang'), 67: 'a', 68: 'a', 80: EGET('8–16 hp'),
    1: 'a', 2: 'a', 57: 'a', 58: 'b', 3: 'a', 4: 'a', 5: EGET('2♣: kunstig, 22+ hp'), 6: 'b', 7: 'a', 8: 'a', 9: 'a', 11: 'b',
    14: 'c', 15: 'a', 16: 'b', 19: EGET('3NT: 15–17 hp, jævn, 2 trumf'), 20: ['a', 'c'], 23: 'b',
    59: EGET('1NT 6–9, 2NT 13–15 UK, 3NT 16–17'), 60: EGET('1NT 6–9, 2NT 13–15 UK, 3NT 16–17'), 32: 'c', 82: EGET('3M: 10–11, 3+ trumf'),
  },
  svar: { grundsystem: 'SAYC', 'aab-1c-min': '3', 'aab-1d-min': '3', ...mS('1h'), ...mS('1s') },
});

// ---------- Eksempel med mange konventioner (data/skabeloner/makker2.json) ----------
// Valgene følger modulerne nedenfor; hvor et felt ikke har et valg, der passer, står det som eget valg.
skabelon('makker2', {
  moduler: ['ff-gerber', 'transfer', 'ff-ogust', 'ff-1430', 'fjerde-farve', 'ff-overfoeringer', 'ff-ass', 'ff-flannery', 'ff-omvendt-minor',
    'ff-dont', 'ff-lebensohl', 'ff-michaels', 'splinter', 'ff-trial-bids', 'bekkasin', 'ff-two-over-one', 'ff-fast-arrival',
    'ff-staerke-genmeldinger', 'ff-revers', 'ff-genaabning', 'ff-doblinger', 'ff-revideret-omvendt-bergen', 'ff-2kl', 'ff-kravpas'],
  valg: { 1: 'b', 2: 'a', 3: 'a', 4: 'a', 5: 'a', 6: 'd', 7: 'a', 8: 'a', 9: 'a', 14: 'b', 15: 'a', 16: 'a', 17: 'd',
    18: 'd', 20: ['b', 'c', 'g'], 21: 'a', 23: 'a', 26: 'a', 27: 'a', 31: 'a', 30: 'c', 32: 'a', 34: 'a', 41: 'a', 42: 'a',
    44: 'b', 45: 'c', 46: 'c', 62: 'a', 71: 'a', 75: ['a', 'c'], 76: ['f'], 78: 'c', 82: 'b', 83: 'a', 86: 'a' },
  svar: {},
});
