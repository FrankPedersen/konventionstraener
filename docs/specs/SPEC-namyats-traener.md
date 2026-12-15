# SPEC-namyats-traener

15. december 2026 · Frank. Status: **bygget på grenen `namyats-traener` (fra `main`), afventer Franks gennemsyn og "godkendt"**.

En træner for **Namyats (4♣ / 4♦)**, bygget som Ekren 2♦ og Josephine: regelfilen `dealer/regler/namyats.yaml` bedømmes af regelmotoren. Generel konvention (ingen makkermærkat), emne `aabninger`, gruppe Åbninger, ét kort `namyats`.

## Afgrænsning

| Sted | Ændring |
| --- | --- |
| `dealer/regler/namyats.yaml`, `dealer/namyats.py` (nye) | 8 situationer: åbning med hjerter og spar (rolle Åbner), svarers afslag eller relæ over 4♣ og 4♦ (rolle Svarer), åbners genmelding efter relæet (rolle Åbner) og svarers afslag eller relæ, når modparten har doblet 4♣/4♦ (rolle Svarer). Ellers passer modstanderne |
| `build_pools.py`, `pools/namyats.json` | pulje genereret med `python3 build_pools.py namyats`: 20 meldinger × 7 + 100 ekstra = 240 hænder |
| `data/konventioner.json`, `data/kort/namyats.json`, `data/kort/index.json` | post og kort (kun dansk), 11 eksempler fra puljen |
| `tools/tjek_namyats.py` (ny) | accepttest; 0 huller, 0 overlap og 0 døde regler på 10.000 hænder pr. situation |

Regelmotoren er uændret.

## Rettelser i forhold til Franks fil (kildetjek mod Wikipedia og BridgeBum)

1. **Svarene var byttet om.** Filen lod 4♦ over 4♣ være afslag ("transfer") og 4♥ sleminvit. Kilderne: over 4♣ er **4♥ afslag** (åbner passer) og **4♦ relæet med sleminteresse**; over 4♦ er 4♠ afslag og 4♥ relæ. Testen tjekker, at afslaget ikke fører videre og relæet gør.
2. **Styrken er stik og kvalitet**, ikke 13–18 hp: 7+ kort og 8–9 stik (BridgeBum), her mindst to af de tre øverste trumfhonnører. Direkte 4♥/4♠ er 7–8 stik.
3. **hp-grænserne i regelfilen er skøn** (kilderne giver ingen): Namyats 11–15 hp, direkte 4M 4–10 hp, relæ fra 14 hp, åbners maksimum fra 13 hp. De står kun i regelfilen og i håndenes hp, ikke på kortet.
4. **Åbners genmelding efter relæet** er "efter aftale" i kilderne. Her: 4M med minimum, ellers cuebid af den billigste kontrol (es eller renonce) i sidefarverne, og 4M også med maksimum uden kontrol.
5. **Efter dobling** af 4♣/4♦ gælder svarene som før (BridgeBum); det er de to ekstra situationer.
5b. **Ikke med:** 4♠ over 4♣ (naturligt, meget lang spar), 4NT/6M direkte, svarers melding efter cuebid, redobling og indmelding over 4♣/4♦, 3. og 4. hånd. Kilderne bærer ikke flere situationer; konventionen har derfor et begrænset antal.
6. Reglerne er `uden_for` for hænder med 16+ hp (2♣), 11+ hp med højst én af de tre øverste trumfhonnører, og for hænder med egen anden major.

## Kilder

- Wikipedia, Namyats ([en.wikipedia.org/wiki/Namyats](https://en.wikipedia.org/wiki/Namyats)): 4♦ er relæ med sleminteresse, 4♥ fuldfører uden.
- BridgeBum, Namyats ([bridgebum.com/namyats.php](https://bridgebum.com/namyats.php)): 7+ kort, 8–9 stik; 4♥/4♠ direkte er 7–8 stik; relæ og afslag som ovenfor.

## Åbent

- Frank bekræfter hp-skønnene (3) og åbners genmelding (4).
- Browsertest af `traener.html?k=namyats` er ikke kørt i sandkassen.
