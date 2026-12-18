# Spec: Grundsystem Dansk Bridge Standard (svar på 1♥/1♠)

## Afgrænsning
Træner i Trænere ▾ (Meldinger), emnet `grundsystemer`, regelfil `dealer/regler/grundsystem-dansk-bridge-standard.yaml`, to situationer: svarers melding over 1♥ og over 1♠ (uforstyrret). Åbners genmeldinger, svarers anden melding og konkurrence er ikke med (version 1).

## Kilde og kritisk gennemgang
Eneste fuldstændige kilde, der kunne hentes: Torben Erlandsson, *Dansk Bridge Standard* (skrevet 2000, revideret 5. august 2009, klubside). DBf's egne systemkortsider var nede ved kildetjekket (18. december 2026), så en officiel kilde er ikke tjekket. Franks valg: byg på dokumentet.
- Åbning 1♥/1♠ viser 5+ kort. Svar: 0–5 hp Pas; 6–9 hp hævning, ny farve på 1-trinnet eller 1NT; 10–12 hp ny farve på 2-trinnet eller 2NT; 12+ hp hævning med spring. Ny farve på 1-trinnet viser 6+ hp.
- Uenigheder og huller i kilden: 12 hp står både under "ny farve 10–12" og "hævning med spring 12+"; kilden angiver ikke, hvor mange trumf hævningen med spring kræver; den har 16–20 ét sted og 18–20 et andet for reverse; den siger intet om 13+ hp uden støtte.
- Valg: 12 hp med 4+ trumf er hævning med spring (3M, 12–15 hp), ellers ny farve; 2M kræver 3+ trumf; 1NT 6–9 hp uden krav; 2NT 10–12 hp uden støtte og 5-farve; 2-trinsfarven er den længste lavere 5-farve.
- Uden for (`uden_for`): 16+ hp; 13+ hp uden 4+ trumf; 10+ hp med præcis 3 trumf; 10–11 hp med 4 trumf og uden 5-farve; 5-5 i de lavere farver; 6–9 hp med 5+ trumf; 6–9 hp med 3 trumf og 4+ spar over 1♥.

## Accepttest
`python3 tools/tjek_grundsystem_dansk_bridge_standard.py` (0 huller, 0 overlap, 0 døde regler på 10.000 genererede og 200.000 tilfældige hænder pr. situation), `tjek_konventionskort.py`, `tjek_kort_eksempler.py grundsystem-dansk-bridge-standard`.

## Afklaret
Frank valgte 18. december 2026 Erlandssons dokument som kilde. Åbent: en officiel DBf-systemkort-kilde, når siden er oppe igen.
