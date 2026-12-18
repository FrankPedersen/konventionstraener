# SPEC-kokish-traener

18. december 2026 · Frank. Status: **bygget på grenen `kokish-traener` (fra `main`)**.

En træner for **Kokish-relæet** (åbners 2♥ efter 2♣ – 2♦), bygget som Bergen og Omvendt Drury: regelfilen `dealer/regler/kokish.yaml` bedømmes af regelmotoren. Generel konvention (ingen makkermærkat), emne `aabninger`, gruppe Åbninger, ét kort `kokish`. Konventionen fandtes ikke før; kun Franks 2♣-kort ("2♣ stærkåbning og 2♦ waiting") og kontrolsvar-kortet er i nærheden.

## Afgrænsning

| Sted | Ændring |
| --- | --- |
| `dealer/regler/kokish.yaml`, `dealer/kokish.py` (nye) | 3 situationer: åbners rebud efter 2♣ – 2♦, svarers 2♠ efter 2♥ og åbners rebud efter 2♥ – 2♠ |
| `build_pools.py`, `pools/kokish.json` | `python3 build_pools.py kokish`: 156 hænder |
| `data/konventioner.json`, `data/kort/kokish.json`, `data/kort/index.json` | post og kort, 10 eksempler fra puljen |
| `tools/tjek_kokish.py` (ny) | accepttest: 10.000 genererede og 200.000 tilfældige hænder pr. situation; 0 huller, 0 overlap, 0 døde regler |
| `kort/kokish.html` m.fl. | bygget af `tools/byg_seo_kort.py`; CSP og innerHTML-basislinje skrevet |

Regelmotoren er uændret.

## Reglerne

| Hvem | Hånd | Melding |
| --- | --- | --- |
| Åbner efter 2♣ – 2♦ (22–27 hp) | jævn, 22–24 hp | 2NT |
| | jævn, 25+ hp | 2♥ (relæ; alerteres) |
| | ujævn, 5+ hjerter | 2♥ (relæ; alerteres) |
| Svarer (højst 7 hp) | enhver hånd | 2♠ (relæ; alerteres) |
| Åbner efter 2♥ – 2♠ | jævn, 25+ hp | 2NT (krav; systemet er på) |
| | 6+ hjerter | 3♥ (krav) |
| | 5 hjerter og 4+ klør / ruder / spar | 3♣ / 3♦ / 3♠ (krav) |

## Kritisk gennemgang og kildetjek

1. **Kilderne er enige om kernen:** efter 2♣ – 2♦ er 2♥ et relæ, svarer melder 2♠, derefter viser åbner 2NT (jævn, 25+), 3♥ (6+ hjerter) eller en ny farve (5+ hjerter og 4+ i farven) (Larry Cohen, bridgebum.com, pfdubois.github.io).
2. **Styrkerne er lidt forskellige:** 2NT direkte 22–23/24 (Larry Cohen) eller 22–24 (bridgebum); 2NT efter relæet 24/25+ (Larry Cohen) eller 25+ (bridgebum, pfdubois; kan lempes til 24+). Træneren bruger 22–24 og 25+, det samme som Franks 2♣-kort (2NT 22–24, 3NT 25–27).
3. **Konflikt med Franks 2♣-kort:** dér er åbners 2♥ efter 2♦ naturligt. Kokish er derfor en generel konvention uden systemmærkat, og kortet siger det som faldgrube. Svarers 2♦ skal være venteklap eller negativ.
4. **Hjertehåndens styrke er ikke angivet.** Træneren tager 22–27 hp og lader resten ligge uden for; det er mit skøn (en 2♣-åbning).
5. **Uden for:** ujævne hænder uden 5+ hjerter (melder egen farve naturligt), 6+ hjerter med en 4-korts sidefarve (3♥ eller den nye farve; kilderne siger det ikke), to 4-korts sidefarver med 5 hjerter, 28+ hp, 3NT direkte som gående hånd og svarers fortsættelse efter 2NT/3♥/ny farve.
6. **Svarer efter 2♥:** kilderne beskriver kun 2♠. Situationen er derfor kun én regel; den er med for at øve alerteringen og relæet.
7. **Kokish hed oprindeligt Birthright** (bridgebum). Kortet bruger Kokish.

## Kilder

- Larry Cohen, Kokish Relay: [larryco.com/bridge-articles/kokish-relay](https://larryco.com/bridge-articles/kokish-relay).
- bridgebum.com, Kokish Relay: [bridgebum.com/kokish_relay.php](https://bridgebum.com/kokish_relay.php).
- pfdubois, Advanced Responses to Two Club Openers: [pfdubois.github.io/BridgeBidding/Advanced2Clubs.html](https://pfdubois.github.io/BridgeBidding/Advanced2Clubs.html).
- Systemkort, European Open/Women's Teams 2026 (Kokish nævnt: 2♣ med 2♦ som venteklap): [Supa_Grunder_Rabie.pdf](https://championships.eurobridge.org/2026EOWT/CC/Supa_Grunder_Rabie.pdf).
- Wikipedia har ingen side om Kokish-relæet (siden om Eric Kokish nævner ikke konventionen).

## Åbent

- Hjertehåndens styrke, 6+ hjerter med sidefarve, svarers fortsættelser og relæet i konkurrence; layout ikke målt ved 320/390/1280 px.
