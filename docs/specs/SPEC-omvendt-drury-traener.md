# SPEC-omvendt-drury-traener

18. december 2026 · Frank. Status: **bygget på grenen `omvendt-drury-traener` (fra `main`)**.

En træner for **Omvendt Drury** (2♣ af passet hånd efter 1♥/1♠ i 3. eller 4. hånd), bygget som Revers, Josephine og Splinter: regelfilen `dealer/regler/omvendt-drury.yaml` bedømmes af regelmotoren. Generel konvention (ingen makkermærkat), emne `stoette`, gruppe Majorstøtte, ét kort `omvendt-drury`. Konventionen fandtes ikke før; kun systembyggeren havde et valg ("Omvendt Drury: 2♣ = 3+ trumf").

## Afgrænsning

| Sted | Ændring |
| --- | --- |
| `dealer/regler/omvendt-drury.yaml`, `dealer/omvendt_drury.py` (nye) | 12 situationer: svarers melding, åbners svar på 2♣ og svarers valg efter 2♦, for 1♠ og 1♥ og for åbner i 3. og 4. hånd |
| `build_pools.py`, `pools/omvendt-drury.json` | `python3 build_pools.py omvendt-drury`: 296 hænder |
| `data/konventioner.json`, `data/kort/omvendt-drury.json`, `data/kort/index.json` | post og kort, 9 eksempler fra puljen |
| `tools/tjek_omvendt_drury.py` (ny) | accepttest: 10.000 genererede og 200.000 tilfældige hænder pr. situation; 0 huller, 0 overlap, 0 døde regler |
| `kort/omvendt-drury.html` m.fl. | bygget af `tools/byg_seo_kort.py`; CSP og innerHTML-basislinje skrevet |

Regelmotoren er uændret.

## Reglerne

| Hvem | Hånd | Melding |
| --- | --- | --- |
| Svarer (passet, 3+ trumf, højst 11 hp) | 0–5 hp | Pas |
| | 6–9 hp | 2M |
| | 10–11 hp | 2♣ (alerteres) |
| Åbner efter 2♣ (10–14 hp, 5+ i majoren) | 10–11 hp | 2M (let åbning; svarer passer) |
| | 12–14 hp | 2♦ (fuld åbning; alerteres) |
| Svarer efter 2♦ | 10 hp, eller 11 hp med 3 trumf | 3M (invitation) |
| | 11 hp og 4+ trumf | 4M |

## Kritisk gennemgang af forslaget

1. **Overlap i svarers styrker.** Forslaget har "Pas 0–4 / 2M 5–6" og "2M 6–9" (6 hp står to steder), og YAML'en siger samtidig "Pas hp ≤ 5" og "5 hp: for svag til 2♠". Rettet til Pas 0–5, 2M 6–9, 2♣ 10–11: ingen overlap, ingen huller (kwbridge: direkte raise 6–9).
2. **Klassisk mod omvendt Drury.** Forslagets beskrivelse holder: i klassisk Drury er åbners 2♦ en let åbning og 2M fuld; i omvendt Drury er det omvendt (bridgehands.com, kwbridge.com, Larry Cohen, Portland Unit). Wikipedias Drury-side er selv uens og beskriver kun klassisk Drury. Konventionen er omvendt Drury; kortet nævner klassisk Drury som forvekslingsrisiko.
3. **"2NT efter dobling bruges i stedet for Drury"** er ikke belagt. Kilderne siger kun, at parret aftaler, om Drury gælder altid, kun efter dobling eller aldrig (Portland Unit). Kortet siger det, og træneren dækker kun uforstyrret meldeforløb.
4. **Splinter med 3NT/4m** er forkert: 3NT er ikke en splinter. Kilderne dækker ikke splinter af passet hånd (Larry Cohen: jump i ny farve er fit-meldinger; en passet hånd har højst 11 hp). Hænder med 4+ trumf, singleton/renonce og mindst 5 hp er derfor `uden_for` (Drury, 2M og splinter afgøres af støttepoint), og kortet siger det. Det er det eneste sted, 4-korts støtte er særbehandlet; 4 trumf uden korthed melder 2♣/2M som 3 trumf.
5. **Støtte efter hp eller støttepoint.** Kilderne regner 10–12 støttepoint (kwbridge, bridgehands) eller "10+ med form" (Larry Cohen). En passet hånd har højst 11 hp, og Franks tal er 10–11 hp; træneren tæller hp og lader fordelingshænder ligge uden for. Åbent punkt.
6. **Åbners 12+ hp** i forslaget har ingen øvre grænse. Med 15+ hp kan åbner melde udgang direkte (Portland Unit: 4M), og andre meldinger efter 2♣ er naturlige forsøg. Træneren tager 12–14 hp og lader 15+ ligge uden for.
7. **Åbners hånd i 3. og 4. hånd.** 3. hånd åbner let med 10+ hp. I 4. hånd er Rule of 15 (hp + spar mindst 15) brugt som grænse for let åbning: 1♠ kræver 5+ spar, så 10–11 hp er nok; 1♥ kræver 11 hp med 4 spar eller 12+ hp. Rule of 15 står ikke i specen og er mit valg.
8. **4-korts anden major hos åbner med 12+ hp** (naturlig 2♥ efter 1♠ – 2♣): kilderne er uenige (Wikipedia: svag 5-4, Portland Unit: 4-4 uden åbning). Hånden er uden for.
9. **Svarers valg efter 2♦** (4M med 11 hp og 4+ trumf, 3M med 10 hp eller 11 hp med 3 trumf) er Franks aftale. Kilderne siger kun, at svarer kan stoppe eller springe, og at resten aftales. Åbent punkt.
10. **Alerteres** står i passiv form overalt.

## Kilder

- Wikipedia, Drury convention (klassisk Drury, 10–12 støttepoint, 3+ trumf, 2-vejs): [en.wikipedia.org/wiki/Drury_convention](https://en.wikipedia.org/wiki/Drury_convention).
- kwbridge.com, Drury: direkte raise 6–9, omvendt Drury (2M svag, 2♦ fuld), 2-vejs Drury: [kwbridge.com/drury.htm](https://kwbridge.com/drury.htm).
- bridgehands.com, Drury: standard (2♦ let, 2M fuld) og omvendt (2M let, 2♦ fuld): [bridgehands.com/D/Drury.htm](https://bridgehands.com/D/Drury.htm).
- Larry Cohen, 1 of a major opposite a passed hand: 2♣ = 3+ trumf og 10+ med form, åbners 2M uden udgangsinteresse, 3M-spær 4–5 trumf højst 9: [larryco.com](https://larryco.com/bridge-articles/1-of-a-major-opposite-a-passed-hand).
- Portland Unit, Drury (pdf): omvendt Drury 2♦ = ville åbne i 1./2. hånd, 2M = ville ikke, 4M fra åbner, aftal om Drury gælder i konkurrence: [bridgewebs.com/portland/Drury.pdf](https://www.bridgewebs.com/portland/Drury.pdf).

## Åbent

- Støttepoint i stedet for hp, og splinter af passet hånd (punkt 4–5).
- 15+ hp hos åbner, 2-vejs Drury, 3M som spærmelding.
- Rule of 15 i 4. hånd (punkt 7).
