# SPEC-cappelletti

10. december 2026 · Frank. Status: **godkendt af Frank, flettet og udgivet 10. december 2026** (bygget på grenen `cappelletti-traener`, før: `v-foer-cappelletti-traener`).

En træner for **Cappelletti / Hamilton** (forsvar mod modstandernes 1NT), bygget som Brozel og Ekren: regelfilen `dealer/regler/cappelletti.yaml` bedømmes af regelmotoren. Generel konvention (ingen makkermærkat), emne `nt-konkurrence`, ét kort `cappelletti`.

## Afgrænsning

| Sted | Ændring |
| --- | --- |
| `dealer/regler/cappelletti.yaml`, `dealer/cappelletti.py` (nye) | 11 situationer og 50 meldinger. Rollerne er Indmelder og Svarer |
| `build_pools.py`, `pools/cappelletti.json` | 50 meldinger × 7 + 100 ekstra = 450 hænder |
| `data/konventioner.json`, `data/kort/cappelletti.json`, `data/kort/index.json` | post og kort (kun dansk), eksempler fra puljen |
| `tools/tjek_cappelletti.py` (ny) | accepttest; `--huller` giver 0 huller og 0 døde regler |
| `tools/tjek_viden_320.mjs` | ét kort mere |
| Forsiden (`frankpedersen.github.io`) | ét tal højere, i egen PR |

Uden for v1: genåbning (balancepladsen), svar på dobling, meldeforløb hvor modstanderne blander sig, og forsvar mod svag 1NT.

## Reglerne

- **Indmelding:** Dobl med 15+ hp (straf, forudsætter stærk 1NT). Tofarvede hænder går forud: 2♦ begge major (5-4 med 8–14 hp, 5-5 med 6–14 hp, også 6-4), 2♥/2♠ med minor (5-5 med 6–14 hp, 5-4 med 8–14 hp), 2NT begge minor (mindst 5-5, 8–14 hp). 2♣ er en enfarvet hånd med 9–14 hp og god 6+ farve (to af E, K, D); den går forud for 5-4, så 6-4 med en major og en minor melder 2♣. Ellers pas.
- **Efter 2♣:** Pas med 6+ klør og 0–11 hp, 2NT med 12+ hp (krav), ellers relæet 2♦. Indmelder viser sin farve: pas (ruder), 2♥, 2♠ eller 3♣ efter 2♦, og 3♣, 3♦, 3♥ eller 3♠ efter 2NT.
- **Efter 2♦:** 4♥/4♠ med 13+ hp og 4+ støtte, 3NT med 13+ hp, højst 2 kort i begge major og hold i begge minor, 3♥/3♠ med 11–12 hp og 4+ støtte, 2NT med øvrige 11+ hp, pas med 6+ ruder, højst 7 hp og højst 1 kort i hver major, ellers 2♠ (flere spar end hjerter) eller 2♥.
- **Indmelder efter 2♦ – 2NT:** 3♣ minimum (højst 11 hp), 3♦ maksimum med 5-5, 3♥/3♠ maksimum med 5+ i farven og 4 i den anden.
- **Efter 2♥/2♠:** 4M med 13+ hp og 3+ støtte, 3NT med 13+ hp og hold i de tre andre farver, 3M med 11–12 hp og 3+ støtte, 2NT (hvilken minor?) med højst 2 kort i majoren og enten 11+ hp eller højst 1 kort i majoren og en 4+ minor, ellers pas. Indmelder svarer 3♣ eller 3♦.
- **Efter 2NT:** 3NT med 13+ hp og hold i begge major, 5♣/5♦ med 14+ hp og 4+ støtte, ellers 3♦ (flere ruder end klør) eller 3♣.

## Franks gennemsyn (10. december 2026)

Godkendt: alle ti rettelser til den oprindelige specifikation.

1. `ikke`, ikke `not`, i betingelserne.
2. Indmelderen viser sin minor efter 2NT, både efter 2♥ og 2♠.
3. Efter 2NT-indmeldingen har 3♣/3♦ intet hp-loft (før var der et hul med 14+ hp).
4. Pas på 2♣ er 6+ klør med 0–11 hp; 2NT er krav med 12+ hp.
5. Indmelder har et svar på 2NT efter 2♦. Svaret (3♣ minimum, 3♦/3♥/3♠ maksimum) er et forslag, der ikke står i kilderne.
6. 5-5 og begge major melder tofarvet, ikke 2♣.
7. Efter 2♦ kræver 3♥/3♠ og 4♥/4♠ 4-korts støtte.
8. 2NT efter 2♥/2♠ spørger altid om minor.
9. Pas på 2♦ med lang ruder og svag hånd.
10. 2NT-indmeldingen kræver 5-5 og 8–14 hp.

Parrets aftaler, som står på kortet: 5-4 er nok til 2♥/2♠, 2♣ er 9–14 hp, god farve er to af E, K, D, og dobling med 15+ hp forudsætter stærk 1NT.

## Kilder

[BridgeBum, Cappelletti](https://www.bridgebum.com/cappelletti.php) kræver 5-5 ved 2♥/2♠, bruger 11–14 hp ved 2♣ og har 2NT som krav efter 2♣ og 2♦. [BridgeHands, Cappelletti](https://www.bridgehands.com/C/Cappelletti.htm) giver ingen svar.
