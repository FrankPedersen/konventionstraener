# SPEC-jacoby-2nt-traener

11. december 2026 · Frank. Status: **bygget på grenen `jacoby-2nt-traener` (fra `main`), afventer Franks gennemsyn og "godkendt"**.

En træner for **Jacoby 2NT (udgangskrævende majorstøtte)**, bygget som Splinter, Trelde og Gazzilli: regelfilen `dealer/regler/jacoby-2nt.yaml` bedømmes af regelmotoren. Generel konvention (ingen makkermærkat; Makker 2 bruger Bekkasin 2NT på samme meldeforløb), emne `stoette`, gruppe Majorstøtte, ét kort `jacoby-2nt`.

## Afgrænsning

| Sted | Ændring |
| --- | --- |
| `dealer/regler/jacoby-2nt.yaml`, `dealer/jacoby_2nt.py` (nye) | 4 situationer: svarers 2NT over 1♥ og 1♠ og åbners genmelding efter 1♥ – 2NT og 1♠ – 2NT. Rollerne er Svarer og Åbner. Modstanderne passer i hele forløbet |
| `build_pools.py`, `pools/jacoby-2nt.json` | pulje genereret med `python3 build_pools.py jacoby-2nt`: 18 meldinger × 7 + 100 ekstra = 226 hænder |
| `data/konventioner.json`, `data/kort/jacoby-2nt.json`, `data/kort/index.json` | post og kort (kun dansk), 15 eksempler fra puljen |
| `tools/tjek_jacoby_2nt.py` (ny) | accepttest; 0 huller, 0 overlap og 0 døde regler på over 10.000 hænder pr. situation (`--huller`: 200.000 træk) |

Regelmotoren er uændret: `toppe(farve)` afløser specens `tophonnører(farve)`, og `trumf:` er åbningsfarven.

## Reglerne

- **Svarer** (`hp >= 13`): 2NT med 4+ i åbningsfarven. `uden_for`: færre end 4 støttekort og 13–14 hp med singleton eller renonce (en splinter). Med singleton eller renonce er 2NT altså først for 15+ hp, som Splinter-kortet siger.
- **Åbner** (12–19 hp, 5+ i åbningsfarven): otte regler, der udelukker hinanden, i denne rækkefølge: 4♦ og 4♣ (god 5-farve: mindst 2 af de 3 øverste honnører, også med kortfarve), kortfarve 3♣, 3♦ og 3 i den anden major (laveste først, kun uden god 5-farve), 3 i åbningsfarven (16+ hp), 3NT (14–15 hp) og 4 i åbningsfarven (12–13 hp), de tre sidste uden kortfarve og uden god 5-farve.
- **Åbningen:** 1♥ er 5+ hjerter og ikke flere spar end hjerter (5-5 åbner 1♥, Franks valg 3. november 2026); 1♠ er 5+ spar og enten højst 4 hjerter eller flere spar end hjerter.

## Rettelser i forhold til Franks fil (Franks svar "ja" 11. december 2026)

1. Formatet er regelfilens (`situationer`, `forloeb`, `trumf:`, `uden_for`, `regler`) og ikke specens `regler:`/`genmeldinger:`.
2. Åbningsgrundkravet er ikke spejlet: `spar <= 4` er erstattet af reglerne ovenfor, fordi 5-5 åbner 1♥ og 6 spar med 5 hjerter åbner 1♠.
3. Genmeldingerne er spejlet for 1♠ (3♥ er kortfarve og 3♠ er 16+; 4♠ er minimum).
4. Åbner har 12–19 hp (20+ åbner 2♣ eller 2NT i Makker 2), ikke 12–21.
5. Svarer med singleton eller renonce har 2NT fra 15 hp (specen havde ingen melding til dem).
6. **Fund under bygningen:** specens 4♦/4♣ ("god 5-farve, ingen kortfarve") kan aldrig forekomme: 5+ trumf, 5 i sidefarven og 2 + 2 i de to andre farver er 14 kort. De to regler stod som døde regler. De står nu først og gælder også med kortfarve (5 trumf og 5 i en sidefarve giver altid en singleton eller renonce); kortfarve-reglerne udelukker en god 5-farve. Det er standard-Jacoby.
7. Forklaringen af 3NT siger "ingen kortfarve", ikke "jævn/semijævn", fordi betingelsen ikke kræver jævn fordeling.

## Ændret efter kildetjek (Franks valg 11. december 2026)

Specens grænser (4M 12–14, 3NT 15–17, 3M 18+) lå 1–2 point over kilderne ([Wikipedia](https://en.wikipedia.org/wiki/Jacoby_2NT), [BridgeBum](https://bridgebum.com/jacoby_2nt.php): 3M 16+, 3NT 14–15, 4M 12–13/12–14) og over Makker 2-Bekkasin (tillæg fra 16). Frank valgte kildernes: **4M 12–13, 3NT 14–15, 3M 16+**. Kilderne dækker ikke to kortfarver (laveste først er husets valg) og 2NT med singleton fra 15 hp.

## Afklaret (Franks svar "ja" til A–E, 11. december 2026)

- A: grænser som ovenfor. B: svarers fortsættelse efter åbners genmelding er ikke med (dækkes af Cuebids og RKC 1430). C: to kortfarver, laveste først. D: hp, ikke støttepoint, til svarers 13+ (Makker 2 tæller 13+ støttepoint). E: en 6-korts minor ved siden af 5 i majoren er tilladt hos åbner.

## Åbent

- 2NT over Splinter-grænsen: med 15+ hp og singleton melder svarer 2NT, og åbners genmelding viser så kortfarven. Ingen særregel for svarers egen kortfarve.
- Flannery (5 hjerter og 4 spar med 11–15 hp åbner 2♦ i Makker 2) er ikke med: konventionen er generel.
