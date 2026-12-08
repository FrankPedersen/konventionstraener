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

Ikke med: konventionskort `data/kort/brozel.json` (så der er heller ingen ⓘ og ingen `viden`-henvisning endnu; kort godkendes af Frank for sig), de fire opfølgninger efter 3♣/3♦/3♥/3♠ (de findes ikke i regelfilen, se Afklaret 3).

## Situationerne

De ni situationer i regelfilen er alle med. Rollen følger meldeforløbet: "Indmelder" er hånden, der melder over 1NT (også senere i forløbet, fx efter makkers relæ), "Svarer" er makkers hånd efter indmeldingen. En Indmelder-hånd kommer kun i en senere situation, hvis den også ville have valgt meldingerne, der fører dertil (fx 1NT-D-Pas-2♣-Pas-? kun for hænder, der giver D i første omgang). Hænder `uden_for`, og hænder uden en passende regel (huller), kommer ikke i puljen. Dobl hedder `X` i træneren som i Multiforsvar.

## Afklaret

1. **Formatet:** Franks tekst er læst ordret. "og" binder stærkere end "eller"; "enten" er et fyldeord foran en parentes; "længere end" er strengt længere; `toppe(farve)` tæller E, K og D; `stop(farve)` er E, K+1, D+2 eller B+3 (som i Mine konventioner); `jævn` er 4-3-3-3, 4-4-3-2 eller 5-3-3-2.
2. **Tilføjelse:** `viser`/`viser_en` er skrevet af agenten ud fra Franks kommentarer i filen og må rettes af Frank. Uden `viser` forklarer træneren med selve betingelsen.
3. **Fund i reglerne** (til Franks stillingtagen; træneren er ikke ændret efter dem):
   - **Løse ender:** 3♣, 3♦, 3♥ og 3♠ har `naeste` til `advancer_efter_3kl`, `_3ru`, `_3hj` og `_3sp`, som ikke står i filen. De fire indmeldinger trænes, makkers svar på dem gør ikke.
   - **D bruges til to ting:** 16+ hp i enhver fordeling og 10–15 hp med en god 6+ farve. Makkers pas ved 11+ hp og jævn (`advancer_efter_dobl`) er et strafpas, som er rimeligt over en 16+ hånd, men kan blive tyndt, hvis dobleren i virkeligheden har en 10–15 hp enfarvet hånd.
   - **Forudsætningen `hp >= 10` på 2♣-relæet** udelukker ingen hænder: alle D-hænder har mindst 10 hp. Den er harmløs, men overflødig.
   - **`forudsaetning` på `indmeld_efter_2nt_minor`** (`hp 6–15 og spar >= 4`) er svagere end vejen dertil: en hånd med spar og hjerter melder 2♥ før 2♠ og kan ikke nå dertil. Træneren bruger vejen (hånden skal give 2♠), ikke forudsætningen alene.
   - **Huller hos makker (svarer)**, målt på 200.000 tilfældige hænder (`python3 tools/tjek_brozel.py --huller`): efter 2♣ 3,9 % (fx 4-2-5-2 med 10–12 hp og to hjerter), efter 2♦ 3,9 %, efter 2♥ 1,6 %, efter 2♠ 9,1 % (hyppigst 2-4-4-3 med 10–11 hp: `3♠` kræver 3 spar, `2NT` højst 1 spar, `Pas` højst 9 hp) og efter 2NT 6,7 % (hyppigst 11–12 hp uden 4-kort i en minor). Hullerne kommer ikke i puljen. Indmelderens egne situationer har ingen huller.
   - Pas i første situation dækker også 10–15 hp med en 6-farve uden to af de tre øverste honnører, ikke kun de dårlige 6-farver med 8–9 hp, som kommentaren siger.
4. **Fordeling af hænderne:** en tredjedel er ægte tilfældige hænder, resten trækkes med jævnt fordelte fordelinger (højst 7 i en farve) og flere hænder på 8–17 hp, så de sjældne trefarvede og tofarvede hænder kommer med. 7 hænder pr. melding plus andel af 100 ekstra, som de øvrige puljer.
5. **Ordbogen, ⓘ-teksterne og beskrivelserne er Franks tekst.** `beskrivelse` og `viser` i posten og regelfilen er forslag.
