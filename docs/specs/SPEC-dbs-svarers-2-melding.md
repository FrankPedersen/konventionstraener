# SPEC-dbs-svarers-2-melding

22. december 2026 · Frank sagde "fint" til forslaget om de øvrige systemer (seks anbefalinger). Status: **bygget på grenen `grundsystem-dbs-svar2`**. Trin 2 af fem.

## Mål

DBS-træneren fuldfører i dag kun 18 % af meldeforløbene, og den kræver 5 hjerter til 1♥, selv om kilden kun lover 4. Regelfilen skrives forfra med svarers 1. melding, åbners 2. melding, svarers 2. melding og fortsættelserne: 138 situationer med 486 regler.

## Regler i hovedtræk

- **Åbning (forudsætning):** 1♥ lover 4+ kort, 1♠ 5+.
- **Svarers 1. melding:** Pas 0–5; 2M 6–9 (4 trumf over 1♥, 3 over 1♠); 3M 12–15 med 4+ trumf uden renonce; 1♠ over 1♥ (6+, 4+ spar); 1NT 6–9 uden støtte; 2♣/2♦/2♥ 10+ (rundekrav); 2NT 10–12 uden 5-farve. Støtte med 10–11 eller 16+ hp (over 1♠ også med 3 trumf og 10+ hp) vises med en ny farve først og støtte næste gang.
- **Åbners 2. melding:** 12–15 melder af, 16–17 inviterer, 18+ går videre. En ny farve på 2-trinnet er 12–17 hp; den højere farve efter 1NT eller efter 2-trinnet viser 16+.
- **Svarers 2. melding:** 6–9 melder af, 10–12 inviterer, 13+ går til udgang eller melder fjerde farve.
- **Fælles regel efter støtte:** hp plus kortfarvepoint (5 renonce, 3 singleton, 1 doubleton), og 4 i major kræver 26 point.

## Grundlag og forbehold

Kilde: Torben Erlandsson, Dansk Bridge Standard (revideret 5. august 2009). Kun 11 % af reglerne står i dokumentet, og 3 % har en tolket grænse; 21 % er fælles kerne fra kilderne til de andre systemer, 32 % er tolket, og 33 % er regnet ud fra 26 point. Hver regel er mærket på kortet.

## Ændret i forhold til den tidligere træner

- 1♥ kræver 4 kort i stedet for 5, og 2♥ kræver derfor 4 trumf.
- Ny farve på 2-trinnet kan nu have støtte (10–11 eller 16+ hp), og støtten vises næste gang.
- 3M med renonce er fortsat uden for (rettelsen fra 18. december 2026).

## Ikke med

Åbners 3. melding efter fjerde farve, slemforsøg efter 3NT, 16+ hp med 4+ trumf uden sidefarve og konkurrence.

## Kontrol

- `python3 tools/tjek_grundsystem_dansk_bridge_standard.py`: 0 huller, 0 overlap og 0 døde regler (stikprøve pr. situation og 200.000 tilfældige hænder pr. situation), klassiske eksempler, puljen og kortet.
- Målt på 8.000 giv med analysemotoren, som nu åbner 1♥ på 4+ kort for DBS: 92,9 % fuldførte forløb.
- Pulje: 2.182 hænder. Kortet viser de 55 hyppigste fortsættelser; træneren har alle.
