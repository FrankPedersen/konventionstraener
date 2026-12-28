# SPEC: Steens 2NT, gående minor, spær med relæ, svag springstøtte og svagt springskift

28. december 2026 · Frank. Fem trænere og fem kort, bygget med regelfil pr. konvention og `dealer/regeltraener.py`.

## Kilder

- Steens 2NT: MereBridge, Revideret Steens 2NT (undervisning/system). Franks valg: hp-udgaven. MereBridge har også en side med en anden udgave ("kvalitet"), som ikke er bygget.
- Gående minor: MereBridge (spærremeldinger), Kromann 1000442, Wikipedia Gambling 3NT.
- Spær med relæ, svag springstøtte og svagt springskift: MereBridges materialesider.

## Valg, der ikke står i kilderne

- Steens: kortfarven går forud for hp hos åbner (koordinatorens valg 28. december, kan ændres).
- Spær med relæ: "god farve" er sat til to af de tre tophonnører.
- 4 i major ved svag springstøtte er en spærremelding (5+ trumf, højst 9 hp) som på sitets øvrige kort, ikke MereBridges 13 htp.

## Træneren dækker den fælles kerne

Hænder, hvor kilderne er tavse eller uenige, står under `uden_for` i regelfilerne (fx Steens' 6-4-hænder og to kortfarver,
5♣ og 4♦ efter gående minor, meldinger der går til Bergen eller splinter ved svagt springskift).

## Test

`python3 tools/tjek_regeltraenere.py`: 200.000 hænder pr. situation med 0 huller, 0 overlap og 0 døde regler.
`python3 tools/tjek_pulje_svar.py`: hvert facit har en knap.
