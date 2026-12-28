// Bygger systembygger/data/valg.json: de 56 felter med strukturerede valg (SPEC-systembygger-valg.md).
// Hvert valg har label (formularen), kort (højst 35 tegn, til DBf-kortets rubrik), dok (forklaring til dokumentet),
// kortId (valgfrit, kort i data/kort/ til Bilag A og trænerlinks), type (farven i oversigtsarket) og udelukker
// (valg-id'er i samme felt, som ikke kan vælges sammen med dette).
// Typer: n naturlig/støtte, k krav/rundekrav, s specialaftale (alerteres), u sans/jævn, p spærrende/advarsel, d definition.
// Kør fra repoets rod:  node tools/bygge_systembygger_valg.mjs
import { writeFileSync } from 'node:fs';

const DEL = {
  1: 'Del 1: Grundsystem', 2: 'Del 2: Åbninger', 3: 'Del 3: Svar og genmeldinger', 4: 'Del 4: Konkurrence og forsvar', 5: 'Del 5: Slem og modspil',
};
const SEKTION = { 1: 'Åbningsmeldinger', 2: 'Svarmeldinger', 3: 'Genmeldinger, konventioner og slem', 4: 'Konkurrerende meldinger og doblinger', 5: 'Indmeldinger og forsvar mod 1NT og spær', 6: 'Udspil og markeringer' };
const felter = [];
let nr = 0;
const F = (sek, titel, maal, del, valg, o = {}) => {
  nr++;
  felter.push({
    id: `v${String(nr).padStart(2, '0')}`, nr, sektion: sek, sektionsnavn: SEKTION[sek], rubrik: titel, maal, dokumentdel: DEL[del], multi: !!o.multi,
    valg: valg.map(([label, kort, dok, x = {}], i) => ({ id: String.fromCharCode(97 + i), label, kort, dok, type: x.t || 'n', ...(x.k ? { kortId: x.k } : {}), ...(x.x ? { udelukker: x.x } : {}) })),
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
]);
F(1, 'Betydning af 2♦-åbning', 'aab-2d-besk', 2, [
  ['Multi 2♦: svag to i en major', 'Multi: svag to i en major', '2♦ viser en 6-korts farve i hjerter eller spar med 5–10 hp (Multi 2♦, se kortet).', { t: 's', k: 'multi-2ru' }],
  ['Svag to i ruder', '2♦: svag to, 6-korts ruder', '2♦ er en naturlig, svag åbning med en 6-korts ruderfarve.', { t: 'p' }],
  ['Ekren: begge major, 6–10 hp', 'Ekren: begge major, 6–10 hp', '2♦ viser 6–10 hp og mindst 4-4 i majorfarverne (Ekren, se kortet).', { t: 's', k: 'ekren-2ru' }],
  ['Flannery: 5♥ og 4♠, 11–15 hp', 'Flannery: 5♥ og 4♠, 11–15 hp', '2♦ viser præcis 5 hjerter og 4 spar med 11–15 hp (Flannery, se kortet).', { t: 's', k: 'ff-flannery' }],
]);
const toer = (m, navn) => [
  ['Svag to: 6-korts farve, 5–10 hp', `2${m}: svag to, 6-korts farve`, `2${m} er en svag åbning med en 6-korts ${navn} og 5–10 hp.`, { t: 'p' }],
  ['Muiderberg: 5 i majoren og 4+ i en minor', `Muiderberg: 5${m} og 4+ minor`, `2${m} viser en femfarve i ${navn} og mindst fire kort i en ukendt minor med ca. 5–10 hp (Muiderberg, se kortet).`, { t: 's', k: 'muiderberg' }],
  ['Stærk to (Acol): omkring 8 stik', `2${m}: stærk to (Acol), ca. 8 stik`, `2${m} er en stærk åbning (Acol-to) med omkring 8 spillestik og krav i én runde.`, { t: 'k' }],
];
F(1, 'Betydning af 2♥-åbning', 'aab-2h-besk', 2, toer('♥', 'hjerterfarve'));
F(1, 'Betydning af 2♠-åbning', 'aab-2s-besk', 2, toer('♠', 'sparfarve'));
F(1, 'Betydning af 2NT-åbning', 'aab-2nt-besk', 2, [
  ['20–21 hp, jævn', '2NT: 20–21 hp, jævn', '2NT viser en jævn hånd med 20–21 hp.', { t: 'u' }],
  ['21–22 hp, jævn', '2NT: 21–22 hp, jævn', '2NT viser en jævn hånd med 21–22 hp.', { t: 'u' }],
  ['22–24 hp, jævn', '2NT: 22–24 hp, jævn', '2NT viser en jævn hånd med 22–24 hp.', { t: 'u' }],
  ['Begge minor, svag (5-5)', '2NT: begge minor, svag', '2NT viser en svag hånd med mindst 5-5 i minorfarverne.', { t: 'p' }],
]);
F(1, 'Farvekvalitet ved spærreåbning', 'aab-3c-besk', 2, [
  ['God farve: 2 af de 3 øverste honnører', 'God farve: 2 af 3 øverste honnører', 'En spærreåbning kræver en god farve: mindst to af de tre øverste honnører.', { t: 'p' }],
  ['Disciplineret i zonen, aggressiv uden for', 'Disciplineret IZ, aggressiv UZ', 'Spærreåbninger er disciplinerede i zonen (IZ) og mere aggressive uden for zonen (UZ).', { t: 'p' }],
  ['Aggressiv: farven kan mangle topfigurer', 'Aggressiv: kan mangle topfigurer', 'Aggressiv stil: en spærreåbning kan have en farve uden de øverste honnører.', { t: 'p' }],
]);
F(1, 'Betydning af 3NT-åbning', 'aab-3nt-besk', 2, [
  ['Gambling: lang solid minor', '3NT: gambling, lang minor', '3NT viser en lang, solid minor uden honnører uden for farven (gambling).', { t: 'p' }],
  ['Naturlig: jævn, 25–27 hp', '3NT: jævn, 25–27 hp', '3NT viser en jævn hånd med 25–27 hp.', { t: 'u' }],
]);
F(1, 'Namyats (4♣- og 4♦-åbning)', 'aab-4c-besk', 2, JN(
  'Ja: 4♣ = stærk 4♥, 4♦ = stærk 4♠', 'Namyats: 4♣ = 4♥, 4♦ = 4♠', '4♣ viser en stærk 4♥-åbning og 4♦ en stærk 4♠-åbning (Namyats).', 'Nej: naturlige spærreåbninger', '4♣/4♦: naturlige spærreåbninger', '4♣ og 4♦ er naturlige spærreåbninger.', { ja: { t: 's' }, nej: { t: 'p' } }));

// ---------- Sektion 2: Svarmeldinger ----------
F(2, 'Spring til 2♥/2♠ over 1♣/1♦', 'aab-1c-svar', 3, [
  ['Stærkt spring: 16+ hp, krav', 'Spring i ny farve: 16+ hp, krav', 'Et spring i en ny farve over 1♣/1♦ viser en stærk hånd (ca. 16+ hp) og er krav.', { t: 'k' }],
  ['Svagt spring: 6-korts farve, 5–7 hp', 'Spring i ny farve: svagt, 6-korts', 'Et spring i en ny farve over 1♣/1♦ er svagt og viser en 6-korts farve med 5–7 hp.', { t: 'p' }],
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
  ['Stenberg 2NT: udgangskrav, 4+ trumf', '2NT: Stenberg, 4+ trumf, krav', '2NT viser åbningsstyrke og 4+ trumf og er udgangskrav (Stenberg, den svenske variant af Jacoby 2NT).', { t: 's' }],
  ['Invit eller bedre: 10+ hp, 4+ trumf', '2NT: invit+, 10+ hp, 4+ trumf', '2NT viser mindst 10 point og 4+ trumf, inviterende eller stærkere; meldingen er krav til 3 i majoren.', { t: 's' }],
]);
F(2, 'Spring til 3♣/3♦ over 1♥/1♠', 'aab-1s-svar', 3, [
  ['Bergen: 3♣ konstruktiv, 3♦ invit', 'Bergen: 3♣ konstruktiv, 3♦ invit', 'Med 4+ trumf viser 3♣ en konstruktiv støtte og 3♦ en inviterende støtte (Bergen).', { t: 's' }],
  ['Omvendt Bergen: 3♦ = 7–10, 3♣ = 10–11', 'Omvendt Bergen: 3♦ 7–10, 3♣ 10–11', 'Med 4+ trumf viser 3♦ 7–10 støttepoint og 3♣ 10–11 støttepoint (Omvendt Bergen, se kortet).', { t: 's', k: 'omvendt-bergen' }],
  ['Naturlig: 6-korts farve, invit', '3♣/3♦: naturlig, 6-korts, invit', '3♣ og 3♦ er naturlige og inviterende med en 6-korts farve.', { t: 'n' }],
]);
F(2, '3NT som svar på 1♥/1♠', 'aab-1s-svar', 3, [
  ['13–15 hp, jævn, højst doubleton i makkers farve', '3NT: 13–15 hp, jævn', '3NT viser en jævn hånd med 13–15 hp og højst doubleton i makkers major.', { t: 'u' }],
  ['12–14 hp, jævn, højst doubleton i makkers farve', '3NT: 12–14 hp, jævn', '3NT viser en jævn hånd med 12–14 hp og højst doubleton i makkers major.', { t: 'u' }],
]);
F(2, 'Svar på 1NT-åbning', 'aab-1nt-svar', 3, [
  ['Stayman (2♣)', 'Stayman (2♣)', '2♣ er Stayman og spørger efter en 4-korts major.', { t: 's', k: 'stayman', x: ['b'] }],
  ['Amerikansk Stayman (2♣)', 'Amerikansk Stayman (2♣)', '2♣ er Amerikansk Stayman (ASS) og undersøger åbners hele majorfordeling.', { t: 's', k: 'ff-ass', x: ['a'] }],
  ['Jacoby-overføring (2♦/2♥)', 'Jacoby-overføring (2♦/2♥)', '2♦ og 2♥ er overføringer til henholdsvis ♥ og ♠.', { t: 's', k: 'transfer' }],
  ['Overføring til minor (2♠/2NT)', 'Overføring til minor (2♠/2NT)', '2♠ er relæ til 3♣, og 2NT er relæ til 3♦ (overføring til minor).', { t: 's', x: ['e'] }],
  ['Minor Stayman (2♠)', 'Minor Stayman (2♠)', '2♠ spørger efter en 4-korts minor (Minor Stayman).', { t: 's', x: ['d'] }],
  ['Texas-overføring (4♦/4♥)', 'Texas-overføring (4♦/4♥)', '4♦ og 4♥ er overføringer til henholdsvis 4♥ og 4♠ (Texas).', { t: 's', k: 'texas' }],
  ['Gerber (4♣)', 'Gerber (4♣)', '4♣ er Gerber og spørger efter esser.', { t: 'd', k: 'ff-gerber' }],
], { multi: true });
F(2, 'Svar på stærk 2♣-åbning', 'aab-2c-svar', 3, [
  ['2♦ er afventende, andre svar viser en farve', '2♦ afventende (relæ)', '2♦ er afventende (relæ), og andre svar viser en naturlig farve.', { t: 'k' }],
  ['Kontrolsvar: es = 2, konge = 1', '2♣: kontrolsvar (es 2, konge 1)', 'Svarer tæller kontroller (es = 2, konge = 1): 2♦ 0–1, 2♥ 2, 2♠ 3, 2NT 4, 3♣ 5+ (se kortet).', { t: 's', k: 'forslag-2kl-kontrolsvar' }],
]);
F(2, 'Svar på 2NT-åbning', 'aab-2nt-svar', 3, [
  ['Stayman (3♣)', '2NT: Stayman (3♣)', '3♣ er Stayman og spørger efter en 4-korts major.', { t: 's', k: 'stayman', x: ['b', 'f'] }],
  ['Puppet Stayman (3♣)', '2NT: Puppet Stayman (3♣)', '3♣ er Puppet Stayman og spørger efter åbners major.', { t: 's', x: ['a', 'f'] }],
  ['Jacoby-overføring (3♦/3♥)', '2NT: overføring (3♦/3♥)', '3♦ og 3♥ er overføringer til henholdsvis ♥ og ♠.', { t: 's', k: 'transfer' }],
  ['Texas-overføring (4♦/4♥)', '2NT: Texas (4♦/4♥)', '4♦ og 4♥ er overføringer til henholdsvis 4♥ og 4♠ (Texas).', { t: 's', k: 'texas' }],
  ['Gerber (4♣)', '2NT: Gerber (4♣)', '4♣ er Gerber og spørger efter esser.', { t: 'd', k: 'ff-gerber' }],
  // Sidst, så de gemte valg-id'er a–e ikke flyttes.
  ['Amerikansk Stayman (3♣)', '2NT: AM Stayman (3♣)', '3♣ er amerikansk Stayman (ASS) og undersøger åbners majorfarver.', { t: 's', x: ['a', 'b'] }],
], { multi: true });
F(2, 'Omvendt minor (1♣–2♣ og 1♦–2♦)', 'aab-1d-svar', 3, [
  ['Ja: 2 stærk, 3 spærrende', 'Omvendt minor: 2 stærk, 3 spær', '2 i åbningsfarven er stærk støtte (10+ støttepoint), og 3 i farven er spærrende (6–9 støttepoint). En 4-farve i major meldes først.', { t: 's', k: 'ff-omvendt-minor' }],
  ['Nej: 2 viser 6–9, 3 er invit', 'Minor: 2 = 6–9, 3 = invit', 'Et løft til 2 i åbningsfarven viser 6–9 hp, og 3 i farven er inviterende.', { t: 'n' }],
]);

// ---------- Sektion 3: Genmeldinger, konventioner og slem ----------
F(3, 'Efter åbners 1NT-genmelding', 'aab-1d-videre', 3, [
  ['XY-sans: 2♣ invit, 2♦ udgangskrav', 'XY-sans: 2♣ invit, 2♦ krav', '2♣ er relæ til 2♦ med en invitationshånd (10–12 hp), og 2♦ er udgangskrav (12+ hp) (se kortet).', { t: 's', k: 'xy-sans' }],
  ['New Minor Forcing: umeldt minor', 'New Minor Forcing', 'Den umeldte minor er kunstig og krav (New Minor Forcing).', { t: 's' }],
  ['Checkback Stayman: 2♣ invit eller mere', 'Checkback Stayman (2♣)', '2♣ er Checkback Stayman og viser mindst invit.', { t: 's' }],
  ['Naturlige meldinger', 'Efter 1NT-genmelding: naturligt', 'Meldingerne efter åbners 1NT-genmelding er naturlige.', { t: 'n' }],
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
  ['Almindelig Blackwood (4 esser)', 'Blackwood (4 esser)', '4NT spørger efter de 4 esser.', { t: 'd' }],
]);
F(3, 'Drury efter majoråbning i 3. og 4. hånd', 'aab-1h-forhaand', 3, [
  ['Omvendt Drury (Omvendt Toronto): 2♣ = 3+ trumf', 'Omvendt Drury (2♣)', '2♣ viser 3+ trumf og en inviterende hånd (omvendt Drury).', { t: 's' }],
  ['2-vejs Drury: 2♣ = 3 trumf, 2♦ = 4 trumf', '2-vejs Drury (2♣/2♦)', '2♣ viser 3 trumf, og 2♦ viser 4 trumf (2-vejs Drury).', { t: 's' }],
  ['Nej: naturlig 2♣', 'Ingen Drury', '2♣ er naturligt.', { t: 'n' }],
]);
F(3, 'Overtagelse af overføring efter 1NT', 'aab-1nt-videre', 3, JN(
  'Ja: med 4 trumf og maksimum', 'Overtagelse: 4 trumf og max', 'Med 4-korts støtte og maksimum springes der til 3-trinnet i den overførte major (overtagelse).', 'Nej: altid simpel gennemførsel', 'Altid simpel gennemførsel', 'Overføringen gennemføres altid med den simple melding.', { ja: { t: 's' }, nej: { t: 'n' } }));
F(3, 'System på efter åbners 2NT-genmelding', 'aab-1c-videre', 3, JN(
  'Ja: Stayman og overføringer gælder', '2NT-genmelding: system på', 'Efter åbners 2NT-genmelding (ca. 18–19 hp) gælder Stayman og overføringer som efter en 2NT-åbning.', 'Nej: naturlige meldinger', '2NT-genmelding: naturligt', 'Meldingerne efter åbners 2NT-genmelding er naturlige.', { ja: { t: 's' }, nej: { t: 'n' } }));
F(3, 'Splinter', 'aab-1s-svar', 3, JN(
  'Ja: kortfarve og 4+ trumf, udgangskrav', 'Splinter: korthed og 4+ trumf', 'Et dobbeltspring i en ny farve viser korthed (singleton eller renonce) og 4+ trumf og er udgangskrav (se kortet).', 'Nej: naturligt spring', 'Spring er naturlige', 'Spring i en ny farve er naturlige.', { ja: { t: 's', k: 'splinter' }, nej: { t: 'n' } }));
F(3, 'Revers', 'aab-1c-videre', 3, JN(
  'Ja: 16+ hp og rundekrav', 'Revers: 16+ hp, rundekrav', 'Åbners nye højere farve på nyt niveau (revers) viser 16+ hp og er rundekrav (se kortet).', 'Nej: ikke krav', 'Revers: ikke krav', 'Åbners revers er naturlig og ikke krav.', { ja: { t: 'k', k: 'ff-revers' }, nej: { t: 'n' } }));
F(3, 'Smolen', 'aab-1nt-videre', 3, JN(
  'Ja: 5-4 i major efter Stayman', 'Smolen: 5-4 i major', 'Efter 1NT–2♣–2♦ viser 3♥ 5♠ og 4♥, og 3♠ viser 5♥ og 4♠. Udgangskrav (se kortet).', 'Nej: femfarven meldes på 3-trinnet', 'Ingen Smolen', 'Smolen spilles ikke; femfarven meldes på 3-trinnet.', { ja: { t: 's', k: 'smolen' }, nej: { t: 'n' } }));

// ---------- Sektion 4: Konkurrerende meldinger og doblinger ----------
F(4, 'Dobling af indmelding på 1-trinnet', 'specielle-doblinger', 4, [
  ['Negativ dobling: viser umeldte farver', 'Negativ dobling', 'Svarers dobling efter indmelding er negativ og viser de umeldte farver.', { t: 's' }],
  ['Strafdobling', 'Dobling: straf', 'Svarers dobling efter indmelding er til straf.', { t: 'p' }],
]);
F(4, 'Truscott/Jordan efter oplysningsdobling', 'efter-od', 4, JN(
  'Ja: 2NT = støtte, invit eller mere', 'Truscott/Jordan: 2NT = støtte', '2NT viser støtte og mindst invit, og 3 i åbningsfarven er spærrende (Truscott/Jordan, se kortet).', 'Nej: 2NT er naturlig', 'Efter dobling: 2NT naturlig', '2NT er naturlig efter makkers åbning og modstanderens dobling.', { ja: { t: 's', k: 'truscott' }, nej: { t: 'n' } }));
F(4, 'Forsvar mod indmelding efter 1NT', 'aab-1nt-videre', 4, [
  ['Lebensohl: 2NT er relæ til 3♣', 'Lebensohl (2NT relæ til 3♣)', 'Efter indmelding over 1NT er 2NT relæ til 3♣ (Lebensohl).', { t: 's', k: 'lebensohl' }],
  ['Rubensohl: overføringer fra 2NT', 'Rubensohl (overføringer)', 'Fra 2NT og op er hver melding en overføring til næste farve (Rubensohl, se kortet).', { t: 's', k: 'rubensohl' }],
  ['Naturlige meldinger', 'Efter indmelding: naturligt', 'Meldingerne efter modstanderens indmelding over 1NT er naturlige.', { t: 'n' }],
]);
F(4, 'Efter modstanderens oplysningsdobling', 'efter-od', 4, [
  ['Redobling: 10+ hp', 'Redobling: 10+ hp', 'Redobling viser 10+ hp.', { t: 'k' }],
  ['Redobling: 10+ hp, ny farve ikke krav', 'Redobling 10+, ny farve ikke krav', 'Redobling viser 10+ hp, og en ny farve på 1-trinnet er ikke krav.', { t: 'k' }],
]);
F(4, 'System på efter modstanderens 1NT-indmelding', 'indmeldinger', 4, JN(
  'Ja: svarsystemet gælder som uden indmelding', 'Efter 1NT-indmelding: system på', 'Efter modstanderens 1NT-indmelding gælder svarsystemet, som om der var passet.', 'Nej: naturlige meldinger', 'Efter 1NT-indmelding: naturligt', 'Meldingerne efter modstanderens 1NT-indmelding er naturlige.', { ja: { t: 's' }, nej: { t: 'n' } }));
F(4, 'Svarers nye farve på 2-trinnet efter indmelding', 'indmeldinger', 4, [
  ['Naturlig og krav', 'Ny farve på 2-trin: krav', 'En ny farve på 2-trinnet efter modstanderens indmelding er naturlig og krav.', { t: 'k' }],
  ['Naturlig og ikke krav', 'Ny farve på 2-trin: ikke krav', 'En ny farve på 2-trinnet efter modstanderens indmelding er naturlig og ikke krav.', { t: 'n' }],
]);
F(4, 'Forsvar mod usædvanlig 2NT over vores major', 'vigtige-oplysninger', 4, [
  ['Cuebid i en minor viser støtte, 3M er spær', 'Mod usædv. 2NT: cuebid = støtte', 'Efter 2NT for minorfarverne viser et cuebid i en af minorfarverne støtte til åbners major, og 3 i majoren er spærrende.', { t: 's' }],
  ['Naturlige meldinger', 'Mod usædv. 2NT: naturligt', 'Meldingerne efter modstanderens usædvanlige 2NT er naturlige.', { t: 'n' }],
]);
F(4, 'Støttedobling', 'specielle-doblinger', 4, JN(
  'Ja: dobling viser præcis 3-korts støtte', 'Støttedobling: præcis 3 trumf', 'Åbners dobling efter svarers farve og modstanderens indmelding viser præcis 3-korts støtte i svarers farve (støttedobling).', 'Nej: dobling er oplysning', 'Ingen støttedobling', 'Åbners dobling efter modstanderens indmelding er en almindelig oplysningsdobling.', { ja: { t: 's' }, nej: { t: 'n' } }));

// ---------- Sektion 5: Indmeldinger og forsvar mod 1NT og spær ----------
F(5, 'Tofarvede indmeldinger', 'springindmeldinger', 4, [
  ['Michaels cuebid og usædvanlig 2NT', 'Michaels og usædvanlig 2NT', 'Cuebid af modstanderens farve og 2NT er tofarvede indmeldinger (Michaels og usædvanlig 2NT, se kortene).', { t: 's', k: 'michaels' }],
  ['Ghestem: tofarvede med 2NT, 3♣ og cuebid', 'Ghestem: 2NT, 3♣ og cuebid', '2NT, 3♣ og cuebid over en åbning på 1-trinnet viser tofarvede hænder med to af de tre øvrige farver (Ghestem).', { t: 's' }],
  ['Naturlig 2NT: jævn hånd', '2NT-indmelding: naturlig, jævn', '2NT er en naturlig indmelding med jævn hånd.', { t: 'u' }],
]);
F(5, 'Leaping Michaels', 'mod-spaerreaabning', 4, JN(
  'Ja: 4♣/4♦ = minor og umeldt major, udgangskrav', 'Leaping Michaels: 4♣/4♦', 'Over en svag 2-åbning i major viser 4♣/4♦ den minor og den umeldte major, med udgangskrav (Leaping Michaels).', 'Nej: naturlige spring', '4♣/4♦ over svag to: naturlige', '4♣ og 4♦ er naturlige spring over modstanderens svage to.', { ja: { t: 's' }, nej: { t: 'n' } }));
F(5, 'Dobling af modstanderens 1NT-åbning', 'mod-sans', 4, [
  ['Strafdobling', '1NT-dobling: straf', 'Dobling af modstanderens 1NT er til straf og viser en styrke svarende til åbnerens.', { t: 'p' }],
  ['DONT: dobling viser én farve', 'DONT: dobling = én farve', 'Dobling viser en hånd med én ukendt 6-farve (DONT, se kortet).', { t: 's', k: 'ff-dont' }],
]);
F(5, '2♣-indmelding mod modstanderens 1NT', 'mod-sans', 4, [
  ['Landy: begge major', '2♣ mod 1NT: Landy, begge major', '2♣ viser begge majorfarver (Landy).', { t: 's', k: 'multiforsvar' }],
  ['Cappelletti: ukendt enfarvet hånd', '2♣ mod 1NT: Cappelletti, enfarvet', '2♣ viser en ukendt enfarvet hånd (Cappelletti, se kortet).', { t: 's', k: 'cappelletti' }],
  ['DONT: klør og en højere farve', '2♣ mod 1NT: DONT, klør + højere', '2♣ viser klør og en højere farve (DONT, se kortet).', { t: 's', k: 'ff-dont' }],
]);
F(5, '2♦-indmelding mod modstanderens 1NT', 'mod-sans', 4, [
  ['Multi-Landy: ukendt major', '2♦ mod 1NT: Multi-Landy, major', '2♦ viser en ukendt major (Multi-Landy, se kortet).', { t: 's', k: 'multiforsvar' }],
  ['Cappelletti: begge major', '2♦ mod 1NT: Cappelletti, 2 major', '2♦ viser begge majorfarver (Cappelletti, se kortet).', { t: 's', k: 'cappelletti' }],
  ['DONT: ruder og en højere farve', '2♦ mod 1NT: DONT, ruder + højere', '2♦ viser ruder og en højere farve (DONT, se kortet).', { t: 's', k: 'ff-dont' }],
  ['Naturlig ruderfarve', '2♦ mod 1NT: naturlig', '2♦ er en naturlig ruderfarve.', { t: 'n' }],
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
const udsp = () => [
  ['4. højeste fra længste farve', '4. højeste fra længste farve', 'Udspil fra længste og stærkeste farve er 4. højeste.', { t: 'd' }],
  ['3. og 5. højeste', '3. og 5. højeste', 'Udspil er 3. højeste fra en farve med lige antal kort og 5. højeste fra en farve med ulige antal kort.', { t: 'd' }],
  ['Attitude: lavt med honnør, højt uden', 'Attitude: lavt med honnør', 'Udspil af lavt kort viser en honnør i farven, og udspil af højt kort viser ingen honnør (attitude).', { t: 'd' }],
];
F(6, 'Udspil mod sanskontrakt', 'udspil-sans', 5, udsp());
F(6, 'Udspil mod farvekontrakt', 'udspil-farve', 5, udsp());
const afk = () => [
  ['Lavinthal: højt kort = højeste af de to andre farver', 'Lavinthal: højt = højeste farve', 'Et højt afkast beder om den højeste af de to andre farver, et lavt afkast om den laveste. Trumf tæller aldrig med (se kortet).', { t: 'd', k: 'lavinthal' }],
  ['Omvendt kald: lavt kort opfordrer', 'Omvendt kald: lavt opfordrer', 'Et lavt kort opfordrer til at spille farven, og et højt kort afviser (omvendt kald).', { t: 'd' }],
  ['Direkte kald: højt kort opfordrer', 'Direkte kald: højt opfordrer', 'Et højt kort opfordrer til at spille farven, og et lavt kort afviser (direkte kald).', { t: 'd' }],
  ['Ulige/lige: ulige kort opfordrer', 'Ulige/lige: ulige opfordrer', 'Et ulige kort opfordrer til at spille farven, og et lige kort afviser.', { t: 'd' }],
];
F(6, '1. afkast mod sanskontrakt', 'sig-sans-1-afkast', 5, afk());
F(6, '1. afkast mod farvekontrakt', 'sig-farve-1-afkast', 5, afk());
F(6, 'Længdemarkering', 'sig-beskrivelse', 5, [
  ['Standard: højt-lavt viser lige antal', 'Længde: højt-lavt = lige antal', 'Højt-lavt viser et lige antal kort, og lavt-højt viser et ulige antal kort.', { t: 'd' }],
  ['Omvendt: lavt-højt viser lige antal', 'Længde: lavt-højt = lige antal', 'Lavt-højt viser et lige antal kort, og højt-lavt viser et ulige antal kort.', { t: 'd' }],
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
]);
for (const [f, maal] of [['1♣', 'aab-1c-svar'], ['1♦', 'aab-1d-svar']]) F(2, `Svarene på ${f}`, maal, 3, [
  ['1NT 6–10, 2NT 11–12, 3NT 13–15', '1NT 6–10, 2NT 11–12, 3NT 13–15', `Sanssvarene på ${f}: 1NT 6–10 hp, 2NT 11–12 hp og 3NT 13–15 hp.`, { t: 'u' }],
  ['Løft til 2 viser 6–10 hp', `2${f[1]}: løft, 6–10`, `Et løft af ${f} til 2-trinnet viser støtte og 6–10 hp.`],
  ['2 i ny minor er udgangskrav', f === '1♣' ? '2♦: udgangskrav' : '2♣: udgangskrav', 'Den anden minor på 2-trinnet er krav til udgang.', { t: 'k' }],
], { multi: true });
F(5, 'Svarene på 1NT-indmeldingen', 'indmelding-1nt-svar', 4, [
  ['Stayman og overføringer', 'Stayman, overføringer', 'Efter en 1NT-indmelding gælder Stayman og overføringer.', { t: 's' }],
  ['Naturlige meldinger', 'Naturlige svar', 'Efter en 1NT-indmelding er svarene naturlige.'],
]);
F(5, '1NT i 4. hånd (genåbning)', 'indmelding-4haand', 4, [
  ['11–14 hp', '11–14 hp', 'En genåbning med 1NT viser 11–14 hp.', { t: 'u' }],
  ['12–17 hp', '12–17 hp', 'En genåbning med 1NT viser 12–17 hp.', { t: 'u' }],
  ['Samme som direkte', 'Som direkte', '1NT i 4. hånd viser det samme som direkte.', { t: 'u' }],
]);
F(5, 'Minorspring', 'minorspring', 4, [
  ['Svagt: 6-korts farve', 'Svagt, 6-farve', 'Et spring i minor er svagt med en 6-korts farve.', { t: 'p' }],
  ['Mellemstærkt: god 6-farve', 'Mellemstærkt, 6-farve', 'Et spring i minor er mellemstærkt med en god 6-korts farve.'],
  ['Tofarvet', 'Tofarvet', 'Et spring i minor viser to farver.', { t: 's' }],
]);
for (const [titel, maal] of [['Forsvar mod Multi 2♦', 'mod-multi'], ['Forsvar mod svag 3- og 4-åbning', 'mod-spaer-34']]) F(5, titel, maal, 4, [
  ['Dobling er oplysning', 'Dobling: oplysning', 'Dobling er til oplysning.'],
  ['Dobling er straf', 'Dobling: straf', 'Dobling er til straf.', { t: 'p' }],
  ['Naturlige indmeldinger', 'Naturligt', 'Indmeldinger er naturlige.'],
], { multi: true });
F(6, 'Farveskift', 'farveskift', 5, [
  ['Lavinthal', 'Lavinthal', 'Ved farveskift bruges Lavinthal.', { t: 's' }],
  ['Kald og afvisning', 'Kald/afvisning', 'Ved farveskift vises kald eller afvisning.', { t: 'd' }],
]);
// Vises sektion for sektion; 1♣ og 1♦ står lige efter styrken for åbning.
felter.sort((a, b) => a.sektion - b.sektion || (a.nr === 57 || a.nr === 58 ? 2.5 : a.nr) - (b.nr === 57 || b.nr === 58 ? 2.5 : b.nr));

if (felter.length !== 66) throw new Error(`Forventede 66 felter, fik ${felter.length}`);
const typer = { n: 'Naturlig, støtte', k: 'Krav, rundekrav', s: 'Specialaftale (alerteres)', u: 'Sans, jævn', p: 'Spærrende, advarsel', d: 'Definition' };
writeFileSync(new URL('../systembygger/data/valg.json', import.meta.url), JSON.stringify({ format: 'systembygger-valg/1', typer, felter }, null, 1) + '\n');
console.log(felter.length, 'felter,', felter.reduce((s, f) => s + f.valg.length, 0), 'valg');
