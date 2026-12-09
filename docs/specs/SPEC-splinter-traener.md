# SPEC-splinter-traener

9. december 2026 · Frank. Status: **bygget på grenen `splinter-traener` (fra `main`), afventer Franks gennemsyn og "godkendt"**.

En træner for **Splinter-meldinger (korthedsspring med majorstøtte)**, bygget som Brozel, Okuneff, Gazzilli, Smolen, Texas og Trelde: regelfilen `dealer/regler/splinter.yaml` bedømmes af regelmotoren. Generel konvention (ingen makkermærkat), emne `stoette`, ét kort `splinter`.

## Afgrænsning

| Sted | Ændring |
| --- | --- |
| `dealer/regelmotor.py` | nyt mål `spild(farve)`: konge, dame eller knægt i farven, men ikke esset. Bagudkompatibelt |
| `dealer/regler/splinter.yaml`, `dealer/splinter.py` (nye) | 8 situationer: svarers splinter over 1♥ (3♠, 4♣, 4♦) og 1♠ (4♣, 4♦, 4♥) og åbners genmelding efter hver af de seks splintere. Rollerne er Svarer og Åbner |
| `build_pools.py`, `pools/splinter.json` | pulje genereret med `python3 build_pools.py splinter`: 24 meldinger × 7 + 100 ekstra = 268 hænder |
| `data/konventioner.json`, `data/kort/splinter.json`, `data/kort/index.json` | post og kort (kun dansk), 6 eksempler fra puljen |
| `tools/tjek_splinter.py` (ny) | accepttest; `--huller` giver 0 huller og 0 døde regler i alle 8 situationer (200.000 hænder pr. situation) |
| `tools/tjek_viden_320.mjs` | 64 → 65 kort |

## Reglerne

- **Svarer** (`hp >= 11`): 4+ i åbningsfarven og højst 1 kort i den sprungne farve. `uden_for`: færre end 4 støttekort, 15+ hp (2NT, Jacoby/Stenberg) og ingen renonce eller singleton i en sidefarve. Ved to kortheder gælder den første regel (3♠ før 4♣ før 4♦ over 1♥; 4♣ før 4♦ før 4♥ over 1♠).
- **Åbner** (`hp 11–19`, 5+ i åbningsfarven): 4M med højst 13 hp, eller med højst 16 hp og spildte honnører (`spild`) i den korte farve. Ellers med 14+ hp det billigste cuebid under udgang i en farve med kontrol (`kontrol > 0`: es, konge, singleton eller renonce), og er der ingen, 4NT (RKCB). Med 17+ hp afholder spild ikke fra slemforsøg.
- Hp og støttepoint: svarer er 11–14 hp, hvilket med en singleton er mindst 14 støttepoint (hp + 3 for singleton, 5 for renonce, 1 for doubleton). Reglerne bruger hp; støttepointene står i forklaringerne.

## Rettelser i forhold til Franks fil (Franks svar "ja" 9. december 2026)

1. Cuebid kræver kontrol (`kontrol(farve) > 0`) og ikke blot en tophonnør (`toppe(farve) >= 1` talte også en enkelt dame).
2. Spild er K, D eller B uden es i den korte farve (`spild(farve)`). Filens `esser >= 1 og stop(spar)` talte hele håndens esser, og `ikke stop(farve)` lod K x x gå for ikke at være spild.
3. Cuebid kun under udgang: 4♠ efter 1♥ – 4♣/4♦ er udgået. Efter 1♥ – 4♦ og 1♠ – 4♥ er der ingen plads, og slemforsøget er 4NT.
4. Ens tærskler: slemforsøg kræver 14+ hp overalt (før 14, 15 og 16); 4NT melder åbner, når ingen billigere sidefarve har kontrol (før kun to situationer).
5. Åbner har 11–19 hp (før 11–20), og svarer har mindst 11 hp (`forudsaetning`, før `hp >= 6`). Fallback-reglerne `hp >= 11` er slettet, fordi de efter rettelserne ikke kunne nås.

## Åbne spørgsmål til Frank

1. **Makker 2** siger i afsnit 4: "Splinter indgår ikke i systemet", har Bekkasin 2NT = 13+ støttepoint og Bergen 3♣/3♦ = 10–12 sp. En splinter med 11–14 hp og en singleton er 14+ sp og overlapper Bekkasin. Konventionen er derfor generel (ingen makkermærkat).
2. Åbner med 13 hp og en god 6-farve eller mange kontroller afmelder (11–13 hp); specen nævner et slemforsøg.
3. Ved to kortheder melder svarer den første i rækkefølgen; en anden regel (den korteste, eller den med mindst spild) kan vælges.
4. Svarers fortsættelse efter åbners cuebid eller 4NT (RKCB-svar) er ikke med i træneren.
