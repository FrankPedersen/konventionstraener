# Spec: Grundsystem Center-system (åbning og svar på 1♥/1♠)

## Afgrænsning
Træner i Trænere ▾ (Meldinger), emnet `grundsystemer`, regelfil `dealer/regler/grundsystem-center-system.yaml`, tre situationer: åbningsvalget som 1. hånd, svarers melding over 1♥ og over 1♠ (uforstyrret). Åbners og svarers 2. melding, svar på 1♣/1♦, 2♣-åbningen, spærremeldinger, defensive meldinger, 1NT-systemet og slemundersøgelser er ikke med (version 1).

## Kilde og kritisk gennemgang (18. december 2026)
Én kilde: *Centersystemet. Et bridge-parsystem. Offensive og defensive meldinger*, udarbejdet af Sven Gerlith (Centersystemet.docx, sendt af Frank). Mappen C:\Users\frank\Downloads\BerlingskeBridge er ikke læst (adgang er ikke givet). Der er ingen anden kilde at tjekke mod; dokumentet er internt konsistent i det, der er med.
- Åbning: 1 i farve 12–21 hp; 1NT 15–17 jævn; 2NT 20–21 jævn; 2♣ 22+ uanset fordeling. Meldbare farver: den længste, den højeste 5-farve eller den laveste 4-farve.
- Svar på 1 i farve: Pas 0–5; støtte 6–9 (2 træk, mindst god 3-farve), 10–12 (3 træk, mindst 4-farve), 13–15 (4 træk, mindst 4-farve); ny farve 1-o-1 6+, 2-o-1 10+, spring 16+; 1NT 6–9 nødsans uden meldbar farve på 1-trinnet.
- Uklarheder og valg: "god 3-farve" er tolket som en 3-farve med mindst en af E K D (`toppe`); 3 trumf uden honnør er uden for. Dokumentet afgør ikke valget mellem støtte og en 4-farve i spar over 1♥ (6–9 hp med 3+ trumf, og 6–9 hp uden støtte med en 4-farve i spar, som ikke er den valgte); de hænder er uden for. 1NT-åbningen har ingen undtagelse for 5-farve i major, så jævne 15–17 hp med en 5-farve åbner 1NT. Jævne 18–19 hp åbner en farve (jævnt spring i NT ved genmeldingen). 6–9 hp med en meldbar farve kun på 2-trinnet melder 1NT.
- Uden for (`uden_for`): højst 11 hp med en 6-farve eller 5-5 (spærremeldinger efter 2-3-reglen); 16+ hp som svarer (spring i ny farve); 6–9 hp med 3 trumf uden honnør; 6–9 hp med en 4-farve i spar over 1♥, hvor dokumentet ikke afgør valget.

## Accepttest
`python3 tools/tjek_grundsystem_center_system.py` (0 huller, 0 overlap, 0 døde regler på 10.000 genererede og 200.000 tilfældige hænder pr. situation), `tjek_konventionskort.py`, `tjek_kort_eksempler.py grundsystem-center-system`.

## Afklaret
Frank sendte 18. december 2026 dokumentet og bad om Center-system efter Polsk klør. Åbent: resten af mappen BerlingskeBridge (kræver Franks adgang) og dokumentets defensive meldinger.
