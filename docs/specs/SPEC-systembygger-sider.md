# Systembyggeren: udfyldning side for side

Franks ønske og ja 28. december 2026 (efter mock-up). Afløser faneopdelingen under "Udfyld" i SPEC-systembygger-forloeb.md; de fire trin består.

## Forløb
- **Start** spørger kun om udgangspunktet (seks grundsystemer, eksempel, tomt system, gemt fil). Et valg fører til første side. Er der allerede udfyldt noget, står "Fortsæt" øverst.
- **Udfyld** er 8 sider i kortets rækkefølge: Grundsystem og minor · 1♥ og 1♠ · 1NT · 2♣ og højere (med slem) · Når de melder ind · Jeres indmeldinger · Udspil og markering · Navne og bluff.
- Hvert valgfelt (66) står på præcis én side. Valg er knapper; "Andet …" åbner egen tekst; "Ingen aftale" markerer feltet tomt (ikke felt 1–3).
- Under felterne står "Tekst på kortet": linjer på det lille kort uden valgfelt (fx 1♥-åbningen) og tekst, som skabelonen eller parret allerede har skrevet. De tæller ikke som mangler, da filformatet ikke har "Ingen aftale" for dem.
- Antal mangler vises pr. side; på udspilssiden tæller en ufærdig udspilstabel som én mangel. Fra 1000 px står sidelisten til venstre og det lille kort (øverste eksemplar) til højre.
- **Det store kort** er et tilvalg nederst på udfyldningssiderne: Guiden (218 rubrikker), Moduler og niveauvalget.
- "Dokument" (under Tjek) viser manglerne pr. side med knapper til siden i stedet for de 218 rubrikker.

## Kritisk gennemgang
- **Skabelonerne udfylder kun få valgfelter** (2 over 1: 10, DBS: 6, Nordisk: 9, Center: 11, Præcision: 15, Polsk: 3 af 66). De øvrige står som mangler. Forslaget lovede "det meste udfyldt"; teksten på Start siger derfor kun "en del". Flere valg i skabelonerne kræver kildearbejde og er en særskilt opgave.
- Skabelonernes fritekst og et valg i samme linje kan sige det samme to gange på kortet. Teksten kan nu ses og rettes på siden.
- Mock-uppens mærke "fra skabelonen" udelades: filen gemmer ikke, hvor et valg kommer fra.
- Ingen nye bridgegrænser: valg, tekster og beskrivelser af grundsystemerne kommer fra `data/valg.json` og skabelonerne.
- Filformatet er uændret, så gemte systemer virker.

## Kilder
DBf's turneringsbestemmelser §§ 112–113, https://www.bridge.dk/lov/love17/n95.htm (læst 28. december 2026): alle rubrikker om meldinger og modspil udfyldes normalt, og må kun stå tomme uden aftale; bluffhyppighed og mulige udspil for alle kortkombinationer angives.

## Accept
Ved 320, 390 og 1280 px ingen vandret rulning; trykflader mindst 44 × 44 px. `tools/systembygger.test.mjs` tjekker, at hvert felt og hver linje på det lille kort hører til præcis én side.
