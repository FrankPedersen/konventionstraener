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
