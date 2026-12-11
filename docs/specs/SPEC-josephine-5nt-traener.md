# SPEC-josephine-5nt-traener

11. december 2026 · Frank. Status: **bygget på grenen `josephine-traener` (fra `main`), afventer Franks gennemsyn og "godkendt"**.

En træner for **Josephine / Grand Slam Force (5NT)**, bygget som Splinter, Jacoby 2NT og Exclusion Blackwood: regelfilen `dealer/regler/josephine-5nt.yaml` bedømmes af regelmotoren. Generel konvention (ingen makkermærkat), emne `slem`, gruppe Slem, ét kort `josephine-5nt`.

## Afgrænsning

| Sted | Ændring |
| --- | --- |
| `dealer/regler/josephine-5nt.yaml`, `dealer/josephine_5nt.py` (nye) | 4 situationer: spørgerens 5NT/4NT over `1♥ – 3♥` og `1♠ – 3♠` (rolle Åbner) og svarers 7M/6M efter 5NT (rolle Svarer). Modstanderne passer i hele forløbet |
| `build_pools.py`, `pools/josephine-5nt.json` | pulje genereret med `python3 build_pools.py josephine-5nt`: 8 meldinger × 7 + 100 ekstra = 156 hænder |
| `data/konventioner.json`, `data/kort/josephine-5nt.json`, `data/kort/index.json` | post og kort (kun dansk), 8 eksempler fra puljen |
| `tools/tjek_josephine_5nt.py` (ny) | accepttest; 0 huller, 0 overlap og 0 døde regler på 10.000 hænder pr. situation |

Regelmotoren er uændret: `esser` og `toppe(trumf)` findes allerede.

## Reglerne

- **Spørger** (16–19 hp, 5+ trumf, efter `1M – 3M`): **5NT** med alle 4 esser og trumfesset som eneste af de tre øverste trumfhonnører; **4NT** (RKCB) med 3 esser. Højst 2 esser, og 4 esser med to af de tre øverste trumfhonnører, er uden for træneren.
- **Svarer** (10–12 hp, 4+ trumf): **7M** med to af de tre øverste trumfhonnører (E, K, D), **6M** med 0–1. Opdelingen er udtømmende.

## Rettelser i forhold til Franks fil (Franks svar "ja" til A–E, 11. december 2026)

1. **Esserne:** specens betingelse (mindst 2 sideesser plus 1 trumfhonnør) lod et es mangle, og så går 7M ned selv med to trumfhonnører hos svarer. Spørgeren har nu alle 4 esser (så er trumfhonnøren altid esset, og 5NT spørger efter K og D). Med 3 esser melder han 4NT. Styrken er 16–19 hp (4 esser er 16 hp; svaret til Frank sagde 17–19, men det udelukker hænder med præcis 4 esser og ingen andre honnører).
2. **Svarers styrke:** `1M – 3M` er en invit på 10–12 hp med 4+ trumf (som i Exclusion Blackwood), ikke 11–15 hp. Spørgeren har 5+ trumf, så fittet er mindst 9 kort.
3. **2-over-1-situationen er udeladt:** i `1♠ – 2♣ – 2♠ – 5NT` er spar ikke aftalt (2♠ er åbners egen genmelding).
4. **`spar <= 2` hos svarer** er beholdt (`toppe(trumf) <= 2`): det følger af, at spørgeren har trumfesset, og holder umulige hænder ude, fordi hænderne trækkes uafhængigt.
5. **Formatet** er regelfilens (`situationer`, `forloeb`, `trumf:`, `uden_for`, `regler`; `toppe(trumf)` i stedet for `spar_E + spar_K + spar_D`).

## Kilder

- BridgeBum, Grand Slam Force: 5NT er frit, når trumf er aftalt; svarer melder grand med to af de tre øverste honnører, ellers 6 ([bridgebum.com/grand_slam_force.php](https://www.bridgebum.com/grand_slam_force.php)).
- Wikipedia, Grand slam force (Culbertson, 1936) ([en.wikipedia.org/wiki/Grand_slam_force](https://en.wikipedia.org/wiki/Grand_slam_force)).
- Granovetter, The Grand Slam Force, CSB News ([csbnews.org](https://csbnews.org/en/conventions-the-grand-slam-force-by-the-granovetters/)).

## Åbent

- Svarers fortsættelse og spørgerens næste melding er ikke med.
- Trinsvar (6♣/6♦/6♥ efter Klinger) og varianten, hvor spørgeren selv har to af de tre honnører og spørger efter den tredje, er ikke med.
- Josephine efter en 2-over-1-melding og efter Jacoby 2NT/Splinter, hvor trumf først aftales senere, er ikke med.
