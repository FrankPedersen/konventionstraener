# SPEC-polsk-efter-1kl

22. december 2026 · Frank sagde "fint" til forslaget om de øvrige systemer (seks anbefalinger). Status: **bygget på grenen `grundsystem-polsk-svar2`**. Trin 5 af fem.

## Mål

Polsk klør-træneren har kun åbningsvalget. Regelfilen udvides med svar på 1♣, åbners 2. melding, svarers 2. melding og afslutningerne: 32 situationer med 147 regler.

## Regler i hovedtræk

- **Åbning:** 1♣ får også 15 hp med 5+ klør (før 16–17).
- **Svar på 1♣:** 1♦ er 0–6 hp, 7 hp uden major eller 8–11 hp med en minor og en skæv hånd; 1♥/1♠ 7+ hp og 4+ kort; 1NT 8–10; 2NT 11–12; 2♣/2♦ 12+ hp og 5+ kort (udgangskrav); 2♠ jævn 13+ uden 4-korts major.
- **Åbners 2. melding:** efter 1♦ kan 1♥/1♠ være en jævn 12–14 med 3 kort; 1NT 18–20; 2NT 21–23; 2♣ 15+ med 5+ klør; 2♥/2♠ 20+. Efter 1♥/1♠ er støtte på 2-trinnet 12–14 og på 3-trinnet 15–17; 18+ melder 2♦ (odwrotka) med 3+ trumf.
- **Svarers 2. melding:** melde af, invitere og melde udgang; med fit tælles point.

## Grundlag og forbehold

Kilder: Jassem, Polish Club International 2010, og uddraget af Polish Club 2020 (delvist ulæseligt) for fortsættelserne; kilderne i `SPEC-grundsystem-polsk-klor.md` for åbningen. Af de 147 regler står 50 % i en læst kilde, 1 % har en tolket grænse, 29 % er regnet, og 20 % er tolket. Fortsættelserne er mærket på kortet.

## Ikke med

Svarene på odwrotka 2♦, åbners melding efter 1♣–2♣/2♦, svarene på åbners 2♣, svar på de andre åbninger, svaret 2♥ fra 2020-udgaven og konkurrence.

## Kontrol

- `python3 tools/tjek_grundsystem_polsk_klor.py`: 0 huller, 0 overlap og 0 døde regler (stikprøve pr. situation og 200.000 tilfældige hænder pr. situation), klassiske eksempler, puljen og kortet.
- Pulje: 760 hænder. Kortet viser alle 31 fortsættelser.
