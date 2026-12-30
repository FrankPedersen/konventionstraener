// Bygger systembygger/data/valg.json: felterne med strukturerede valg (SPEC-systembygger-valg.md og SPEC-systembygger-spoergsmaal.md).
// Hvert valg har label (formularen), kort (højst 35 tegn, til DBf-kortets rubrik), dok (forklaring til dokumentet),
// kortId (valgfrit, kort i data/kort/ til Bilag A og trænerlinks), type (farven i oversigtsarket) og udelukker
// (valg-id'er i samme felt, som ikke kan vælges sammen med dette), maal (når valget skrives på en anden linje end feltets), saet
// (konventionen, som udfylder de andre felter med samme mærke), aftale (metoden i data/modspilsaftaler.json) og ekstra
// (rubrikker, der følger af valget, når de er tomme: mindste antal kort og kunstig). Et nyt valgs korttekst oversættes i systembygger/data/engelsk.json.
// Et felt kan have valgfri (tæller ikke som mangel) og naar: [felt, valg, linje, ord], så det kun vises efter bestemte
// åbninger (eller når egen tekst i åbningens felt indeholder ordet), og svaret skrives på den linje.
// Nye valg lægges sidst i et felt, så gemte valg-id'er ikke flyttes. Et valg, der flyttes til et andet spørgsmål, erstattes af
// UD (bogstavet genbruges ikke), og det nye sted skrives i FLYTTET; logik.js flytter svarene i gemte systemer og filer.
// Typer: n naturlig/støtte, k krav/rundekrav, s specialaftale (alerteres), u sans/jævn, p spærrende/advarsel, d definition.
// Kør fra repoets rod:  node tools/bygge_systembygger_valg.mjs
import { writeFileSync } from 'node:fs';

const DEL = {
  1: 'Del 1: Grundsystem', 2: 'Del 2: Åbninger', 3: 'Del 3: Svar og genmeldinger', 4: 'Del 4: Konkurrence og forsvar', 5: 'Del 5: Slem og modspil',
};
const SEKTION = { 1: 'Åbningsmeldinger', 2: 'Svarmeldinger', 3: 'Genmeldinger, konventioner og slem', 4: 'Konkurrerende meldinger og doblinger', 5: 'Indmeldinger og forsvar mod 1NT og spær', 6: 'Udspil og markeringer' };
// Spørgsmålet, som feltet stilles med på siden.
const SPOERGSMAAL = {
  1: 'Hvor mange kort lover 1♥ og 1♠?', 2: 'Hvor stærk er en åbning på 1-trinnet?', 57: 'Hvad viser 1♣?', 58: 'Hvad viser 1♦?',
  3: 'Hvor stærk er jeres 1NT?', 4: 'Kan 1NT have en 5-korts farve?', 5: 'Hvad viser 2♣?', 6: 'Hvad viser 2♦?', 7: 'Hvad viser 2♥?', 8: 'Hvad viser 2♠?', 9: 'Hvad viser 2NT?',
  10: 'Hvor god er farven i en spærreåbning?', 11: 'Hvad viser 3NT?', 12: 'Hvad viser 4♣ og 4♦?',
  13: 'Hvad viser et spring til 2♥ eller 2♠ over 1♣ og 1♦?', 14: 'Er 1NT krav, når makker åbner 1♥ eller 1♠?', 15: 'Hvor mange trumf lover et løft til 2♥ eller 2♠?',
  16: 'Hvor langt er en ny farve på 2-trinnet krav?', 17: 'Hvad viser 2NT, når makker åbner 1♥ eller 1♠?', 18: 'Hvad viser 3♣ og 3♦ over 1♥ og 1♠?', 19: 'Hvad viser 3NT over 1♥ og 1♠?',
  20: 'Hvilke svar bruger I på 1NT?', 21: 'Hvad viser svarene på den stærke 2♣?', 22: 'Hvilke svar bruger I på 2NT?', 23: 'Hvad viser løft til 2 og 3 i makkers minor?',
  59: 'Hvad viser svarene på 1♣?', 60: 'Hvad viser svarene på 1♦?', 24: 'Hvad bruger svarer, når åbner genmelder 1NT?', 25: 'Er svarers nye farve krav?', 26: 'Er den 4. farve krav?',
  27: 'Hvordan spørger I om esser?', 28: 'Hvad viser 2♣, når makker åbner 1♥ eller 1♠ i 3. eller 4. hånd?', 29: 'Springer åbner med 4 trumf efter en overføring?',
  30: 'Hvad gælder efter åbners 2NT-genmelding?', 31: 'Spiller I splinter?', 32: 'Er åbners revers krav?', 33: 'Spiller I Smolen?',
  34: 'Hvad viser svarers dobling efter en indmelding?', 35: 'Hvad bruger I, når modstanderne dobler makkers åbning?', 36: 'Hvad bruger I, når modstanderne melder ind over jeres 1NT?',
  37: 'Hvad viser en redobling?', 38: 'Hvad gælder, når modstanderne melder 1NT ind?', 39: 'Er en ny farve på 2-trinnet krav efter en indmelding?', 40: 'Hvad bruger I, når modstanderne viser begge minor med 2NT?',
  41: 'Spiller I støttedobling?', 42: 'Hvordan viser I to farver?', 43: 'Spiller I Leaping Michaels?', 44: 'Hvad viser en dobling af modstandernes 1NT?', 45: 'Hvad viser 2♣ over modstandernes 1NT?',
  46: 'Hvad viser 2♦ over modstandernes 1NT?', 47: 'Hvor stærk er jeres 1NT-indmelding?', 48: 'Er spring i en ny farve svage?', 49: 'Hvad viser 2NT over en svag 2-åbning?', 50: 'Spiller I fit-spring?',
  61: 'Hvad gælder efter jeres 1NT-indmelding?', 62: 'Hvor stærk er 1NT i 4. hånd?', 63: 'Hvad viser et spring i minor?', 64: 'Hvad bruger I mod Multi 2♦?', 65: 'Hvad bruger I mod svage 3- og 4-åbninger?',
  51: 'Hvad er jeres udspil mod sans?', 52: 'Hvad er jeres udspil mod farve?', 53: 'Hvad viser det første afkast mod sans?', 54: 'Hvad viser det første afkast mod farve?',
  55: 'Hvordan viser I antallet af kort?', 56: 'Viser I farvepræference?', 66: 'Hvad bruger I til farveskift?',
  67: 'Hvilket kort er udspillet fra to honnører i træk?', 68: 'Hvordan kalder I på makkers udspil?', 69: 'Hvad viser jeres kort i spilførers første farve?', 70: 'Hvad gælder for udspil senere i spillet?',
  71: 'Hvad viser 2NT efter makkers svage 2-åbning?', 72: 'Hvad viser svarene på Multi 2♦?', 73: 'Hvad viser svarene på Muiderberg?', 74: 'Hvilke andre slemkonventioner bruger I?',
  75: 'Hvilke andre konventioner bruger I efter 1♥ og 1♠?', 76: 'Hvilke andre doblinger bruger I efter jeres egen åbning?', 77: 'Hvordan svarer I på makkers indmelding?',
  78: 'Hvad viser 2♥, 2♠ og 2NT over modstandernes 1NT?', 79: 'Hvad viser åbners 2♥ efter 2♣ og 2♦?', 80: 'Hvad viser en indmelding på 1-trinnet?',
  81: 'Hvad viser et spring til 3 i en ny farve over 1♣ og 1♦?', 82: 'Hvad viser et løft til 3♥ eller 3♠?', 83: 'Hvad bruger I, når makker dobler en svag 2-åbning?', 84: 'Hvad bruger I mod en stærk, kunstig 1♣?',
  85: 'Hvilke svar bruger I efter en indmelding over makkers åbning?', 86: 'Hvad viser svarene på Flannery?', 87: 'Hvad viser svarene på Ekren?', 88: 'Hvad bruger svarer, når de tre første meldinger er på 1-trinnet?',
  89: 'Hvilke andre doblinger bruger I, når modstanderne har åbnet?', 90: 'Hvad viser 1♦, når makker åbner 1♣?', 91: 'Hvad bruger svarer efter 1♥ eller 1♠, 1NT og 2 i en minor?',
  92: 'Hvad bruger I, når modstanderne viser to farver med 2 i jeres major?', 93: 'Hvad bruger I, når modstanderne dobler makkers svage 2-åbning?', 94: 'Hvad bruger I, når modstanderne dobler jeres 1NT?',
  95: 'Hvilke andre tofarvede indmeldinger og overmeldinger bruger I?', 96: 'Hvor stærk er jeres oplysningsdobling?', 97: 'Hvor højt er jeres dobling negativ?',
  98: 'Hvad er jeres udspil i makkers farve?', 99: 'Hvilke særlige udspil bruger I?',
};
// Flyttede valg: det gamle id og stederne, hvor aftalen nu kan vælges.
const FLYTTET = {
  v59b: ['v23d'], v60b: ['v23d'], v24e: ['v88a'], v74f: ['v81a'], v75d: ['v30c'], v75e: ['v13c', 'v18e', 'v81b'], v75f: ['v23c', 'v82c'],
  v76a: ['v89a'], v76c: ['v89b'], v76d: ['v89c'], v76e: ['v89d'], v77c: ['v35c'], v77d: ['v85c'], v77e: ['v83a'], v77f: ['v84a'],
};
const UD = null;
const felter = [];
let nr = 0;
const F = (sek, titel, maal, del, valg, o = {}) => {
  nr++;
  felter.push({
    id: `v${String(nr).padStart(2, '0')}`, nr, sektion: sek, sektionsnavn: SEKTION[sek], rubrik: titel, spoergsmaal: SPOERGSMAAL[nr], maal, dokumentdel: DEL[del], multi: !!o.multi, ...(o.valgfri ? { valgfri: true } : {}), ...(o.naar ? { naar: o.naar } : {}),
    valg: valg.map((o, i) => [o, String.fromCharCode(97 + i)]).filter(([o]) => o !== UD).map(([[label, kort, dok, x = {}], id]) => ({ id, label, kort, dok, type: x.t || 'n', ...(x.k ? { kortId: x.k } : {}), ...(x.x?.length ? { udelukker: x.x } : {}), ...(x.m ? { maal: x.m } : {}), ...(x.s ? { saet: x.s } : {}), ...(x.a ? { aftale: x.a } : {}) })),
  });
};
const JN = (ja, jak, jad, nej, nejk, nejd, x = {}) => [[ja, jak, jad, x.ja || {}], [nej, nejk, nejd, x.nej || {}]];

// ---------- Sektion 1: Åbningsmeldinger ----------
F(1, 'Åbningssystem på 1-trinnet', 'grundsystem', 1, [
  ['5-korts major og bedste minor', '5-korts major, bedste minor', 'Parret spiller 5-korts major. 1♥ og 1♠ lover mindst 5 kort; uden 5-korts major åbnes den bedste minor.'],
  ['5-korts major med 2-over-1', '5-korts major, 2-over-1', 'Parret spiller 5-korts major, og ny farve på 2-trinnet over makkers 1♥/1♠ er udgangskrav eller rundekrav (se felt 16).', { k: 'ff-two-over-one' }],
  ['4-korts major (standard)', '4-korts major (standard)', 'Parret åbner 1♥ og 1♠ med 4 kort eller flere i majoren.'],
]);
F(1, 'Mindste styrke for åbning på 1-trinnet', 'grundsystem', 1, [
  ['12 hp som fast regel', '12 hp', 'En åbning på 1-trinnet kræver normalt mindst 12 hp.'],
  ['11 hp med god fordeling', '11 hp med god fordeling', 'Med 11 hp åbnes kun, når hånden har god fordeling eller gode farver.'],
  ['10 hp med meget god fordeling (aggressiv)', '10 hp, god fordeling (aggressiv)', 'Aggressiv stil: åbning også med 10 hp, når fordelingen er meget god.'],
]);
F(1, 'Styrke i 1NT-åbning', 'aab-1nt-besk', 2, [
  ['15–17 hp', '1NT: 15–17 hp', '1NT viser en jævn hånd med 15–17 hp.', { t: 'u' }],
  ['12–14 hp', '1NT: 12–14 hp', '1NT viser en jævn hånd med 12–14 hp.', { t: 'u' }],
  ['14–16 hp', '1NT: 14–16 hp', '1NT viser en jævn hånd med 14–16 hp.', { t: 'u' }],
  ['12–14 hp uden for zonen, 15–17 hp i zonen', '1NT: 12–14 UZ, 15–17 IZ', '1NT er svagt (12–14 hp), når parret ikke er i zonen (UZ), og stærkt (15–17 hp), når parret er i zonen (IZ).', { t: 'u' }],
  ['14 gode til 17 hp', '1NT: 14+–17 hp', '1NT viser en jævn hånd med 14 gode til 17 hp.', { t: 'u' }],
]);
F(1, '5-korts farve i 1NT-åbning', 'aab-1nt-besk', 2, [
  ['Ja, også 5-korts major', '1NT kan have 5-korts major', 'En jævn hånd med 5-korts major (5-3-3-2) kan åbnes 1NT.', { t: 'u' }],
  ['Nej, 5-korts major åbnes i farven', '1NT: ikke 5-korts major', 'En 5-korts major åbnes i farven og ikke 1NT.', { t: 'u' }],
  ['Kun med 5-korts minor', '1NT: kun 5-korts minor', '1NT kan indeholde en 5-korts minor, men ikke en 5-korts major.', { t: 'u' }],
]);
F(1, 'Betydning af 2♣-åbning', 'aab-2c-besk', 2, [
  ['Kunstig og stærk, udgangskrav', '2♣: kunstig, stærk, krav', '2♣ er kunstig og stærk og er krav til udgang. Svar og fortsættelse beskrives under felt 21.', { t: 'k' }],
  ['Kunstig: 9 stik i major, 10 i minor', '2♣: 9 stik i major, 10 i minor', '2♣ er kunstig og lover 9 sikre stik med major som trumf eller 10 sikre stik med minor som trumf.', { t: 'k' }],
  ['Naturlig og svag, 6-korts klør', '2♣: naturlig, svag, 6 klør', '2♣ er en naturlig, svag åbning med en 6-korts klørfarve.', { t: 'p' }],
  ['Benjamin: stærk og krav, 2♦ er stærkest', '2♣: Benjamin, stærk, krav', '2♣ er stærk og krav: 17–24 hp med en lang farve eller jævn 21–22 hp med en 5-farve. 2♦ er det negative svar (Benjamin, se kortet).', { t: 's', k: 'benjamin', s: 'benjamin' }],
]);
F(1, 'Betydning af 2♦-åbning', 'aab-2d-besk', 2, [
  ['Multi 2♦: svag to i en major', 'Multi: svag to i en major', '2♦ viser en 6-korts farve i hjerter eller spar med 5–10 hp (Multi 2♦, se kortet).', { t: 's', k: 'multi-2ru' }],
  ['Svag to i ruder', '2♦: svag to, 6-korts ruder', '2♦ er en naturlig, svag åbning med en 6-korts ruderfarve.', { t: 'p' }],
  ['Ekren: begge major, 6–10 hp', 'Ekren: begge major, 6–10 hp', '2♦ viser 6–10 hp og mindst 4-4 i majorfarverne (Ekren, se kortet).', { t: 's', k: 'ekren-2ru' }],
  ['Flannery: 5♥ og 4♠, 11–15 hp', 'Flannery: 5♥ og 4♠, 11–15 hp', '2♦ viser præcis 5 hjerter og 4 spar med 11–15 hp (Flannery, se kortet).', { t: 's', k: 'ff-flannery' }],
  ['Benjamin: kunstig og stærkest, udgangskrav', '2♦: Benjamin, 23+ hp, udgangskrav', '2♦ er kunstig, den stærkeste åbning og krav til udgang (Benjamin, se kortet).', { t: 's', k: 'benjamin', s: 'benjamin' }],
  ['Jævn hånd med 18–19 hp', '2♦: 18–19 hp, jævn', '2♦ er kunstig og viser en jævn hånd med 18–19 hp.', { t: 's' }],
]);
const toer = (m, navn) => [
  ['Svag to: 6-korts farve, 5–10 hp', `2${m}: svag to, 6-korts farve`, `2${m} er en svag åbning med en 6-korts ${navn} og 5–10 hp.`, { t: 'p' }],
  ['Muiderberg: 5 i majoren og 4+ i en minor', `Muiderberg: 5${m} og 4+ minor`, `2${m} viser en femfarve i ${navn} og mindst fire kort i en ukendt minor med ca. 5–10 hp (Muiderberg, se kortet).`, { t: 's', k: 'muiderberg' }],
  ['Stærk to (Acol): omkring 8 stik', `2${m}: stærk to (Acol), ca. 8 stik`, `2${m} er en stærk åbning (Acol-to) med omkring 8 spillestik og krav i én runde.`, { t: 'k' }],
  ['Svag to: mindst 5-korts farve', `2${m}: svag to, 5+ kort`, `2${m} er en svag åbning med mindst en 5-korts ${navn}.`, { t: 'p' }],
];
F(1, 'Betydning af 2♥-åbning', 'aab-2h-besk', 2, [...toer('♥', 'hjerterfarve'),
  ['Begge major, 5–10 hp', '2♥: begge major, 5–10 hp', '2♥ viser begge majorfarver, mindst 5-4, med 5–10 hp.', { t: 's' }]]);
F(1, 'Betydning af 2♠-åbning', 'aab-2s-besk', 2, toer('♠', 'sparfarve'));
F(1, 'Betydning af 2NT-åbning', 'aab-2nt-besk', 2, [
  ['20–21 hp, jævn', '2NT: 20–21 hp, jævn', '2NT viser en jævn hånd med 20–21 hp.', { t: 'u' }],
  ['21–22 hp, jævn', '2NT: 21–22 hp, jævn', '2NT viser en jævn hånd med 21–22 hp.', { t: 'u' }],
  ['22–24 hp, jævn', '2NT: 22–24 hp, jævn', '2NT viser en jævn hånd med 22–24 hp.', { t: 'u' }],
  ['Begge minor, svag (5-5)', '2NT: begge minor, svag', '2NT viser en svag hånd med mindst 5-5 i minorfarverne.', { t: 'p' }],
  ['Spær med relæ: mindst syv klør', '2NT: spær med relæ, 7+ klør', '2NT er en spærreåbning med mindst syv klør og to af de tre øverste honnører (spær med relæ, se kortet).', { t: 's', k: 'spaer-relae', s: 'relae' }],
]);
F(1, 'Farvekvalitet ved spærreåbning', 'aab-3c-besk', 2, [
  ['God farve: 2 af de 3 øverste honnører', 'God farve: 2 af 3 øverste honnører', 'En spærreåbning kræver en god farve: mindst to af de tre øverste honnører.', { t: 'p' }],
  ['Disciplineret i zonen, aggressiv uden for', 'Disciplineret IZ, aggressiv UZ', 'Spærreåbninger er disciplinerede i zonen (IZ) og mere aggressive uden for zonen (UZ).', { t: 'p' }],
  ['Aggressiv: farven kan mangle topfigurer', 'Aggressiv: kan mangle topfigurer', 'Aggressiv stil: en spærreåbning kan have en farve uden de øverste honnører.', { t: 'p' }],
  ['Spær med relæ: åbningen viser farven over', 'Spær med relæ: farven over', '3♣ viser ruder, 3♦ hjerter og 3♥ spar, alle med mindst syv kort og to af de tre øverste honnører (spær med relæ, se kortet).', { t: 's', k: 'spaer-relae', s: 'relae' }],
]);
F(1, 'Betydning af 3NT-åbning', 'aab-3nt-besk', 2, [
  ['Gambling: lang solid minor', '3NT: gambling, lang minor', '3NT viser en lang, solid minor uden honnører uden for farven (gambling eller gående minor, se kortet).', { t: 'p', k: 'gaaende-minor' }],
  ['Naturlig: jævn, 25–27 hp', '3NT: jævn, 25–27 hp', '3NT viser en jævn hånd med 25–27 hp.', { t: 'u' }],
]);
F(1, 'Namyats (4♣- og 4♦-åbning)', 'aab-4c-besk', 2, JN(
  'Ja: 4♣ = stærk 4♥, 4♦ = stærk 4♠', 'Namyats: 4♣ = 4♥, 4♦ = 4♠', '4♣ viser en stærk 4♥-åbning og 4♦ en stærk 4♠-åbning (Namyats).', 'Nej: naturlige spærreåbninger', '4♣/4♦: naturlige spærreåbninger', '4♣ og 4♦ er naturlige spærreåbninger.', { ja: { t: 's', k: 'namyats' }, nej: { t: 'p' } }));

// ---------- Sektion 2: Svarmeldinger ----------
F(2, 'Spring til 2♥/2♠ over 1♣/1♦', 'aab-1c-svar', 3, [
  ['Stærkt spring: 16+ hp, krav', 'Spring i ny farve: 16+ hp, krav', 'Et spring i en ny farve over 1♣/1♦ viser en stærk hånd (ca. 16+ hp) og er krav.', { t: 'k' }],
  ['Svagt spring: 6-korts farve, 5–7 hp', 'Spring i ny farve: svagt, 6-korts', 'Et spring i en ny farve over 1♣/1♦ er svagt og viser en 6-korts farve med 5–7 hp.', { t: 'p' }],
  ['Svagt springskift: 6-korts farve, 0–5 hp', 'Spring til 2: seksfarve, 0–5 hp', 'Et spring til 2 i en ny farve viser en seksfarve og 0–5 hp (svagt springskift, se kortet).', { t: 's', k: 'svagt-springskift', s: 'springskift' }],
  ['Invit: 6-korts farve', 'Spring i ny farve: invit, 6-korts', 'Et spring i en ny farve over 1♣/1♦ er en invit med en 6-korts farve.', { t: 'n' }],
]);
F(2, '1NT som svar på 1♥/1♠', 'aab-1h-svar', 3, [
  ['Halvkrav: åbner passer kun med minimum', '1NT: halvkrav', '1NT er halvkrav: åbner passer kun med en minimumshånd uden anden melding.', { t: 'k' }],
  ['Krav i én runde (forcing 1NT)', '1NT: krav i én runde', '1NT er krav i én runde, og åbner må ikke passe.', { t: 'k' }],
  ['Ikke krav: 6–9 hp', '1NT: ikke krav, 6–9 hp', '1NT er naturligt og ikke krav med ca. 6–9 hp.', { t: 'u' }],
]);
F(2, 'Støtte til makkers major på 2-trinnet', 'aab-1h-svar', 3, [
  ['Mindst 3 trumf', 'Løft til 2M: mindst 3 trumf', 'Et løft af makkers major til 2-trinnet lover mindst 3 trumf.'],
  ['Mindst 4 trumf', 'Løft til 2M: mindst 4 trumf', 'Et løft af makkers major til 2-trinnet lover mindst 4 trumf.'],
]);
F(2, '2-over-1', 'aab-1h-svar', 3, [
  ['Udgangskrav: 13+ hp', '2-over-1: udgangskrav, 13+ hp', 'Ny farve på 2-trinnet over 1♥/1♠ viser 13+ hp og er udgangskrav (som i Makker 2-aftalen).', { t: 'k', k: 'ff-two-over-one' }],
  ['Rundekrav: ca. 10+ hp', '2-over-1: rundekrav, ca. 10+ hp', 'Ny farve på 2-trinnet over 1♥/1♠ viser ca. 10+ hp og er rundekrav, men ikke udgangskrav.', { t: 'k' }],
]);
F(2, '2NT som svar på 1♥/1♠', 'aab-1h-svar', 3, [
  ['Jacoby 2NT: udgangskrav, 4+ trumf', '2NT: Jacoby, 4+ trumf, krav', '2NT viser 4+ trumf og udgangskrav; åbner beskriver sin hånd med ét bud (Jacoby 2NT, se kortet).', { t: 's', k: 'jacoby-2nt' }],
  ['Naturlig invit: 11–12 hp, jævn', '2NT: naturlig invit, 11–12 hp', '2NT er naturligt og inviterende med 11–12 hp og jævn fordeling.', { t: 'u' }],
  ['Naturlig invit: 10–12 hp uden 5-farve', '2NT: naturlig invit, 10–12 hp', '2NT er inviterende til udgang med 10–12 hp uden 5-farve (Dansk Bridge Standard).', { t: 'u' }],
  ['Bekkasin 2NT: 13+ sp, 4+ trumf', '2NT: Bekkasin, 13+ sp, 4+ trumf', '2NT viser 13+ støttepoint og 4+ trumf; åbner viser minimum, tillæg og eventuel korthed, og svarer er kaptajn (Bekkasin, se kortet).', { t: 's', k: 'bekkasin' }],
  ['Stenberg 2NT: udgangskrav, 4+ trumf', '2NT: Stenberg, 4+ trumf, krav', '2NT viser åbningsstyrke og 4+ trumf og er udgangskrav (Stenberg, den svenske variant af Jacoby 2NT, se kortet).', { t: 's', k: 'stenberg-2nt' }],
  ['Invit eller bedre: 10+ hp, 4+ trumf', '2NT: invit+, 10+ hp, 4+ trumf', '2NT viser mindst 10 point og 4+ trumf, inviterende eller stærkere; meldingen er krav til 3 i majoren.', { t: 's' }],
  ['Steens 2NT: 13+ hp, 4+ trumf, kortfarven først', '2NT: Steens, 13+ hp, 4+ trumf', '2NT viser mindst fire trumf og 13+ hp og er udgangskrav; åbner viser en kortfarve først, uanset styrke (Steens 2NT, se kortet).', { t: 's', k: 'steens-2nt' }],
]);
F(2, 'Spring til 3♣/3♦ over 1♥/1♠', 'aab-1s-svar', 3, [
  ['Bergen: 3♣ konstruktiv, 3♦ invit', 'Bergen: 3♣ konstruktiv, 3♦ invit', 'Med 4+ trumf viser 3♣ en konstruktiv støtte og 3♦ en inviterende støtte (Bergen, se kortet).', { t: 's', k: 'bergen' }],
  ['Omvendt Bergen: 3♦ = 7–10, 3♣ = 10–11', 'Omvendt Bergen: 3♦ 7–10, 3♣ 10–11', 'Med 4+ trumf viser 3♦ 7–10 støttepoint og 3♣ 10–11 støttepoint (Omvendt Bergen, se kortet).', { t: 's', k: 'omvendt-bergen' }],
  ['Naturlig: 6-korts farve, invit', '3♣/3♦: naturlig, 6-korts, invit', '3♣ og 3♦ er naturlige og inviterende med en 6-korts farve.', { t: 'n' }],
  ['Revideret omvendt Bergen: 3♣ = 3 trumf, 3♦ = 4+', 'Rev. omv. Bergen: 3♣ 3 tr., 3♦ 4+', '3♣ og 3♦ viser begge 10–12 støttepoint: 3♣ med præcis 3 trumf og 3♦ med 4+ (Revideret omvendt Bergen, se kortet).', { t: 's', k: 'ff-revideret-omvendt-bergen' }],
  ['Svagt springskift: syvfarve, 0–5 hp', '3♣/3♦: syvfarve, 0–5 hp', '3♣ og 3♦ viser en syvfarve og 0–5 hp (svagt springskift, se kortet).', { t: 's', k: 'svagt-springskift', s: 'springskift' }],
  ['Kun 3♦ er kunstig: invit med 4 trumf', '3♦: invit, 4+ trumf', '3♦ er kunstig og viser en inviterende støtte til majoren med mindst 4 trumf.', { t: 's' }],
]);
F(2, '3NT som svar på 1♥/1♠', 'aab-1s-svar', 3, [
  ['13–15 hp, jævn, højst doubleton i makkers farve', '3NT: 13–15 hp, jævn', '3NT viser en jævn hånd med 13–15 hp og højst doubleton i makkers major.', { t: 'u' }],
  ['12–14 hp, jævn, højst doubleton i makkers farve', '3NT: 12–14 hp, jævn', '3NT viser en jævn hånd med 12–14 hp og højst doubleton i makkers major.', { t: 'u' }],
]);
F(2, 'Svar på 1NT-åbning', 'aab-1nt-svar', 3, [
  ['Stayman (2♣)', 'Stayman (2♣)', '2♣ er Stayman og spørger efter en 4-korts major.', { t: 's', k: 'stayman', x: ['b', 'h'] }],
  ['Amerikansk Stayman (2♣)', 'Amerikansk Stayman (2♣)', '2♣ er Amerikansk Stayman (ASS) og undersøger åbners hele majorfordeling.', { t: 's', k: 'ff-ass', x: ['a', 'h'] }],
  ['Jacoby-overføring (2♦/2♥)', 'Jacoby-overføring (2♦/2♥)', '2♦ og 2♥ er overføringer til henholdsvis ♥ og ♠.', { t: 's', k: 'transfer' }],
  ['Overføring til minor (2♠/2NT)', 'Overføring til minor (2♠/2NT)', '2♠ er relæ til 3♣, og 2NT er relæ til 3♦ (overføring til minor).', { t: 's', x: ['e', 'l', 'm'] }],
  ['Minor Stayman (2♠)', 'Minor Stayman (2♠)', '2♠ spørger efter en 4-korts minor (Minor Stayman).', { t: 's', x: ['d', 'l', 'm'] }],
  ['Texas-overføring (4♦/4♥)', 'Texas-overføring (4♦/4♥)', '4♦ og 4♥ er overføringer til henholdsvis 4♥ og 4♠ (Texas).', { t: 's', k: 'texas' }],
  ['Gerber (4♣)', 'Gerber (4♣)', '4♣ er Gerber og spørger efter esser.', { t: 'd', k: 'ff-gerber' }],
  ['Marionet Stayman, dansk version (2♣)', 'Marionet Stayman (2♣)', '2♣ viser en eller to 4-farver i major og mindst 9 hp, og åbner svarer altid 2♦ (Marionet Stayman, dansk version, se kortet).', { t: 's', k: 'marionet-stayman-dk', x: ['a', 'b', 'j', 'k'] }],
  ['Puppet Stayman (3♣)', 'Puppet Stayman (3♣)', '3♣ er udgangskrav og spørger efter åbners 5-korts major (Puppet Stayman, se kortet).', { t: 's', k: 'marionet-stayman', x: ['l'] }],
  ['Garbage Stayman: svag hånd med begge major', 'Garbage Stayman', 'Med en svag hånd med begge major og mindst fire ruder melder svarer 2♣ og passer åbners svar (se kortet).', { t: 's', k: 'garbage-stayman', x: ['h'] }],
  ['Invit med 5-farve efter Stayman', '2♣ og 2M: invit med 5-4', 'Med 5-4 i major og 8–9 hp melder svarer femfarven på 2-trinnet efter 2♣ og 2♦. Meldingen er en invit (se kortet).', { t: 'n', k: 'stayman-invit', x: ['h'] }],
  ['Svage overføringer til minor (2♠ til klør, 3♣ til ruder)', 'Svagt til minor (2♠ = ♣, 3♣ = ♦)', '2♠ er overføring til klør og 3♣ til ruder, begge med en svag hånd og mindst seks kort (se kortet).', { t: 's', k: 'ff-overfoeringer', x: ['d', 'e', 'i', 'm'] }],
  ['2♠ viser klør eller spørger om styrken, 2NT viser ruder', '2♠: klør el. invit, 2NT: ruder', '2♠ viser klør eller en jævn hånd, der spørger, om åbner har minimum eller maksimum, og 2NT viser ruder.', { t: 's', x: ['d', 'e', 'l'] }],
  ['3♦ viser begge minor: 5-5 og udgangskrav', '3♦: 5-5 i minor, udgangskrav', '3♦ viser mindst 5-5 i minorfarverne og er udgangskrav.', { t: 's' }],
  ['3♥ og 3♠ viser korthed i farven', '3♥/3♠: korthed', '3♥ og 3♠ viser korthed i den meldte major.', { t: 's' }],
  ['Sydafrikansk Texas (4♣ = ♥, 4♦ = ♠)', 'Sydafrikansk Texas (4♣/4♦)', '4♣ er overføring til 4♥, og 4♦ er overføring til 4♠.', { t: 's', x: ['f', 'g'] }],
], { multi: true });
F(2, 'Svar på stærk 2♣-åbning', 'aab-2c-svar', 3, [
  ['2♦ er afventende, andre svar viser en farve', '2♦ afventende (relæ)', '2♦ er afventende (relæ), og andre svar viser en naturlig farve.', { t: 'k', k: 'ff-2kl' }],
  ['Kontrolsvar: es = 2, konge = 1', '2♣: kontrolsvar (es 2, konge 1)', 'Svarer tæller kontroller (es = 2, konge = 1): 2♦ 0–1, 2♥ 2, 2♠ 3, 2NT 4, 3♣ 5+ (se kortet).', { t: 's', k: 'forslag-2kl-kontrolsvar' }],
  ['Pointsvar: 2♦ 0–3, 2♥ 4–6, 2♠ 7–9, 2NT 10+', '2♣: pointsvar i trin', 'Svarer viser styrken i trin: 2♦ 0–3 hp, 2♥ 4–6, 2♠ 7–9 og 2NT 10+ (sjælden variant, se kortet).', { t: 's', k: 'pointsvar-2kl' }],
  ['Benjamin: 2♦ er negativt, 0–7 hp', '2♦: negativt, 0–7 hp', '2♦ er det negative svar på 2♣ og viser 0–7 hp (Benjamin, se kortet).', { t: 's', k: 'benjamin', s: 'benjamin' }],
  ['2♥ er negativt, og 2♦ er afventende', '2♦ afventende, 2♥ negativt', '2♥ er det negative svar, og 2♦ er afventende uden øvre grænse.', { t: 'k' }],
]);
F(2, 'Svar på 2NT-åbning', 'aab-2nt-svar', 3, [
  ['Stayman (3♣)', '2NT: Stayman (3♣)', '3♣ er Stayman og spørger efter en 4-korts major.', { t: 's', k: 'stayman', x: ['b', 'f'] }],
  ['Puppet Stayman (3♣)', '2NT: Puppet Stayman (3♣)', '3♣ er Puppet Stayman og spørger efter åbners major.', { t: 's', k: 'marionet-stayman', x: ['a', 'f'] }],
  ['Jacoby-overføring (3♦/3♥)', '2NT: overføring (3♦/3♥)', '3♦ og 3♥ er overføringer til henholdsvis ♥ og ♠.', { t: 's', k: 'transfer' }],
  ['Texas-overføring (4♦/4♥)', '2NT: Texas (4♦/4♥)', '4♦ og 4♥ er overføringer til henholdsvis 4♥ og 4♠ (Texas).', { t: 's', k: 'texas' }],
  ['Gerber (4♣)', '2NT: Gerber (4♣)', '4♣ er Gerber og spørger efter esser.', { t: 'd', k: 'ff-gerber' }],
  // Sidst, så de gemte valg-id'er a–e ikke flyttes.
  ['Amerikansk Stayman (3♣)', '2NT: AM Stayman (3♣)', '3♣ er amerikansk Stayman (ASS) og undersøger åbners majorfarver.', { t: 's', x: ['a', 'b'] }],
  ['3♠: slemforsøg med en eller to minorfarver', '2NT: 3♠ = slemforsøg i minor', '3♠ viser en hånd med slemambitioner og en eller to minorfarver.', { t: 's' }],
], { multi: true });
F(2, 'Løft i makkers minor', 'aab-1d-svar', 3, [
  ['Omvendt minor: 2 er stærk, 3 er spærrende', 'Omvendt minor: 2 stærk, 3 spær', '2 i åbningsfarven er stærk støtte (10+ støttepoint), og 3 i farven er spærrende (6–9 støttepoint). En 4-farve i major meldes først.', { t: 's', k: 'ff-omvendt-minor' }],
  ['Naturligt: 2 viser 6–9 hp, 3 er invit', 'Minor: 2 = 6–9, 3 = invit', 'Et løft til 2 i åbningsfarven viser 6–9 hp, og 3 i farven er inviterende.', { t: 'n' }],
  ['Svag springstøtte: 3 viser 5 trumf og 0–5 hp', 'Minor: 3 = 5 trumf, 0–5 hp', '3 i makkers minor viser mindst fem trumf og 0–5 hp (svag springstøtte, se kortet).', { t: 's', k: 'svag-springstoette', s: 'springstoette' }],
  ['Naturligt: 2 viser 6–10 hp', 'Minor: 2 = 6–10', 'Et løft til 2 i åbningsfarven viser støtte og 6–10 hp.', { t: 'n' }],
  ['Omvendt minor, og 3 er mixed raise', 'Minor: 2 stærk, 3 mixed raise', '2 i åbningsfarven er stærk støtte, og 3 i farven er en mixed raise: god støtte, men mindre end en invit.', { t: 's' }],
]);

// ---------- Sektion 3: Genmeldinger, konventioner og slem ----------
F(3, 'Efter åbners 1NT-genmelding', 'aab-1d-videre', 3, [
  ['XY-sans: 2♣ invit, 2♦ udgangskrav', 'XY-sans: 2♣ invit, 2♦ krav', '2♣ er relæ til 2♦ med en invitationshånd (10–12 hp), og 2♦ er udgangskrav (12+ hp) (se kortet).', { t: 's', k: 'xy-sans' }],
  ['New Minor Forcing: umeldt minor', 'New Minor Forcing', 'Den umeldte minor er kunstig og krav (New Minor Forcing).', { t: 's' }],
  ['Checkback Stayman: 2♣ invit eller mere', 'Checkback Stayman (2♣)', '2♣ er Checkback Stayman og viser mindst invit.', { t: 's' }],
  ['Naturlige meldinger', 'Efter 1NT-genmelding: naturligt', 'Meldingerne efter åbners 1NT-genmelding er naturlige.', { t: 'n' }],
  UD,
]);
F(3, 'Svarers nye farve efter åbners genmelding', 'aab-1h-videre', 3, [
  ['Rundekrav', 'Svarers nye farve: rundekrav', 'Svarers nye farve efter åbners genmelding er rundekrav.', { t: 'k' }],
  ['Ikke krav, naturlig', 'Svarers nye farve: ikke krav', 'Svarers nye farve efter åbners genmelding er naturlig og ikke krav.', { t: 'n' }],
]);
F(3, '4. farve krav', 'aab-1s-videre', 3, JN(
  'Ja: kunstig krav', '4. farve: kunstig krav', 'Den fjerde, umeldte farve er kunstig og krav: rundekrav på 2-trinnet og udgangskrav på 3-trinnet (se kortet).', 'Nej: naturlig farve', '4. farve: naturlig', 'Den fjerde farve er naturlig.', { ja: { t: 'k', k: 'fjerde-farve' }, nej: { t: 'n' } }));
F(3, 'Esspørgsmål (Blackwood)', 'slemkonventioner', 5, [
  ['RKCB 1430 (5 nøglekort)', 'RKCB 1430', 'Esspørgsmål med 5 nøglekort efter RKCB 1430: 5♣ viser 1 eller 4, 5♦ viser 3 eller 0.', { t: 'd', k: '1430' }],
  ['RKCB 0314 (5 nøglekort)', 'RKCB 0314', 'Esspørgsmål med 5 nøglekort efter RKCB 0314: 5♣ viser 0 eller 3, 5♦ viser 1 eller 4.', { t: 'd' }],
  ['Almindelig Blackwood (4 esser)', 'Blackwood (4 esser)', '4NT spørger efter de 4 esser.', { t: 'd', k: 'blackwood' }],
]);
F(3, 'Drury efter majoråbning i 3. og 4. hånd', 'aab-1h-forhaand', 3, [
  ['Omvendt Drury (Omvendt Toronto): 2♣ = 3+ trumf', 'Omvendt Drury (2♣)', '2♣ viser 3+ trumf og en inviterende hånd (omvendt Drury, se kortet).', { t: 's', k: 'omvendt-drury' }],
  ['2-vejs Drury: 2♣ = 3 trumf, 2♦ = 4 trumf', '2-vejs Drury (2♣/2♦)', '2♣ viser 3 trumf, og 2♦ viser 4 trumf (2-vejs Drury).', { t: 's' }],
  ['Nej: naturlig 2♣', 'Ingen Drury', '2♣ er naturligt.', { t: 'n' }],
  ['Toronto: 2♣ viser 10–11 hp og støtte', 'Toronto (2♣)', 'Når svarer har passet på forhånd, viser 2♣ 10–11 hp og trumfstøtte. Åbner gentager majoren med et minimum (Toronto).', { t: 's' }],
]);
F(3, 'Overtagelse af overføring efter 1NT', 'aab-1nt-videre', 3, JN(
  'Ja: med 4 trumf og maksimum', 'Overtagelse: 4 trumf og max', 'Med 4-korts støtte og maksimum springes der til 3-trinnet i den overførte major (overtagelse).', 'Nej: altid simpel gennemførsel', 'Altid simpel gennemførsel', 'Overføringen gennemføres altid med den simple melding.', { ja: { t: 's' }, nej: { t: 'n' } }));
F(3, 'Efter åbners 2NT-genmelding', 'aab-1c-videre', 3, [...JN(
  'Ja: Stayman og overføringer gælder', '2NT-genmelding: system på', 'Efter åbners 2NT-genmelding (ca. 18–19 hp) gælder Stayman og overføringer som efter en 2NT-åbning.', 'Nej: naturlige meldinger', '2NT-genmelding: naturligt', 'Meldingerne efter åbners 2NT-genmelding er naturlige.', { ja: { t: 's' }, nej: { t: 'n' } }),
  ['3♣ spørger efter major (checkback)', '3♣ checkback efter 2NT', 'Åbners spring viser styrken, og efter åbners 2NT spørger 3♣ efter majorfordelingen (se kortet).', { t: 's', k: 'ff-staerke-genmeldinger' }],
  ['Overføringer på 3-trinnet', '2NT-genmelding: overføringer', 'Efter åbners 2NT-genmelding er svarers meldinger på 3-trinnet overføringer.', { t: 's', k: 'overfoeringer-2nt' }],
]);
F(3, 'Splinter', 'aab-1s-svar', 3, [...JN(
  'Ja: kortfarve og 4+ trumf, udgangskrav', 'Splinter: korthed og 4+ trumf', 'Et dobbeltspring i en ny farve viser korthed (singleton eller renonce) og 4+ trumf og er udgangskrav (se kortet).', 'Nej: naturligt spring', 'Spring er naturlige', 'Spring i en ny farve er naturlige.', { ja: { t: 's', k: 'splinter' }, nej: { t: 'n' } }),
  ['Ja, i to styrker', 'Splinter i to styrker', 'Det billigste spring over 3 i majoren viser en splinter med minimum til udgang, og de højere spring viser korthed og tydeligt tillæg.', { t: 's' }],
]);
F(3, 'Revers', 'aab-1c-videre', 3, [...JN(
  'Ja: 16+ hp og rundekrav', 'Revers: 16+ hp, rundekrav', 'Åbners nye højere farve på nyt niveau (revers) viser 16+ hp og er rundekrav (se kortet).', 'Nej: ikke krav', 'Revers: ikke krav', 'Åbners revers er naturlig og ikke krav.', { ja: { t: 'k', k: 'ff-revers' }, nej: { t: 'n' } }),
  ['Ja: 17+ hp og rundekrav', 'Revers: 17+ hp, rundekrav', 'Åbners revers viser 17+ hp og mindst 5-4 med åbningsfarven længst og er rundekrav (se kortet).', { t: 'k', k: 'revers' }],
]);
F(3, 'Smolen', 'aab-1nt-videre', 3, JN(
  'Ja: 5-4 i major efter Stayman', 'Smolen: 5-4 i major', 'Efter 1NT–2♣–2♦ viser 3♥ 5♠ og 4♥, og 3♠ viser 5♥ og 4♠. Udgangskrav (se kortet).', 'Nej: femfarven meldes på 3-trinnet', 'Ingen Smolen', 'Smolen spilles ikke; femfarven meldes på 3-trinnet.', { ja: { t: 's', k: 'smolen' }, nej: { t: 'n' } }));

// ---------- Sektion 4: Konkurrerende meldinger og doblinger ----------
F(4, 'Dobling af indmelding på 1-trinnet', 'specielle-doblinger', 4, [
  ['Negativ dobling: viser umeldte farver', 'Negativ dobling', 'Svarers dobling efter indmelding er negativ og viser de umeldte farver.', { t: 's', k: 'ff-doblinger' }],
  ['Strafdobling', 'Dobling: straf', 'Svarers dobling efter indmelding er til straf.', { t: 'p' }],
]);
F(4, 'Svar, når makkers åbning dobles', 'efter-od', 4, [...JN(
  'Truscott/Jordan: 2NT viser støtte og mindst invit', 'Truscott/Jordan: 2NT = støtte', '2NT viser støtte og mindst invit, og 3 i åbningsfarven er spærrende (Truscott/Jordan, se kortet).', 'Naturlige meldinger: 2NT er naturlig', 'Efter dobling: 2NT naturlig', '2NT er naturlig efter makkers åbning og modstanderens dobling.', { ja: { t: 's', k: 'truscott' }, nej: { t: 'n' } }),
  ['Ostot: overføringer fra 1NT og op', 'Ostot efter dobling', 'Efter modpartens oplysningsdobling er meldingerne fra 1NT overføringer til farven over (Ostot, se kortet).', { t: 's', k: 'ostot' }],
]);
F(4, 'Forsvar mod indmelding efter 1NT', 'aab-1nt-videre', 4, [
  ['Lebensohl: 2NT er relæ til 3♣', 'Lebensohl (2NT relæ til 3♣)', 'Efter indmelding over 1NT er 2NT relæ til 3♣ (Lebensohl).', { t: 's' }],
  ['Rubensohl (transfer Lebensohl): overføringer fra 2NT', 'Rubensohl (overføringer)', 'Fra 2NT og op er hver melding en overføring til næste farve (Rubensohl, se kortet).', { t: 's', k: 'rubensohl' }],
  ['Naturlige meldinger', 'Efter indmelding: naturligt', 'Meldingerne efter modstanderens indmelding over 1NT er naturlige.', { t: 'n' }],
  ['Naturligt: dobling er oplysende, spring er krav', 'Naturligt, X opl., spring krav', 'Ny farve billigst er for at spille, spring er krav med mindst 5 kort, dobling er oplysende, og fjendens farve er udgangskrav (se kortet).', { t: 'n', k: 'kamp-1ut-forsvar' }],
]);
F(4, 'Efter modstanderens oplysningsdobling', 'efter-od', 4, [
  ['Redobling: 10+ hp', 'Redobling: 10+ hp', 'Redobling viser 10+ hp.', { t: 'k', k: 'kamp-efter-od' }],
  ['Redobling: 10+ hp, ny farve ikke krav', 'Redobling 10+, ny farve ikke krav', 'Redobling viser 10+ hp, og en ny farve på 1-trinnet er ikke krav.', { t: 'k' }],
]);
F(4, 'System på efter modstanderens 1NT-indmelding', 'vigtige-oplysninger', 4, [
  ['Ja: svarsystemet gælder som uden indmelding', 'Efter 1NT-indmelding: system på', 'Efter modstanderens 1NT-indmelding gælder svarsystemet, som om der var passet.', { t: 's' }],
  ['Nej: naturlige meldinger', 'Efter 1NT-indmelding: naturligt', 'Meldingerne efter modstanderens 1NT-indmelding er naturlige.', { t: 'n' }],
  ['Dobling er straf fra 9 hp, ny farve er svag', 'Mod 1NT-indm.: X 9+ straf', 'Efter modstanderens 1NT-indmelding er dobling straf med 9+ hp, og en ny farve er svag og ikke krav (se kortet).', { t: 'n', k: 'kamp-1ut-indmeldt' }],
]);
F(4, 'Svarers nye farve på 2-trinnet efter indmelding', 'kravsituationer', 4, [
  ['Naturlig og krav', 'Ny farve på 2-trin: krav', 'En ny farve på 2-trinnet efter modstanderens indmelding er naturlig og krav.', { t: 'k' }],
  ['Naturlig og ikke krav', 'Ny farve på 2-trin: ikke krav', 'En ny farve på 2-trinnet efter modstanderens indmelding er naturlig og ikke krav.', { t: 'n' }],
]);
F(4, 'Forsvar mod usædvanlig 2NT over vores major', 'vigtige-oplysninger', 4, [
  ['Cuebid i en minor viser støtte, 3M er spær', 'Mod usædv. 2NT: cuebid = støtte', 'Efter 2NT for minorfarverne viser et cuebid i en af minorfarverne støtte til åbners major, og 3 i majoren er spærrende.', { t: 's' }],
  ['Naturlige meldinger', 'Mod usædv. 2NT: naturligt', 'Meldingerne efter modstanderens usædvanlige 2NT er naturlige.', { t: 'n' }],
]);
F(4, 'Støttedobling', 'specielle-doblinger', 4, JN(
  'Ja: dobling viser præcis 3-korts støtte', 'Støttedobling: præcis 3 trumf', 'Åbners dobling efter svarers farve og modstanderens indmelding viser præcis 3-korts støtte i svarers farve (støttedobling).', 'Nej: dobling er oplysning', 'Ingen støttedobling', 'Åbners dobling efter modstanderens indmelding er en almindelig oplysningsdobling.', { ja: { t: 's', k: 'ff-doblinger' }, nej: { t: 'n' } }));

// ---------- Sektion 5: Indmeldinger og forsvar mod 1NT og spær ----------
F(5, 'Tofarvede indmeldinger', 'springindmeldinger', 4, [
  ['Michaels cuebid og usædvanlig 2NT', 'Michaels og usædvanlig 2NT', 'Cuebid af modstanderens farve og 2NT er tofarvede indmeldinger (Michaels og usædvanlig 2NT, se kortene).', { t: 's', k: 'michaels' }],
  ['Ghestem: tofarvede med 2NT, 3♣ og cuebid', 'Ghestem: 2NT, 3♣ og cuebid', '2NT, 3♣ og cuebid over en åbning på 1-trinnet viser tofarvede hænder med to af de tre øvrige farver (Ghestem).', { t: 's' }],
  ['Naturlig 2NT: jævn hånd', '2NT-indmelding: naturlig, jævn', '2NT er en naturlig indmelding med jævn hånd.', { t: 'u' }],
  ['København: 2NT, 3♣ og 3♦ viser to femfarver', 'København: 2NT, 3♣ og 3♦', '2NT viser de to laveste umeldte farver, 3♣ den laveste og den højeste og 3♦ de to højeste, alle med mindst 5-5 (København, se kortet).', { t: 's', k: 'koebenhavn' }],
]);
F(5, 'Leaping Michaels', 'mod-spaerreaabning', 4, JN(
  'Ja: 4♣/4♦ = minor og umeldt major, udgangskrav', 'Leaping Michaels: 4♣/4♦', 'Over en svag 2-åbning i major viser 4♣/4♦ den minor og den umeldte major, med udgangskrav (Leaping Michaels).', 'Nej: naturlige spring', '4♣/4♦ over svag to: naturlige', '4♣ og 4♦ er naturlige spring over modstanderens svage to.', { ja: { t: 's', k: 'leaping-michaels' }, nej: { t: 'n' } }));
F(5, 'Dobling af modstanderens 1NT-åbning', 'mod-sans', 4, [
  ['Strafdobling', '1NT-dobling: straf', 'Dobling af modstanderens 1NT er til straf og viser en styrke svarende til åbnerens.', { t: 'p' }],
  ['DONT: dobling viser én farve', 'DONT: dobling = én farve', 'Dobling viser en hånd med én ukendt 6-farve (DONT, se kortet).', { t: 's', k: 'ff-dont', s: 'dont' }],
  ['Brozel: 16+ hp eller en enfarvet hånd', 'Brozel: X = 16+ eller enfarvet', 'Dobling viser 16+ hp eller en enfarvet hånd med en god 6-farve (Brozel, se kortet).', { t: 's', k: 'brozel', s: 'brozel' }],
  ['5 i en minor og 4 i en major', '1NT-dobling: 5 minor og 4 major', 'Dobling af modstanderens 1NT viser 5 kort i en minor og 4 i en major.', { t: 's' }],
]);
F(5, '2♣-indmelding mod modstanderens 1NT', 'mod-sans', 4, [
  ['Landy: begge major', '2♣ mod 1NT: Landy, begge major', '2♣ viser begge majorfarver (Landy).', { t: 's', k: 'multiforsvar', s: 'landy' }],
  ['Cappelletti: ukendt enfarvet hånd', '2♣ mod 1NT: Cappelletti, enfarvet', '2♣ viser en ukendt enfarvet hånd (Cappelletti, se kortet).', { t: 's', k: 'cappelletti', s: 'cappelletti' }],
  ['DONT: klør og en højere farve', '2♣ mod 1NT: DONT, klør + højere', '2♣ viser klør og en højere farve (DONT, se kortet).', { t: 's', k: 'ff-dont', s: 'dont' }],
  ['Brozel: klør og hjerter', '2♣ mod 1NT: Brozel, ♣ og ♥', '2♣ viser klør og hjerter (Brozel, se kortet).', { t: 's', k: 'brozel', s: 'brozel' }],
  ['Kelsey: korthed i ruder eller hjerter', '2♣ mod 1NT: Kelsey, kort i ♦/♥', '2♣ viser korthed i ruder eller hjerter (Kelsey, se kortet).', { t: 's', k: 'kelsey', s: 'kelsey' }],
]);
F(5, '2♦-indmelding mod modstanderens 1NT', 'mod-sans', 4, [
  ['Multi-Landy: ukendt major', '2♦ mod 1NT: Multi-Landy, major', '2♦ viser en ukendt major (Multi-Landy, se kortet).', { t: 's', k: 'multiforsvar', s: 'landy' }],
  ['Cappelletti: begge major', '2♦ mod 1NT: Cappelletti, 2 major', '2♦ viser begge majorfarver (Cappelletti, se kortet).', { t: 's', k: 'cappelletti', s: 'cappelletti' }],
  ['DONT: ruder og en højere farve', '2♦ mod 1NT: DONT, ruder + højere', '2♦ viser ruder og en højere farve (DONT, se kortet).', { t: 's', k: 'ff-dont', s: 'dont' }],
  ['Naturlig ruderfarve', '2♦ mod 1NT: naturlig', '2♦ er en naturlig ruderfarve.', { t: 'n' }],
  ['Brozel: ruder og hjerter', '2♦ mod 1NT: Brozel, ♦ og ♥', '2♦ viser ruder og hjerter (Brozel, se kortet).', { t: 's', k: 'brozel', s: 'brozel' }],
  ['Kelsey: korthed i klør eller spar', '2♦ mod 1NT: Kelsey, kort i ♣/♠', '2♦ viser korthed i klør eller spar (Kelsey, se kortet).', { t: 's', k: 'kelsey', s: 'kelsey' }],
]);
F(5, 'Direkte 1NT-indmelding', 'indmelding-1nt', 4, [
  ['15–18 hp, jævn, hold i deres farve', '1NT-indmelding: 15–18 hp', '1NT-indmelding viser en jævn hånd med 15–18 hp og hold i modstanderens farve.', { t: 'u' }],
  ['16–18 hp, jævn, hold i deres farve', '1NT-indmelding: 16–18 hp', '1NT-indmelding viser en jævn hånd med 16–18 hp og hold i modstanderens farve.', { t: 'u' }],
  ['15–17 hp, jævn, hold i deres farve', '1NT-indmelding: 15–17 hp', '1NT-indmelding viser en jævn hånd med 15–17 hp og hold i modstanderens farve.', { t: 'u' }],
]);
F(5, 'Svage springindmeldinger', 'springindmeldinger', 4, JN(
  'Ja: spærrende spring, 5–10 hp', 'Springindmelding: svag, 5–10 hp', 'Springindmeldinger er svage og spærrende med 5–10 hp.', 'Nej: stærke eller inviterende spring', 'Springindmelding: stærk/invit', 'Springindmeldinger er stærke eller inviterende.', { ja: { t: 'p' }, nej: { t: 'k' } }));
F(5, '2NT-indmelding over svag to', 'mod-spaerreaabning', 4, [
  ['Naturlig: jævn hånd, ca. 16–18 hp', '2NT over svag to: ca. 16–18 hp', '2NT over modstanderens svage to er naturlig og viser en jævn hånd med ca. 16–18 hp.', { t: 'u' }],
  ['Kunstig: to farver', '2NT over svag to: kunstig', '2NT over modstanderens svage to er kunstig og viser en tofarvet hånd.', { t: 's' }],
]);
F(5, 'Fit-spring', 'springindmeldinger', 4, JN(
  'Ja: ny farve og 4+ støtte', 'Fit-spring: 5+ farve og 4+ støtte', 'Et spring i ny farve efter indmelding viser 5+ i farven og 4+ støtte til makkers farve (fit-spring).', 'Nej: naturligt spring', 'Spring er naturlige', 'Spring i ny farve efter indmelding er naturlige.', { ja: { t: 's' }, nej: { t: 'n' } }));

// ---------- Sektion 6: Udspil og markeringer ----------
const udsp = (kat, sans) => [
  ['4. højeste fra længste farve', '4. højeste fra længste farve', 'Udspil fra længste og stærkeste farve er 4. højeste.', { t: 'd', k: `ms-${kat}`, a: `${kat}/fjerde-hoejeste` }],
  ['3. og 5. højeste', '3. og 5. højeste', 'Fra tre og fire kort er udspillet det tredjehøjeste kort, fra fem kort eller flere det femtehøjeste.', { t: 'd', k: `ms-${kat}`, a: `${kat}/tredje-femte` }],
  ['Attitude: lavt med honnør, højt uden', 'Attitude: lavt med honnør', 'Udspil af lavt kort viser en honnør i farven, og udspil af højt kort viser ingen honnør (attitude).', { t: 'd' }],
  ['2./4.: 4. højeste med honnør, næsthøjeste uden', '2./4. højeste', 'Fra mindst fire kort med en honnør er udspillet 4. højeste, fra honnør tredje det laveste. Fra tre kort eller flere uden honnør er det næsthøjeste.', { t: 'd', k: `ms-${kat}`, a: `${kat}/anden-fjerde` }],
  ...(sans ? [['Kompendiets udspil: 4. højeste med honnør', 'Kompendiets udspil', 'Fra en honnør og mindst fire kort er udspillet 4. højeste, fra honnør tredje det laveste. Fra småkort er det det tredje laveste og fra en tier det næsthøjeste.', { t: 'd', k: `ms-${kat}`, a: `${kat}/kompendiets` }]] : []),
];
F(6, 'Udspil mod sanskontrakt', 'udspil-sans', 5, udsp('udspil-sans', true));
F(6, 'Udspil mod farvekontrakt', 'udspil-farve', 5, udsp('udspil-farve'));
const afk = () => [
  ['Lavinthal: højt kort = højeste af de to andre farver', 'Lavinthal: højt = højeste farve', 'Et højt afkast beder om den højeste af de to andre farver, et lavt afkast om den laveste. Trumf tæller aldrig med (se kortet).', { t: 'd', k: 'lavinthal', a: 'afkast/lavinthal' }],
  ['Omvendt kald: lavt kort opfordrer', 'Omvendt kald: lavt opfordrer', 'Et lavt kort opfordrer til at spille farven, og et højt kort afviser (omvendt kald).', { t: 'd' }],
  ['Direkte kald: højt kort opfordrer', 'Direkte kald: højt opfordrer', 'Et højt kort opfordrer til at spille farven, og et lavt kort afviser (direkte kald).', { t: 'd' }],
  ['Ulige/lige: ulige kort opfordrer', 'Ulige/lige: ulige opfordrer', 'Et ulige kort opfordrer til at spille farven, og et lige kort afviser.', { t: 'd', k: 'ms-afkast', a: 'afkast/ulige-lige' }],
  ['Som kald eller afvisning på makkers udspil', 'Afkast som kald/afvisning', 'Første afkast følger aftalen om kald eller afvisning i afkastfarven.', { t: 'd', k: 'ms-afkast', a: 'afkast/som-kald-afvisning' }],
  ['Længdemarkering: antal kort i farven', 'Afkast: længdemarkering', 'Første afkast viser antallet af kort i afkastfarven efter aftalen om længdemarkering.', { t: 'd', k: 'ms-afkast', a: 'afkast/laengdemarkering' }],
];
F(6, '1. afkast mod sanskontrakt', 'sig-sans-1-afkast', 5, afk());
F(6, '1. afkast mod farvekontrakt', 'sig-farve-1-afkast', 5, afk());
F(6, 'Længdemarkering', 'sig-beskrivelse', 5, [
  ['Standard: højt-lavt viser lige antal', 'Længde: højt-lavt = lige antal', 'Højt-lavt viser et lige antal kort, og lavt-højt viser et ulige antal kort.', { t: 'd', k: 'ms-laengde', a: 'laengde/hoejt-lavt-lige' }],
  ['Omvendt: lavt-højt viser lige antal', 'Længde: lavt-højt = lige antal', 'Lavt-højt viser et lige antal kort, og højt-lavt viser et ulige antal kort.', { t: 'd', k: 'ms-laengde', a: 'laengde/lavt-hoejt-lige' }],
]);
F(6, 'Farvepræference-signal', 'sig-beskrivelse', 5, JN(
  'Ja: højt eller lavt kort viser farve', 'Farvepræference: højt/lavt = farve', 'Når et signal ikke har en anden betydning, viser et højt kort den højeste og et lavt kort den laveste af de to andre farver (farvepræference).', 'Nej: kald og længde gælder altid', 'Ingen farvepræference-signal', 'Kald og længdemarkering gælder altid.', { ja: { t: 'd' }, nej: { t: 'n' } }));

// ---------- Felter tilføjet 23. december 2026. Numrene fortsætter fra 57, så ældre systemer stadig passer. ----------
const minor = (farve, maal, valg) => F(1, `Åbning ${farve}`, maal, 2, valg);
minor('1♣', 'aab-1c-besk', [
  ['Naturlig: 3+ klør, 12–21 hp', '3+ klør, 12–21 hp', '1♣ viser mindst 3 klør og 12–21 hp.'],
  ['Kan være 2 klør, 12–21 hp', '2+ klør, 12–21 hp', '1♣ kan være en 2-korts farve og viser 12–21 hp.', { t: 's' }],
  ['Stærk klør: 16+ hp, kunstig', 'Stærk, kunstig, 16+ hp', '1♣ er kunstig og stærk med mindst 16 hp.', { t: 'k' }],
]);
minor('1♦', 'aab-1d-besk', [
  ['Naturlig: 4+ ruder, 12–21 hp', '4+ ruder, 12–21 hp', '1♦ viser mindst 4 ruder og 12–21 hp.'],
  ['Naturlig: 3+ ruder, 12–21 hp', '3+ ruder, 12–21 hp', '1♦ viser mindst 3 ruder og 12–21 hp.'],
  ['Kunstig eller kort ruder', 'Kan være kort ruder', '1♦ lover ikke en ægte ruderfarve.', { t: 's' }],
  ['4+ ruder og altid ubalanceret', '4+ ruder, ubalanceret', '1♦ er ubalanceret og viser mindst fire ruder. Jævne hænder åbnes med 1♣ eller 1NT.', { t: 'n' }],
]);
for (const [f, maal] of [['1♣', 'aab-1c-svar'], ['1♦', 'aab-1d-svar']]) F(2, `Svarene på ${f}`, maal, 3, [
  ['1NT 6–10, 2NT 11–12, 3NT 13–15', '1NT 6–10, 2NT 11–12, 3NT 13–15', `Sanssvarene på ${f}: 1NT 6–10 hp, 2NT 11–12 hp og 3NT 13–15 hp.`, { t: 'u', x: ['d'] }],
  UD,
  ['2 i ny minor er udgangskrav', f === '1♣' ? '2♦: udgangskrav' : '2♣: udgangskrav', 'Den anden minor på 2-trinnet er krav til udgang.', { t: 'k' }],
  ['2NT er udgangskrav: jævn, 12–15 eller 18+ hp', '2NT: jævn, udgangskrav', `2NT over ${f} viser en jævn hånd med 12–15 eller 18+ hp og er udgangskrav.`, { t: 'k', x: ['a'] }],
], { multi: true });
F(5, 'Svarene på 1NT-indmeldingen', 'indmelding-1nt-svar', 4, [
  ['Stayman og overføringer', 'Stayman, overføringer', 'Efter en 1NT-indmelding gælder Stayman og overføringer.', { t: 's' }],
  ['Naturlige meldinger', 'Naturlige svar', 'Efter en 1NT-indmelding er svarene naturlige.'],
]);
F(5, '1NT i 4. hånd (genåbning)', 'indmelding-4haand', 4, [
  ['11–14 hp', '11–14 hp', 'En genåbning med 1NT viser 11–14 hp.', { t: 'u', k: 'ff-genaabning' }],
  ['12–17 hp', '12–17 hp', 'En genåbning med 1NT viser 12–17 hp.', { t: 'u' }],
  ['Samme som direkte', 'Som direkte', '1NT i 4. hånd viser det samme som direkte.', { t: 'u' }],
  ['11–14 hp, men 12–16 over 1♥ og 1♠', '11–14 hp, 12–16 over 1M', 'En genåbning med 1NT viser 11–14 hp over 1♣ og 1♦ og 12–16 hp over 1♥ og 1♠.', { t: 'u' }],
]);
F(5, 'Minorspring', 'minorspring', 4, [
  ['Svagt: 6-korts farve', 'Svagt, 6-farve', 'Et spring i minor er svagt med en 6-korts farve.', { t: 'p' }],
  ['Mellemstærkt: god 6-farve', 'Mellemstærkt, 6-farve', 'Et spring i minor er mellemstærkt med en god 6-korts farve.'],
  ['Tofarvet', 'Tofarvet', 'Et spring i minor viser to farver.', { t: 's' }],
]);
const modSpaer = (nye) => [
  ['Dobling er oplysning', 'Dobling: oplysning', 'Dobling er til oplysning.', { x: nye.dobl }],
  ['Dobling er straf', 'Dobling: straf', 'Dobling er til straf.', { t: 'p', x: nye.dobl }],
  ['Naturlige indmeldinger', 'Naturligt', 'Indmeldinger er naturlige.', { x: nye.farve }],
  ...nye.valg,
];
F(5, 'Forsvar mod Multi 2♦', 'mod-multi', 4, modSpaer({ dobl: ['d', 'e'], farve: ['e'], valg: [
  ['Crowhurst: dobling er 12–16 jævn eller 17+', 'Crowhurst: X 12–16 jævn el. 17+', 'Dobling viser 12–16 hp jævn eller 17+ hp, og farvemeldingerne er naturlige med 12–16 hp (Crowhurst, se kortet).', { t: 's', k: 'crowhurst', x: ['a', 'b', 'e'] }],
  ['Voigt: dobling er hjerter, 2♥ er spar', 'Voigt: X = ♥, 2♥ = ♠', 'Dobling viser en åbningshånd med mindst 4 hjerter og 2♥ en åbningshånd med mindst 4 spar; 2♠ viser mindst 5-5 i minorfarverne (Voigt, se kortet).', { t: 's', k: 'voigt', x: ['a', 'b', 'c', 'd'] }],
] }), { multi: true });
F(5, 'Forsvar mod svag 3- og 4-åbning', 'mod-spaer-34', 4, modSpaer({ dobl: ['d'], farve: [], valg: [
  ['Fishbein: næste farve er oplysning, dobling er straf', 'Fishbein: næste farve = oplysning', 'Over en spærreåbning på 3-trinnet er næste farve oplysning, og dobling er straf (Fishbein, se kortet).', { t: 's', k: 'fishbein', x: ['a', 'b'] }],
] }), { multi: true });
F(6, 'Farveskift', 'farveskift', 5, [
  ['Lavinthal', 'Lavinthal', 'Ved farveskift bruges Lavinthal.', { t: 's' }],
  ['Kald og afvisning', 'Kald/afvisning', 'Ved farveskift vises kald eller afvisning.', { t: 'd' }],
]);
// ---------- Felter tilføjet 29. december 2026 (SPEC-systembygger-spoergsmaal.md) ----------
F(6, 'Honnørudspil', 'udspil-farve', 5, [
  ['Top af sekvens: den højeste', 'Top af sekvens', 'Fra en honnørsekvens er udspillet det højeste kort, fx esset fra E K.', { t: 'd', k: 'ms-honnoerudspil', m: ['udspil-farve', 'udspil-sans'], a: 'honnoerudspil/top-af-sekvens' }],
  ['Rusinow: den næsthøjeste mod farve', 'Rusinow', 'Mod farve er udspillet den næsthøjeste af to honnører i træk; fra en doubleton er det den højeste. Mod sans er det toppen af sekvensen.', { t: 's', k: 'ms-honnoerudspil', a: 'honnoerudspil/rusinow' }],
  ['ALA mod sans: es og dame beder om kald, kongen om længde', 'ALA (E og D: kald, K: længde)', 'Mod sans følger honnørudspillet ALA-tabellen: es og dame beder om kald eller afvisning, kongen om længdemarkering. Mod farve er det toppen af sekvensen.', { t: 's', k: 'ms-honnoerudspil', m: 'udspil-sans', a: 'honnoerudspil/ala-mod-sans' }],
]);
F(6, 'Kald på makkers udspil', 'sig-farve-1-makker', 5, [
  ['Højt kort kalder', 'Højt = kald', 'Et højt kort kalder til udspilsfarven, et lavt kort afviser.', { t: 'd', k: 'ms-kald', m: ['sig-farve-1-makker', 'sig-sans-1-makker'], a: 'kald/hoejt-kald' }],
  ['Lavt kort kalder', 'Lavt = kald', 'Et lavt kort kalder til udspilsfarven, et højt kort afviser.', { t: 'd', k: 'ms-kald', m: ['sig-farve-1-makker', 'sig-sans-1-makker'], a: 'kald/lavt-kald' }],
  ['Romersk kald: ulige kort kalder mod farve', 'Romersk: ulige = kald', 'Mod farve kalder et ulige kort til udspilsfarven, en lille lige foreslår skift til den laveste og en høj lige til den højeste af de to andre farver. Mod sans kalder et lavt kort.', { t: 'd', k: 'ms-kald', a: 'kald/romersk-kald' }],
  ['Lavt kort kalder, og på kongen viser det lige antal', 'Lavt = kald; på K: lavt = lige', 'Et lavt kort kalder på makkers udspil. Spiller makker kongen ud, viser et lavt kort et lige antal og et højt kort et ulige (se kortet Markeringer).', { t: 'd', k: 'markeringer', m: ['sig-farve-1-makker', 'sig-sans-1-makker'] }],
]);
F(6, 'Signal i spilførers første farve', 'sig-beskrivelse', 5, [
  ['Intet særligt signal', 'Intet forsinket kald', 'Rækkefølgen i spilførers første farve betyder intet særligt.', { t: 'n', k: 'ms-forsinket', a: 'forsinket/intet-forsinket' }],
  ['Omvendt forsinket kald: høj-lav beder om skift', 'Omvendt forsinket kald', 'I spilførers første farve betyder lav-høj, at farven kan fortsættes, og høj-lav, at et skift ønskes.', { t: 'd', k: 'ms-forsinket', a: 'forsinket/omvendt-forsinket' }],
  ['Smith: høj-lav viser, at udspilsfarven er god', 'Smith: høj-lav = god farve', 'Mod sans betyder høj-lav i spilførers første farve, at udspilsfarven er god, og lav-høj, at den ikke er det.', { t: 'd', k: 'ms-forsinket', a: 'forsinket/smith' }],
  ['Omvendt Smith: lav-høj viser, at udspilsfarven er god', 'Omvendt Smith: lav-høj = god', 'Mod sans betyder lav-høj i spilførers første farve, at udspilsfarven er god, og høj-lav, at den ikke er det.', { t: 'd', k: 'ms-forsinket', a: 'forsinket/omvendt-smith' }],
  ['Fransk Smith: højt fra makker og lavt fra udspilleren er ja', 'Fransk Smith', 'Mod sans i spilførers første farve viser et højt kort fra udspillerens makker, at udspilsfarven er god. Fra udspilleren selv er det et lavt kort, der viser det.', { t: 'd', k: 'ms-forsinket', a: 'forsinket/fransk-smith' }],
], { valgfri: true });
F(6, 'Senere udspil', 'udspil-senere', 5, [
  ['Som det første udspil', 'Som 1. udspil', 'Senere i spillet vælges kortet efter de samme aftaler som i første udspil.', { t: 'd', k: 'ms-senere-udspil', a: 'senere-udspil/som-foerste-udspil' }],
  ['Lavt fra honnør, højt uden', 'Lavt fra honnør, højt uden', 'Senere i spillet er udspillet lavt fra en farve med honnør og højt fra en farve uden. Fra en honnørsekvens er det toppen.', { t: 'd', k: 'ms-senere-udspil', a: 'senere-udspil/lavt-fra-honnoer' }],
]);
F(2, '2NT som svar på svag 2-åbning', 'aab-2h-svar', 3, [
  ['Ogust: åbner viser styrke og honnører i trin', '2NT: Ogust', '2NT er rundekrav og spørger efter styrke og tophonnører; åbner svarer i trin (Ogust, se kortet).', { t: 's', k: 'ff-ogust' }],
  ['Feature: åbner viser et es eller en konge', '2NT: feature-spørgsmål', '2NT er rundekrav; med tillæg viser åbner en farve med es eller konge, ellers 3 i sin farve (feature-spørgsmål, se kortet).', { t: 's', k: 'feature-ask' }],
  ['Naturlig invit', '2NT: naturlig invit', '2NT er naturligt og inviterende efter en svag 2-åbning.', { t: 'u' }],
  ['Overføringer fra 2NT og op', '2NT og op: overføringer', 'Fra 2NT og op er svarene overføringer til farven over.', { t: 's' }],
  ['2NT spørger efter korthed', '2NT: spørger efter korthed', '2NT spørger, om åbner har en korthed.', { t: 's' }],
], { naar: [['v07', ['a', 'd'], 'aab-2h-svar', 'svag'], ['v08', ['a', 'd'], 'aab-2s-svar', 'svag'], ['v06', ['b'], 'aab-2d-svar', 'svag']] });
F(2, 'Svar på Multi 2♦', 'aab-2d-svar', 3, [
  ['2NT spørger om styrken, 2♥ er pas eller ret', '2NT spørger; 2♥ pas eller ret', '2NT spørger om åbners styrke, og 2♥ er pas eller ret (se kortet Multi 2♦).', { t: 's', k: 'multi-2ru' }],
  ['Naturlige svar', 'Naturlige svar', 'Svarene på Multi 2♦ er naturlige.', { t: 'n' }],
], { naar: [['v06', ['a'], 'aab-2d-svar']] });
F(2, 'Svar på Muiderberg', 'aab-2h-svar', 3, [
  ['2NT spørger om minoren, 3♣ er pas eller ret', '2NT spørger; 3♣ pas eller ret', '2NT spørger om åbners minor og styrke, og 3♣ er pas eller ret til åbners minor (se kortet Muiderberg).', { t: 's', k: 'muiderberg' }],
  ['Naturlige svar', 'Naturlige svar', 'Svarene på Muiderberg er naturlige.', { t: 'n' }],
], { naar: [['v07', ['b'], 'aab-2h-svar'], ['v08', ['b'], 'aab-2s-svar']] });
F(3, 'Flere slemkonventioner', 'slemkonventioner', 5, [
  ['Cuebids: kontroller vises under udgang', 'Cuebids', 'En ny farve under udgang viser kontrol i den billigste farve, hvor hånden har en (cuebids, se kortet).', { t: 's', k: 'cuebids' }],
  ['DOPI og ROPI: svar, når de melder over 4NT', 'DOPI/ROPI', 'Når modparten melder over 4NT eller dobler, viser dobling eller redobling 0 eller 3 nøglekort og pas 1 eller 4 (se kortet).', { t: 's', k: 'dopi-ropi' }],
  ['Exclusion Blackwood', 'Exclusion Blackwood', 'Et spring forbi 4 i trumf viser renonce og spørger om nøglekort uden esset i den farve (se kortet).', { t: 's', k: 'exclusion-blackwood' }],
  ['Josephine: 5NT spørger om trumfhonnører', 'Josephine 5NT', '5NT spørger efter trumffarvens tre øverste honnører (Josephine, se kortet).', { t: 's', k: 'josephine-5nt' }],
  ['Minorwood: 4 i minoren spørger om nøglekort', 'Minorwood', '4 i den aftalte minor spørger om nøglekort, og svarene følger 1430 (se kortet).', { t: 's', k: 'minorwood' }],
  UD,
  ['Serious 3NT: slemforsøg, når spar er aftalt', 'Serious 3NT', 'Når spar er aftalt i et udgangskrav, er 3NT et slemforsøg med tillæg (se kortet).', { t: 's', k: 'serious-3nt' }],
  ['Trelde: Alfa, Beta og Gamma', 'Trelde (Alfa, Beta, Gamma)', 'Alfa, Beta og Gamma er spørgemeldinger om kontrol, esser og trumf, og svarene er trin (se kortet).', { t: 's', k: 'trelde' }],
  ['4NT er invit i sans og esspørgsmål med trumf', '4NT: invit i sans, ellers esser', 'Efter en naturlig sansmelding uden aftalt farve er 4NT en invit til 6NT. Når en trumffarve er støttet, spørger 4NT om nøglekort (se kortet).', { t: 'n', k: 'esser-eller-invit' }],
  ['Nøglekort i minor: farven over trumfen spørger', 'Minor: farven over = nøglekort', 'Når en minor er aftalt, spørger farven over trumfen på 4-trinnet om nøglekort.', { t: 's', x: ['e'] }],
  ['4♣ over makkers spærreåbning spørger om nøglekort', '4♣ over 3♦/3♥/3♠: nøglekort', '4♣ over makkers spærreåbning på 3-trinnet spørger om nøglekort.', { t: 's' }],
], { multi: true, valgfri: true });
F(3, 'Øvrige konventioner efter 1♥/1♠', 'vigtige-oplysninger', 3, [
  ['Trial bids: ny farve efter løft beder om hjælp', 'Trial bids efter 1M–2M', 'En ny farve efter 1♥–2♥ og 1♠–2♠ er en invit og beder om hjælp i farven (se kortet).', { t: 's', k: 'ff-trial-bids' }],
  ['Gazzilli: åbners kunstige 2♣', 'Gazzilli (2♣)', 'Åbners 2♣ er kunstig og viser enten 11–15 hp med 6+ i åbningsfarven eller 16+ hp (Gazzilli, se kortet).', { t: 's', k: 'gazzilli' }],
  ['Hurtig ankomst: 4 i majoren viser minimum', 'Fast arrival', 'I et udgangskrav viser et direkte spring til udgang minimum, og en langsom vej viser tillæg (se kortet).', { t: 'n', k: 'ff-fast-arrival' }],
  UD,
  UD,
  UD,
  ['Korthedsprøver: ny farve efter løft viser korthed', 'Korthedsprøver efter 1M–2M', 'En ny farve efter 1♥–2♥ og 1♠–2♠ er en invit og viser korthed i farven.', { t: 's', x: ['a'] }],
], { multi: true, valgfri: true });
F(4, 'Øvrige doblinger efter egen åbning', 'specielle-doblinger', 4, [
  UD,
  ['Maksimaldobling: invit, når pladsen er taget', 'Maksimaldobling', 'Melder modparten 3 i farven lige under parrets, er dobling invit til udgang (se kortet).', { t: 's', k: 'maksimaldobling' }],
  UD,
  UD,
  UD,
  ['Genåbning med dobling, når makker kan strafpasse', 'Genåbning med X (kravpas)', 'Er åbner kort i indmelderens farve, og passer makker, genåbner åbner med dobling, så makker kan strafpasse (se kortet).', { t: 's', k: 'ff-kravpas' }],
], { multi: true, valgfri: true });
F(5, 'Svar på makkers indmelding', 'vigtige-oplysninger', 4, [
  ['Mixed raise: 4 trumf og 7–9 hp til indmeldingen', 'Mixed raise, 7–9 hp', 'Et spring til 3 i fjendens farve viser fire trumf og 7–9 hp til makkers indmelding (se kortet).', { t: 's', k: 'mixed-raise' }],
  ['USP: overføringssvar til makkers indmelding', 'USP (transfersvar)', 'Fra overmeldingen i fjendens farve er svarene på makkers indmelding overføringer til farven over (USP, se kortet).', { t: 's', k: 'usp' }],
  UD,
  UD,
  UD,
  UD,
  ['Støtte efter antal trumf: 3, 4 og 5 trumf', 'Støtte efter antal trumf, 6–9 hp', 'Når begge par melder, viser løft til 2 og 3 i major 3 og 4 trumf med 6–9 hp, og 4 i major er spærrende med 5 trumf; med 10+ hp og støtte meldes fjendens farve. I minor kræves én trumf mere (se kortet).', { t: 'n', k: 'kamp-stoette-def' }],
  ['Springstøtte er mixed raise', 'Springstøtte: mixed raise', 'Springstøtte til makkers indmelding er en mixed raise: god støtte, men mindre end en invit.', { t: 's', x: ['g'] }],
  ['Ny farve er ikke krav', 'Ny farve efter indm.: ikke krav', 'En ny farve efter makkers indmelding er naturlig og ikke krav.', { t: 'n', x: ['j'] }],
  ['Ny farve er rundekrav', 'Ny farve efter indm.: rundekrav', 'En ny farve efter makkers indmelding er naturlig og krav i én runde.', { t: 'k', x: ['i'] }],
  ['2NT efter 1♥ og 1♠: 4 trumf og mindst invit', '2NT på 1M-indm.: 4 trumf, invit+', '2NT efter makkers indmelding på 1♥ eller 1♠ viser fire trumf og mindst en invit.', { t: 's' }],
], { multi: true, valgfri: true });
F(5, '2♥, 2♠ og 2NT mod modstanderens 1NT', 'mod-sans', 4, [
  ['Multiforsvar: major og minor, 2NT begge minor', '2M: major+minor, 2NT minor', '2♥ og 2♠ viser 5 i majoren og 4–5 i en ukendt minor, og 2NT viser begge minorfarver (multiforsvar, se kortet).', { t: 's', k: 'multiforsvar', s: 'landy' }],
  ['Cappelletti: major og minor, 2NT begge minor', '2M: major+minor, 2NT minor', '2♥ og 2♠ viser majoren og en ukendt minor, og 2NT viser begge minorfarver (Cappelletti, se kortet).', { t: 's', k: 'cappelletti', s: 'cappelletti' }],
  ['DONT: 2♥ begge major, 2♠ spar, 2NT begge minor', '2♥ major, 2♠ spar, 2NT minor', '2♥ viser begge majorfarver, 2♠ spar alene og 2NT begge minorfarver (DONT, se kortet).', { t: 's', k: 'ff-dont', s: 'dont' }],
  ['Brozel: 2♥ begge major, 2♠ spar og minor, 2NT minor', '2♥ major, 2♠ ♠+minor, 2NT minor', '2♥ viser begge majorfarver, 2♠ spar og en ukendt minor og 2NT begge minorfarver (Brozel, se kortet).', { t: 's', k: 'brozel', s: 'brozel' }],
  ['Naturlige: lang farve', '2♥/2♠ mod 1NT: naturlige', '2♥ og 2♠ er naturlige med en lang farve.', { t: 'n', s: 'kelsey' }],
]);
F(3, 'Åbners 2♥ efter 2♣–2♦', 'aab-2c-videre', 3, [
  ['Kokish: relæ, enten jævn 25+ hp eller hjerter', 'Kokish: 2♥ er relæ', 'Åbners 2♥ er et relæ: svarer melder 2♠, og åbner viser jævn 25+ hp eller sine hjerter (Kokish, se kortet).', { t: 's', k: 'kokish' }],
  ['Naturlig: hjerterfarve', '2♥: naturlig', 'Åbners 2♥ viser en naturlig hjerterfarve.', { t: 'n' }],
], { naar: [['v21', ['a'], 'aab-2c-videre']] });
F(5, 'Indmelding i farve på 1-trinnet', 'indmeldinger', 4, [
  ['Ca. 8–16 hp og en god 5-farve', 'Ca. 8–16 hp, god 5-farve', 'En indmelding på 1-trinnet viser en god 5-farve og ca. 8–16 hp; i balancering kan den være lettere (se kortet).', { t: 'n', k: 'indmelding-balancering' }],
  ['Ca. 8–17 hp og mindst en 5-farve', 'Ca. 8–17 hp, 5+ farve', 'En indmelding på 1-trinnet viser mindst en 5-farve og ca. 8–17 hp.', { t: 'n' }],
  ['5-farve, men en 4-farve er mulig', 'Evt. 4-farve på 1-trinnet', 'En indmelding på 1-trinnet viser som regel en 5-farve, men kan være en 4-farve.', { t: 'n' }],
]);
// ---------- Aftaler flyttet til deres eget spørgsmål 29. december 2026 (SPEC-systembygger-spoergsmaal.md, "Valg på rette sted") ----------
F(2, 'Spring til 3 i ny farve over 1♣/1♦', 'aab-1c-svar', 3, [
  ['Minor Swiss: 5+ trumf, 13+ hp og korthed i farven', 'Minor Swiss: 3 i ny farve', 'Et spring til 3 i en ny farve over 1♣/1♦ viser mindst fem trumf, 13+ hp og singleton eller renonce i farven (Minor Swiss, se kortet).', { t: 's', k: 'minor-swiss' }],
  ['Svagt springskift: syvfarve, 0–5 hp', 'Spring til 3: syvfarve, 0–5 hp', 'Et spring til 3 i en ny farve viser en syvfarve og 0–5 hp; efter 1♦ viser 3♣ seks eller syv klør (svagt springskift, se kortet).', { t: 's', k: 'svagt-springskift', s: 'springskift' }],
]);
F(2, 'Støtte til makkers major på 3-trinnet', 'aab-1h-svar', 3, [
  ['Invit: 10–12 hp og mindst 4 trumf', '3M: 10–12 hp, 4+ trumf', 'Et løft af makkers major til 3-trinnet er en invit med 10–12 hp og mindst 4 trumf.', { t: 'n' }],
  ['Spærrende: svag hånd med mindst 4 trumf', '3M: spærrende, 4+ trumf', 'Et løft af makkers major til 3-trinnet er spærrende med mindst 4 trumf, som når Bergen spilles.', { t: 'p' }],
  ['Svag springstøtte: 0–5 hp og mindst 4 trumf', '3M: 0–5 hp, 4+ trumf', 'Et løft af makkers major til 3-trinnet viser mindst fire trumf og 0–5 hp (svag springstøtte, se kortet).', { t: 's', k: 'svag-springstoette', s: 'springstoette' }],
  ['Mixed raise: 4 trumf, mindre end en invit', '3M: mixed raise, 4+ trumf', 'Et løft af makkers major til 3-trinnet er en mixed raise: mindst 4 trumf og god fordeling, men mindre end en invit.', { t: 's' }],
]);
F(5, 'Svar på makkers dobling af svag 2', 'mod-spaerreaabning', 4, [
  ['Lebensohl: 2NT er relæ til 3♣', 'Lebensohl mod svag 2', 'Efter makkers oplysningsdobling af svag 2♥ eller 2♠ er 2NT relæ til 3♣ med en svag hånd, og en lavere farve direkte på 3-trinnet er en invit (Lebensohl, se kortet).', { t: 's', k: 'ff-lebensohl' }],
  ['Naturlige svar', 'Svar på X af svag 2: naturligt', 'Svarene på makkers oplysningsdobling af en svag 2-åbning er naturlige.', { t: 'n' }],
  ['2NT beder dobler melde sin bedste minor', '2NT mod svag 2: bedste minor', 'Efter makkers dobling af en svag 2-åbning beder 2NT dobler melde sin bedste minor, så svarer kan passe eller melde videre.', { t: 's' }],
], { valgfri: true });
F(5, 'Forsvar mod stærk 1♣', 'mod-kunstige', 4, [
  ['Truscott: hver indmelding viser to farver', 'Truscott mod stærk 1♣', 'Mod en stærk 1♣ viser hver indmelding to bestemte farver (Truscott, se kortet).', { t: 's', k: 'truscott-1klor' }],
  ['Naturlige indmeldinger', 'Mod stærk 1♣: naturligt', 'Indmeldingerne mod en stærk 1♣ er naturlige.', { t: 'n' }],
  ['Dobling viser begge major, 1NT begge minor', 'Mod stærk 1♣: X major, 1NT minor', 'Mod en stærk 1♣ viser en dobling begge majorfarver og 1NT begge minorfarver. Andre indmeldinger er naturlige.', { t: 's' }],
], { valgfri: true });
F(4, 'Svar efter indmelding over makkers åbning', 'vigtige-oplysninger', 4, [
  ['Støtte efter antal trumf: 2, 3 og 4 i major viser 3, 4 og 5', 'Efter indm.: støtte = antal trumf', 'Efter en indmelding over makkers åbning viser 2, 3 og 4 i major 3, 4 og 5 trumf med 6–9 hp; med 10+ hp og støtte meldes fjendens farve (se kortet).', { t: 'n', k: 'kamp-stoette-off' }],
  ['Minorstøtte: 2 viser 4 trumf, 3 viser 5', 'Efter indm.: minor 4 og 5 trumf', 'Efter en indmelding over 1♣ eller 1♦ viser løft til 2 fire trumf og løft til 3 fem trumf, begge med 6–9 hp (se kortet).', { t: 'n', k: 'kamp-stoette-minor' }],
  ['Okuneff: overmelding spørger efter hold til 3NT', 'Okuneff: spørger efter hold', 'Den billigste overmelding i fjendens farve under 3NT er udgangskrav og spørger efter hold i farven (Okuneff, se kortet).', { t: 's', k: 'okuneff' }],
], { multi: true, valgfri: true });
F(2, 'Svar på Flannery', 'aab-2d-svar', 3, [
  ['2NT spørger, 2♥ og 2♠ er præference', '2NT spørger; 2♥/2♠ præference', '2NT er krav og spørger om åbners fordeling og styrke, og 2♥ og 2♠ er præference med en svag hånd (se kortet Flannery).', { t: 's', k: 'ff-flannery' }],
  ['Naturlige svar', 'Naturlige svar', 'Svarene på Flannery er naturlige.', { t: 'n' }],
], { naar: [['v06', ['d'], 'aab-2d-svar']] });
F(2, 'Svar på Ekren', 'aab-2d-svar', 3, [
  ['2NT er relæ med 11+ hp, 2♥ og 2♠ er afmelding', '2NT relæ 11+; 2♥/2♠ afmelding', '2NT er relæ med 11+ hp og spørger om styrke og længder, og 2♥ og 2♠ er afmelding (se kortet Ekren).', { t: 's', k: 'ekren-2ru' }],
  ['Naturlige svar', 'Naturlige svar', 'Svarene på Ekren er naturlige.', { t: 'n' }],
], { naar: [['v06', ['c'], 'aab-2d-svar']] });
F(3, 'Efter tre meldinger på 1-trinnet', 'aab-1d-videre', 3, [
  ['XYZ: 2♣ relæ, 2♦ udgangskrav', 'XYZ: 2♣ relæ, 2♦ krav', 'Efter tre meldinger på 1-trinnet, fx 1♦ – 1♥ – 1♠, er 2♣ relæ til 2♦, og 2♦ er kunstigt udgangskrav (XYZ, se kortet).', { t: 's', k: 'xyz' }],
  ['Naturlige meldinger', 'Efter 1♦–1♥–1♠: naturligt', 'Svarers meldinger efter tre meldinger på 1-trinnet er naturlige.', { t: 'n' }],
], { valgfri: true });
F(4, 'Doblinger, når modstanderne har åbnet', 'specielle-doblinger', 4, [
  ['Responsiv: de to umeldte farver', 'Responsiv dobling', 'Efter makkers indmelding eller dobling og modpartens støtte viser en dobling de to farver, ingen har meldt (se kortet).', { t: 's', k: 'responsiv-dobling' }],
  ['Lightner: dobling af slem beder om et usædvanligt udspil', 'Lightner', 'Dobling af et frivilligt meldt slem beder om et usædvanligt udspil, oftest den farve, bordet meldte først (se kortet).', { t: 's', k: 'lightner-dobling' }],
  ['Udspilsdirigerende: dobling af en kunstig melding', 'Udspilsdirigerende dobling', 'Dobling af en kunstig melding beder om udspil i farven (se kortet).', { t: 's', k: 'udspilsdirigerende-dobling' }],
  ['Strafpas: fem trumf og tre af de fem tophonnører', 'Strafpas: 5 trumf og 3 honnører', 'En oplysningsdobling på 1-trinnet passes kun med mindst fem trumf og tre af de fem tophonnører (se kortet).', { t: 'n', k: 'strafpas' }],
  ['Scrambling 2NT efter genåbningsdobling', 'Scrambling 2NT', 'Når makker genåbner med en dobling, viser 2NT to farver, som makker kan vælge imellem (scrambling 2NT).', { t: 's' }],
], { multi: true, valgfri: true });

// ---------- Aftaler fra et udfyldt WBF-kort, 30. december 2026 (SPEC-systembygger-wbf.md) ----------
F(2, 'Svaret 1♦ på 1♣', 'aab-1c-svar', 3, [
  ['Walsh: 1♦ nægter en 4-farve i major uden udgangskrav', 'Walsh: 1♦ nægter 4 i major', '1♦ over 1♣ nægter en firfarve i major, medmindre hånden er udgangskrav med mindst fem ruder (Walsh).', { t: 's', k: 'walsh' }],
  ['Firfarver meldes nedefra', '4-farver nedefra', 'Svarer melder sine firfarver nedefra, så 1♦ over 1♣ kan have en firfarve i major.', { t: 'n' }],
  ['Overføringssvar: 1♦ viser hjerter, 1♥ viser spar', 'Overføringssvar: 1♦ = ♥, 1♥ = ♠', '1♦ viser mindst fire hjerter, og 1♥ viser mindst fire spar. 1♠ er kunstigt og viser en hånd uden 4-farve i major.', { t: 's', k: 'transfer-walsh' }],
], { valgfri: true });
F(3, 'Efter 1NT-svaret og åbners 2 i minor', 'aab-1h-videre', 3, [
  ['Modified Bart: farven under majoren er kunstig', 'Modified Bart efter 1M–1NT–2m', 'Efter 1♥ eller 1♠, 1NT og 2 i en minor er farven lige under åbners major kunstig: svag præference for majoren eller en god invit (Modified Bart).', { t: 's' }],
  ['Naturlige meldinger', 'Efter 1M–1NT–2m: naturligt', 'Svarers meldinger efter 1NT og åbners 2 i en minor er naturlige.', { t: 'n' }],
  ['BART: 2♦ er kunstig efter 1♠, 1NT og 2♣', 'BART: 2♦ efter 1♠–1NT–2♣', 'Efter 1♠, 1NT og åbners 2♣ er svarers 2♦ kunstig og et spørgebud (BART).', { t: 's', k: 'bart' }],
], { valgfri: true });
F(4, 'Efter modstandernes Michaels', 'vigtige-oplysninger', 4, [
  ['Overføringer fra 2NT og op', 'Mod Michaels: overf. fra 2NT', 'Melder modstanderne 2 i åbnerens major som en tofarvet hånd, er svarers meldinger fra 2NT og op overføringer til farven over.', { t: 's' }],
  ['Naturlige meldinger', 'Mod Michaels: naturligt', 'Svarers meldinger efter modstandernes Michaels er naturlige.', { t: 'n' }],
], { valgfri: true });
F(4, 'Når en svag 2-åbning dobles', 'aab-2h-svar', 4, [
  ['Overføringer: en ny farve viser farven over', '2-åbning doblet: overføringer', 'Når modstanderne dobler makkers svage 2-åbning, er en ny farve overføring til farven over og viser farven eller et udspil dér med støtte.', { t: 's' }],
  ['Naturlige meldinger', '2-åbning doblet: naturligt', 'Når modstanderne dobler makkers svage 2-åbning, er nye farver naturlige.', { t: 'n' }],
], { valgfri: true, naar: [['v07', ['a', 'd'], 'aab-2h-svar', 'svag'], ['v08', ['a', 'd'], 'aab-2s-svar', 'svag'], ['v06', ['b'], 'aab-2d-svar', 'svag']] });
F(4, 'Når jeres 1NT dobles', 'aab-1nt-videre', 4, [
  ['Flugt efter DONT: farven og en højere farve', '1NT doblet: DONT-flugt', 'Når modstanderne dobler 1NT, viser en melding på 2-trinnet den meldte farve og en højere farve, som i DONT.', { t: 's' }],
  ['Alt som uden dobling', '1NT doblet: system på', 'Når modstanderne dobler 1NT, gælder svarene som uden dobling.', { t: 's' }],
  ['Naturlig flugt', '1NT doblet: naturlig flugt', 'Når modstanderne dobler 1NT, er en farve på 2-trinnet naturlig og for at spille.', { t: 'n' }],
], { valgfri: true });
F(5, 'Flere tofarvede indmeldinger og overmeldinger', 'cuebid', 4, [
  ['Spring i fjendens farve spørger efter hold til 3NT', 'Spring i fjendens farve: hold?', 'Et spring i modstandernes farve viser en lang, solid farve og spørger makker efter hold til 3NT.', { t: 's' }],
  ['2NT over 1♠ og 2♠: 5 hjerter og en minor', '(1♠)–(2♠)–2NT: 5♥ og 5 minor', 'Har modstanderne meldt 1♠ og 2♠, viser 2NT 5 hjerter og 5 kort i en minor.', { t: 's' }],
  ['3 i fjendens major over svag 2: den anden major og en minor', '(2M)–3M: 5 major og 5 minor', 'Over en svag 2-åbning i major viser 3 i samme farve 5 kort i den anden major og 5 i en minor.', { t: 's', m: 'mod-spaerreaabning' }],
  ['Landy efter 1 i minor og 1NT', '(1m)–(1NT)–2♣: Landy', 'Har modstanderne meldt 1 i en minor og 1NT, viser 2♣ begge majorfarver.', { t: 's', m: 'mod-sans' }],
  ['Sandwich 1NT: de to andre farver', '(1x)–(1y)–1NT: de andre farver', 'Har modstanderne meldt hver sin farve på 1-trinnet, viser 1NT de to andre farver (sandwich 1NT).', { t: 's' }],
  ['2♦ over 1♣ og 1♦: begge major', '(1m)–2♦: begge major', 'Over 1♣ og 1♦ viser 2♦ begge majorfarver.', { t: 's' }],
], { multi: true, valgfri: true });
F(5, 'Oplysningsdobling', 'oplysningsdobling', 4, [
  ['12+ hp, i genåbning fra 10 hp', '12+ hp, genåbning 10+', 'En oplysningsdobling viser 12+ hp og i genåbning 10+ hp.', { t: 'n' }],
  ['12–17 hp i 2. hånd, ca. 9+ hp i 4. hånd', '12–17 hp, i 4. hånd ca. 9+', 'En oplysningsdobling viser 12–17 hp direkte i 2. hånd og ca. 9+ hp i 4. hånd efter to passer (se kortet).', { t: 'n', k: 'kamp-doblinger' }],
]);
const negativ = (h) => [`Til og med ${h}`, h, `Svarers dobling efter en indmelding er negativ til og med ${h}.`, { t: 's' }];
F(4, 'Negativ dobling til og med', 'aab-1c-negdbl', 4, ['2♠', '3♠', '4♠'].map(negativ), { valgfri: true, naar: ['1c', '1d', '1h', '1s'].map((a) => ['v34', ['a'], `aab-${a}-negdbl`, 'negativ']) });
F(6, 'Udspil i makkers farve', 'udspil-farve-makker', 5, [
  ['Som i andre farver', 'Som i andre farver', 'I makkers farve vælges udspillet som i andre farver.', { t: 'd', k: 'ms-makkers-farve', m: ['udspil-farve-makker', 'udspil-sans-makker'], a: 'makkers-farve/som-andre-farver' }],
  ['Mod sans: lavt fra honnør, højt uden', 'Lavt fra honnør, højt fra småkort', 'I makkers farve mod sans viser et lavt udspil en honnør og et højt udspil ingen (attitude).', { t: 'd', k: 'ms-makkers-farve', m: 'udspil-sans-makker', a: 'makkers-farve/honnoer-mod-sans' }],
  ['3. og 5. højeste', '3. og 5. højeste', 'I makkers farve er udspillet 3. højeste fra tre eller fire kort og 5. højeste fra fem.', { t: 'd', m: ['udspil-farve-makker', 'udspil-sans-makker'] }],
  ['Efter støtte: lavt fra honnør, højt uden', 'Støttet: lavt = honnør, højt = nej', 'Har udspilleren støttet makkers farve, viser et lavt udspil en honnør og et højt udspil ingen. Uden støtte er udspillet som i andre farver.', { t: 'd', k: 'ms-makkers-farve', m: ['udspil-farve-makker', 'udspil-sans-makker'], a: 'makkers-farve/efter-stoette' }],
], { valgfri: true });
F(6, 'Særlige udspil', 'udspil-oevrigt', 5, [
  ['K fra E K mod kontrakter på 5-trinnet og højere', 'K fra EK mod 5-trinnet og højere', 'Mod kontrakter på 5-trinnet og højere er udspillet kongen fra E K.', { t: 'd' }],
  ['Konge mod sans beder om afblokering eller længde', 'K mod sans: afblokering el. længde', 'Kongen ud mod sans beder makker lægge en honnør, ellers viser makker længden.', { t: 'd', k: 'ms-honnoerudspil', a: 'honnoerudspil/konge-for-afblokering' }],
], { multi: true, valgfri: true });

// Kolonnerne "kunstig" og "mindste antal kort" på det store kort og WBF-kortet følger af svarene, når parret ikke selv har skrevet dem.
const min = (a, n) => ({ [`aab-${a}-min`]: n }), kunstig = (...a) => Object.fromEntries(a.map((x) => [`aab-${x}-kunstig`, 'Ja']));
const EKSTRA = {
  v01a: { ...min('1h', '5'), ...min('1s', '5') }, v01b: { ...min('1h', '5'), ...min('1s', '5') }, v01c: { ...min('1h', '4'), ...min('1s', '4') },
  v57a: min('1c', '3'), v57b: min('1c', '2'), v57c: kunstig('1c'), v58a: min('1d', '4'), v58b: min('1d', '3'),
  v05a: kunstig('2c'), v05b: kunstig('2c'), v05c: min('2c', '6'), v05d: kunstig('2c'), v06a: kunstig('2d'), v06b: min('2d', '6'), v06c: kunstig('2d'), v06d: kunstig('2d'), v06e: kunstig('2d'),
  v06f: kunstig('2d'), v07d: min('2h', '5'), v07e: kunstig('2h'), v08d: min('2s', '5'), v58d: min('1d', '4'),
  v07a: min('2h', '6'), v07b: min('2h', '5'), v08a: min('2s', '6'), v08b: min('2s', '5'), v09d: kunstig('2nt'), v09e: kunstig('2nt'), v10d: kunstig('3c', '3d', '3h'), v12a: kunstig('4c', '4d'),
};
for (const [id, ekstra] of Object.entries(EKSTRA)) felter.find((f) => f.id === id.slice(0, 3)).valg.find((o) => o.id === id[3]).ekstra = ekstra;

// Udelukkelse gælder begge veje, så siden aldrig lader to valg stå, som valideringen afviser.
for (const f of felter) for (const o of f.valg) for (const u of o.udelukker || []) {
  const p = f.valg.find((x) => x.id === u);
  if (p && !(p.udelukker ||= []).includes(o.id)) p.udelukker.push(o.id);
}

// Vises sektion for sektion; 1♣ og 1♦ står lige efter styrken for åbning.
felter.sort((a, b) => a.sektion - b.sektion || (a.nr === 57 || a.nr === 58 ? 2.5 : a.nr) - (b.nr === 57 || b.nr === 58 ? 2.5 : b.nr));

if (felter.length !== 99) throw new Error(`Forventede 99 felter, fik ${felter.length}`);
for (const f of felter) if (!f.spoergsmaal) throw new Error(`Felt ${f.nr} mangler et spørgsmål`);
for (const [fra, til] of Object.entries(FLYTTET)) {
  const findes = (id) => felter.some((f) => f.id === id.slice(0, 3) && f.valg.some((o) => o.id === id[3]));
  if (findes(fra) || !til.every(findes)) throw new Error(`FLYTTET ${fra} passer ikke`);
}
const typer = { n: 'Naturlig, støtte', k: 'Krav, rundekrav', s: 'Specialaftale (alerteres)', u: 'Sans, jævn', p: 'Spærrende, advarsel', d: 'Definition' };
writeFileSync(new URL('../systembygger/data/valg.json', import.meta.url), JSON.stringify({ format: 'systembygger-valg/1', typer, flyttet: FLYTTET, felter }, null, 1) + '\n');
console.log(felter.length, 'felter,', felter.reduce((s, f) => s + f.valg.length, 0), 'valg');
