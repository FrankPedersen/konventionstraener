# SPEC-exclusion-blackwood

10. december 2026 · Frank. Status: **godkendt af Frank, flettet og udgivet 10. december 2026** (bygget på grenen `exclusion-blackwood-traener`, før: `v-foer-exclusion-blackwood-traener`).

En træner for **Exclusion Blackwood (Voidwood)**, bygget som Splinter: regelfilen `dealer/regler/exclusion-blackwood.yaml` bedømmes af regelmotoren. Generel konvention (ingen makkermærkat), emne `slem`, ét kort `exclusion-blackwood`.

## Princippet

Efter `1♥ – 3♥` eller `1♠ – 3♠` springer åbner til en ny farve over udgang. Springet viser renonce i farven og spørger om nøglekort **uden** esset i renoncefarven (3 esser og trumfkonge, 4 nøglekort).

| Trumf | Renonce | Melding |
| --- | --- | --- |
| hjerter | spar | `4♠` (`3♠` er cuebid, så springet er ledigt) |
| hjerter | klør, ruder | `5♣`, `5♦` |
| spar | klør, ruder, hjerter | `5♣`, `5♦`, `5♥` |

Svarene er trin over meldingen (**0314**): 1. trin 0 eller 3, 2. trin 1 eller 4, 3. trin 2 uden trumfdame, 4. trin 2 med trumfdame.

## Afgrænsning

| Sted | Ændring |
| --- | --- |
| `dealer/regelmotor.py` | nye mål `noeglekort_ekskl(trumf, farve)` (esser uden for farven + trumfkonge) og `har_dame(farve)`. Bagudkompatibelt |
| `dealer/regler/exclusion-blackwood.yaml`, `dealer/exclusion_blackwood.py` (nye) | 8 situationer: åbners spørgsmål over `1♥ – 3♥` og `1♠ – 3♠` og de 6 svar |
| `build_pools.py`, `pools/exclusion-blackwood.json` | 30 meldinger × 7 + 100 ekstra = 310 hænder |
| `data/konventioner.json`, `data/kort/exclusion-blackwood.json`, `data/kort/index.json` | post og kort (kun dansk) |
| `tools/tjek_exclusion_blackwood.py` (ny) | accepttest; `--huller` giver 0 huller og 0 døde regler |
| `tools/tjek_viden_320.mjs` | 65 → 66 kort |

## Regler

- **Spørger** (åbner): 16–19 hp, 5+ i trumffarven, renonce i en sidefarve, mindst 2 egne nøglekort uden for renoncefarven og kontrol (es, konge, singleton eller renonce) i begge andre sidefarver. Uden for: ingen renonce, for få nøglekort eller en sidefarve uden kontrol. Ved to renoncer gælder den billigste melding.
- **Svarer**: 10–12 hp og 4+ trumf (invit, som i Trelde).
- 4 nøglekort kan ikke forekomme med 10–12 hp.
- Kommer svaret i trumffarven på 5-trinnet, er det et trin; spørgeren kan passe eller melde slem.
- Spørgerens næste melding (damespørgsmål, kongespørgsmål, slutmelding) er ikke med i v1.

## Afklaret (Franks svar 10. december 2026, "ja godkendt 1-4")

1. Spar-renonce over hjerter er `4♠`, ikke `5♠`. Kilde: [BridgeBum, Exclusion Blackwood](https://bridgebum.com/exclusion_blackwood.php).
2. Svarene er 0314, ikke 1430: med 1430 ender 0 nøglekort over trumffarven på 5-trinnet efter `1♥ – 3♥ – 5♦` og `1♠ – 3♠ – 5♥`.
3. Spørgerens krav er skærpet (nøglekort, kontrol, højst 19 hp). "18+ støttepoint" udgår.
4. `1♥ – 3♥` og `1♠ – 3♠` er invit (10–12 hp), ikke udgangskrav og ikke spærrende.
