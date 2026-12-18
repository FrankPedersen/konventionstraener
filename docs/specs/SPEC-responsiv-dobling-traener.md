# SPEC-responsiv-dobling-traener

18. december 2026 · Frank. Status: **bygget på grenen `kort-responsiv-dobling` (fra `main`)**, venter på Franks godkendelse af kortet.

En træner og et kort for **Responsiv dobling**, bygget som Fishbein: regelfilen `dealer/regler/responsiv-dobling.yaml` bedømmes af regelmotoren. Generel konvention (ingen makkermærkat), emne `doblinger`, gruppe Konkurrence, ét kort `responsiv-dobling`. Konventionen fandtes før kun som en række i Makker 2-dokumentet (afsnit 17); den havde hverken kort, pulje eller træner. Specen for begge nye doblinger (denne og Lightner) står i projektets mappe `doblinger/SPEC-responsiv-lightner.md`.

## Franks valg (18. december 2026)

1. 6+ hp på 2-trinnet, 8+ hp på 3-trinnet (kwbridge "good 8", ACBL 9+).
2. "Eller en farve, svarer ikke kan melde" (Makker 2) er ikke med; kortet og reglerne følger kilderne (to farver).
3. Til og med 3♠; 4♦ nævnes under åbne spørgsmål.
4. Kilder: kwbridge.com, ACBL, Makker 2-dokumentet; "International standard, jf. Makker 2-aftalen", hvor en dansk lærebogskilde ikke er angivet.
5. Ét kort ad gangen; responsiv først, derefter Lightner.

## Afgrænsning

| Sted | Ændring |
| --- | --- |
| `dealer/regler/responsiv-dobling.yaml`, `dealer/responsiv_dobling.py` (nye) | 5 situationer, rollen Svarer: 1♣ – 1♠ – 2♣, 1♦ – X – 2♦, 1♥ – X – 2♥, 1♦ – X – 3♦ og 1♥ – 1♠ – 2♥ |
| `build_pools.py`, `pools/responsiv-dobling.json` | `python3 build_pools.py responsiv-dobling`: 205 hænder (15 meldinger × 7 + 100) |
| `data/konventioner.json`, `data/kort/responsiv-dobling.json`, `data/kort/index.json` | post og kort, 9 eksempler fra puljen |
| `tools/tjek_responsiv_dobling.py` (ny) | accepttest: 10.000 genererede og 200.000 tilfældige hænder pr. situation; 0 huller, 0 overlap, 0 døde regler |
| `kort/responsiv-dobling.html` m.fl. | bygget af `tools/byg_seo_kort.py`; CSP og innerHTML-basislinje skrevet |

Regelmotoren er uændret.

## Reglerne

| Situation | Hånd (uden støtte til makkers farve; højst 3 kort i modpartens farve; 0–16 hp) | Melding |
| --- | --- | --- |
| 1♣ – 1♠ – 2♣ | 6+ hp, 4–5 ruder og 4–5 hjerter | X |
| | 6+ hp, lang ruder eller hjerter (5 uden fire i den anden, eller 6+) | 2♦ / 2♥ |
| | under 6 hp | Pas |
| 1♦ – X – 2♦ | 6+ hp, 4–5 spar og 4–5 hjerter | X |
| | 6+ hp, lang hjerter eller spar | 2♥ / 2♠ |
| | under 6 hp, eller ingen af delene | Pas |
| 1♥ – X – 2♥ | 8+ hp, 4–5 klør og 4–5 ruder (højst 4 spar) | X |
| | 6+ hp, 5+ spar | 2♠ |
| | under 8 hp, eller ingen responsiv dobling | Pas |
| 1♦ – X – 3♦ | 8+ hp, 4–5 spar og 4–5 hjerter | X |
| | under 8 hp, eller ingen responsiv dobling | Pas |
| 1♥ – 1♠ – 2♥ | 8+ hp, 4–5 klør og 4–5 ruder | X |
| | under 8 hp, eller ingen responsiv dobling | Pas |

Uden for (ikke i puljen): 11+ hp uden responsiv dobling (cuebid, 2NT/3NT), og hænder med en naturlig melding på 3-trinnet (5+ i en umeldt farve eller 6+ i en dobling-farve med 8+ hp).

## Kildetjek

- kwbridge.com, Responsive Doubles: sekvens, to umeldte farver efter indmelding, begge majorer over minorstøtte og omvendt, til og med 3♠, 6–7 hp på 2-trinnet og "good 8" på 3-trinnet, ikke efter spærmelding, Michaels eller stærk 1NT.
- ACBL (acbl.org/?p=4658): 6–8 hp på 2-trinnet og 9+ på 3-trinnet; efter 1♣ – dobling – 1♠ er doblingen ikke responsiv.
- Makker 2-dokumentet (`viden/2-over-1-makker2.html`, afsnit 17): sekvens og "op til og med 3♠". Sætningen "eller en farve, svarer ikke kan melde" findes ikke i kilderne og er ikke med.

## Åbent

- Længdegrænserne (4–5 kort i hver farve til doblingen, 6+ til naturlig melding) og hp-grænserne ud over kildernes er træningsskøn.
- 4♦ som øvre grænse, makkers valg efter doblingen og naturlige meldinger på 3-trinnet er ikke med.
- Der er ingen double dummy-kontrol i denne træner: konventionstrænerne bedømmes af regelmotoren og accepttesten, ikke af DD.
- Layout ikke målt ved 320/390/1280 px.
