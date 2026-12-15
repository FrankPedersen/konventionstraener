# SPEC-leaping-michaels-traener

15. december 2026 · Frank. Status: **bygget på grenen `leaping-michaels-traener` (fra `main`), afventer Franks gennemsyn og "godkendt"**.

En træner for **Leaping Michaels (4♣ / 4♦)** over modstandernes spærreåbning i major, bygget som Cappelletti og Namyats: regelfilen `dealer/regler/leaping-michaels.yaml` bedømmes af regelmotoren. Generel konvention, emne `indmeldinger`, gruppe Konkurrence, ét kort `leaping-michaels`.

## Afgrænsning

| Sted | Ændring |
| --- | --- |
| `dealer/regler/leaping-michaels.yaml`, `dealer/leaping_michaels.py` (nye) | 12 situationer: indmelderens 4♣/4♦ over 2♥, 2♠, 3♥ og 3♠ (rolle Indmelder) og makkers valg af udgang efter hver af de otte meldinger (rolle Svarer). Modstanderne åbner og passer |
| `build_pools.py`, `pools/leaping-michaels.json` | pulje: 24 meldinger × 7 + 100 ekstra = 268 hænder |
| `data/konventioner.json`, `data/kort/leaping-michaels.json`, `data/kort/index.json` | post og kort (kun dansk), 8 eksempler fra puljen |
| `tools/tjek_leaping_michaels.py` (ny) | accepttest; 0 huller, 0 overlap og 0 døde regler på 10.000 hænder pr. situation og 200.000 tilfældige |

Regelmotoren er uændret.

## Rettelser i forhold til Franks fil (kildetjek mod Wikipedia og BridgeBum)

1. **Kun spær i major** (2♥, 2♠, 3♥, 3♠), hvor begge kilder er enige: 4♣ = klør + den anden major, 4♦ = ruder + den anden major, mindst 5-5, krav til udgang. Over 3♣/3♦ lod filen 4♦ hhv. 4♣ vise begge major; det stemmer ikke med nogen af kilderne, som desuden er uenige indbyrdes, så minor-spær er ikke med. Multi 2♦ er heller ikke med (Crowhurst dækker den).
2. **hp:** 14–21 hp og "højst 4 tabere" står ikke i kilderne (kun "god hånd", 5-5 og udgangskrav). Træneren bruger 14+ hp som skøn, og kortet nævner ingen tal. Kravet `spar <= 2` i filen er droppet.
3. **Svarers regler** er ikke beskrevet i kilderne for 2♥/2♠. Filens `hjerter == 2 og ruder <= 3`-regel og 4NT ved 12+ hp er ikke med; i stedet: udgang i majoren med 3+ kort eller højst 2 i minoren, ellers udgang i minoren (aldrig pas).
4. **Ikke med:** slemmeldinger (4NT, cuebid), modstandernes indgreb efter 4♣/4♦, og 4NT som begge minorer.

## Kilder

- Wikipedia, Leaping Michaels ([en.wikipedia.org/wiki/Leaping_Michaels](https://en.wikipedia.org/wiki/Leaping_Michaels)).
- BridgeBum, Leaping Michaels ([bridgebum.com/leaping_michaels.php](https://bridgebum.com/leaping_michaels.php)).

## Åbent

- Frank bekræfter hp-skønnet (14+) og svarers regler (3).
- Browsertest af `traener.html?k=leaping-michaels` er ikke kørt i sandkassen.
