# SPEC-marionet-stayman-traener

15. december 2026 · Frank. Status: **bygget på grenen `marionet-stayman-traener` (fra `main`), afventer Franks gennemsyn og "godkendt"**.

En træner for **Marionet Stayman (Puppet Stayman) over 2NT og 1NT**, bygget som Namyats og Josephine: regelfilen `dealer/regler/marionet-stayman.yaml` bedømmes af regelmotoren. Generel konvention, emne `svar-1nt` (der findes intet emne for 2NT), gruppen hedder "Svar på 2NT", ét kort `marionet-stayman`.

## Afgrænsning

| Sted | Ændring |
| --- | --- |
| `dealer/regler/marionet-stayman.yaml`, `dealer/marionet_stayman.py` (nye) | 15 situationer: over 2NT svarers 3♣, åbners svar, svarers fit-melding efter 3♦, åbners melding efter 3♠/3♥/4♦ og svarers melding efter 3♥/3♠ (8), og de samme over 1NT uden 4♦ og åbners 3NT (7) |
| `build_pools.py`, `pools/marionet-stayman.json` | pulje: 38 meldinger × 7 + 100 ekstra = 366 hænder |
| `data/konventioner.json`, `data/kort/marionet-stayman.json`, `data/kort/index.json` | post og kort (kun dansk), 14 eksempler fra puljen |
| `tools/tjek_marionet_stayman.py` (ny) | accepttest; 0 huller, 0 overlap og 0 døde regler på 10.000 hænder pr. situation og 200.000 tilfældige |

Regelmotoren er uændret.

## Reglerne (ACBL, Puppet Stayman)

- 2NT er 20–21 hp og jævn. 3♣ lover udgangsværdier og spørger efter åbners 4- eller 5-korts major; svarer spørger også med kun 3 kort i en major.
- Åbner: 3♥ = 5 hjerter, 3♠ = 5 spar, 3♦ = en 4-korts major (eller begge), 3NT = ingen.
- Efter 3♦: svarer melder den anden major (3♠ med 4 hjerter, 3♥ med 4 spar) og 4♦ med begge; åbner melder 4M med fit, ellers 3NT (efter 4♦: 4♥ med 4 hjerter, ellers 4♠).
- Efter 3♥/3♠: svarer melder 4M med 3+ kort, ellers 3NT.

## Valg og rettelser

1. **Navnet:** "Marionet Stayman" findes ikke i de kilder, jeg har fundet; kilden hedder Puppet Stayman. Kortet og posten bruger "Marionet Stayman (Puppet Stayman)". Frank bekræfter navnet.
2. **Over 2NT og 1NT.** Systembyggerens valg (punkt 7) havde Puppet over 1NT som udgået; Frank bad 15. december om 1NT-udgaven, efter at have set den spillet, og valgte på et kort varianten 1NT – 3♣ (udgangskrav, 2♣ er stadig Stayman, kilde Pestaina) frem for 2NT som puppet (kun et BBO-forum).
3. **hp hos svarer er skøn:** kilden siger kun "udgangsværdier"; 5–10 hp trænes, pas under 5, og 11+ (slem) er uden for. Tallene står ikke på kortet.
4. **Ikke med:** svarers melding efter åbners 3NT (6-4 i major), overføringer med 6-farve, sleminteresse og modstandernes indgreb.
5. Emnet er `svar-1nt` (Svar på 1NT) af nød; et emne for 2NT kræver en ændring i `data/emner.json`, hvis Frank vil have det.

## Over 1NT (15–17 hp)

- 2♣ er Stayman med 4-4 eller 5-4 i major; 3♣ er puppet og udgangskrav med mindst 3 kort i en major uden de fordelinger; 3NT uden major.
- Åbner: 3♥/3♠ = 5 kort, 3♦ = ingen 5-korts major (kan have en 4-korts major eller ingen; der er ingen 3NT-melding).
- Efter 3♦: svarer melder den anden major med 4 kort (3♠ = 4 hjerter, 3♥ = 4 spar), ellers 3NT; åbner melder 4M med fit, ellers 3NT. 4♦ findes ikke, for 4-4 er Stayman.
- Efter 3♥/3♠: 4M med 3+ kort, ellers 3NT.
- hp: kilden giver ingen tal; træneren bruger 10–14 hp hos svarer (skøn). Slemforsøg (3NT/4♣/4♦ efter 3♦, cuebid) er ikke med.

## Kilder

- ACBL, Puppet Stayman over 2NT ([acbl.org/puppet-stayman](https://www.acbl.org/puppet-stayman/)).
- Pestaina, Puppet Stayman over 1NT ([users.cs.fiu.edu/~pestaina/puppett_1N.pdf](https://users.cs.fiu.edu/~pestaina/puppett_1N.pdf)); BBO-forum om 2NT som puppet over 1NT (ikke med).

## Åbent

- Frank bekræfter navnet (1), hp-skønnet (3) og emnet (5).
- Browsertest af `traener.html?k=marionet-stayman` er ikke kørt i sandkassen.
