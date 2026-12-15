# SPEC: Benjamin Twos-træner (Acol)

Opgave 3 i Franks opgaveliste 15. december 2026. Frank valgte (15. dec: "fortsæt med resten") at bygge den som en egen Acol-træner, bygget kun på kilderne.

## Kilder og rettelser
Wikipedia (Benjamin Twos) og Jolly Good Bridge (The Benjamin 2♣/2♦ Bridge Bidding System):
- 2♣ er stærk og forcerende, 2♦ er kunstig og den stærkeste åbning, 2♥/2♠ er svage toere. AI-forslagets svar over 2♣ var forkerte: 2♦ er det negative svar (0–7 hp), ikke et relæ for alle hænder.
- Styrkerne følger Jolly Good Bridges tabel (2♣: 17–18 hp med 7+ farve, 19–20 med 6+, 21–22 jævn med 5-farve, 23–24 ubalanceret; 2♦: 23+ jævn). Wikipedia har 2♣ som 17–23 hp med 6+ farve eller jævn 22–24: kilderne er uenige, så hænder uden for tabellen er ikke med.
- Åbners genmelding efter 2♣ – 2♦: naturlig farve (5+ i major, 6+ i minor).
- Ikke med (kilderne beskriver det ikke ens): svar på 2♦-åbningen, stikangivelserne, åbners videre meldinger. De positive svar (8+ hp) er træningsskøn og står ikke som tal på kortet.
- Benjamin er uforenelig med Multi 2♦; derfor en egen Acol-træner og ikke en del af de andre systemer.

## Bygget
- `dealer/regler/benjamin.yaml`, `dealer/benjamin.py`, `pools/benjamin.json`, `data/kort/benjamin.json`, `tools/tjek_benjamin.py`.
- 3 situationer (åbning, svarers valg efter 2♣, åbners genmelding efter 2♦), 14 meldinger, 198 hænder.
- Test: `python3 tools/tjek_benjamin.py [--huller]`.
