# SPEC-ekren-2ru

10. december 2026 · Frank. Status: **godkendt af Frank, flettet og udgivet 10. december 2026** (bygget på grenen `ekren-2ru-traener`, før: `v-foer-ekren-2ru-traener`).

En træner for **Ekren 2♦** (spærrende åbning med begge major, skandinavisk stil), bygget som Splinter: regelfilen `dealer/regler/ekren-2ru.yaml` bedømmes af regelmotoren. Generel konvention (ingen makkermærkat), emne `aabninger`, ét kort `ekren-2ru`.

## Afgrænsning

| Sted | Ændring |
| --- | --- |
| `dealer/regler/ekren-2ru.yaml`, `dealer/ekren_2ru.py` (nye) | 4 situationer: åbningen, svarers melding efter 2♦, åbner efter 2♥ og åbner efter 2NT. Rollerne er Åbner og Svarer |
| `build_pools.py`, `pools/ekren-2ru.json` | 16 meldinger × 7 + 100 ekstra = 212 hænder |
| `data/konventioner.json`, `data/kort/ekren-2ru.json`, `data/kort/index.json` | post og kort (kun dansk), eksempler fra puljen |
| `tools/tjek_ekren_2ru.py` (ny) | accepttest; `--huller` giver 0 huller og 0 døde regler |
| `tools/tjek_viden_320.mjs` | 66 → 67 kort |
| Forsiden (`frankpedersen.github.io`) | 63 → 64 konventioner |

## Reglerne

- **Åbning:** 2♦ med 6–10 hp og mindst 4-4 i major. Pas med 4-4 og højst 5 hp, eller med 4-3 og 6–10 hp. Hænder med 11+ hp og hænder, der ikke ligner (højst 2 i en major, 3-3, 5-3 og skævere) stilles ikke som spørgsmål.
- **Svarer:** 4♠/4♥ med 13–15 hp og 4+ støtte; ellers 2NT med 11+ hp; ellers 3♠/3♥ spærrende med 4+ støtte (0–10 hp); ellers 2♠ med flere spar end hjerter og 2♥ i øvrigt. Reglerne prøves i den rækkefølge, og spar går kun forud, når den er længere end hjerter.
- **Åbner efter 2♥:** 2♠ med flere spar end hjerter, ellers pas.
- **Åbner efter 2NT:** 3♣ al minimum (6–8 hp); med 9–10 hp 3NT (5-5), 3♥ (5+ ♥), 3♠ (5+ ♠) eller 3♦ (4-4).

## Franks gennemsyn (10. december 2026)

Godkendt: alle seks rettelser til den oprindelige specifikation, og åbningen holdes på 6–10 hp (skandinavisk stil).

1. Åbningen har også Pas, så 2♦ ikke er det eneste svar.
2. 3♥/3♠ gælder 0–10 hp, så svage hænder med fit ikke melder 2♥/2♠.
3. 4♥/4♠ er 13–15 hp; 16+ hp går gennem 2NT.
4. Efter 2NT er 3♣ al minimum og 3♦/3♥/3♠/3NT maksimum.
5. Åbners rettelse til 2♠ efter 2♥ er en situation i regelfilen.
6. Hænder med 11+ hp åbner "på 1-trinnet" (uden at nævne 1♥/1♠).

## Kilder

[BridgeBum, Ekren 2♦](https://www.bridgebum.com/ekren_2d.php) bruger 3–10 hp og et andet 2NT-skema. Der blev ikke fundet en side om Ekren på bridgehands.com.
