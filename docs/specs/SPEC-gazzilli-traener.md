# SPEC-gazzilli-traener

8. december 2026 · Frank. Status: **bygget på grenen `gazzilli-traener` (fra `main`), afventer Franks gennemsyn og "godkendt"**.

En træner for **Gazzilli (Aggarwal-struktur)**, bygget på samme måde som Brozel og Okuneff: Franks regelfil `dealer/regler/gazzilli.yaml` er læst ordret, og regelmotoren `dealer/regelmotor.py` bedømmer hænderne. Konventionen er generel (ingen makker- eller systemmærkat).

## Afgrænsning

| Sted | Ændring |
| --- | --- |
| `dealer/regler/gazzilli.yaml` (ny) | Franks regelfil, ordret, med `viser`/`viser_en` tilføjet på de to slags 2♣ og på 2♦-relæet |
| `dealer/gazzilli.py` (ny) | situationer, meldeknapper, forklaringer, bonusspørgsmål og `export_pool` |
| `dealer/regelmotor.py` | `naar_frem` følger kæden for alle roller undtagen Svarer (før kun `Indmelder`), så Åbner-situationer kan lænkes; Brozel og Okuneff er uændrede |
| `build_pools.py`, `pools/gazzilli.json` | `gazzilli` i `CONVENTIONS`; pulje genereret med `python3 build_pools.py gazzilli` |
| `data/konventioner.json` | ny post `gazzilli` (system `generel`, emne `videre`) |
| `data/kort/gazzilli.json`, `data/kort/index.json` | konventionskortet (kun dansk) |
| `tools/tjek_gazzilli.py` (ny) | accepttest; `--huller` skriver hullerne og de døde regler |
| `tools/tjek_viden_320.mjs` | 60 → 61 kort |

## Situationerne

Ni situationer, tre pr. åbning: åbners genmelding (`1♥ – 1♠`, `1♥ – 1NT`, `1♠ – 1NT`), svarers svar på åbners 2♣ og åbners beskrivelse efter svarers 2♦-relæ. Meldeforløbet er uforstyrret (modstanderne passer), så Dig og Makker melder på skift. Åbners hånd følger kæden: den skal have valgt 2♣ i første situation, før den kan stå i 2♦-situationen. Svarers hånd er uafhængig af åbners (kun `forudsaetning`). Hænder `uden_for` og hænder uden en passende regel (huller) kommer ikke i puljen.

## Afklaret

1. Rollen i træneren er Åbner eller Svarer efter, hvem der skal melde.
2. `viser`/`viser_en` er skrevet ud fra Franks kommentarer og må rettes af Frank.
3. Hullerne er 0 % i alle ni situationer (200.000 hænder pr. situation).

## Fund i reglerne (spørgsmål til Frank)

Se pull requestens beskrivelse: fire regler kan aldrig vælges (`3NT` i tre 2♦-situationer, `3♥` efter `1♠ – 1NT – 2♣ – 2♦`) og én overflødig sidste `2♠`.
