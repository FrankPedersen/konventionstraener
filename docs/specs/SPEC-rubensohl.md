# SPEC-rubensohl

10. december 2026 · Frank. Status: **godkendt af Frank, flettet og udgivet 10. december 2026** (bygget på grenen `rubensohl-traener`, før: `v-foer-rubensohl-traener`).

En træner for **Rubensohl** (Transfer Lebensohl) efter makkers 1NT og modstandernes naturlige indmelding 2♥ eller 2♠, bygget som Ekren: regelfilen `dealer/regler/rubensohl.yaml` bedømmes af regelmotoren. Generel konvention, emne `nt-konkurrence`, ét kort `rubensohl`.

## Afgrænsning

| Sted | Ændring |
| --- | --- |
| `dealer/regler/rubensohl.yaml`, `dealer/rubensohl.py` (nye) | 18 situationer: svarers melding, åbners svar og svarers anden melding over 2♠ og 2♥ |
| `build_pools.py`, `pools/rubensohl.json` | 55 meldinger × 7 + 100 ekstra = 485 hænder |
| `data/konventioner.json`, `data/kort/rubensohl.json`, `data/kort/index.json` | post og kort (kun dansk), eksempler fra puljen |
| `tools/tjek_rubensohl.py` (ny) | accepttest; `--huller` giver 0 huller og 0 døde regler |
| `tools/tjek_viden_320.mjs` | 67 → 68 kort |
| Forsiden (`frankpedersen.github.io`) | 64 → 65 konventioner |

## Reglerne

Svag er 0–7 hp, invit 8–9 hp, udgangskrav 10–15 hp. Hænder med 16+ hp og hænder med 5+ kort i modstanderens farve stilles ikke som spørgsmål. Reglerne prøves i den rækkefølge, de står i regelfilen.

**Svarer:**

| Melding | Efter 2♠ | Efter 2♥ |
| --- | --- | --- |
| Pas | svag uden 5+ ♥ og uden 6-farve i minor | svag uden 5+ ♠ og uden 6-farve i minor |
| X | invit uden anden melding; udgangskrav uden hold, uden 4+ ♥ og uden 5-farve | invit uden anden melding; udgangskrav uden hold, uden 4+ ♠ og uden 5-farve |
| 2♠ | – | svag med 5+ ♠ |
| 2NT (→ ♣) | svag med 6+ ♣, invit med 5+ ♣ eller udgangskrav med 5+ ♣ uden hold | som efter 2♠ |
| 3♣ (→ ♦) | svag med 6+ ♦, invit med 5+ ♦ eller udgangskrav med 5+ ♦ uden hold | som efter 2♠ |
| 3♦ | transfer til hjerter: 5+ ♥, alle styrker | Stayman: udgangskrav med 4 ♠ uden hjerterhold |
| 3♥ | Stayman: udgangskrav med 4 ♥ uden sparhold | transfer til spar: 5+ ♠, invit eller udgangskrav |
| 3♠ | udgangskrav med 4 ♥ og sparhold | udgangskrav med 4 ♠ og hjerterhold |
| 3NT | udgang med hold uden 4+ ♥ | udgang med hold uden 4+ ♠ |

**Åbner:** fuldfører transferen. Efter 2NT og 3♣ meldes dog 3NT med 17 hp, 3+ støtte og hold. Efter transfer til den anden major springes til 4 i major med 17 hp og 4+ støtte. Efter Stayman: 4 i major med 4; ellers (uden hold i spørgsmålet) 3NT med hold, 4♣ med 4+ klør og ellers 4♦; (med hold) 3NT.

**Svarers anden melding:** svag og invit passer. Udgangskrav efter en major melder 3NT med 5-farve og hold og ellers 4 i major; efter en minor (uden hold) meldes modstanderens farve, som spørger om hold.

## Aftaleafhængigt

At minortransfererne 2NT og 3♣ også bruges med invit, afhænger af parrets aftale; nogle dobler med invit. Det står på kortet og i forklaringen til hver minoropgave.

## Franks gennemsyn (10. december 2026)

Den oprindelige specifikation og regelfil blev rettet, og Frank godkendte rettelserne:

1. 2♥ over 2♠ er utilstrækkeligt; svag hånd med 5+ ♥ går via 3♦.
2. Efter 2♥ er 3♥ transfer til spar, og 3♠ er 4 spar med hjerterhold.
3. Svage minorhænder kræver 6-farve.
4. Udgangskrav uden hold, fit og 5-farve dobler.
5. Invit med lang minor går via 2NT og 3♣ (Franks version); forbeholdet om aftalen vises.
6. Åbners spring i major kræver 17 hp og 4-korts støtte, og med 17 hp, 3+ støtte og hold melder åbner 3NT efter en minortransfer.
7. Åbners svar efter 3♠ og alle svar efter 2♥ er tilføjet.
8. Svarers anden melding er tilføjet.

## Kilder

BridgeBum har ingen side om Rubensohl, kun [Lebensohl efter 1NT](https://www.bridgebum.com/lebensohl_after_1nt.php). [BridgeHands](https://bridgehands.com/R/Rubinsohl_Rubensohl_Transfer_Lebensohl.htm) og [Wikipedia, Rubinsohl](https://en.wikipedia.org/wiki/Rubinsohl) har transfers fra 2NT og Stayman gennem transfer til modstanderens farve. Styrkegrænserne og punkt 4–6 og 8 er skøn.
