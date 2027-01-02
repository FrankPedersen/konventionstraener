# Meld hele forløbet (2 over 1)

Franks valg på kort 1. januar 2027 ("Ja, med 2/1"). Baggrunden (Franks spec "Meldetræner 2.0", vurderingen,
rådgiverens og koordinatorens gennemgang) står i dokumentet
<https://claude.ai/artifact/RYWfzQWswNvE6pUjpgrNLD>.

## Hvad

Øvelsen `grundsystemer/forloeb.html`: den samme hånd meldes i sitets 2/1 hele vejen til slutkontrakten.
Brugeren sidder Syd som svarer eller åbner, åbningen i 1♥ eller 1♠ står der, Øst og Vest passer.

- Brugeren vælger alle sine meldinger og får svar med regelforklaring efter hver. Makkers seneste melding
  står fast forklaret under forløbet.
- Efter en fejl vises brugerens bud gennemstreget ved siden af systemets, og forløbet fortsætter ad
  systemets vej. "Prøv hånden igen" tæller ikke med.
- Grænsehånd (ét hp mere eller mindre giver en anden melding): det står på siden, og en fejl gemmes ikke.
- Til sidst alle fire hænder og to adskilte domme: "Dine meldinger" og "Systemets kontrakt" (hjem i antal
  ud af 20 fordelinger af Øst og Vests kort). En kontrakt, der kan meldes efter åbningen og i snit giver mindst 50 point mere, nævnes
  neutralt.
- En runde er 8 spil, 4 i hver rolle, usete først. Fejl gemmes i "Dine fejl" under 2/1-træneren.

## Ikke med

Stærke støttehænder (13+ hp og 4+ trumf; 2/1-regelfilen har ingen meldinger til dem), Jacoby 2NT, Bergen,
splinter, forløb uden regler, modparten, andre åbninger, egen systemprofil, tidspres og statistik.

## Data

`python3 tools/bygge_forloeb.py` skriver `data/forloeb-2-over-1.json` (ca. 10 minutter, kræver `endplay`).
Forløbene kommer fra `tools/maaling/analysemotor.py`, reglerne fra `dealer/regler/`. Kun giv med mindst to
egne valg; giv, hvor Øst eller Vest har 12+ hp eller 11+ hp med en 5-farve, er sorteret fra; højst 5 spil
pr. rolle og forløb. Ændres 2/1-reglerne, bygges filen igen.

## Tjek

`node --test tools/forloeb.test.mjs`: kortene, modpartens hænder, lovlige forløb, mindst to valg, og at
hvert valg har en forklaring og en type, der findes i trænerens pulje.
