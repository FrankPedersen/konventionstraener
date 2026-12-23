# SPEC-grundsystem-2-over-1

18. december 2026 · Frank ("lad os starte med 2/1"). Status: **bygget på grenen `grundsystem-2-over-1` (fra `main`)**.

Første træner i området **Grundsystemer**: standard 2/1 game force (2/1 GF), som den beskrives i lærebøger og af Larry Cohen, Fred Gitelman og Wikipedia. Træneren er **generel** (ingen makkermærkat, ingen aftaler fra Makker 1 eller Makker 2): `system: "generel"`, emnet `grundsystemer` i gruppen Åbninger og svar, ét kort `grundsystem-2-over-1`. Senere grundsystemer (Dansk Bridge Standard, Nordisk Standard, Polsk klør, Center-system) kommer som egne trænere i samme emne; et systemvalg på forsiden af emnet bygges, når der er mindst to.

Placeringen blev valgt af Frank 18. december 2026: en egen træner i Trænere ▾, gruppen Meldinger. Regelmotoren er uændret; reglerne står i `dealer/regler/grundsystem-2-over-1.yaml` (samme opskrift som Kokish, Bergen og Feature Ask).

## Afgrænsning

| Sted | Ændring |
| --- | --- |
| `dealer/regler/grundsystem-2-over-1.yaml`, `dealer/grundsystem_2_over_1.py` (nye) | 4 situationer: svarer over 1♥ og 1♠, åbner efter 1NT-svaret over 1♥ og 1♠ |
| `build_pools.py`, `pools/grundsystem-2-over-1.json` | `python3 build_pools.py grundsystem-2-over-1` |
| `data/emner.json`, `data/konventioner.json`, `data/kort/grundsystem-2-over-1.json`, `data/kort/index.json` | emnet Grundsystemer, posten og kortet |
| `tools/tjek_grundsystem_2_over_1.py` (ny) | accepttest: 10.000 genererede og 200.000 tilfældige hænder pr. situation; 0 huller, 0 overlap, 0 døde regler |
| `kort/grundsystem-2-over-1.html` m.fl. | bygget af `tools/byg_seo_kort.py`; CSP og innerHTML-basislinje skrevet |

## Reglerne (uforstyrret meldeforløb, ikke tredje eller fjerde hånd)

**Åbning:** 5-korts major, 12–21 hp; 1NT er 15–17 (også med en 5-farve i major, når hånden er jævn). Træneren øver svar og åbners genmelding, ikke selve åbningen (2. version).

| Hvem | Hånd | Melding |
| --- | --- | --- |
| Svarer over 1M | 0–5 hp | Pas |
| | 6–9 hp, 3+ trumf | 2M |
| | 10–12 hp, 4+ trumf | 3M (begrænset hævning) |
| | 6+ hp, 4+ spar over 1♥ (ikke med 13+ og en 5-farve i minor) | 1♠ (rundekrav) |
| | 13+ hp, 5+ kort i en lavere farve, den længste | 2♣/2♦ (over 1♠ også 2♥): udgangskrav |
| | 6–12 hp, ellers | 1NT (rundekrav) |
| Åbner efter 1M – 1NT | jævn 18–19 hp | 2NT |
| | 6+ i M, 15–17 hp | 3M |
| | 6+ i M, højst 14 hp | 2M |
| | 17+ hp og 4+ i den anden major | den anden major (reverse, krav) |
| | ellers | den længste minor (mindst 3 kort; ved 3-3 klør; 4-4 uden for) |

## Kritisk gennemgang og kildetjek

1. **13+ for 2/1.** Larry Cohen: "you need 13 to go to the 2-level". Wikipedia og Bridge Bum nævner ikke et tal; nogle lærebøger siger 12+. Træneren bruger 13+ (samme som Franks Makker 2-dokument, men uden at nævne det).
2. **1NT 6–12.** Cohen og P. F. Dubois: "6 til et dårligt 12". Standard American har 6–9, så 10–12 hp hører her til 2/1. Hænder med 10–12 hp og 3 trumf er **uden for**: Bath City og Wikipedia siger 1NT og så 3M, Cohens oversigt kalder 3M en hævning med 3 kort. Kilderne er uenige.
3. **3M med 10–12 hp.** Wikipedia siger 10–11 hp, Bath City "3M med 4 kort". Træneren bruger 10–12 hp med 4+ trumf; 12 hp er det punkt, hvor kilderne ikke er enige, og er markeret på kortet.
4. **Jacoby 2NT og splinter** (13+ hp med 4+ trumf) har egne trænere (`jacoby-2nt`, `splinter`) og er uden for. Det samme gælder 5+ trumf med højst 9 hp (spærhævninger), 18+ hp hos svarer og 13+ hp uden en 5-farve (kilderne bruger 2♣ med 4 kort; Cohen: 2♣ kan være en 4-farve; ikke enige).
5. **13+ hp med 4 spar og en 5-farve i minor** og **5-5 i lige lange farver** er uden for: kilderne siger ikke, hvilken farve der meldes først (længste først er enighed; ved lige længde har jeg ikke en kilde).
6. **1M – 1NT, åbners genmelding.** Cohen (Part 2 og 3) og Dubois: 2 i en minor har mindst 3 kort (5332 melder den laveste 3-korts minor), 2M viser mindst 6 kort og et minimum, 3M 15–17 hp, 2NT 18–19 hp jævn, en reverse 17+. **Uenighed:** Dubois giver 12–15 hp til 2M og 15–17 til 3M; hænder med præcis 15 hp og en 6-farve er uden for. 5-4 i majors med højst 16 hp er uden for (kilderne siger "den længste farve op ad linjen", men ikke hvordan 5-4 meldes uden reverse), og det samme gælder 6-farve med 4+ i den anden major, 18+ hp med en 6-farve og 19+ ujævn (jump shift).
7. **Jævne 15–17 hp med 5-korts major** åbner 1NT (Bridge Bum, Bath City: 1NT kan indeholde en 5-farve i major) og er derfor ikke med i åbner-situationerne.
8. **Semiforcerende 1NT** (nogle par passer med et svagt jævnt minimum) er ikke med: Cohen og Dubois spiller fuldt forcerende 1NT; Bath City nævner semi som tilvalg.
9. **Ikke med i version 1:** åbners genmelding efter 2/1 (kilderne giver kun fortolkninger uden pointgrænser), svarers anden melding, konkurrence, 2♣-åbningen (egne trænere), åbningsvalget og tredje/fjerde hånd. Rubensohl, Bergen og andre tilvalg i systemet har egne trænere og kort.

10. **23. december 2026 (Franks valg):** grundsystemtræneren øver ingen konventioner i svaret på 1♥/1♠: Jacoby 2NT og splinter er taget ud af regelfil, pulje og kort. Hænder med 4+ trumf og 13+ hp (eller 11–12 hp med kortfarve) står som `uden_for` i stedet for at få en tolket erstatningsmelding.

## Kilder

- Larry Cohen, Two-Over-One GF (part 1 og 2: forcing 1NT, 13+ for 2/1): [larryco.com](https://larryco.com/bridge-articles/two-over-one-gf-part-2-forcing-1nt) og [oversigten med de seks 2/1-bud](https://www.larryco.com/bridge-articles/two-over-one-gf-and-forcing-1nt).
- Wikipedia, 2/1 game forcing: [en.wikipedia.org](https://en.wikipedia.org/wiki/2/1_game_forcing).
- Bath City Bridge Club, The 2 Over 1 Game Force System: [bridgewebs.com](https://bridgewebs.com/bathcitybridge/The%202%20Over%201%20Game%20Force%20System.pdf).
- P. F. Dubois, Bridge Bidding, 11. 1N Forcing and 2/1 (opener's rebids): [pfdubois.github.io](https://pfdubois.github.io/BridgeBidding/OpenerRebid.html).
- Bridge Bum, Two Over One: [bridgebum.com](https://www.bridgebum.com/two_over_one.php).

## Åbent

- Åbners genmelding efter 2/1, svarers anden melding og et systemvalg på emnets forside; layout ikke målt ved 320/390/1280 px før efter udgivelsen.
