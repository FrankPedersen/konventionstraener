# SPEC-trelde-traener

8. december 2026 · Frank. Status: **bygget på grenen `trelde-traener` (fra `main`), afventer Franks gennemsyn og "godkendt"**.

En træner for **Trelde-spørgemeldinger (Alfa, Beta og Gamma)**, bygget som Brozel, Okuneff, Gazzilli og Smolen & Texas: regelfilen `dealer/regler/trelde.yaml` bedømmes af regelmotoren. Generel konvention (ingen makkermærkat), emne `slem`, ét kort `trelde`.

## Afgrænsning

| Sted | Ændring |
| --- | --- |
| `dealer/regelmotor.py` | nye mål `kontrol(farve)` (1 = es/renonce, 2 = konge/singleton, 0 = ingen), `trekontrol(farve)` (dame x x eller dobbeltton), `noeglekort(farve)` (esser + konge i farven) og `trumftoppe(farve)` (E, K, D); situationens `trumf:` og `alfa:` kan bruges som farvenavne. Bagudkompatibelt: Brozel, Okuneff, Gazzilli og Smolen & Texas er uændrede |
| `dealer/regler/trelde.yaml`, `dealer/trelde.py` (nye) | 11 situationer: 7 Alfa (3♠, 4♣, 4♦ efter 1♥–3♥ og 1♠–3♠, spring 1♦–1♠–4♣ og 1♣–1♥–3♠), 2 Beta og 2 Gamma; alle med rollen Svarer |
| `build_pools.py`, `pools/trelde.json` | pulje genereret med `python3 build_pools.py trelde` |
| `data/konventioner.json`, `data/kort/trelde.json`, `data/kort/index.json` | post og kort (kun dansk), 7 eksempler fra puljen |
| `tools/tjek_trelde.py` (ny) | accepttest; `--huller` giver 0 huller i alle 11 situationer (200.000 hænder) |
| `tools/tjek_viden_320.mjs` | 62 → 63 kort |

## Trin

Trinene er de næste bud over spørgemeldingen i rækkefølgen ♣ ♦ ♥ ♠ NT; Alfa-farven og trumffarven tæller som almindelige trin. Alfa 3♠ over hjerter giver 3NT, 4♣, 4♦, 4♥, 4♠, 4NT.

## Åbne spørgsmål til Frank

Står i pull requesten (specifikationens uklarheder og de skøn, træneren bygger på).
