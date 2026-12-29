# Systembyggeren: ét spørgsmål ad gangen

Frank godkendte prøveudgaven og hele byggelisten 29. december 2026. Afløser forløbet i SPEC-systembygger-sider.md og SPEC-systembygger-forloeb.md; filformatet og det gemte system er uændrede.

## Forløb
- **Start** spørger om systemet. Otte grundsystemer (nu også ACOL og SAYC), et eksempel og "Et andet system" er udgangspunkter. Siden Grundsystemer linker til alle otte med `?skabelon=<id>`.
- **Syv sider** i kortets rækkefølge med ét åbent spørgsmål ad gangen. Svaret bliver til én linje, og det næste ubesvarede spørgsmål åbner på samme sted på skærmen. Et tryk på en linje åbner den igen. Ingen kasser om svarene.
- Det første spørgsmål er spillerne: navn, DBf-nr. og bluff i to ens spalter.
- **Det lille kort** står ved siden af fra 1000 px. Linjen, det åbne spørgsmål skriver i, er markeret. "Vis kortet stort" (på mobil "Se kortet") åbner kortet i læsbar størrelse, og et tryk på en linje åbner spørgsmålet til den.
- **Tjek kortet** viser manglerne pr. side og kortet, dokumentet, oversigtsarket og alerteringerne. **Gem og print** har vejen tilbage og "Slet alt" i hver sit område.
- **Det store kort** står for sig nederst i menuen: Moduler og Alle rubrikker (før "Guide").

## Valgene (`tools/bygge_systembygger_valg.mjs`)
- 80 felter. De gamle felter og valg har samme id, så gemte systemer virker.
- Nye felter: 67 honnørudspil, 68 kald, 69 signal i spilførers første farve, 70 senere udspil, 71 2NT på svag 2♥/2♠, 72 svar på Multi, 73 svar på Muiderberg, 74 flere slemkonventioner, 75–77 øvrige konventioner, 78 2♥/2♠/2NT mod 1NT, 79 Kokish, 80 indmelding på 1-trinnet.
- `naar` styrer, hvornår et felt spørges: felt 71 kun, når 2♦, 2♥ eller 2♠ er en svag toer (ikke ved Muiderberg eller Multi), 72 og 73 kun ved Multi og Muiderberg.
- `saet` udfylder søskendefelter, når en konvention fylder flere linjer (Brozel mod 1NT); siden siger, hvad der fulgte med.
- `valgfri` (felt 69 og 74–77) tæller ikke som mangel. Mangler der plads på det lille kort, siger siden det.
- Felt 38 står nu under "Vigtige oplysninger" og felt 39 under "Kravsituationer", så teksterne kommer på det lille korts linje "Øvr. konv.".
- **Alle kort er med:** `systembygger/data/kort-daekning.json` siger for hvert konventionskort uden eget valg, hvilket valg der dækker det, eller hvorfor det ikke er med. Testen fejler, når et nyt kort eller en ny modspilsaftale hverken er et valg eller står dér.
- Ikke med: `kamp-2020`, `kamp-doblinger` og `straf-eller-oplysende` (tommelfingerregler, ikke aftaler på et kort) og Schneider-Rusinow (Franks valg 28. december 2026).

## Standardudspil (`systembygger/udspil.js`)
Knappen udfylder udspilstabellen efter de valgte udspilsaftaler og ændrer ikke det, der allerede er markeret. En kombination, som kilderne er uenige om eller ikke nævner, bliver stående tom, og siden siger hvor mange.
- Sekvenser og to honnører ved siden af hinanden: toppen, både mod farve og sans. Indre sekvenser: K B 10 → B og K 10 9 → 10. Rusinow: den næsthøjeste af to honnører mod farve.
- Små kort følger metoderne i `data/modspilsaftaler.json`.
- Tomme: 10 x x med 4. højeste, attitude med fire småkort eller flere, indre sekvenser med Rusinow og kombinationer, som ALA-tabellen ikke har.

## Kritisk gennemgang
- En skabelon udfylder kun det, dens kilder siger. Resten spørges der om, og Tjek viser antallet.
- Et kort med alle konventioner kan ikke være på det lille kort. Skriften går ned til 4,5 punkt, og derefter siger siden, hvilke linjer der er for lange. Målingen så før ikke tekst, der stak ud foroven; det er rettet.
- De trykte ord på kortet og svarene stødte sammen på højre side; tekststarten følger nu ordets bredde.
- Trykflader: kortets linjer er lavere end 44 px. Hele kortet er derfor én flade, der åbner den nærmeste linje, og de samme spørgsmål står som linjer på siden.

## Kilder (læst 29. december 2026)
- DBf's turneringsbestemmelser §§ 112–113: https://www.bridge.dk/lov/love17/n95.htm (læst 28. december 2026).
- Standardudspil: https://www.bridgebum.com/standard_leads.php, https://www.acbl.org/standard-leads og SAYC-hæftets udspil på gtorg.gatech.edu.
- Rusinow: https://en.wikipedia.org/wiki/Rusinow_leads og https://www.bridgebum.com/rusinow_leads.php.
- ACOL, SAYC og alle konventioner: sitets egne kort i `data/kort/`, som er kildetjekket i deres egne specs.

## Accept
- `node --test tools/systembygger.test.mjs`: hvert felt på én side, hvert kort og hver modspilsaftale med, alle grundsystemer med skabelon og link, `naar` og `saet`, standardudspil og næste spørgsmål.
- `node tools/tjek_maal.mjs --side=systembygger`: otte skærme ved 320, 390, 768 og 1280 px.
- Et gammelt gemt system og en gammel fil åbner uændret; begge kort, dokumentet og oversigtsarket kan udskrives.
