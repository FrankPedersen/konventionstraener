# SPEC: Ostot, USP og Minor Swiss

28. december 2026 · Frank. Tre trænere og tre kort, bygget med regelfil pr. konvention og `dealer/regeltraener.py`.

## Kilder

- Ostot: Kromann, Ostot (bridge.kromann.info/Convention/1002021), og Franks note.
- USP: Dagens Bridge, Transfersvar i defensiven (artikel og PDF), og Franks note.
- Minor Swiss: Bernard Magee, Minor Suit Swiss, og Franks note.

## Franks valg

1. Ostot bygges ikke efter 1♣ (ingen farve under åbningsfarven; kilden beskriver intet forløb).
2. USP: transfer til makkers farve er mindst invit (10+ hp). PDF'en har en svagere grænse.
3. Minor Swiss: den meldte farve viser singleton eller renonce. Det er en aftale og står ikke i kilden.

## Træneren dækker den fælles kerne

Uden for (regelfilernes `uden_for`): hænder, hvor kilderne er tavse eller uenige, fx to femfarver, femfarve sammen med støtte,
4 hp med tre trumf i Ostot, og i USP 6+ hp uden støtte og femfarve.

Grænser, der ikke står i en kilde (træningsskøn): 6+ hp for transfer til ny farve, 0–20 hp i puljen, firkortstøtte i USP op til 9 hp.

## Test

`python3 tools/tjek_regeltraenere.py`: 200.000 hænder pr. situation med 0 huller, 0 overlap og 0 døde regler.
