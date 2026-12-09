# SPEC-smolen-texas-traener

8. december 2026 · Frank. Status: **bygget på grenen `smolen-texas-traener` (fra `main`), afventer Franks gennemsyn og "godkendt"**.

En træner for **Smolen & Texas Transfer**, bygget på samme måde som Brozel, Okuneff og Gazzilli: Franks regelfil `dealer/regler/smolen-texas.yaml` er læst ordret, og regelmotoren `dealer/regelmotor.py` bedømmer hænderne. Konventionen er generel (ingen makker- eller systemmærkat) og er én træner med ét kort, `smolen-texas`.

## Afgrænsning

| Sted | Ændring |
| --- | --- |
| `dealer/regler/smolen-texas.yaml` (ny) | Franks syv situationer, ordret, med `viser`/`viser_en` tilføjet; to regler i situation 1 og regel 0 (6-4 i major) er tilføjet og markeret `TILFØJET` |
| `dealer/smolen_texas.py` (ny) | situationer, meldeknapper, forklaringer, bonusspørgsmål og `export_pool` |
| `dealer/regelmotor.py` | ny valgmulighed `ejer_kaede`: kæden følges også for Svarer, når samme hånd har meldt før (Stayman → Smolen-spring); Brozel, Okuneff og Gazzilli er uændrede |
| `build_pools.py`, `pools/smolen-texas.json` | `smolen-texas` i `CONVENTIONS`; pulje genereret med `python3 build_pools.py smolen-texas` |
| `data/konventioner.json` | ny post `smolen-texas` (system `generel`, emne `svar-1nt`) |
| `data/kort/smolen-texas.json`, `data/kort/index.json`, `data/kort/transfer.json` | konventionskortet (kun dansk) og en note om Texas på Transfer-kortet |
| `tools/tjek_smolen_texas.py` (ny) | accepttest; `--huller` skriver hullerne og de døde regler |
| `tools/tjek_viden_320.mjs` | 61 → 62 kort |

## Situationerne

Syv situationer: svarers første melding over 1NT, åbners fuldførelse af Texas (4♦ og 4♥), åbners svar på Stayman, svarers Smolen-spring efter 2♦ og åbners valg efter 3♥ og 3♠. Meldeforløbet er uforstyrret (modstanderne passer). Hver hånd følger kæden: Smolen-springet kræver, at hånden har meldt Stayman 2♣, og åbners valg efter Smolen kræver, at hånden har svaret 2♦ på Stayman.

## Afklaret (Franks svar 8. december 2026)

1. Rollen i træneren er Åbner eller Svarer efter, hvem der skal melde.
2. Hullerne er 0 % og de døde regler 0 i alle syv situationer (200.000 hænder pr. situation).
3. 5-farve i major med 10+ hp og højst 3 i den anden major melder Jacoby-transfer (2♦/2♥); reglen er tilføjet, fordi situation 1 ellers havde huller på 10,1 % af alle hænder.
4. `uden_for` er bevaret; de ubrugte regler `Pas` og `2NT` er slettet.
5. 6-4 i major med 10+ hp starter med Stayman 2♣ før Texas (regel 0), så et 4-4-fit i den korte major ikke misses.
6. Åbner melder 3NT med højst 2 kort i svarers 5-farve, også med 3 kort i svarers 4-farve (4-3-fit undgås); står i `viser`-teksten.
7. Ingen fortsættelser efter 2♣–2♥/2♠ eller almindelig Jacoby i denne træner.
8. Én træner og ét kort; kortet `transfer` har en note om Texas Transfer.

## Delt i to (9. december 2026, Franks ønske)

Smolen og Texas Transfer er nu to konventioner, hver med egen træner, regelfil, pulje, kort og tjek:

| Konvention | Regelfil | Modul | Pulje | Kort | Tjek |
| --- | --- | --- | --- | --- | --- |
| `smolen` | `dealer/regler/smolen.yaml` | `dealer/smolen.py` | `pools/smolen.json` | `data/kort/smolen.json` | `tools/tjek_smolen.py` |
| `texas` | `dealer/regler/texas.yaml` | `dealer/texas.py` | `pools/texas.json` | `data/kort/texas.json` | `tools/tjek_texas.py` |

Fælles byggekode står i `dealer/svar1nt.py`; `smolen-texas.yaml`, `dealer/smolen_texas.py`, puljen og kortet `smolen-texas` er væk. Reglerne er de samme, fordelt således:

- **Smolen** (5 situationer): svarers melding over 1NT (Stayman med 6-4 og 5-4, Jacoby med 5-5 og 5-farve, Stayman med en 4-farve), åbners svar på 2♣, Smolen-springet og åbners valg efter 3♥/3♠. `uden_for` fjerner nu også 6+ i major uden 4-farve i den anden major og 6-4 under 10 hp: de hører til Texas.
- **Texas Transfer** (3 situationer): svarers melding med 6+ i major (Texas 4♦/4♥ med 10–14 hp, Jacoby 2♦/2♥ med 15+ hp og med højst 9 hp) og åbners fuldførelse 4♥/4♠. 6-4 i major med 10+ hp står i `uden_for` (Stayman først, se Smolen).
- Hullerne er 0 %, døde regler 0 i alle otte situationer.
