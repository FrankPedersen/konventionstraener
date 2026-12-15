# SPEC-marionet-stayman-traener

15. december 2026 · Frank. Status: **bygget på grenen `marionet-stayman-traener` (fra `main`), afventer Franks gennemsyn og "godkendt"**.

En træner for **Marionet Stayman (Puppet Stayman) over 2NT**, bygget som Namyats og Josephine: regelfilen `dealer/regler/marionet-stayman.yaml` bedømmes af regelmotoren. Generel konvention, emne `svar-1nt` (der findes intet emne for 2NT), gruppen hedder "Svar på 2NT", ét kort `marionet-stayman`.

## Afgrænsning

| Sted | Ændring |
| --- | --- |
| `dealer/regler/marionet-stayman.yaml`, `dealer/marionet_stayman.py` (nye) | 8 situationer: svarers 3♣, åbners svar, svarers fit-melding efter 3♦, åbners melding efter 3♠/3♥/4♦ og svarers melding efter 3♥/3♠ |
| `build_pools.py`, `pools/marionet-stayman.json` | pulje: 21 meldinger × 7 + 100 ekstra = 247 hænder |
| `data/konventioner.json`, `data/kort/marionet-stayman.json`, `data/kort/index.json` | post og kort (kun dansk), 10 eksempler fra puljen |
| `tools/tjek_marionet_stayman.py` (ny) | accepttest; 0 huller, 0 overlap og 0 døde regler på 10.000 hænder pr. situation og 200.000 tilfældige |

Regelmotoren er uændret.

## Reglerne (ACBL, Puppet Stayman)

- 2NT er 20–21 hp og jævn. 3♣ lover udgangsværdier og spørger efter åbners 4- eller 5-korts major; svarer spørger også med kun 3 kort i en major.
- Åbner: 3♥ = 5 hjerter, 3♠ = 5 spar, 3♦ = en 4-korts major (eller begge), 3NT = ingen.
- Efter 3♦: svarer melder den anden major (3♠ med 4 hjerter, 3♥ med 4 spar) og 4♦ med begge; åbner melder 4M med fit, ellers 3NT (efter 4♦: 4♥ med 4 hjerter, ellers 4♠).
- Efter 3♥/3♠: svarer melder 4M med 3+ kort, ellers 3NT.

## Valg og rettelser

1. **Navnet:** "Marionet Stayman" findes ikke i de kilder, jeg har fundet; kilden hedder Puppet Stayman. Kortet og posten bruger "Marionet Stayman (Puppet Stayman)". Frank bekræfter navnet.
2. **Kun over 2NT** (20–21 hp), som i systembyggerens valg (SPEC-systembygger-valg, punkt 7: Puppet over 1NT udgået).
3. **hp hos svarer er skøn:** kilden siger kun "udgangsværdier"; 5–10 hp trænes, pas under 5, og 11+ (slem) er uden for. Tallene står ikke på kortet.
4. **Ikke med:** svarers melding efter åbners 3NT (6-4 i major), overføringer med 6-farve, sleminteresse og modstandernes indgreb.
5. Emnet er `svar-1nt` (Svar på 1NT) af nød; et emne for 2NT kræver en ændring i `data/emner.json`, hvis Frank vil have det.

## Kilder

- ACBL, Puppet Stayman ([acbl.org/puppet-stayman](https://www.acbl.org/puppet-stayman/)).

## Åbent

- Frank bekræfter navnet (1), hp-skønnet (3) og emnet (5).
- Browsertest af `traener.html?k=marionet-stayman` er ikke kørt i sandkassen.
