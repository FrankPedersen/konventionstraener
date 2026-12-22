# Spec: Grundsystem Nordisk Standard (svar på 1♥/1♠)

## Afgrænsning
Træner i Trænere ▾ (Meldinger), emnet `grundsystemer`, regelfil `dealer/regler/grundsystem-nordisk-standard.yaml`: svarers melding over 1♥ og over 1♠ (uforstyrret) og, fra 22. december 2026, fem situationer med åbners 2. melding (`SPEC-nordisk-aabners-genmelding.md`). Konkurrence er ikke med.

## Kilder og kritisk gennemgang (18. december 2026)
1. Lathund Nordisk Standard (SPF Seniorerna, dateret 11. november 2019, svensk; farvesymboler mangler i teksten).
2. Nordisk Bridge Standard (bridge.no, systemoversigt).
3. **Systemoversigt Nordisk Standard (Dansk Bridgeforbund, folder; Franks to fotos 19. december 2026).** Den officielle kilde; hvor den og de to andre er uenige, gælder den.

Enighed: 1 i farve 12–21 hp, 1NT 15–17; svar på 1♥/1♠: 0–5 hp Pas, 6–9 hp enkelt hævning, 10–12 hp dobbelthævning (3M), egen farve på 1-trinnet med 6+ hp, uden støtte og uden farve 1NT.
Uenighed eller huller: 2-trinnets grænse (10+ hos SPF, 11+ hos bridge.no); 1NT (6–9 / 6–10); 13+ hp med støtte (Stenberg 2NT / 4M); 2NT 11–12 jævn (kun bridge.no); kortlængde til hævning er ikke angivet; "rondkrav" er ikke defineret (tolket som krav i en runde).
Valg: 2M 6–9 hp og 3+ trumf; 3M 10–12 hp og 4+ trumf; 1♠ over 1♥ med 4+ spar og 6+ hp; to over en med 11+ hp og 5+ kort i den længste lavere farve; 1NT 6–9 hp.
Uden for (`uden_for`): 16+ hp; 13+ hp med 4+ trumf; 10+ hp med 3 trumf; 10 hp uden støtte; 10+ hp uden støtte og uden 5-farve; 5-5 i de lavere farver; 6–9 hp med 5+ trumf; 6–9 hp med 3 trumf og 4+ spar over 1♥.

## Rettet efter DBf-oversigten (19. december 2026)
Oversigten afgør: 1NT er **6–10 hp** (ikke 6–9); **2NT 11–12 hp** og **3NT 13–15 hp** uden major firfarve; hævning til 4M med **13–15** (støttestyrken er opgivet i htp, hp plus trumfpoint; træneren bruger hp); en ny farve på 2-trinnet er 11+ hp og rundekrav. Regelfilen har nu 4M, 2NT og 3NT (2/3NT også kun uden 5-farve i en lavere farve, regnet, ikke kildefæstet), 1NT 6–10, og 10 hp uden støtte melder 1NT. Pulje: 240 hænder (7 pr. melding og 100 ekstra pr. situation). Stadig uden for: 16+ hp, 10–12 hp med 3 trumf, 13–15 hp med 6+ trumf, 5-5 i lavere farver.
Fase 3–4 (åbners og svarers 2. melding): `SPEC-nordisk-aabners-genmelding.md`.

## Accepttest
`python3 tools/tjek_grundsystem_nordisk_standard.py` (0 huller, 0 overlap, 0 døde regler), `tjek_konventionskort.py`, `tjek_kort_eksempler.py grundsystem-nordisk-standard`.

## Afklaret
Frank sagde 18. december 2026 ja til Nordisk Standard som næste system. Åbent: DBf's systemkortbog 4 som tredje kilde.
