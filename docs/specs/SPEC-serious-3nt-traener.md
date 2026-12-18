# SPEC-serious-3nt-traener

18. december 2026 · Frank. Status: **bygget på grenen `serious-3nt-traener` (fra `main`)**.

En træner for **Serious 3NT** efter 1♠ – 2♣ – 2♠ – 3♠, bygget som Kokish og Bergen: regelfilen `dealer/regler/serious-3nt.yaml` bedømmes af regelmotoren. Generel konvention (ingen makkermærkat), emne `slem`, gruppe Slem, ét kort `serious-3nt`. Konventionen fandtes ikke før (hverken kort, træner eller valg i trænerne).

## Afgrænsning

| Sted | Ændring |
| --- | --- |
| `dealer/regler/serious-3nt.yaml`, `dealer/serious_3nt.py` (nye) | 2 situationer: åbners valg efter 1♠ – 2♣ – 2♠ – 3♠ og svarers svar efter 3NT |
| `build_pools.py`, `pools/serious-3nt.json` | `python3 build_pools.py serious-3nt`: 163 hænder |
| `data/konventioner.json`, `data/kort/serious-3nt.json`, `data/kort/index.json` | post og kort, 9 eksempler fra puljen |
| `tools/tjek_serious_3nt.py` (ny) | accepttest: 10.000 genererede og 200.000 tilfældige hænder pr. situation; 0 huller, 0 overlap, 0 døde regler |
| `kort/serious-3nt.html` m.fl. | bygget af `tools/byg_seo_kort.py`; CSP og innerHTML-basislinje skrevet |

Regelmotoren er uændret.

## Reglerne

| Hvem | Hånd | Melding |
| --- | --- | --- |
| Åbner efter 3♠ (12–18 hp, 5+ spar) | 15+ hp | 3NT (Serious; alerteres) |
| | 12–14 hp, kontrol i klør | 4♣ |
| | 12–14 hp, kontrol i ruder, ingen i klør | 4♦ |
| | 12–14 hp, kontrol i hjerter, ingen i klør og ruder | 4♥ |
| | 12–14 hp, ingen kontrol i klør, ruder og hjerter | 4♠ |
| Svarer efter 3NT (12–17 hp, 3+ spar, 4+ klør) | billigste kontrol | 4♣ / 4♦ / 4♥ |
| | ingen kontrol i klør, ruder og hjerter | 4♠ |

Kontrol = es, konge, singleton eller renonce. Pas er ikke en rigtig melding nogen steder.

## Kritisk gennemgang og kildetjek af Franks udkast

1. **Kilderne er enige om kernen:** efter 1♠ – 2♣ – 2♠ – 3♠ (spar aftalt i udgangskrav) er 3NT Serious: stærk og seriøs om slem; 4♣/4♦/4♥ er cuebids uden ekstra styrke; 4♠ er et rent minimum (Wikipedia, bridgebum.com; Eric Rodwell). Flere spiller det omvendt (Non-serious 3NT); træneren bruger den oprindelige.
2. **4♠-betingelsen i udkastet overlappede:** "med kontrol i klør eller ingen kontrol i ruder og hjerter" gav 4♠ med klørkontrol, mens 4♦/4♥-reglerne krævede ingen klørkontrol, og et 4♣-cuebid manglede helt. Rettet: billigste kontrol melder cuebidet (4♣ først), og 4♠ kræver ingen kontrol i klør, ruder og hjerter.
3. **Grundkravene var ikke udtømmende:** udkastet lod 15–18 hp gå til 3NT, men 12–14 hp var delt mellem tre overlappende betingelser, og hænder over 18 hp og uden 5 spar var ikke afgrænset. Træneren bruger 12–18 hp, 5+ spar og højst 3 hjerter (eller 6+ spar); resten er uden for.
4. **Styrketal:** kilderne angiver ingen hp-grænse (Unit 390: "det er nonsens at sige, at Serious 3NT viser 18 hp"). 15+ til 3NT og 12–14 til cuebids og 4♠ er mit skøn efter Marlowes tredeling på BBO (12–14 / 15–17 / 18+).
5. **Pas efter Serious 3NT** er ikke en mulighed: 3NT er et cuebid, og trumf er aftalt (Unit 390: "det er en cuebid"). Kilderne siger det ikke med de ord; Pas står som knap, men er aldrig rigtigt.
6. **Svarers 4NT (RKCB) direkte** er ikke belagt som svar på 3NT (bridgebum: billigste kontrol, derefter RKCB). Er taget ud.
7. **Hjerter som trumf er ikke med:** bridgebum bruger 3♠ som det seriøse bud, Unit 390 lader 3NT benægte kontrol i spar. Franks udkast (3NT over 1♥ – 2♦ – 2♥ – 3♥) er derfor ikke belagt. Skal afgøres af Frank.
8. **Jacoby 2NT (1♠ – 2NT – 3♠) er ikke med:** Unit 390 nævner Jacoby 2NT generelt som anvendelse, men ingen kilde gennemgår forløbet; åbners 3♠ viser desuden allerede 16+ hp i Jacoby-træneren, så 3NT-skellet bliver svarers. Skal afgøres af Frank.
9. **Minor som trumf:** 3NT er naturligt (bridgebum viser en alternativ ordning med 3♦ som seriøst bud; ikke med).
10. **"and":** udkastet har "and" i stedet for "og" i svarers grundkrav; regelfilen bruger "og".

## Kilder

- Wikipedia, Serious 3NT: [en.wikipedia.org/wiki/Serious_3NT](https://en.wikipedia.org/wiki/Serious_3NT).
- bridgebum.com, Serious 3NT: [bridgebum.com/serious_3nt.php](https://www.bridgebum.com/serious_3nt.php).
- Unit 390 (Simon), Serious 3NT: [acblunit390.org/Simon/bob-ser3n.htm](https://www.acblunit390.org/Simon/bob-ser3n.htm).
- BBO Forums, How to use Serious 3NT: [bridgebase.com/forums/topic/70029](https://www.bridgebase.com/forums/topic/70029-how-to-use-serious-3nt/).

## Åbent

- Styrkegrænserne, hjerter som trumf, Jacoby 2NT, svarers fortsættelser (RKCB, flere cuebids), konkurrence; layout ikke målt ved 320/390/1280 px.
