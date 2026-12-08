# SPEC-smolen-texas-traener

8. december 2026 · Frank. Status: **bygget på grenen `smolen-texas-traener` (fra `main`), afventer Franks gennemsyn og "godkendt"**.

En træner for **Smolen & Texas Transfer**, bygget på samme måde som Brozel, Okuneff og Gazzilli: Franks regelfil `dealer/regler/smolen-texas.yaml` er læst ordret, og regelmotoren `dealer/regelmotor.py` bedømmer hænderne. Konventionen er generel (ingen makker- eller systemmærkat) og er én træner med ét kort, `smolen-texas`.

## Afgrænsning

| Sted | Ændring |
| --- | --- |
| `dealer/regler/smolen-texas.yaml` (ny) | Franks syv situationer, ordret, med `viser`/`viser_en` tilføjet; to regler i situation 1 er tilføjet af Claude og markeret `TILFØJET` |
| `dealer/smolen_texas.py` (ny) | situationer, meldeknapper, forklaringer, bonusspørgsmål og `export_pool` |
| `dealer/regelmotor.py` | ny valgmulighed `ejer_kaede`: kæden følges også for Svarer, når samme hånd har meldt før (Stayman → Smolen-spring); Brozel, Okuneff og Gazzilli er uændrede |
| `build_pools.py`, `pools/smolen-texas.json` | `smolen-texas` i `CONVENTIONS`; pulje genereret med `python3 build_pools.py smolen-texas` |
| `data/konventioner.json` | ny post `smolen-texas` (system `generel`, emne `svar-1nt`) |
| `data/kort/smolen-texas.json`, `data/kort/index.json` | konventionskortet (kun dansk) |
| `tools/tjek_smolen_texas.py` (ny) | accepttest; `--huller` skriver hullerne og de døde regler |
| `tools/tjek_viden_320.mjs` | 61 → 62 kort |

## Situationerne

Syv situationer: svarers første melding over 1NT, åbners fuldførelse af Texas (4♦ og 4♥), åbners svar på Stayman, svarers Smolen-spring efter 2♦ og åbners valg efter 3♥ og 3♠. Meldeforløbet er uforstyrret (modstanderne passer). Hver hånd følger kæden: Smolen-springet kræver, at hånden har meldt Stayman 2♣, og åbners valg efter Smolen kræver, at hånden har svaret 2♦ på Stayman.

## Afklaret

1. Rollen i træneren er Åbner eller Svarer efter, hvem der skal melde.
2. Hullerne er 0 % i alle syv situationer (200.000 hænder pr. situation).
3. Uden de to tilføjede regler havde situation 1 huller på 10,1 % af alle hænder (18,7 % af de hænder, der ikke er `uden_for`): 5-farve i major med 10+ hp og højst 3 i den anden major.

## Fund i reglerne (spørgsmål til Frank)

Se pull requestens beskrivelse: to døde regler (`Pas` i situation 1, `2NT` efter 2♦), hul for 5-3-hænder med 10+ hp, og de manglende fortsættelser.
