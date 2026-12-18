# SPEC-bergen-traener

18. december 2026 · Frank. Status: **bygget på grenen `bergen-traener` (fra `main`)**.

En træner for den **oprindelige Bergen** (3♣ og 3♦ efter 1♥/1♠), bygget som Omvendt Drury: regelfilen `dealer/regler/bergen.yaml` bedømmes af regelmotoren. Generel konvention (ingen makkermærkat), emne `stoette`, gruppe Majorstøtte, ét kort `bergen`. Omvendt Bergen og Revideret omvendt Bergen fandtes i forvejen med kort og træner; den oprindelige version fandtes kun som valg i systembyggeren (felt 18, "Bergen: 3♣ konstruktiv, 3♦ invit").

## Afgrænsning

| Sted | Ændring |
| --- | --- |
| `dealer/regler/bergen.yaml`, `dealer/bergen.py` (nye) | 8 situationer: svarers melding over 1M, åbners svar på 3♣, svarers svar på 3♦-spørgsmålet og åbners svar på 3♦, for 1♠ og 1♥ |
| `build_pools.py`, `pools/bergen.json` | `python3 build_pools.py bergen`: 282 hænder |
| `data/konventioner.json`, `data/kort/bergen.json`, `data/kort/index.json` | post og kort, 12 eksempler fra puljen |
| `tools/tjek_bergen.py` (ny) | accepttest: 10.000 genererede og 200.000 tilfældige hænder pr. situation; 0 huller, 0 overlap, 0 døde regler |
| `kort/bergen.html` m.fl. | bygget af `tools/byg_seo_kort.py`; CSP og innerHTML-basislinje skrevet |

Regelmotoren er uændret.

## Reglerne

| Hvem | Hånd | Melding |
| --- | --- | --- |
| Svarer, 4+ trumf | 11–12 støttepoint | 3♦ (inviterende; alerteres) |
| | 7–10 støttepoint | 3♣ (konstruktiv; alerteres) |
| | højst 6 støttepoint, 4 trumf | 3M (spær) |
| | højst 6 støttepoint, 5+ trumf | 4M (spær) |
| Svarer, 3 trumf | 7–10 hp | 2M |
| | 0–6 hp | Pas |
| Åbner efter 3♣ (12–19 hp, 5+ i majoren) | højst 15 støttepoint | 3M |
| | 16–17 | 3♦ (spørgsmål; alerteres) |
| | 18+ | 4M |
| Svarer efter 3♣ – 3♦ | 7–8 støttepoint | 3M |
| | 9–10 | 4M |
| Åbner efter 3♦ | højst 14 støttepoint | 3M |
| | 15+ | 4M |

Støttepoint er hp plus korthed 5/3/1 (renonce/singleton/dobbeltkort), som regelmotorens `sp`.

## Kritisk gennemgang og kildetjek

1. **Hvilken Bergen.** Frank spillede kun Omvendt Bergen og Revideret omvendt Bergen; den oprindelige har 3♣ som den svage og 3♦ som den stærke hævning. Kortet nævner begge forvekslingsmuligheder.
2. **Kilderne er uenige om styrkerne.** Wikipedia: 3♣ 7–10, 3♦ 11–12, 3M under 7 med 4 trumf, 4M under 7 med 5 trumf, 2M 7–10 med 3 trumf. Larry Cohen: 3♣ 6–10, 3♦ 11–12. Et EM-systemkort 2026 (EOWT, Supa Grunder Rabie): 3♣ 7–9, 3♦ 10–11. Træneren følger Wikipedia; 3♣ og 3♦ overlapper ikke (grænsen går ved 10/11).
3. **Åbners rebud.** Wikipedia fastlægger kun, at åbner kan afmelde i 3M eller spørge med 3♦ efter 3♣, og at svarer så melder 3M med 7–8 og 4M med 9–10. Grænserne for åbners afmelding, spørgsmål og udgang (15 / 16–17 / 18+ efter 3♣; 14 / 15+ efter 3♦) er mit skøn efter 25–26 støttepoint samlet og står kun i regelfilen, ikke som tal på kortet ud over kilden. Rebuddet efter 3♦ står ikke i kilderne.
4. **Larry Cohen anbefaler ikke selv Bergen** (forvirrende varianter) og foretrækker et naturligt spring; den står alligevel i hans og andres gennemgange og på topsystemkort, så den hører til.
5. **Udenfor afgrænsningen:** 13+ støttepoint (Jacoby 2NT eller splinter, egne trænere), 3 trumf med 11+ hp (1NT og derefter 3M), 7+ trumf, lange sidefarver, 20+ hp hos åbner, Bergen i konkurrence (BROMAD, Jordan) og af passet hånd.
6. **Støttepoint med 3 trumf** tælles som hp (2M 7–10 hp), fordi korthedsskalaen 5/3/1 kun hører til 4+ trumf.

## Kilder

- Wikipedia, Bergen raises: [en.wikipedia.org/wiki/Bergen_raises](https://en.wikipedia.org/wiki/Bergen_raises).
- Larry Cohen, Bergen raises: [larryco.com/bridge-articles/bergen-raises](https://www.larryco.com/bridge-articles/bergen-raises).
- Systemkort, European Open/Women's Teams 2026 (note 7: 3♣ 7–9, 3♦ 10–11): [Supa_Grunder_Rabie.pdf](https://championships.eurobridge.org/2026EOWT/CC/Supa_Grunder_Rabie.pdf).
- bridgehands.com, ordlisten (Bergen Raises) og Larry Cohens liste over de mest brugte konventioner (Bergen er med i hans gennemgang, men ikke i hans 16).

## Åbent

- Åbners grænser (punkt 3), Bergen af passet hånd og i konkurrence, og layout ikke målt ved 320/390/1280 px.
