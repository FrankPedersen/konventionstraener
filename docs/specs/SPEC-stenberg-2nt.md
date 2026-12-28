# SPEC: Stenberg 2NT

28. december 2026 · Frank. Træner og kort, bygget med regelfil og `dealer/regeltraener.py`.

## Kilder

- Store Heddinge Bridgeklub: Stenbergs 2 NT (bridge.dk/2476).
- husarbejde.dk: Bridgebog, konventioner. Kromann-ark med Stenberg-varianter (players69.dk).

## Valg

- Åbners svar følger Store Heddinge: 3 i ny farve = kortfarve, 3 i åbningsfarven = 15+ uden kortfarve, 3NT = 12–14 uden kortfarve.
- Kilderne er uenige om HTP eller hp og om minimum uden kortfarve (3NT eller 4 i major). Træneren bruger 13+ hp til 2NT, og
  åbnerhænder, hvor hp og HTP ligger på hver sin side af 15, er udeladt.
- Svarer med renonce (dobbeltspring) og hænder med to kortfarver hos åbner trænes ikke.

## Test

`python3 tools/tjek_regeltraenere.py`: 200.000 hænder pr. situation med 0 huller, 0 overlap og 0 døde regler.
