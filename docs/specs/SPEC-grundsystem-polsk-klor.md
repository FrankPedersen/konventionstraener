# Spec: Grundsystem Polsk klør (åbningsvalg)

## Afgrænsning
Træner i Trænere ▾ (Meldinger), emnet `grundsystemer`, regelfil `dealer/regler/grundsystem-polsk-klor.yaml`, én situation: åbningsvalget som 1. hånd (1♣, 1♦, 1♥, 1♠, 1NT eller Pas). Svar på 1♣ (1♦ negativt, Odwrotka m.fl.), åbners genmeldinger, 2-åbninger (2♣ Precision, 2♦ multi/Wilkosz, Muiderberg) og konkurrence er ikke med (version 1).

## Kilder og kritisk gennemgang (18. december 2026)
Franks grundbeskrivelse (som hypotese), tjekket mod: Krzysztof Jassem, *Polish Club for Encyclopedia* (jassem.pl); Wikipedia, *Polish Club*; WJ-beskrivelsen fra Bridge Bot Analyzer; jdh8, *Strawberry Polish Club*. Jassems bog (*WJ 2025*) og WJ05-pdf'en kunne ikke læses i sandkassen.
- Enighed: 1♣ = svag jævn 12–14 uden 5-korts major, naturlig klør (ubalanceret) og enhver hånd med 18+ hp; 1♥/1♠ = 5+ kort, 12–17 hp; 1NT = 15–17 jævn; 1♦ = 5+ ruder eller 4-4-4-1 med klør som singleton.
- Selvmodsigelser og uenigheder: nedre grænse 11 eller 12 hp; naturlig klør 15+ (Frank), 16+ (Jassem), 15–17 (WJ) eller 11–17 (jdh8); 1♦ 4+ eller 5+ ruder (4 kun i 4-4-4-1); 1NT med 5-korts major (Frank ja, jdh8 nej); jævn hånd med 5 ruder eller 5 klør i 12–14 (1♦ eller 1♣); 1♦ 11–17, 12–17 eller 11–20; svar på 1♣ 1♦ 0–6, 0–9 eller 7–11.
- Valg: kun det, kilderne er enige om, er med: 1♣ svag jævn 12–14 (spar og hjerter højst 4), naturlig klør 16–17 hp med 5+ klør og ubalanceret, 18–21 hp enhver hånd; 1NT jævn 15–17; 1♠/1♥ 12–17 hp og 5+ kort; 1♦ 12–17 hp og 5+ ruder (ikke jævn) eller 4-4-4-1 med klør som singleton; Pas højst 10 hp uden 5-farve.
- Uden for (`uden_for`): 11 hp; 22+ hp; højst 10 hp med en 5-farve eller 4-4 i majorerne (svage åbninger); 5-5 eller 6-5 i 12–17 hp; 4-4-4-1 med anden singleton end klør; jævn 12–14 hp med 5 ruder eller 5 klør; jævn 15–17 hp med en 5-farve; ubalanceret 12–15 hp med 5+ klør.

## Accepttest
`python3 tools/tjek_grundsystem_polsk_klor.py` (0 huller, 0 overlap, 0 døde regler på 10.000 genererede og 200.000 tilfældige hænder), `tjek_konventionskort.py`, `tjek_kort_eksempler.py grundsystem-polsk-klor`.

## Afklaret
Frank valgte 18. december 2026 at springe over til Center-system og sendte derefter kilderne til Polsk klør; åbningsvalget er bygget på kernen, hvor kilderne er enige. Åbent: Jassems WJ 2025 som primær kilde, svarene på 1♣.
