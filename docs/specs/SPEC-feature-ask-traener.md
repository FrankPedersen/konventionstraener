# SPEC-feature-ask-traener

18. december 2026 · Frank. Status: **bygget på grenen `feature-ask-traener` (fra `main`)**.

En træner for **2NT-feature-spørgsmålet efter svag 2** (2♦, 2♥ og 2♠), bygget som Kokish og Bergen: regelfilen `dealer/regler/feature-ask.yaml` bedømmes af regelmotoren. Generel konvention (ingen makkermærkat), emne `aabninger`, gruppe Åbninger, ét kort `feature-ask`. Franks Ogust-kort (`ff-ogust`) er den anden udgave af 2NT efter svag 2; feature-spørgsmålet fandtes ikke.

## Afgrænsning

| Sted | Ændring |
| --- | --- |
| `dealer/regler/feature-ask.yaml`, `dealer/feature_ask.py` (nye) | 6 situationer: svarers melding over svag 2 og åbners svar efter 2NT, for 2♠, 2♥ og 2♦ |
| `build_pools.py`, `pools/feature-ask.json` | `python3 build_pools.py feature-ask`: 289 hænder |
| `data/konventioner.json`, `data/kort/feature-ask.json`, `data/kort/index.json` | post og kort, 12 eksempler fra puljen |
| `tools/tjek_feature_ask.py` (ny) | accepttest: 10.000 genererede og 200.000 tilfældige hænder pr. situation; 0 huller, 0 overlap, 0 døde regler |
| `kort/feature-ask.html` m.fl. | bygget af `tools/byg_seo_kort.py`; CSP og innerHTML-basislinje skrevet |

Regelmotoren er uændret.

## Reglerne

| Hvem | Hånd | Melding |
| --- | --- | --- |
| Svarer | 15+ hp | 2NT (feature-spørgsmål; alerteres) |
| | højst 13 hp, 4+ trumf | 4 i farven (Loven) |
| | højst 13 hp, 3 trumf | 3 i farven (Loven) |
| | højst 13 hp, højst 2 trumf | Pas |
| Åbner (6-farve, 5–11 hp) | højst 8 hp | 3 i farven (minimum, også med en feature) |
| | 9–11 hp og en feature i én sidefarve | den farve på 3-trinnet (krav) |
| | 9–11 hp, E-K-D i farven og ingen feature | 3NT |

En feature er et es eller en konge i en sidefarve med mindst to kort (aldrig singleton eller renonce).

## Kritisk gennemgang og kildetjek

1. **To udgaver af 2NT.** Larry Cohen: de fleste bruger feature-spørgsmålet, en lille del Ogust. Kortet siger, at et par ikke kan spille begge, og peger på Ogust-kortet.
2. **Kilden giver ingen point for 2NT.** Larry Cohen siger kun "mindst udgangsinteresse" og "pas med højst 13 hp uden 3-korts støtte". Træneren bruger 15+ hp (som Franks Ogust-kort) og lader 14 hp ligge uden for. Bridge-tips.co.il siger 13+ støttepoint for Ogust.
3. **Minimum og maksimum.** Larry Cohen: cirka 6–8 hp er minimum, 9–11 maksimum, men det afhænger af plads, zone og farvens kvalitet. Træneren bruger højst 8 hp som minimum (svag 2: 5–11 hp, som Franks Ogust-kort).
4. **Åbners rebud efter Larry Cohen:** 3 i farven med et minimum (også med en feature), en ny farve med en feature og et ikke-minimum, 3NT med et ikke-minimum og en solid eller meget god farve uden feature.
5. **Uden for:** ikke-minimum uden feature og uden solid farve, features i flere farver og en solid farve med en feature (kilden afgør ikke bud), egen 6-farve (ny farve, krav), 14 og 20+ hp hos svarer, 4-trinnsspring efter 2NT, konkurrence.
6. **Loven:** svarer med højst 13 hp spærrer med 3 i farven (3 trumf) eller 4 i farven (4+ trumf), ellers pas (Larry Cohen).
7. **Svag 2♦.** Larry Cohen nævner alle tre svage 2; Franks Ogust-kort dækker kun 2♥ og 2♠ (2♦ er Flannery i hans system). Feature-spørgsmålet er generelt og tager også 2♦.

## Kilder

- Larry Cohen, Feature Ask (2NT): [larryco.com/bridge-articles/feature-ask-2nt](https://larryco.com/bridge-articles/feature-ask-2nt).
- Larry Cohen, Responding to Weak 2-bids: [larryco.com/bridge-articles/responding-to-weak-2-bids](https://www.larryco.com/bridge-articles/responding-to-weak-2-bids).
- Responding to Opening Weak Two Bids (feature ask og Ogust side om side): [bridge-tips.co.il](https://bridge-tips.co.il/wp-content/uploads/2020/01/Responding-to-Opening-Weak-Two-Bids.pdf).

## Åbent

- Point for svarers 2NT (15+ er skøn), grænsen mellem minimum og ikke-minimum, åbner med features i flere farver og 2NT i konkurrence; layout ikke målt ved 320/390/1280 px.
