# SPEC-xyz-traener

18. december 2026 · Frank. Status: **bygget på grenen `xyz-traener` (fra `main`)**.

En træner for **XYZ** (svarers 2♣ som relæ til 2♦ og 2♦ som kunstigt udgangskrav efter tre ettrins-meldinger), bygget som Kokish og Bergen: regelfilen `dealer/regler/xyz.yaml` bedømmes af regelmotoren. Generel konvention (ingen makkermærkat), emne `videre`, gruppe Videre meldeforløb, ét kort `xyz`, selvstændigt og adskilt fra kortet `xy-sans` (1NT-genmeldingen).

## Afgrænsning

| Sted | Ændring |
| --- | --- |
| `dealer/regler/xyz.yaml`, `dealer/xyz.py` (nye) | 8 situationer: for 1♦ – 1♥ – 1♠ og 1♣ – 1♥ – 1♠ svarers melding, åbners svar på 2♣, svarers beskrivelse efter 2♣ – 2♦ og åbners beskrivelse efter 2♦ |
| `build_pools.py`, `pools/xyz.json` | `python3 build_pools.py xyz`: 282 hænder |
| `data/konventioner.json`, `data/kort/xyz.json`, `data/kort/index.json` | post og kort, 13 eksempler fra puljen |
| `tools/tjek_xyz.py` (ny) | accepttest: 10.000 genererede og 200.000 tilfældige hænder pr. situation; 0 huller, 0 overlap, 0 døde regler |
| `kort/xyz.html` m.fl. | bygget af `tools/byg_seo_kort.py`; CSP og innerHTML-basislinje skrevet |

Regelmotoren er uændret.

## Kritisk gennemgang af Franks forslag

Franks indsatte forslag (YAML og startprompt) er læst som hypoteser og tjekket mod kilderne. Disse punkter holder ikke og er **ikke** bygget som foreslået:

1. **1♣ – 1♦ – 1♥ – 1♠ er ikke XYZ.** XYZ gælder efter *tre* ettrins-meldinger i træk (åbner, svarer, åbner). Efter 1♣ – 1♦ – 1♥ – 1♠ har svarer meldt fire gange, og 1♠ er svarers fjerde melding (fjerde farve eller naturlig). Wikipedia og Cuebids: "enhver sekvens, der begynder med tre ettrins-meldinger".
2. **Der er intet rollebytte.** 2♣ og 2♦ er hele tiden svarers melding (efter 1x – 1y – 1z). Åbner svarer med 2♦ på relæet og beskriver sin hånd efter 2♦, men åbner sætter ikke XYZ i gang. Efter 1♣ – 1♦ – 1♥ – 1♠ er det typisk åbner, der har meldt to gange; så er 2♣/2♦ ikke XYZ.
3. **Forslagets grundkrav (klør ≥ 4, hjerter == 4, spar ≤ 3, 12–17 hp) beskriver åbner efter 1♣ – 1♦ – 1♥ – 1♠.** Det er netop sekvensen, der ikke er XYZ (punkt 1), så reglerne for den kan ikke bruges. Træneren bruger åbners faktiske meldinger i 1♦ – 1♥ – 1♠ og 1♣ – 1♥ – 1♠: præcis 4 spar, højst 3 hjerter, 12–17 hp og ikke jævn med 15+ (den ville have åbnet 1NT).
4. **1NT med "12–14" efter 1♠ er ikke en XYZ-melding.** Efter åbners 1NT-genmelding bruges XY-sans (eksisterende kort). Åbners 1♠ lover 4 spar; 1NT dér hører ikke til konventionen.
5. **Overlap i forslaget:** 2♣-relæ med 6–9 hp og 5+ ruder samtidig med 2♥/Pas for 6–9 hp og 5+ hjerter, og 2♦ ved ≥ 12 uden øvre grænse. Træneren bruger eksklusive betingelser (se tabellen) og lader tvetydige hænder ligge uden for.
6. **Forslagets "2♦ er kunstigt udgangskrav og åbner kan passe 2♣-relæet"** passer ikke: åbner melder altid 2♦ på 2♣.

## Reglerne

Scope (kilderne er enige): 1♦ – 1♥ – 1♠ og 1♣ – 1♥ – 1♠ (Wikipedia, Cuebids, BBO-forummet, bridgetricks, Larry Cohen, Ocala-notatet). Uden for: 1♣ – 1♦ – 1♥ og 1♣ – 1♦ – 1♠ (Wikipedia, Cuebids og bridgetricks tager dem med; Ocala anbefaler naturligt 2♣), 1NT-genmeldingerne (XY-sans) og svarer med 4 spar.

| Hvem | Hånd | Melding |
| --- | --- | --- |
| Svarer (6–17 hp, 4+ hjerter, højst 3 spar) | 12+ hp | 2♦ (udgangskrav; alerteres) |
| | 10–11 hp | 2♣ (relæ; alle invitationer) |
| | højst 9 hp, 4-4 i hjerter og ruder (kun efter 1♦) | 2♣ (relæ; svag, passer 2♦) |
| | højst 9 hp, 6+ hjerter eller 5 hjerter og højst 2 spar | 2♥ (svagt afslag) |
| | højst 9 hp, 4 hjerter og 3 spar | Pas |
| | højst 9 hp, 4 hjerter og 6+ klør | 3♣ |
| Åbner (12–17 hp, præcis 4 spar, højst 3 hjerter) | enhver hånd | 2♦ efter 2♣ (tvunget) |
| Svarer efter 2♣ – 2♦ (10–11 hp) | 5+ hjerter | 2♥ |
| | 4 hjerter, 6+ klør | 3♣ |
| | 4 hjerter, 4+ ruder (efter 1♦) | 3♦ |
| | 4 hjerter, ingen anden lang farve | 2NT |
| Åbner efter 2♦ | 3 hjerter | 2♥ |
| | højst 2 hjerter, jævn | 2NT |
| | højst 2 hjerter, ujævn, 5+ ruder (1♦) | 3♦ |
| | højst 2 hjerter, ujævn, 4+ klør | 3♣ |

## Kildetjek

- Wikipedia, XYZ convention: XYZ gælder efter åbners ettrins-farve, svarers ettrins-farve og åbners ettrins-genmelding. 2♣ er et kunstigt relæ til 2♦; svag hånd med ruder kan passe; andre bud er invitationer. 2♦ er udgangskrav med enhver hånd.
- Cuebids: "enhver uforstyrret sekvens, der begynder med tre ettrins-meldinger"; 2♣ relæ, 2♦ udgangskrav; åbner svarer på 2♦ med tre kort støtte først, så 2NT, ellers i trin; grænsefladen mod 1♣ – 1♦ – 1♥ – 1♠ nævnes ikke.
- BBO-forummet (mikestar): XYZ på alle sekvenser 1X – 1Y – 1Z; 2♣ puppet til 2♦; 2♦ udgangskrav; fortsættelserne 2♥, 2♠, 2NT, 3♣, 3♦ efter relæet.
- Ocala-notatet: 2♣ viser alle invitationshænder, 2♦ er udgangskrav; efter 1♣ – 1♦ – 1♥/1♠ anbefales naturligt 2♣.
- bridgetricks: tolv kombinationer med 1♥ – 1♠ – 1NT; Larry Cohens udgave kun efter 1♥- eller 1♠-genmelding; 12–14 for åbners 1NT i eksemplet; 7 hp svag og 11 hp invitation.
- Styrkegrænserne findes ikke i kilderne; **6–9, 10–11 og 12–17 hp er mit skøn** (i tråd med eksemplerne og XY-sans-kortet) og står ikke på kortet.
- Åbners svar på 2♦ efter tre hjerter og 2NT følger kilderne; 3♦ og 3♣ som hånden i trin er mit skøn (kilderne siger "i trin" uden detaljer).

## Åbent

- 1♣ – 1♦ – 1♥/1♠, svarer med 4 spar, direkte spring med god farve, åbners afgørelse efter invitationen, åbner med 18+ hp og konkurrence.
- Om XYZ og XY-sans skal samles til én konvention efter 1NT: træneren holder dem adskilt (Franks valg 18. december 2026); layout ikke målt ved 320/390/1280 px.
