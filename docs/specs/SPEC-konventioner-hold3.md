# SPEC: København-konventionen, Garbage Stayman, Kelsey og pointsvar på 2♣

28. december 2026 · Frank. Fire trænere og fire kort, bygget med regelfil pr. konvention og `dealer/regeltraener.py`.

## Kilder

- København-konventionen: Franks noter, Dagens Bridge (København-konventionen), Wikipedia (Copenhagen convention).
- Garbage Stayman: Wikipedia (Stayman convention). Kelsey: dansk undervisningsmateriale. Pointsvar: Wikipedia (Strong two clubs).

## Valg og grænser

- Kilderne er uenige om taberne ved København-indmeldingen (Franks noter: 6 i zonen, 7 uden; Dagens Bridge: 5, 6 og 7).
  Træneren bruger højst fem tabere (passer i alle) og klart for svage hænder; 6–7 tabere er udeladt. Taberne tælles efter es,
  konge og dame (`tabere` i regelmotoren).
- Kelsey: kilden angiver ingen styrke; 11–15 hp er et træningsskøn. Trænerens 2♣/2♦ er 4-4-4-1-hænder.
- Garbage Stayman: kun 4-4 i major med mindst fire ruder og højst én klør.

## Test

`python3 tools/tjek_regeltraenere.py`: 200.000 hænder pr. situation med 0 huller, 0 overlap og 0 døde regler.
