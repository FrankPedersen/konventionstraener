# Spec: Nordisk Standard, fase 3–4 (åbners og svarers 2. melding) — fase 3 og 4 bygget 22. dec 2026 (fase 4 kun efter 1♥ – 1♠); åbner efter to over en og 3M bygget samme dag

Kilde: DBf's "Systemoversigt Nordisk Standard" (folder, Franks to fotos). Intet er bygget. Regel: tal, som kilden ikke angiver, skrives ikke ind; regnede grænser markeres "regnet".
Støttestyrke i oversigten er **htp** (hp + trumfpoint: 1 pr. doubleton, 2 pr. singleton, 3 pr. renonce, når I tilsammen har 8+ trumf). Regelmotoren har kun hp; se spørgsmål 1.

## 1. Hvad oversigten siger
**Åbners 2. melding efter `1x - 1y`**
- 6-farve: genmeld 2/3/4 i egen farve med 12–15 / 16–18 / 19–21.
- Jævn: 12–14 sans billigst muligt; 18–19 sans med enkeltspring.
- To-farvet: ny farve under 2x (5-4) med 12–18; ny farve over 2x (reverse, 5-4) 17–21; spring i ny farve (5-4) 19–21.
- Støtte til svarers farve: 2/3/4y med 12–15 / 16–18 / 19–21 (til 2-trinnet gerne med 3 kort).

**Åbners 2. melding efter `1x - 2y` (to over en, rundekrav)**
- Støtte til 3 med 12–15 htp; 4 i major med 16–18 htp; spring i ny farve (5-4) 19–21. Resten (ny farve, genmelding, sans) er ikke beskrevet ud over 6-farve- og jævn-reglerne ovenfor.

**Svarers 2. melding efter `1x - 1y, 1/2z`**
- 1NT eller 2 i tidligere meldt farve: 6–9. 2NT eller 3 i tidligere meldt farve: 10–12. 3NT eller 4 i tidligere meldt major: 13–15.
- Genmelding af egen farve lover 6-farve; præference på 2-trinnet kan ske på doubleton.
- Fjerde farve: 10+ hp uden anden god naturlig melding; krav til udgang. Åbners svar: støt svarers farve med 3, egen farve med ekstra længde, sans med hold i fjerde farve, ellers anden beskrivende melding.

**Efter 1NT-åbning (15–17):** overførsel 2♦/2♥: Pas under 8 hp, ny farve naturlig udgangskrav, farven på 3-trinnet 6-farve invit, 2NT invit med jævn, åbner passer eller melder 4 i major. Hører til 1NT-træneren, ikke her.

## 2. Hvad oversigten IKKE siger
- Åbners genmelding efter `1M - 2M` (enkelt hævning). Intet om pas/forsøg.
- Om `1M - 1NT` er forcerende. Oversigten kalder den afvisende og giver åbner "sans billigst muligt", så åbner kan synes at passe; 2/1-filen og BIN Standard (bin.no) har 2/1 som udgangskrav, SPF rundekrav.
- Åbners grænse for ny farve efter `1x - 2y`, og åbners genmelding efter 3M.
- 16+ hp hos svarer.

## 3. Konflikter med det, vi allerede har valgt (spørgsmål til Frank)
1. **htp mod hp.** Oversigten tæller støtte i htp, filen i hp. Vil du have htp i reglerne (kræver en ny betingelse i regelmotoren: trumfpoint), eller bliver hp med noten "regnet"?
2. **2NT/3NT uden 5-farve.** Oversigten siger kun "uden major firfarve". Jeg har tilføjet "ikke 5-farve i en lavere farve" (ellers ville to over en melde dem). Det er min tolkning; ok?
3. **1M–1NT forcerende?** 2/1-systemet siger ja, oversigten ser ud til nej. For Nordisk foreslår jeg: ikke krav, åbner passer med 12–14 jævn (oversigtens ordlyd).
4. **Spring i ny farve:** 19–21 (5-4) i Nordisk mod 18+ i 2/1. Foreslår, at hvert system følger sin kilde.
5. **2♥ efter `1♠ - 1NT`:** 12–18 i Nordisk (ny farve under 2x) mod 12–17 i 2/1 (17 var uafgjort). Foreslår 12–18 i Nordisk, da det er kilden.
6. **Støtte efter `1♥ - 1♠`:** Nordisk tillader 2♠ med 3 kort; 2/1 kræver 4+. Foreslår 3+ i Nordisk.
7. **1M–2M:** oversigten er tavs. Genbrug 2/1's regnede Pas ≤15, 3M 16–18, 4M 19+ (markeret regnet)?

## 4. Forslag til bygning (når du har svaret)
Ny regelfil pr. situation som for 2/1: `aabner_1hj`, `aabner_1sp`, `aabner_1hj_1sp`, `aabner_1hj_2hj`, `aabner_1sp_2sp`, `aabner_1hj_1nt`, `aabner_1sp_1nt` med grænserne i punkt 1; svarers 2. melding som fase 4 bagefter. Verificering: huljæger 0 huller/0 overlap/0 døde regler, analysemotoren på de 8.000 giv (Nordisk er i dag 316 fuldførte).

## 5. Afgjort og bygget 22. december 2026 (fase 3)
Frank skrev "fortsæt", uden at svare på de syv punkter enkeltvis; koordinatoren valgte mine forslag i alle syv, og de er bygget (kan ændres, hvis Frank vil have det anderledes):
1. hp i reglerne (htp nævnes på kortet). 2. 2NT/3NT uden 5-farve i en lavere farve (fase 2). 3. 1M–1NT er ikke krav: jævn 12–14 passer. 4. Spring i ny farve 19–21 (5-4). 5. 2♥ efter 1♠–1NT 12–18. 6. 2♠ efter 1♥–1♠ med 3 spar og præcis 5 hjerter, 3♠/4♠ med 4+ spar. 7. 1M–2M: Pas højst 15, 3M 16–18, 4M 19+ (regnet).
Ud over specen valgt af mig (markeret tolket/regnet på kortet og i regelfilen): reverse 2♠ efter 1♥–1NT er 17–18, fordi springet tager 19–21 (oversigten har 17–21 og 19–21, som overlapper); ny farve under 2x gælder også 5-4-2-2 med en to-korts klør; 4-4 og 3-3 i minorerne melder klør.
Regelfilen har fem åbner-situationer (`aabner_1hj`, `aabner_1sp`, `aabner_1hj_1sp`, `aabner_1hj_2hj`, `aabner_1sp_2sp`); pulje 520 hænder; huljæger 0 huller, 0 overlap, 0 døde regler. Ikke med: åbners melding efter to over en og 3M, svarers 2. melding (fase 4).

## 6. Fase 4 bygget 22. december 2026 (svarers 2. melding)
Koordinatoren bad om fase 4 efter Franks "fortsæt", med eget forslag, hvor oversigten er tavs. Fire situationer: `svarer2_1hj_1sp_1nt`, `_2hj`, `_2sp`, `_2kl` (efter `1♥ - 1♠` og åbners 1NT, 2♥, 2♠, 2♣). Svarer har 4+ spar, højst 2 hjerter og 6–15 hp.
Fra oversigten: 6–9 / 10–12 / 13–15 hp for 1NT eller 2 / 2NT eller 3 / 3NT eller 4 i tidligere meldt farve; genmelding af egen farve lover 6-farve (2♠/3♠/4♠ med 6+ spar); fjerde farve (2♦ efter 2♣) fra 10 hp uden anden god naturlig melding og rundekrav.
**Mit forslag, hvor oversigten er tavs (markeret tolket på kortet og i regelfilen):** (1) kun svarer med højst 2 hjerter; 3 hjerter og 16+ hp er ikke med. (2) Præference til hjerter (2♥ med 6–9, 3♥ med 10–12 efter åbners 2♥) kræver præcis 2 hjerter; 4♥ med 13–15 og 2 hjerter efter 2♥. (3) 6–9 hp passer 1NT og 2♥, og efter 2♣ passer svarer med højst 1 hjerte. (4) 3NT meldes uden hold-tjek. (5) 2♦ efter 2♣ er fjerde farve (10–12 hp, højst 2 klør) eller 5+ ruder; 10+ hp med 5+ klør er ikke med. (6) 10–12 hp med 5+ i en lavere farve efter 1NT og 2♥ er ikke med.
Pulje: 702 hænder; huljæger 0 huller, 0 overlap, 0 døde regler på alle 11 situationer. Ikke med: svarers 2. melding efter 1♠-åbning, åbners 2♦ og spring, to over en (svarers) og 3M; åbners melding efter to over en og 3M.

## 7. Åbner efter to over en og 3M, bygget 22. december 2026
Frank skrev "tag dem med"; her er åbners side bygget, svarers 2. melding efter 1♠-åbning, åbners 2♦/spring og to over en (svarers) er ikke. Syv situationer: `aabner_1hj_21kl`, `_21ru`, `aabner_1sp_21kl`, `_21ru`, `_21hj` (1♥ – 2♣/2♦, 1♠ – 2♣/2♦/2♥) og `aabner_1hj_3hj`, `aabner_1sp_3sp`.
Fra oversigten: 6-farve 12–15/16–18/19–21; jævn 12–14 (2NT) og 18–19 (3NT); støtte til 3 med 12–15 (htp); 4 i major med 16–18 (htp); ny farve under 2x 12–18; reverse 17–21; spring i ny farve 5-4 med 19–21.
**Mit forslag, hvor oversigten er tavs (tolket):** hp i stedet for htp; støtte med 3+ kort; reverse 17–18 (springet tager 19–21); 5-4-2-2 melder den billigste nye farve; ny farve på 3-trinnet er rundekrav; efter 3M Pas højst 14 og 4M 15+ (regnet: 10 + 15 = 25). Uden for: 16+ hp med støtte i en minor og ingen anden melding, spring på 4-trinnet, 19+ hp med støtte i svarers major.
Pulje: 1059 hænder (18 situationer); huljæger 0 huller, 0 overlap, 0 døde regler.

## 8. Svarers 2. melding efter 1NT og 3M, åbners svar på invit (22. december 2026)
Koordinatoren bad om svarers 2. melding i de resterende forløb. Femten nye situationer, valgt efter, hvor analysemotoren (8.000 giv) stoppede: svarer efter `1M - 1NT` og åbners 2M/2♦/2♣ (1♥ også 2♠): Pas; efter åbners 3M: 3NT/4M med 9–10 hp, ellers Pas; efter `1M - 2M - 3M`: 4M med 9 hp, ellers Pas; åbners svar på svarers 3-invit efter `1♥ - 1♠ - 2♠/2♥`: 4M med 14–15 hp (og 4+ spar), ellers Pas; og svarer efter `1♥ - 1♠ - 2♦` (som efter 2♣: 6-farve, 3NT, 3♦ med 3+ ruder, 3♣ som fjerde farve eller 5+ klør, præference 2♥ med 2 hjerter).
Alt dette er **tolket eller regnet**: oversigten giver kun 6–9/10–12/13–15 og fjerde farve, ikke svar efter 1NT eller åbners svar på invit. Valgene: 1NT er afvisende, så svarer passer åbners nye farve uden præference; 25 hp i alt er udgangsgrænsen (16 + 9 efter åbners 3M; 14 + 10–12 efter svarers invit).
Ikke med: svarers 2. melding efter åbners 2NT og spring, efter `1♠ - 2♥/2♦` og to over en, og åbners svar på svarers 2NT og 3♣/3♦-invit.

## 9. Svarers hænder uden for, bygget 22. december 2026
Frank sagde ja til forslaget (2A og punkt 5, ingen spring i ny farve nu, 16+ hp via ny farve og fjerde farve). Analysemotoren viste, at næsten alle stop skyldtes svarers første melding.
**Svarers første melding:** 3 trumf og 10–12 hp med doubleton eller kortere melder 3M, 4-3-3-3 med 10 hp melder 2M og med 11–12 hp 2NT (tolket); 5+ trumf og højst 9 hp tæller htp (2M 6–9, 3M 10–12, 4M 13+); 10–12 hp med 4+ trumf og renonce eller 6+ trumf melder 4M ved 13+ htp; 5-farve ved siden af støtten: ny farve først; 6–9 hp med 3 hjerter og 4+ spar melder 2♥; 4 hjerter efter 1♠ med 11+ hp melder 2♥; 16+ hp melder ny farve (1♠, 2♣, 2♦, 2♥), aldrig en afsluttende melding. Regelmotoren har fået `htp` (hp plus 1/2/3 for doubleton/singleton/renonce uden for trumffarven).
**Efter `1♥ - 1♠`:** 16+ hp melder 3♣/3♦ (længste minor, 3+) efter 1NT, 2♥ og 2♠, og fjerde farve efter 2♣ (2♦) og 2♦ (3♣); 3+ hjerter med 10–12 hp melder 3♥ (invit), med 13–15 hp 4♥. Ny farve på 3-trinnet efter støtte er krav til udgang (tolket; mange bruger den som udgangsforsøg, Wikipedia, Game try).
**Springet i ny farve er udskudt**, til åbners genmeldinger på 3-trinnet er aftalt.
**Uden for:** 16+ hp uden 3-farve i en lavere farve (fx 6+ trumf og 3-2-2). Ikke bygget: svarers 2. melding efter to over en (heller ikke 16+), åbners svar på ny farve på 3-trinnet og fjerde farve.
Pulje: 1353 hænder (33 situationer); huljæger 0 huller, 0 overlap, 0 døde regler.

## 10. Svarers 2. melding efter to over en, bygget 22. december 2026
Frank skrev "fortsæt"; koordinatoren læste det som ja. 28 forløb: efter 1♥ – 2♣/2♦ og 1♠ – 2♣/2♦/2♥ og åbners 2M, 3M, 2NT, hævning af svarers farve og ny farve.
**Kilder:** tynde. DBf-oversigten giver 6–9/10–12/13–15 og fjerde farve; Belk (Cornell, Fourth Suit Forcing) og Wikipedia (Acol) beskriver ikke svarers 2. melding efter to over en for Nordisk. **Alt er derfor tolket eller regnet.**
**Valg:** 25 hp til udgang; 11–12 hp inviterer (3M, 3 i egen 6-farve, 2NT) eller passer med 11 hp; 13–15 hp udgang (4M med fit, ellers 3NT eller 4♥); præference 2M med doubleton; ny farve på 3-trinnet fra åbner er krav; 16+ hp melder ny farve eller fjerde farve, aldrig en afsluttende melding.
**Uden for:** 16+ hp uden en ny farve at melde (bl.a. efter åbners 3M, hvor slem ikke er bygget); åbners spring i ny farve og reverse 2♠; 3NT og 4M fra åbner slutter forløbet. Ikke bygget: åbners svar på fjerde farve og ny farve.
Pulje: 2494 hænder (61 situationer); huljæger 0 huller, 0 overlap, 0 døde regler.

## 11. To rettelser i svarers 2. melding (22. december 2026)
Holdt op mod DBf-oversigten:
1. **Reverse efter 1♥ – 1NT – 2♠** (17–18 hp) passede svarer altid, selv om vores egen regel siger krav i en runde. Nu melder svarer 3♥/4♥ med 2 hjerter og ellers 2NT/3NT eller 3 i en 6-farve. Kravet og svarene er tolket (oversigten siger kun 17–21).
2. **Præference på doubleton:** efter 1M – 1NT og åbners nye farve melder svarer 2M med præcis 2 i majoren og højst 3 i den anden farve. Oversigten tillader præference på doubleton; brugen efter 1NT er tolket.
**Afvigelse:** træneren forudsætter 5+ kort i 1♥ og 1♠; oversigten tillader 4. Det står på kortet.
Ikke afgjort: htp for begge hænder ved støtte, og åbners svar på invit og fjerde farve.

## 12. htp ved fit i major, åbners svar på invit og fjerde farve (22. december 2026)
Frank sagde ja til begge dele.
**htp:** ved fit i major tæller både åbner og svarer htp (som DBf-oversigten), og omkring 26 point giver udgang. Uden fit og i sans tælles hp. Grænserne: åbner efter 2M passer med højst 16 htp, inviterer med 17–19 og melder 4M med 20+; efter 3M 4M med 14+ htp; svarer efter 1M – 2M – 3M 4M med 8+ htp. Invit fra svarer tages med 15+ htp (14+ hp i sans). Regnet.
**Gevinsten målt** (parret på spil, som begge regelsæt fører til ende, 8.000 giv): +0,85 ± 0,26 og +0,92 ± 0,25 IMP pr. spil med støtte (to seeds).
**Åbners svar på invit og fjerde farve:** 24 forløb, valgt efter hvor analysemotoren stoppede. Fra oversigten: efter fjerde farve støtter åbner svarers farve med 3 trumf, melder egen farve med ekstra længde eller sans med hold i fjerde farve, ellers en beskrivende melding. Rækkefølgen, valget uden hold og alle svar på invit er **tolket eller regnet**.
**Øvehænder:** fordelingen trækkes nu med den hyppighed, den har ved bordet (før trak alle fordelinger lige tit, så renoncer og lange farver var stærkt overrepræsenteret).
**Ikke med:** åbners svar efter svarers præference, ny farve på 3-trinnet og spring i ny farve.
Pulje: 3005 hænder (85 situationer); huljæger 0 huller, 0 overlap, 0 døde regler.

## 13. Åbners svar på svarers præference (23. december 2026)
Frank bad om hullet. Syv forløb: efter `1M - 1NT` og `1♥ - 1♠`, når åbner har vist en anden farve, og svarer går tilbage til 2 i åbningsfarven.
**Kilder:** rpbridge.net (Richard Pavlicek, *Opener's Third Bid*, læst 23. december 2026): efter en præference byder åbner kun igen med 17+ eller ekstrem fordeling, og 2NT er 17–18; præference tæller ikke som støtte. DBf-oversigten er tavs.
**Regler:** Pas med højst 16 hp; 3 i åbners anden farve med 17–18 og 5+ kort (tolket); ellers 2NT med 17–18. 3 i åbningsfarven findes ikke, fordi en 6-farve med 16+ hp melder 3M i 2. melding.
**Ikke med:** svarers svar på invitten.
Pulje: 3152 hænder (92 situationer); huljæger 0 huller, 0 overlap, 0 døde regler (200.000 hænder).

## 14. Svarers meldinger efter åbners spring og 2NT (23. december 2026)
Frank sagde ja. 13 forløb: efter 1♥ – 1♠ og åbners 3♠, 3♥, 2NT, 3♦, 3♣; efter 1♠ – 1NT og 2NT, 3♥, 3♦, 3♣; efter 1♥ – 1NT og 2NT, 3♠, 3♦, 3♣.
**Kilder:** DBf-oversigten giver kun åbners styrke (2NT 18–19, spring i ny farve 19–21, 3 i egen farve eller støtte 16–18). **Alle svarers meldinger er tolket eller regnet.**
**Valg:** efter invit (3M) udgang med 9+ htp ved fit, ellers Pas; efter 2NT udgang med 7+ hp; spring i ny farve er udgangskrav, så svarer vælger udgang (støtte, egen farve, 5 i åbners minor uden hold i den umeldte farve, ellers 3NT). Ingen nye kunstige meldinger.
**Ikke med:** slemhænder (16+ hp efter 3♠/3♥ og 13+ hp efter 2NT og spring ved 1♥ – 1♠) og svarers svar på spring efter to over en.
Pulje: 3446 hænder (105 situationer); huljæger 0 huller, 0 overlap, 0 døde regler (200.000 hænder).
