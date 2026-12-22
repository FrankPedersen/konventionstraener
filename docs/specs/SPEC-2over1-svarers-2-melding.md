# SPEC-2over1-svarers-2-melding

22. december 2026 · Frank sagde "fint" til forslaget om de øvrige systemer (seks anbefalinger). Status: **bygget på grenen `grundsystem-2-over-1-svar2`**. Trin 1 af fem (2/1, Dansk Bridge Standard, Center, Præcisionsklør, Polsk klør).

## Mål

2/1-træneren fuldfører i dag kun 32 % af meldeforløbene. Regelfilen udvides med svarers 1. melding (alle hænder), svarers 2. melding, åbners melding efter to over en, 3M og 4M samt de almindelige svar på invit og slemforsøg: 117 situationer med 456 regler.

## Regler i hovedtræk

- **Svarers 1. melding:** Pas 0–5, 2M 6–9 med 3+ trumf, 3M 10–12 med 4–5, 4M til spil, Jacoby 2NT (13+, 4+), splinter (11–14, 4+, højst 1 kort), 1♠ over 1♥ (6+, 4+ spar), forcerende 1NT (6–12), 2♣/2♦/2♥ (13+, to over en).
- **Fælles regel efter støtte:** hp plus kortfarvepoint (`sp`: 5 renonce, 3 singleton, 1 doubleton), og 4 i major kræver 26 point. Uden fit: 25 hp til 3NT, 33 til lilleslem.
- **Svarers 2. melding:** tre trin: 6–9 melder af, 10–12 inviterer, 13+ går til udgang. Fjerde farve er udgangskrav. 1NT efterfulgt af 3 i åbners major viser præcis 3 trumf og 10–12.
- **Efter to over en:** 2NT er 5-3-3-2 med 12–14 eller 18–19; en ny farve på 3-trinnet viser 15+; svarers spring til udgang er 13–15 og svagest.
- **Rettet i det, der allerede lå på sitet (PR 81):** efter 1♥–1♠, 1♥–2♥ og 1♠–2♠ tæller åbner nu point. Efter 1M–2M: Pas højst 16, 3M 17–19, 4M 20+. Efter 1♥–1♠: 2♠ højst 15, 3♠ 16–18, 4♠ 19+.

## Grundlag og forbehold

Kilder: Larry Cohen (Two-Over-One), Wikipedia (2/1 game forcing, Forcing notrump), Bath City Bridge Club, P. F. Dubois, Bridge Bum, SAYC, Georgia Tech-klubbens Opener's rebids, kwbridge og Richmond BA. Hver regel har et mærke, som vises på kortet: står i en læst kilde, kilde med tolket grænse (26 %), tolket (26 %, kilderne tier) eller regnet ud fra 26 point (22 %). Kilderne er kun uenige om 10–12 hp med 3 trumf (1NT og støtte næste gang) og om, hvorvidt en ny farve på 3-trinnet viser ekstra (flertallet: 15+).

## Ikke med

Meldingerne efter Jacoby 2NT og splinter (egne trænere), åbners 3. melding efter fjerde farve, slemforsøg efter 3NT og konkurrence.

## Kontrol

- `python3 tools/tjek_grundsystem_2_over_1.py`: 0 huller, 0 overlap og 0 døde regler (stikprøve pr. situation og 200.000 tilfældige hænder pr. situation), klassiske eksempler, puljen og kortet.
- Målt på 8.000 giv med analysemotoren: fuldførte forløb 87 % (kontrol med en anden seed 85 %). Dobbeltdummy: på de 1.237 giv, fire systemer kan melde færdigt, taber 2/1 3,0 IMP pr. giv mod Nordisk Standards 3,6.
- Pulje: 1.947 hænder (7 pr. melding i de almindelige situationer, 4 i fortsættelserne, 2 i de sjældne). Kortet viser de 57 hyppigste fortsættelser; træneren har alle.
