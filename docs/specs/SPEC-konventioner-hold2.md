# SPEC: Steens 2NT, gående minor, spær med relæ, svag springstøtte og svagt springskift

28. december 2026 · Frank. Fem trænere og fem kort, bygget med regelfil pr. konvention og `dealer/regeltraener.py`.

## Kilder

- Steens 2NT: først bygget i en revideret udgave; skiftet til den klassiske samme dag (Franks valg). Kilde: Dagens Bridge, Steens 2UT, og Franks aftaletekst.
- Gående minor: Kromann 1000442, Wikipedia Gambling 3NT.
- Spær med relæ, svag springstøtte og svagt springskift: dansk undervisningsmateriale.

## Valg, der ikke står i kilderne

- Steens: efter 1♠ bygger svarene på Franks aftaletekst; tvivlstilfælde står under `uden_for`.
- Spær med relæ: "god farve" er sat til to af de tre tophonnører.
- 4 i major ved svag springstøtte er en spærremelding (5+ trumf, højst 9 hp) som på sitets øvrige kort, ikke de 13 htp, som nogle angiver.

## Træneren dækker den fælles kerne

Hænder, hvor kilderne er tavse eller uenige, står under `uden_for` i regelfilerne (fx Steens' 6-4-hænder og to kortfarver,
5♣ og 4♦ efter gående minor, meldinger der går til Bergen eller splinter ved svagt springskift).

## Test

`python3 tools/tjek_regeltraenere.py`: 200.000 hænder pr. situation med 0 huller, 0 overlap og 0 døde regler.
`python3 tools/tjek_pulje_svar.py`: hvert facit har en knap.
