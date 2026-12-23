# SPEC-brozel-traener

8. december 2026 · Frank. Status: **bygget på grenen `brozel-traener`, afventer Franks gennemsyn og "godkendt"** (tag før: `v-foer-brozel-traener`).

En træner for **Brozel (forsvar mod 1NT)**, bygget af Franks egen regelfil. Til forskel fra de øvrige meldetrænere (hvor reglerne står i Python) står reglerne her i `dealer/regler/brozel.yaml` i Franks format, og en lille regelmotor (`dealer/regelmotor.py`) læser dem, bedømmer hænderne og finder de rigtige svar. En ny konvention i samme format kræver derfor kun en ny regelfil og et lille modul som `dealer/brozel.py`.

## Afgrænsning

| Sted | Ændring |
| --- | --- |
| `dealer/regler/brozel.yaml` (ny) | Franks regelfil, ordret, med de to valgfrie felter `viser`/`viser_en` tilføjet på reglerne, der fører videre (til bonusspørgsmålene) |
| `dealer/regelmotor.py` (ny) | læser formatet (en delmængde af YAML, ingen eksterne afhængigheder), oversætter betingelserne, bedømmer hænder og finder huller |
| `dealer/brozel.py` (ny) | situationer, meldeknapper, forklaringer, bonusspørgsmål og `export_pool` |
| `build_pools.py` | `brozel` i `CONVENTIONS` |
| `pools/brozel.json` (ny) | genereret med `python3 build_pools.py brozel` |
| `data/konventioner.json` | én ny post `brozel` (system `generel`, emne `nt-konkurrence`) |
| `tools/tjek_brozel.py` (ny) | accepttest: `python3 tools/tjek_brozel.py` (`--huller` skriver hullerne) |
| `traener.html`, `dealer/core.py`, andre konventioner | uændret |

Med efter Franks svar 8. december: konventionskortet `data/kort/brozel.json` (på kortsiden og som ⓘ ved træneren; kortene er kun på dansk, som alle kort i repoet) og de fire opfølgninger efter 3♣/3♦/3♥/3♠. Tallene i `tools/tjek_viden_320.mjs` (59 kort) er rettet; `tools/tjek_crowhurst_390.mjs` kørte uændret.

## Situationerne

De seksten situationer i regelfilen er alle med. Rollen følger meldeforløbet: "Indmelder" er hånden, der melder over 1NT (også senere i forløbet, fx efter makkers relæ), "Svarer" er makkers hånd efter indmeldingen. En Indmelder-hånd kommer kun i en senere situation, hvis den også ville have valgt meldingerne, der fører dertil (fx 1NT-D-Pas-2♣-Pas-? kun for hænder, der giver D i første omgang). Hænder `uden_for`, og hænder uden en passende regel (huller), kommer ikke i puljen. Dobl hedder `X` i træneren som i Multiforsvar.

## Afklaret

1. **Formatet:** Franks tekst er læst ordret. "og" binder stærkere end "eller"; "enten" er et fyldeord foran en parentes; "længere end" er strengt længere; `toppe(farve)` tæller E, K og D; `stop(farve)` er E, K+1, D+2 eller B+3 (som i Mine konventioner); `jævn` er 4-3-3-3, 4-4-3-2 eller 5-3-3-2.
2. **Tilføjelse:** `viser`/`viser_en` er skrevet af agenten ud fra Franks kommentarer i filen og må rettes af Frank. Uden `viser` forklarer træneren med selve betingelsen.
3. **Franks regler 8. december** (hans seneste besked afløser den forrige, hvor de er uenige):
   - **Strafpas efter D:** `hp >= 13 og jævn` (før 11+). Med 11–12 hp jævn melder makker relæet 2♣.
   - **Opsamling hos makker efter 2♣, 2♦, 2♥ og 2♠:** 10–12 hp uden fit og uden hold til 3NT melder 2NT (invit); 13+ hp melder egen længste nye farve på 5+ kort og ellers 2NT. Efter 2♠ melder også 10–12 hp med 2 spar 2NT, og indmelderen svarer med sin minor.
   - **Efter 3♣–3♠:** 0–10 hp melder billigste 4-farve blandt de tre viste farver, ellers billigste 3-farve (billigste trin, så 4-trin efter 3♠), og som sidste udvej billigste viste farve. 11+ hp melder 4♠/4♥ i bedste 4-4 majorfit (ved lige længde spar), 3NT med hold i den korte farve eller 5♦/5♣ med 4+ kort og to af de tre øverste honnører i minoren.
   - Tolkninger, Frank må rette: "dobbelt hold" er `dobbelthold(farve)`, dvs. E-K, E-D-B eller K-D-B (Franks valg 23. december 2026); "stærk minorstøtte" er 4+ kort og `toppe >= 2`; 5♦/5♣ kommer efter 3NT.
4. **Franks sidste regler (8. december, senere):**
   - **Efter 3♣–3♠ med 11+ hp** uden majorfit, hold og stærk minorstøtte: billigste viste farve med 3+ kort på 4-trinnet (og som sidste udvej billigste viste farve).
   - **Efter 2NT (begge minorer)** uden 4-farve i minor: 11–13 hp melder 3♣ (klør mindst lige så lang som ruder) ellers 3♦; 14+ hp melder 3♥ eller 3♠ med hold i den major (holdspørgsmål) og ellers 4♣.
   - **Indmelderens genmelding efter 2NT-invit** (tre nye situationer, `indmeld_efter_2nt_invit_kl/ru/hj`): højst 10 hp melder den længste af de to viste farver på 3-trinnet (ved lige længde hjerter); 13+ hp, eller 11–12 hp med hold i de to umeldte farver, melder 3NT; 11–12 hp uden hold melder egen 5-farve på 3-trinnet. Tolkninger: minimum læses som højst 10 hp, så 5-5-hænder med 6–7 hp også er dækket; ved 11–12 hp uden hold og uden 5-farve meldes den længste viste farve.
   - Alle huller i `python3 tools/tjek_brozel.py --huller` er nu 0,0 % på 200.000 hænder.
5. **Fund, der stadig står:**
   - `forudsaetning: hp >= 10` på relæet udelukker ingen hænder (alle D-hænder har 10+ hp).
   - Forudsætningen på `indmeld_efter_2nt_minor` er svagere end vejen dertil; træneren bruger vejen.
   - 2NT efter 2♣/2♦/2♥ betyder både invit (10–12 hp) og krav (13+ hp uden 5-farve), men indmelderens svar skelner ikke; ved krav passer et afmeldingsbud ikke.
   - Efter 2♠ er 2NT også relæ med 2 spar og 10–12 hp; indmelderen svarer med sin minor.
6. **Fordeling af hænderne:** en tredjedel er ægte tilfældige hænder, resten trækkes med jævnt fordelte fordelinger (højst 7 i en farve) og flere hænder på 8–17 hp, så de sjældne trefarvede og tofarvede hænder kommer med. 7 hænder pr. melding plus andel af 100 ekstra, som de øvrige puljer.
7. **Ordbogen, ⓘ-teksterne og beskrivelserne er Franks tekst.** `beskrivelse` og `viser` i posten og regelfilen er forslag.
