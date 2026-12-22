# SPEC-center-svarers-2-melding

22. december 2026 · Frank sagde "fint" til forslaget om de øvrige systemer (seks anbefalinger). Status: **bygget på grenen `grundsystem-center-svar2`**. Trin 3 af fem.

## Mål

Center-træneren fuldfører i dag kun 17 % af meldeforløbene. Regelfilen skrives forfra med åbningsvalget, svarers 1. melding, åbners 2. melding, svarers 2. melding og fortsættelserne: 123 situationer med 461 regler.

## Regler i hovedtræk

- **Åbning:** 1 i farve 12–21 (længste farve, højeste 5-farve eller laveste 4-farve), 1NT 15–17, 2NT 20–21, 2♣ 22+.
- **Svarers 1. melding:** Pas 0–5; 2M 6–9 med 3+ trumf (tre små er nok); 3M 10–12 med 4+; 4M 13–15, eller 10–12 med renonce eller 6+ trumf; ny farve 6+ på 1-trinnet og 10+ på 2-trinnet; spring i ny farve 16+; 1NT 6–9 som nødsans.
- **Åbners 2. melding:** svag melder af, mellem inviterer, stærk går videre. 1♥/1♠ kan være på 4 kort, og der er intet reverseprincip.
- **Svarers 2. melding:** 6–9 melder af, 10–12 inviterer, 13+ går til udgang.
- **Fælles regel efter støtte:** hp plus kortfarvepoint (5 renonce, 3 singleton, 1 doubleton), og 4 i major kræver 26 point.

## Grundlag og forbehold

Kilder: Sven Gerlith, Centersystemet (Offensive meldinger) og Ældre Sagens Bridgekompendium 2023. 44 % af reglerne står i en af de to, og 6 % har en tolket grænse; 12 % er tolket, og 38 % er regnet ud fra 26 point. Hver regel er mærket på kortet.

Kilderne er uenige om spring i ny farve: kompendiet har det som svagt. Træneren følger valget i forslaget (16+ hp og krav til udgang).

## Ændret i forhold til den tidligere træner

- 6–9 hp med tre små trumf støtter nu med 2M (før udenfor).
- 3M-reglen fra 18. december 2026 er bevaret som ren invit; de stærke undtagelser har nu en melding (4M).
- Spring i ny farve med 16+ hp er kommet med.

## Ikke med

Svage åbninger, svar på 1♣ og 1♦, åbners 3. melding efter fjerde farve, slemforsøg efter 3NT og konkurrence.

## Kontrol

- `python3 tools/tjek_grundsystem_center_system.py`: 0 huller, 0 overlap og 0 døde regler (stikprøve pr. situation og 200.000 tilfældige hænder pr. situation), klassiske eksempler, puljen og kortet.
- Målt på 8.000 giv med analysemotoren: 91,7 % fuldførte forløb (før 17,4 %).
- Pulje: 2.174 hænder. Kortet viser de 55 hyppigste fortsættelser; træneren har alle.
