// Bygger systembygger/data/rubrikker.json og moduler.json (SPEC-systembygger.md).
// Kør fra repoets rod:  node tools/bygge_systembygger_data.mjs
import { writeFileSync, readFileSync } from 'node:fs';

const ud = (f, d) => writeFileSync(new URL('../systembygger/data/' + f, import.meta.url), JSON.stringify(d, null, 1) + '\n');
const R = [];
const r = (id, gruppe, dbf, niveau, forklaring, o = {}) => R.push({ id, gruppe, dbf, kort: o.kort || 'stort', niveau, max: o.max || 600, vigtig: o.vigtig || 9, forklaring });

// Systemsiden: grundsystem, åbent forsvar, bluff
r('grundsystem', 'System', 'Grundsystem og generel stil', 1, 'Et resumé, der kan læses på 20 sekunder: navn, 4- eller 5-korts major, stærk eller flertydig ♣, 1NT-styrke, 2-over-1 og særlige træk.', { kort: 'begge', vigtig: 2 });
r('aabent-forsvar', 'System', 'Meldinger, som kan kræve særligt forsvar: Åbent forsvar-aftaler', 1, 'Meldinger, modstanderne kan have brug for at forsvare sig mod. Skrives "Ingen", hvis der ingen er; manglende oplysninger kan give fradrag i KP. Højst én melding pr. linje, og henvis til noterne, fx "SE NOTE 1".', { kort: 'begge', vigtig: 1 });
r('forsvar-andet', 'System', 'Meldinger, som kan kræve særligt forsvar: Andet', 3, 'Øvrige meldinger, der kan kræve særligt forsvar og ikke hører under åbent forsvar-aftaler.', { vigtig: 3 });
r('kravsituationer', 'System', 'Specielle kravsituationer', 3, 'Meldinger, der er krav efter en usædvanlig melding, fx krav i fjerde farve eller krav efter modstandernes indgreb.', { kort: 'begge' });
r('vigtige-oplysninger', 'System', 'Vigtige oplysninger, der ikke passer ind i skemaet', 3, 'Alt andet, modstanderne bør vide. Henvis til noterne.', { kort: 'begge' });
r('bluff-hyppighed', 'System', 'Bluff: hyppighed', 2, 'For hver spiller: aldrig, sjældent eller ofte. Ofte er mindst 1 gang pr. 100 gange, aldrig er højst 1 gang pr. 1000.', { kort: 'begge', vigtig: 4 });
r('bluff-moenster', 'System', 'Bluff: mønster', 3, 'Hvordan bluffen typisk ser ud, fx "oftest åbning 1♥/1♠ i 3. hånd".', { vigtig: 5 });

// Åbninger (20 rækker × 7 kolonner)
const aab = [['1c', '1♣'], ['1d', '1♦'], ['1h', '1♥'], ['1s', '1♠'], ['1nt', '1NT'], ['2c', '2♣'], ['2d', '2♦'], ['2h', '2♥'], ['2s', '2♠'], ['2nt', '2NT'],
  ['3c', '3♣'], ['3d', '3♦'], ['3h', '3♥'], ['3s', '3♠'], ['3nt', '3NT'], ['4c', '4♣'], ['4d', '4♦'], ['4h', '4♥'], ['4s', '4♠'], ['4nt', '4NT']];
aab.forEach(([k, n], i) => {
  const lav = i < 5 || k === '2c' || k === '2d';
  const niv = (b) => (lav ? b : Math.min(b + 1, 4));
  const o = (hj) => ({ vigtig: lav ? 6 : 9, max: hj });
  r(`aab-${k}-kunstig`, 'Åbninger', `Åbning ${n}: kunstig?`, niv(1), 'Ja, hvis åbningen ikke viser den nævnte farve eller sans efter vejledningens definition; ellers nej.', { ...o(200), kort: 'begge' });
  r(`aab-${k}-min`, 'Åbninger', `Åbning ${n}: mindste antal kort`, niv(1), 'Mindste antal kort i farven. Er det forskelligt efter zone, skrives det som "UZ: 5, IZ: 6".', { ...o(200), kort: 'begge' });
  r(`aab-${k}-negdbl`, 'Åbninger', `Åbning ${n}: negativ dobling indtil`, niv(2), 'Det højeste trin, en dobling af modstandernes indmelding er negativ (oplysnings) i, fx "3♠".', { ...o(200) });
  r(`aab-${k}-besk`, 'Åbninger', `Åbning ${n}: beskrivelse`, niv(1), 'Styrke og fordeling. Valg af åbningsfarve (4-4, 3-3 i minor, 5-5), bundgrænse for jævn og ujævn hånd, 3. hånd og usædvanlige fordelinger.', { ...o(600), kort: 'begge' });
  r(`aab-${k}-svar`, 'Åbninger', `Åbning ${n}: svar`, niv(2), 'Svarene og deres betydning, kort og i prioriteret rækkefølge.', { ...o(600), kort: 'begge' });
  r(`aab-${k}-videre`, 'Åbninger', `Åbning ${n}: videre meldeforløb`, niv(3), 'Det videre meldeforløb, hvor det afviger fra naturlig melding, fx åbners genmeldinger.', { ...o(600) });
  r(`aab-${k}-forhaand`, 'Åbninger', `Åbning ${n}: meldinger af forhåndspasset hånd`, niv(4), 'Hvordan aftalerne ændres, når åbneren eller svareren har passet.', { ...o(600) });
});
r('slemkonventioner', 'Åbninger', 'Slemkonventioner', 2, 'Esspørgsmål (Gerber, Blackwood, RKC 1430/3014), kontrolmeldinger og andre værktøjer til slem.', { kort: 'begge', vigtig: 7 });

// Defensive og konkurrerende meldinger
const def = [
  ['indmeldinger', 'Indmeldinger (stil, svar, 1/2-trækket, genåbning)', 1, 'Naturlige indmeldinger: styrke, farvelængde, svar og genåbning.'],
  ['indmelding-1nt', 'Indmelding 1UT (2./4. hånd, svar, genåbning)', 1, 'Styrke og svar på en sansindmelding i 2. og 4. hånd, og genåbning.'],
  ['springindmeldinger', 'Springindmeldinger (stil, svar, usædvanlig sans)', 2, 'Springindmeldinger og usædvanlig sans (Michaels, usædvanlig 2NT): betydning og svar.'],
  ['cuebid', 'Cuebid med/uden spring (stil, svar, genåbning)', 2, 'Hvad cuebid af modstandernes farve viser, med og uden spring, og svarene.'],
  ['mod-sans', 'Mod sans (stærk/svag, genåbning, passet hånd)', 2, 'Forsvar mod 1NT: styrke, konventioner (Cappelletti, DONT, Multiforsvar m.fl.) og passet hånd.'],
  ['mod-spaerreaabning', 'Mod spærreåbning (dbl., cuebids, spring, sans)', 2, 'Dobling, cuebid, spring og sans efter modstandernes spærreåbning.'],
  ['mod-kunstige', 'Mod kunstige stærke åbninger (det vil sige 1♣ og 2♣)', 3, 'Forsvar mod kunstige stærke åbninger.'],
  ['efter-od', 'Efter modpartens oplysningsdobling', 2, 'Fx om redobling betyder styrke, og hvad nye farver viser.'],
  ['oplysningsdobling', 'Doblinger: oplysningsdobling (stil, svar, genåbning)', 1, 'Styrke, fordeling og svar på oplysningsdoblinger, og genåbning.'],
  ['specielle-doblinger', 'Doblinger: specielle, kunstige og konkurrerende D/RD', 3, 'Støttedoblinger, negative doblinger og andre doblinger, hvis betydning ikke er "straf".']];
def.forEach(([id, t, n, h]) => r(id, 'Defensive meldinger', t, n, h, { vigtig: n === 1 ? 8 : 9, kort: 'begge' }));

// Linjerne på det lille systemkort, som de store rubrikker ikke har en plads til.
[['indmelding-1nt-svar', 'Indmelding 1UT: svar'], ['indmelding-4haand', '1UT i 4. hånd (genåbning)'], ['minorspring', 'Minorspring'],
  ['mod-multi', 'Mod Multi 2♦'], ['mod-spaer-34', 'Mod svag 3- og 4-åbning']].forEach(([id, t]) => r(id, 'Defensive meldinger', t, 2, 'Aftalen i få ord; den står på det lille systemkorts egen linje.', { kort: 'begge', max: 200 }));
r('farveskift', 'Signaler', 'Farveskift', 2, 'Hvad et farveskift eller kortet ved farveskift viser.', { kort: 'begge', max: 200 });

// Åbningsudspil
['farve', 'sans', 'senere', 'spilfoerer'].forEach((k, i) => {
  const n = ['Farve', 'Sans', 'Senere i spillet', 'Gennem spilfører'][i];
  r(`udspil-${k}`, 'Åbningsudspil', `Åbningsudspil: ${n}, udspil`, 1, 'Hvilket udspil der foretrækkes.', { max: 300, kort: 'begge' });
  r(`udspil-${k}-makker`, 'Åbningsudspil', `Åbningsudspil: ${n}, makkers farve`, 1, 'Hvad der spilles ud, når makker har meldt farven.', { max: 300 });
});
r('udspil-oevrigt', 'Åbningsudspil', 'Åbningsudspil: øvrigt', 2, 'Andre aftaler om åbningsudspil.', { max: 300 });
['Es', 'Konge', 'Dame', 'Bonde', '10', '9', 'Højt', 'Lavt'].forEach((k, i) => {
  const id = ['es', 'konge', 'dame', 'bonde', 'tier', 'ni', 'hojt', 'lavt'][i];
  r(`udkort-${id}-farve`, 'Udspillede kort', `Udspil, hvad ${k} typisk er fra: mod farve`, 1, 'Hvad det udspillede kort typisk er fra mod en farvekontrakt.', { max: 200 });
  r(`udkort-${id}-sans`, 'Udspillede kort', `Udspil, hvad ${k} typisk er fra: mod sans`, 1, 'Hvad det udspillede kort typisk er fra mod en sanskontrakt.', { max: 200 });
});

// Signaler
const kol = [['makker', 'Makkers udspil'], ['modp', 'Modpartens udspil'], ['afkast', 'Afkast']];
[['farve', 'Farve'], ['sans', 'Sans']].forEach(([a, an]) => [1, 2, 3].forEach((p) => kol.forEach(([k, kn]) =>
  r(`sig-${a}-${p}-${k}`, 'Signaler', `Signaler i prioriteret orden: ${an} ${p}, ${kn.toLowerCase()}`, p === 1 ? 1 : 3, 'L=lige, U=ulige, K=kald, A=afvisning, F=farveskift. Skrives i den rækkefølge, de bruges.', { max: 100 }))));
r('sig-beskrivelse', 'Signaler', 'Signaler: beskrivelse (inkl. trumfsignaler)', 2, 'Beskrivelse af signalsystemet inklusive trumfsignaler.', { max: 600, kort: 'begge' });

// Supplerende beskrivelse
for (let i = 1; i <= 10; i++) r(`note-${i}`, 'Supplerende beskrivelse', `Supplerende beskrivelse: note ${i}`, i <= 3 ? 3 : i <= 6 ? 4 : 5, 'En note, felterne kan henvise til ("SE NOTE ' + i + '"). Hver note skrives for sig.', { max: 2000 });

ud('rubrikker.json', R);

// Moduler
const kortId = (id) => JSON.parse(readFileSync(new URL(`../data/kort/${id}.json`, import.meta.url), 'utf8'));
const M = [];
const m = (id, niveau, plads, o = {}) => {
  const k = o.kort === null ? null : (o.kort || id);
  M.push({ id, titel: o.titel || (k ? kortId(k).navn : id), kort: k, trener: o.trener === undefined ? (k && k !== 'index' ? id : null) : o.trener, plads, niveau, ...(o.tekst ? { tekst: o.tekst } : {}) });
};
m('stayman', 1, '1NT-2C', { tekst: { 'aab-1nt-svar': '2♣ er Stayman og spørger efter 4-korts major.' } });
m('ff-gerber', 1, '4C-NT');
m('ms-udspil-farve', 1, 'udspil-farve', { trener: 'ms-udspil-farve' });
m('ms-udspil-sans', 1, 'udspil-sans', { trener: 'ms-udspil-sans' });
m('markeringer', 1, 'signaler');
m('transfer', 2, '1NT-2D2H', { tekst: { 'aab-1nt-svar': '2♦ og 2♥ er overføringer til henholdsvis ♥ og ♠.' } });
m('michaels', 2, 'mod-farve-michaels');
m('usaedvanlig-2nt', 2, 'mod-farve-2nt');
m('ff-ogust', 2, '2M-2NT');
m('ff-1430', 2, 'slem-rkc');
m('fjerde-farve', 2, '4-farve');
m('truscott', 2, '2NT-truscott');
m('cuebids', 2, 'cuebid');
m('ff-overfoeringer', 3, '1NT-overfoering');
m('ff-ass', 3, 'ass');
m('ff-flannery', 3, '2D', { tekst: { 'aab-2d-kunstig': 'Ja', 'aab-2d-besk': 'Flannery: 4 ♠ og 5 ♥, 11–15 hp.' } });
m('ff-omvendt-minor', 3, 'omvendt-minor');
m('ff-dont', 3, 'mod-1NT');
m('cappelletti', 3, 'mod-1NT');
m('ff-lebensohl', 3, 'lebensohl');
m('ff-michaels', 3, 'mod-farve-michaels');
m('splinter', 3, 'splinter');
m('ff-trial-bids', 3, 'trial');
m('bekkasin', 3, 'bekkasin');
m('jacoby-2nt', 3, 'jacoby-2nt');
m('ff-two-over-one', 3, '2-over-1');
m('xy-sans', 3, 'xy-sans');
m('ff-fast-arrival', 3, 'fast-arrival');
m('ff-staerke-genmeldinger', 3, 'genmeldinger');
m('ff-revers', 3, 'revers');
m('ff-genaabning', 3, 'genaabning');
m('ff-doblinger', 3, 'doblinger');
m('ff-revideret-omvendt-bergen', 3, 'omvendt-bergen');
m('ff-2kl', 3, '2C');
m('multi-2ru', 4, '2D');
m('ekren-2ru', 4, '2D');
m('muiderberg', 4, '2H2S');
m('brozel', 4, 'mod-1NT');
m('multiforsvar', 4, 'mod-1NT');
m('smolen', 4, '1NT-smolen');
m('texas', 4, '1NT-4D4H', { tekst: { 'aab-1nt-svar': '4♦ og 4♥ er overføringer til henholdsvis 4♥ og 4♠.' } });
m('rubensohl', 4, 'lebensohl');
m('lavinthal', 4, 'signaler');
m('ff-kravpas', 4, 'kravpas');
m('gazzilli', 5, '1C-gazzilli');
m('trelde', 5, 'trelde');
m('exclusion-blackwood', 5, 'slem-exclusion');
m('okuneff', 5, 'okuneff');
m('josephine-5nt', 5, 'slem-josephine');
ud('moduler.json', M);
console.log(R.length, 'rubrikker,', M.length, 'moduler');
