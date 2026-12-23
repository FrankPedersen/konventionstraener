# Vælg flere: blandede doblinger (23. dec 2026, bygget; Franks valg: med Lightner)

## Valg
- Feltet "Bland doblinger" øverst under Doblinger på Træn. De enkelte kort virker som før.
- Seks afkrydsninger (de fem doblinger fra forslaget er fordelt på seks trænere). Valget huskes i browseren.
- Knappen åbner traener.html?k=id1,id2,… Mindst to skal være valgt.

## Runden
- 8 opgaver, fordelt så jævnt som muligt over de valgte trænere, i tilfældig rækkefølge.
- Trænerens navn vises først efter svaret (ellers røber "Responsiv dobling" facit). Derefter link til kortet.
- Aftalerne står over hver opgave ("Aftaler: 2 over 1" / "Kampen om kontrakten").
- Bonusspørgsmålet vises først efter svaret, fordi det kan røbe, at svaret er en dobling.
- Kamp-trænerne bruger den gemte profil (Grund, Klub, Turnering).

## Kritisk gennemgang
- 1♥ (X) og 1♠ (X) findes både i ff-doblinger (2 over 1) og kamp-efter-od (Kampen om kontrakten), og
  aftalerne er ikke de samme systemer. Derfor vises aftalerne pr. opgave, og kamp-efter-od er fravalgt fra start.
  Den handler desuden om svarers meldinger efter modpartens dobling, ikke om egne doblinger.
- Lightner er udspil/læsning på et bridgebord (markering.html), ikke en melding. For at få den med skal
  bordvisningen er flyttet til assets/markering-bord.js og .css, som begge sider bruger. markering.html er
  pixel for pixel som før.
- Ingen nye regler eller hænder, så ingen kildetjek af grænser er nødvendigt; puljerne bruges, som de er.

## Kontrol ved bygning
tjek_pulje_svar, tjek_layout (320/390/1280), tjek_fagord, tjek_bydeform, csp, sikkerhed, live-tjek.
