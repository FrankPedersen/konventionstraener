# SPEC: Valg i alle 56 felter og oversigtsark (Systembygger, opgave 2)

Status: bygget på grenen `systembygger-valg` (før: `v-foer-systembygger-valg`), afventer Franks godkendelse.

## Afgrænsning

- De 56 felter fra Franks liste (6 sektioner) har hver strukturerede valg og "Eget valg" (fri tekst, højst 200 tegn). Dataene står i `systembygger/data/valg.json`, bygget af `tools/bygge_systembygger_valg.mjs`.
- Hvert valg har label, kortTekst (højst 35 tegn, til DBf-kortets rubrik), dokumentTekst, `type` (farven i oversigtsarket), valgfrit `kortId` (kort i `data/kort/`) og valgfrit `udelukker` (valg i samme felt, der ikke kan vælges sammen).
- Valget overføres til kortets rubrik (feltets `maal`) og til dokumentet (HTML, Word, Markdown, udskrift) med Bilag A. Eget valg bruges begge steder; er det længere end 35 tegn, markeres det som mulig afkortning på kortet.
- Oversigtsark: ét ark med alle 56 felter og det valgte, til udskrift. Tilvalg: med beskrivende farver (grøn naturlig/støtte, blå krav, gul specialaftale, brun sans/jævn, rosa spærrende/advarsel, grå definition) og farvenøgle.
- DBf-kortets tegnede form (lille og stort kort) er ikke med; den kommer i en senere levering. Her vises rubrikkerne med kortTekst og markering af overløb.
- Intet gemmes på serveren; valgene ligger i `systembygger:v1` i browseren og i systemfilen.
- Ingen rigtige makkernavne på siden. Opgave 4 (flytning af Franks egne makkeraftaler) antages ikke bygget.

## Accepttest

`node --test tools/systembygger.test.mjs` (16 tests): 56 felter med nr 1–56 og eksisterende mål; kortTekst højst 35 tegn; alle `kortId` findes; valg overføres til rubrik og dokument; Eget valg og overløb; import afviser ukendte felter, valg, flere valg i et enkeltvalg og udelukkede valg; Markdown uden rå HTML; oversigtsark med 56 rækker og type; Bilag A tager valgenes kort med. Dertil `tjek_fagord.py`, `tjek_bydeform.py` (kun de 4 gamle fund i topbjælken), `tjek_sprog.py` og tjek af vandret scroll ved 320, 390 og 1280 px på alle faner.

## Afklaret (kritisk gennemgang af listen)

Listen kom fra en anden AI og er kontrolleret mod konventionskortene i `data/kort/` og eksterne kilder. Rettelser:

1. Bergen: i vores kort har Omvendt Bergen 3♦ = 7–10 og 3♣ = 10–11. Listen havde det omvendt; Bergen står uden tal.
2. Benjamin 2♣/2♦ og "Præcisions 2♣ 16+": kilderne er indbyrdes uenige (Præcisions stærke melding er 1♣). Ikke med.
3. Tartans/Lucas: ingen sikker definition. Ikke med; Muiderberg står med tal fra kortet.
4. Ghestem: 2NT, 3♣ og cuebid viser tofarvede hænder over en åbning på 1-trinnet. Listens "3♣ = laveste" var forkert.
5. Cappelletti og DONT er sat efter kortene (D straf, 2♣ enfarvet, 2♦ begge major osv.).
6. Meningsløse eller forkerte felter er erstattet: 15 (støtte på 2-trinnet), 29 (overtagelse efter 1NT), 30 (system på efter 2NT-genmelding), 32 (revers, 16+ hp rundekrav), 37 (efter oplysningsdobling), 39, 47 (direkte 1NT-indmelding), 49 (2NT over svag to), 56 (farvepræference).
7. Udgået: Sandwich 1NT, Bart/Gazelle, Aspro/Astro, Puppet Stayman under 1NT (kun over 2NT), Woolsey/DONT-blanding.
8. Udelukkende valg: Stayman og Amerikansk Stayman; Minor Stayman og overføring til minor; Stayman og Puppet over 2NT.
9. 2-over-1: Makker 2-kortet er 13+ hp udgangskrav, Makker 1-stilen ca. 10+ hp rundekrav; listens "12+" er ikke med.
10. Tal står kun, hvor kortene eller en kendt kilde angiver dem.

## Tomt og det lille systemkort (Franks ønske 23. december 2026)

- Felt 4–56 kan markeres "Tomt" på samme linje som "Eget valg". Feltet tæller som besvaret, står ikke på kortene, og en rubrik,
  hvor alle tilhørende felter er tomme, tæller ikke som mangel. Et valg eller en egen tekst fjerner markeringen. Felt 1–3 udfyldes altid.
- Hvert felt har mærket "På det lille systemkort", sat fra start. Uden mærket står feltets valg ikke på det lille kort, men stadig
  på det store kort, i oversigtsarket og i dokumentet. Tekst skrevet i guiden eller hentet fra en skabelons rubrikker ændres ikke.

## Bluff (Franks ønske 23. december 2026)

Under Start krydses aldrig, sjældent eller ofte af for spiller a og b. Krydserne står i boksene på det lille kort, og
teksten ("a sjældent, b aldrig") går i rubrikken "Bluff: hyppighed" på det store kort og i dokumentet.

## Flere felter og mærker (Franks "byg" 23. december 2026)

- Felt 57–66: åbning og svar på 1♣ og 1♦, og de linjer på det lille kort, der ikke kunne udfyldes (svar på 1NT-indmelding,
  1NT i 4. hånd, minorspring, Multi, svag 3- og 4-åbning, farveskift). Numrene fortsætter fra 57, så gemte systemer passer.
- Felt 22 har "Amerikansk Stayman (3♣)" (kilde: viden/2-over-1-makker2.html, ét trin højere end over 1NT).
- Hvert felt viser et mærke og linjen på det lille kort. Mærkerne følger DBf's turneringsbestemmelser, gyldige fra
  1. september 2025 (https://www.bridge.dk/lov/love17/n95.htm, læst 24. december 2026), og afløser vejledningen fra 2003:
  § 113 B: alle rubrikker om meldinger og modspil udfyldes normalt; en rubrik bør kun stå tom, når parret ingen aftale har.
  Felt 1–3 viser "Obligatorisk", felt 4–66 "Obligatorisk, hvis I har en aftale". Bluff (§ 112 B) og valg af åbningsudspil
  for alle kortkombinationer (§ 113 B 3) viser "Obligatorisk".
- Niveauet vælges under Start; Guiden viser det på en kort linje.
