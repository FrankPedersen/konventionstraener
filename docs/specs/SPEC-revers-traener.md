# SPEC-revers-traener

15. december 2026 · Frank. Status: **bygget på grenen `revers-traener` (fra `main`), afventer Franks gennemsyn og "godkendt"**.

En træner for **revers (åbners omvendte genmelding)**, bygget som Josephine, Splinter og Exclusion Blackwood: regelfilen `dealer/regler/revers.yaml` bedømmes af regelmotoren. Generel konvention (ingen makkermærkat), emne `videre`, gruppe Videre meldeforløb, ét kort `revers`. Makker 2-forslaget `ff-revers` (16+ hp, kun 1♣/1♦ – 1♠ – 2♥) er uændret.

## Afgrænsning

| Sted | Ændring |
| --- | --- |
| `dealer/regler/revers.yaml`, `dealer/revers.py` (nye) | 3 åbnersituationer og 4 svarersituationer, rolle = hånden (Åbner/Svarer); modstanderne passer |
| `build_pools.py`, `pools/revers.json` | `python3 build_pools.py revers`: 36 meldinger × 7 + 100 ekstra = 352 hænder |
| `data/konventioner.json`, `data/kort/revers.json`, `data/kort/index.json` | post og kort (kun dansk), 9 eksempler fra puljen |
| `tools/tjek_revers.py` (ny) | accepttest: 10.000 genererede hænder pr. situation og 200.000 helt tilfældige hænder pr. situation; 0 huller, 0 overlap, 0 døde regler |

Regelmotoren er uændret.

## Reglerne

**Åbner** (12–21 hp, uforstyrret): **revers** (2♥/2♦) med 17+ hp og mindst 5-4, åbningsfarven længst; ellers **1NT** (12–14 jævn) eller **gentaget åbningsfarve** (2♣/2♦; 12–16 hp, 5+ i farven, ikke jævn med 12–14).

| Meldeforløb | Revers |
| --- | --- |
| 1♦ – 1♠ | 2♥ |
| 1♣ – 1♠ | 2♦ eller 2♥ (efter hånden) |
| 1♣ – 1♥ | 2♦ |

**Svarer** (5–15 hp, Pas findes ikke):

| Styrke | Melding |
| --- | --- |
| 5–7 hp | 3♣/3♦ svag præference (mindst 2 kort i åbningsfarven); 6+ i egen farve: 2♠/2♥ svag |
| 8–12 hp, 4+ støtte i reversfarven (hjerter) | 4♥ (udgang) |
| 13–15 hp, 4+ støtte i hjerter | 3♥ (krav, slemforsøg) |
| 8+ hp, 4+ ruder efter en revers i ruder | 3♦ (krav) |
| 8+ hp, 6+ i egen farve | 3♠ / 3♥ (udgangskrav) |
| 8+ hp, hold i fjerde farve | 3NT |
| 8+ hp, intet hold i fjerde farve | fjerde farve (3♣/3♦, efter 2♦-revers 2♥/2♠), udgangskrav |

## Rettelser og valg i forhold til opgaven

1. **Tre åbnersituationer, ikke fire.** 1♣ – 1♠ – 2♦ og 1♣ – 1♠ – 2♥ har samme meldeforløb; ellers har ét spørgsmål to rigtige svar, afhængigt af hånden. De er én situation med begge meldinger. Svarersiden har alle fire. Hænder med 5-4-4-0 er udeladt (hvilken 4-farve melder åbner først?).
2. **Styrken 17+** er Franks. Kilderne siger 16+ (Wikipedia, BIN Standard, BetterBridge) eller 16–17+ (kwbridge); 16 hp melder derfor 2♣/2♦. Øvre grænse 21 hp (22+ åbner 2♣).
3. **Hænder, specen ikke dækker, er `uden_for`**: 17+ uden revers-fordeling (springmelding, 2NT), jævn med 15+ (åbner 1NT), jævn med 4-kort major (åbner majoren), 5-5 (åbner den højere farve), 1♦ – 1♠ med 4+ klør (naturligt 2♣), svarer med 16+ hp (slemforsøg).
4. **Svage hænder med 6+ i egen farve** melder 2♠/2♥ (BetterBridge, kwbridge: "rebid a five-card major" / "very weak, 6+"); specen sender dem til 3♣/3♦ med to kort.
5. **3M/4M (specen skriver "3M/4M med 4+ støtte")**: 4M = 8–12 hp (udgang, fast arrival), 3M = 13+ (slow arrival, slemforsøg), som i Makker 2-forslaget. Efter en revers i ruder er 4♦ ikke udgang, så støtten er 3♦ (krav).
6. **Fjerde farve efter 2♦-revers** meldes på 2-trinnet (2♥ efter 1♣ – 1♠ – 2♦, 2♠ efter 1♣ – 1♥ – 2♦), ikke 3♥/3♠.
7. **Svarers farve:** 1♠ med 4 hjerter forudsætter 5+ spar (op ad linjen); 1♥ med 4♠ er 4-4.

## Kilder

- Wikipedia, Reverse (bridge): definition, 16+ hp, 5+ i første farve, 1♣ – 1♠ – 2♦/2♥ og 1♦ – 1♠ – 2♥ som revers ([en.wikipedia.org/wiki/Reverse_(bridge)](https://en.wikipedia.org/wiki/Reverse_(bridge))).
- BetterBridge, Standard American (marts 2009): 16+, rundekrav, svarers valg ved ca. 6–7 og 8+ ([betterbridge.com](https://www.betterbridge.com/misc/StandardArticles/Standard200903.pdf)).
- kwbridge.com, The Reverse Rebid by Opener: 16–17+, 5-4, svarers rebids ([kwbridge.com/rev.htm](https://kwbridge.com/rev.htm)).
- BIN Standard (Norsk Bridgeforbund): reversen kræver 16+ hp, 5-4, er rundekrav efter 1-trinssvar, og præference til åbningsfarven er det eneste, der kan passes ([wp.bin.no](https://wp.bin.no/wp-content/uploads/2025/09/BINStandardSaertrykk05.pdf)).

## Åbent

- Er 1♣ – 1♠/1♥ – 2♦ en revers (Root: ja; Bridge World: nej)? Træneren følger Root.
- Åbners næste melding efter svarers genmelding er ikke med.
- Revers med 22+, springmelding med 19+ og slemforsøg hos svarer med 16+ er ikke med.
