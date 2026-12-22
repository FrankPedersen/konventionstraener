# SPEC-praecision-efter-1kl-1ru

22. december 2026 · Frank sagde "fint" til forslaget om de øvrige systemer (seks anbefalinger). Status: **bygget på grenen `grundsystem-praecision-svar2`**. Trin 4 af fem.

## Mål

Præcisionstræneren stopper efter svarers første melding. Regelfilen udvides med fortsættelserne efter 1♣–1♦: åbners 2. melding, svarers 2. melding og de hyppigste afslutninger. Den har nu 36 situationer med 188 regler.

## Regler i hovedtræk

- **Åbners 2. melding:** 1♥/1♠ 16–21 hp og 5+ kort (også 5-3-3-2), 1NT jævn 16–19, 2♣/2♦ 16–21 hp og 5+ kort, 2NT jævn 20–21, spring med 22+ hp (udgangskrav), 3NT jævn 25–27. Uden spring er intet krav.
- **Svarers 2. melding:** efter 1♥/1♠ tælles kortfarverne med (hp + 5/3/1), og 10+ point med 3+ trumf går i udgang. Efter sans bruges overføringer. Efter 2♣/2♦ passer svarer med 0–4 hp.
- **Senere meldinger:** invit tages efter styrken; 4 i major kræver 26 point.

## Grundlag og forbehold

Kilder: Hildebrand (hildjj.github.io, bygget på C.C. Wei) for fortsættelserne; Wikipedia og de øvrige kilder i `SPEC-grundsystem-praecisionskloer.md` og `SPEC-praecision-svar-1m.md` for de tidligere regler. Af alle 188 regler står 47 % i en læst kilde, 2 % har en tolket grænse, 32 % er regnet ud fra 26 point, og 19 % er tolket. Fortsættelserne er mærket på kortet.

## Ikke med

Overførselssvar på 1♣, fortsættelserne efter de positive svar på 1♣, åbners 2. melding med 4-4-4-1, åbners 2. melding efter svar på 1♥/1♠ og konkurrence.

## Kontrol

- `python3 tools/tjek_grundsystem_praecisionskloer.py`: 0 huller, 0 overlap og 0 døde regler (stikprøve pr. situation og 200.000 tilfældige hænder pr. situation), klassiske eksempler, puljen og kortet.
- Analysemotoren måler kun Præcisionsklør på 1♥/1♠-åbninger, så fortsættelserne efter 1♣ indgår ikke i dens tal (uændret 29,8 %).
- Pulje: 871 hænder. Kortet viser alle 32 fortsættelser.
