# SPEC: Walsh og BART

30. december 2026 · Frank. To trænere og to kort, bygget med regelfil pr. konvention og `dealer/regeltraener.py`.

## Kilder

- Walsh: Larry Cohen (Walsh Style), Wikipedia (Walsh convention), Rhoda Walshs noter om 1♣ – 1♦.
- BART: Larry Cohen (BART), Bridge Winners (BART, modified).

## Franks valg

1. Walsh og BART bygges; overføringer efter modpartens Michaels venter.
2. BART i den oprindelige udgave, hvor 2♦ er det kunstige bud. Hvor kilderne er uenige, følges Cohen.

## Grænser

- Walsh: 6+ hp for at svare og 13+ hp for udgangskrav er træningsskøn. Udgangskrav med 1♦ før majoren kræver 5+ ruder.
- BART: 2♥ direkte trænes ikke (kilderne er uenige om længden). Med to spar trænes 8–9 hp ikke. Åbner med 16+ hp trænes ikke.

## Test

`python3 tools/tjek_regeltraenere.py`: 200.000 hænder pr. situation med 0 huller, 0 overlap og 0 døde regler.
