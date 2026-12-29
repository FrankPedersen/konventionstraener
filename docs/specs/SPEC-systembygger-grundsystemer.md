# SPEC: Grundsystemer som skabeloner i Systembygger (22. december 2026)

Status: bygget på grenen `systembygger-grundsystemer`.

## Ønsket (Frank, 22. december 2026)

1. Alle sitets grundsystemer kan vælges under "Begynd med en skabelon".
2. ♥ og ♦ er altid røde.
3. Felterne "Eget valg" står på deres egen linje, og svarmulighederne har luft imellem.
4. Felt 17 (2NT som svar på 1♥/1♠) har flere konventioner, fx Bekkasin.

## Skabelonerne

- Seks filer i `systembygger/data/skabeloner/`, bygget af `tools/bygge_systembygger_skabeloner.mjs`.
- Kilden er sitets systemkort `data/kort/grundsystem-*.json`. Det, et kort ikke siger, står tomt (fx 2♣-åbningen i 2 over 1, åbningerne på 2-trinnet i Polsk klør og svarene på 1NT).
- Moduler vælges kun, hvor modulets kort siger det samme som systemkortet (2 over 1: Splinter og Jacoby 2NT).
- Skabelonen beholder spillernavnene og beder om bekræftelse, hvis noget allerede er udfyldt.
- Det gamle eksempel med mange moduler hedder nu "Eksempel med mange konventioner".

## Felt 17

| Valg | Kilde |
| --- | --- |
| Naturlig invit 10–12 hp uden 5-farve | Dansk Bridge Standard (kortet) |
| Bekkasin 2NT | `data/kort/bekkasin.json` |
| Stenberg 2NT | Wikipedia, Jacoby 2NT ("Stenberg 2NT" er det svenske navn) |
| Invit eller bedre, 10+, 4+ trumf | Wikipedia, Jacoby 2NT (afsnittet om invitational raise) |

Åbne punkter: Wikipedia angiver "normally at least 12 HCP" for Stenberg; valget skriver "åbningsstyrke" uden tal. Barons 2NT (16+) er udeladt.

## Flere færdige svar (29. december 2026)

Frank bad om færre ubesvarede spørgsmål og valgte at bygge ACOL, SAYC, Nordisk Standard og Center-system først. Skabelonerne får nu også svar, der ikke står på systemkortet, men i systemets egen kilde; kilden står ved hver blok i `tools/bygge_systembygger_skabeloner.mjs`. Tier kilden, står spørgsmålet tomt. Kortets svar ændres ikke, og gemte systemer røres ikke.

| System | Kilde (læst 29. december 2026) | Siden »Tjek kortet«: mangler før → efter |
| --- | --- | --- |
| ACOL | EBU, Bridge for All Acol, Level 2 System File (2014): https://www.ebu.co.uk/documents/laws-and-ethics/convention-cards/Modern%20Acolv2.pdf | 55 → 18 |
| SAYC | ACBL's SAYC-hæfte, gengivet på https://www.sao.ru/hq/dim/bridge/biddings/natural/bridgebsysyellowcard.html | 55 → 37 |
| Nordisk Standard | Danmarks Bridgeforbunds folder Systemoversigt Nordisk Standard | 66 → 40 |
| Center-system | Sven Gerlith, Centersystemet (Offensive og defensive meldinger) | 64 → 47 |

Tolkede svar: ACOL 29 (spring med fire trumf efter overføring); Nordisk 4 (5-3-3-2 kan indeholde en femfarve i major).

### De sidste fire systemer (29. december 2026)

Kun åbninger, svar og videre forløb. Det, kilderne ikke siger klart, eller hvor de er uenige, står tomt.

| System | Kilde | Siden »Tjek kortet«: mangler før → efter |
| --- | --- | --- |
| Dansk Bridge Standard | Torben Erlandsson, Dansk Bridge Standard (rev. 2009): http://vodskov.wp.bridge.dk/wp-content/uploads/sites/6/2014/11/DBS.pdf | 69 → 54 |
| 2 over 1 | https://en.wikipedia.org/wiki/2/1_game_forcing (Bridge Bum og Larry Cohens oversigt gav ikke mere) | 65 → 62 |
| Polsk klør | WJ 2005: https://par.cse.nsysu.edu.tw/~kbc/class/Polish_Club/WJ2005Full_original.pdf, https://en.wikipedia.org/wiki/Polish_Club og https://jdh8.github.io/bridge-systems/wj.htm | 73 → 69 |
| Præcisionsklør | Joe Hildebrand, Our Precision: https://hildjj.github.io/bidding/precision.htm | 61 → 54 |

Uenige og derfor tomme i Polsk klør: 2♥, 2♠ og esspørgsmålet. Tolket i Dansk Bridge Standard: 4 (5-3-3-2 kan indeholde en femfarve i major) og 25 (ny farve er rundekrav, som på kortet).

Udskriften af det lille og det store kort er set efter for alle otte systemer: ingen tekst løber ud af felterne.

På det lille kort er nogle af de nye svar ved 1♥ og 1♠ taget fra (`udenLille`), så skriften i cellen ikke bliver mindre.
