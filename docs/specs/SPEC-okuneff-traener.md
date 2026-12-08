# SPEC-okuneff-traener

8. december 2026 · Frank. Status: **bygget på grenen `okuneff-traener` (bygget oven på `brozel-traener`), afventer Franks gennemsyn og "godkendt"**.

En træner for **Okuneff (holdspørgsmål i fjendens farve)**, bygget på samme måde som Brozel (SPEC-brozel-traener.md): Franks regelfil `dealer/regler/okuneff.yaml` er læst ordret, og regelmotoren `dealer/regelmotor.py` bedømmer hænderne.

## Afgrænsning

| Sted | Ændring |
| --- | --- |
| `dealer/regler/okuneff.yaml` (ny) | Franks regelfil, ordret, med `viser`/`viser_en` tilføjet på reglerne |
| `dealer/okuneff.py` (ny) | situationer, meldeknapper, forklaringer, bonusspørgsmål og `export_pool` |
| `dealer/regelmotor.py` | `konvention:` som titelnøgle; `roller` og `kaede=False` (uafhængige hænder, rollerne følger ikke Brozels 1NT-mønster); Brozel er uændret |
| `build_pools.py`, `pools/okuneff.json` | `okuneff` i `CONVENTIONS`; pulje genereret med `python3 build_pools.py okuneff` |
| `data/konventioner.json` | ny post `okuneff` (system `generel`, emne `nt-konkurrence`) |
| `data/kort/okuneff.json`, `data/kort/index.json` | konventionskortet (kun dansk); Franks kort tilpasset skemaet |
| `tools/tjek_okuneff.py` (ny) | accepttest; `--huller` skriver hullerne |
| `tools/tjek_viden_320.mjs` | 59 → 60 kort |

## Situationerne

Fem situationer, alle fra Franks fil: A (åbner spørger 2♠ og svarer viser hold), B (svarer spørger 2♠ og åbner viser hold) og C (svar efter åbners 3♦). Hver situation er en ny hånd; kun `forudsaetning` og `uden_for` afgør, om en hånd kan stå dér. Hænder `uden_for` og hænder uden en passende regel (huller) kommer ikke i puljen.

## Afklaret

1. Rollen i træneren er Åbner eller Svarer efter, hvem der skal melde (A1 og B2 Åbner; A2, B1 og C Svarer).
2. `viser`/`viser_en` er skrevet ud fra Franks kommentarer og må rettes af Frank.
3. Kortet bruger Franks tekster ordret (kort, forudsætninger, svar, undtagelse); `kategori` er `konkurrence` efter skemaets liste, og undtagelsen står under faldgruber.

## Fund i reglerne (spørgsmål til Frank)

Se pull requestens beskrivelse.
