# SPEC-meldebord: Meldebordet (BBO-inspireret, meld med makker uden login)

10. dec. 2026 (v2, efter Franks BBO-spec og svar) · plan og mock-up, ingen kode · opgave O · Konventionstræner
Mock-up: `docs/specs/design/meldebord/meldebord-mockup-v2.html`. Den gamle turbaserede mock-up (`meldebord-mockup.html`) er erstattet.

## Hvad Franks BBO-spec får, og hvad den ændrer
Frank vil have et rigtigt meldebord (filt, meldeboks, Alert, zone, PBN) med live melding mellem makkerne uden login, og at den ene makker **designer, hvad parret skal melde sig frem til**. Det bevarer jeg. Det, jeg har ændret efter at have læst den mod repoet:

| Spec | Kritik | Tilpasning |
| --- | --- | --- |
| PeerJS fra CDN | PeerJS bruger en gratis, delt signalserver (0.peerjs.com) uden garanti; scriptet fra CDN er kode fra tredjepart, der kører på siden. Uden TURN-server ryger forbindelsen på nogle firmanet og mobilnet. | Behold PeerJS (Franks valg), men læg den faste version **i repoet** (`meldebord/peerjs.min.js`), ikke CDN. Siden siger ærligt, at to adresser mødes via en gratis tjeneste, og at kun meldinger sendes. Kan forbindelsen ikke oprettes, tilbydes **link på skift** (samme tilstand i linket). Ingen server hos os. |
| 4-cifret rumkode | 10.000 muligheder på en delt tjeneste: kan gættes, og to par kan ramme samme kode. | 8 tegn (`?rum=K7Q4M2X9`), tilfældig. |
| "Hver spiller beregner kun sine egne 13 kort ud fra frøet" | Giver ingen hemmelighed: frøet giver alle fire hænder. Og med Franks hp- og kulørfiltre kan man ikke trække én hånd uafhængigt af de andre. | **Værten (designeren) uddeler** og sender hver spiller kun hans egen hånd; resten sendes ved meldingernes slut. Det er tillid mellem makkere, ikke sikkerhed. |
| Egen mappe `meldebord/` med egen `app.js` | Mappen er i orden (som `bridgelove/`). Men en helt isoleret `app.js` ville gentage hånd-, regel- og systemkoden, og så kan "designe en situation" og "tjek mod mit system" ikke genbruges. | Mappen `meldebord/` med `index.html`, `app.js`, `style.css`, **men** `app.js` importerer `../assets/mine/` (`haender.js`, `regler.js`, `format.js`, `byg.js`). Topbjælke, sidefod, sprog dansk/engelsk og `assets/site.css` som de andre sider. Rører ikke `pools/`, trænerne eller konventionskortene. |
| Fuldt bord med fire spillere | Fire forbindelser, pladsfordeling, tur og frafald er hele opgaven for sig. | **v1: Makkerpar + Øv alene.** Fuldt bord i v2. |
| Filtre: tilfældig, NS ≥ 20 hp, Syd 1NT | Frank har bedt om en situation med antal i hver kulør og samlet hp. | Designerens skærm: pr. hånd antal i hver kulør og hp fra–til (samme felter som "Regel med felter"), samt **mål** og zone. De tre faste valg bliver skabeloner. |
| Alert kun for modstanderne | Rigtigt efter BBO. I Makkerpar er Øst/Vest auto-pas, så forklaringen ser ingen under meldingerne. | Alert og forklaring gemmes og vises til alle i gennemgangen. Har Syds melding en regel, der er `kunstig`, foreslås forklaringen fra reglens `viser`. |
| Playwright, kun tjek_fagord/tjek_sprog | Repoet bruger Chrome-tjek som `tools/tjek_*.mjs`, og Frank har to kendte røde tjek på main. | Samme stil: `tools/tjek_meldebord.mjs`, og transporten testes med en **intern, falsk forbindelse** (to spillere i samme side). PeerJS selv afprøves af Frank med to browsere. |
| Ingen facit | Spec'en har kun hp-optælling. | Behold vores facit: hver melding tjekkes mod ens eget system fra Mine konventioner, med fingeraftryk af systemet. Det er det, der gør bordet til træning, ikke bare BBO. |

## Designeren og målet (Franks svar 10. dec.: designeren spiller med og kender ikke hænderne)
Den ene makker er **designer** i en omgang. Designeren vælger målet, parret skal melde sig frem til (fx 4♠, 3NT, lilleslem, "Pas, ingen udgang" eller intet mål), og rammerne for Syds og Nords hænder (antal pr. kulør som tal eller blank, og hp fra–til). Hænderne trækkes tilfældigt inden for rammerne, og designeren **ser kun sin egen hånd**, som makker gør, og **kender ikke den præcise hånd på forhånd**. Rammerne bør være brede (fx "Nord 14–16 hp, mindst 3 spar"), så designeren kun kender rammen, ikke hånden. Makker kender hverken rammer eller mål. Gennemgangen viser målet og hvor parret endte. "Skift designer" giver makker rollen. Målet er designerens hensigt; appen kan ikke bevise, at målet kan vindes (ingen dobbeltdummy), men viser samlet hp og samlet længde i trumffarven som støtte.

## Afgrænsning
**Med i v1:** `meldebord/` (lobby, bord, gennemgang); Makkerpar og Øv alene; PeerJS med 8-tegns rumkode og link; reserve: link på skift; meldeboks `1♣`–`7NT`, Pas, Dobl, RD med ulovlige bud låst (genbruger `lovligeMeldinger`); Alert med forklaring; zone (display, rotation efter spilnummer) og giver; gennemgang med fire hænder, hp, mål, system-facit og fingeraftryk; Næste spil, Kopiér meldeforløb, Eksportér PBN; indgangskort på forsiden og link fra Mine konventioner; 320/390/1280 px, dansk og engelsk.
**Ikke med (eventuelle tilføjelser, Franks ja 10. dec.):** fuldt bord med fire spillere (v2); Øst/Vest, der melder; spilleføring, resultat og dobbeltdummy; konventioner i selve linket (N fase 3); TURN-server. Dobbeltdummy kom til 23. december 2026 som dom over kontrakten (SPEC-meldebord-dom.md).

## Accepttest (røde først)
1. Designerens felter giver hænder, der opfylder kravene; for snævre krav giver en tekst.
2. Kun egen hånd sendes under meldingerne (testen læser beskederne på den falske forbindelse).
3. Meldeboksen låser ulovlige bud, og Dobl/RD følger reglerne; Alert vises kun for modstanderne under meldingerne og for alle bagefter.
4. Gennemgang: mål nået/ikke nået, system-facit (Stayman), fingeraftryk.
5. PBN (giver, zone, hænder, meldeforløb) kan læses af en anden læser (kontrollér format mod PBN-standarden).
6. Falsk forbindelse: to spillere melder et helt spil. Link på skift giver samme tilstand som live.
7. Ingen kald til andre værter end PeerJS-signalserveren og kun efter "Opret rum"/åbning af rumlink; ingen kald i Øv alene.
8. Ingen vandret scroll ved 320, 390 og 1280 px; husets sprogtjek; `tjek_sidefod` og topbjælken.

## Faser
Gren `bbo-meldebord`, tag `v-foer-bbo-meldebord`. Frank godkender mock-up og plan, før der bygges.
- **S1:** designer, uddeling, bord, meldeboks, Alert, gennemgang, PBN, Øv alene, link på skift (test 1, 3–6 med falsk forbindelse).
- **S2:** PeerJS-forbindelse, rum og link, afbrydelse og genforbindelse, side- og netværkstjek (test 2, 7, 8).
**Model:** Frank har bedt om Opus 5.5 på max til byggeriet. Projektets standard er Sonnet, så det er hans eksplicitte valg til denne opgave; mock-up og plan er lavet på Sonnet. Frank har valgt: Opus kun til S2 (forbindelse og tilstandsmaskine), resten Sonnet.

## Spørgsmål til Frank
1. (Besvaret ja: fuldt bord er en eventuel tilføjelse.)
2. (Besvaret: designeren spiller med og kender ikke hænderne.)
3. Er det i orden, at PeerJS-biblioteket ligger i repoet, og at link på skift er reserve, hvis forbindelsen fejler?
4. (Besvaret: Opus kun til S2, forbindelsesdelen; resten Sonnet.)

## Afklaret (Franks svar 10. december 2026)
1. Fuldt bord med fire spillere er en eventuel tilføjelse (v2); først Makkerpar og Øv alene.
2. Designeren spiller med (Syd) og kender ikke hænderne; makker kender hverken rammer eller mål.
3. Hænderne følger en situation med antal pr. kulør og samlet hp for Syd og Nord.
4. PeerJS ligger lokalt i repoet (`meldebord/peerjs.min.js`), og link på skift er reserve, så bordet altid virker.
5. Opus kun til S2 (forbindelsesdelen); resten Sonnet.

## Session 1 (10. december 2026, Sonnet)
Bygget på grenen `bbo-meldebord` (tag `v-foer-bbo-meldebord`): `meldebord/logik.js` (uddeling inden for rammerne, meldeboksens lovlige bud, slut og kontrakt, zone, PBN, linket, facit og alertforslag mod systemet i Mine konventioner), `meldebord/index.html`, `app.js`, `style.css`, `tools/meldebord.test.mjs` (9 enhedstests) og `tools/tjek_meldebord_side.mjs` (Chrome: designet, link på skift mellem to pladser, Alert, gennemgang, ugyldige links, Øv alene, ingen vandret scroll ved 320, 390 og 1280 px på dansk og engelsk, ingen kald uden for sitet). Kortet på `index.html`, linket fra `mine-konventioner.html`, `tools/topbjaelke-sider.json`, `tools/tjek_sidefod.mjs` og `tools/tjek_fagord.py` (læser nu også `meldebord/*.js`) er rettet; `tools/tjek_bydeform.py` har fået knapperne på sin liste.

### Det, session 1 har måttet afgøre
1. **Linket bærer uddelingen** (52 × 2 bit, 18 tegn) og ikke rammerne, så et bord ikke ændrer sig, selv om generatoren ændres. Målet står i linket (`t=`), og siden skjuler det for makker; det er tillid, ikke sikkerhed.
2. **Syd trækkes først, så Nord af de 39 kort, der er tilbage**; Øst og Vest får resten. Samme frø og rammer giver samme bord.
3. **Længdefelter:** `3` præcis, `3+` mindst, `3-` højst, tomt vilkårligt; samlet over 13 kort er en fejl.
4. **Giver og zone** følger spilnummeret (16-rotationen) og kan ændres i opgaven.
5. **Alert:** vises under meldingerne kun for den, der meldte den; forslag fra reglens `viser`, når reglen er `kunstig`. Alle ser dem i gennemgangen og i PBN som noter.
6. **Facit** finder situationen, hvis meldeforløb passer, også uden indledende pas, og bruger forudsætningen arvet som i træningen. Fingeraftrykket er det samme som i Mine konventioner.
7. **Navne:** ingen spillernavne i S1 (kommer med forbindelsen i S2).
8. **Rækkefølgen:** logikken og enhedstestene blev skrevet sammen; Chrome-tjekket blev skrevet efter siden, så accepttesten var ikke rød først (afvigelse fra arbejdsgangen).

### Efter session 1
Frank godkendte S1 og valgte (10. december) at fortsætte med S2 på samme gren og flette det hele samlet.

## Session 2 (10. december 2026, Opus)
Live-forbindelsen: `meldebord/forbindelse.js` (vært og gæst, rumkode, beskederne og deres kontrol), `meldebord/peerjs.min.js` (PeerJS 1.5.5 fra npm, uændret; licens og SHA-256 i `meldebord/peerjs.LICENSE.txt`), `tools/falsk-peer.mjs` (falsk PeerJS over BroadcastChannel), `tools/meldebord_forbindelse.test.mjs` (6 enhedstests) og `tools/tjek_meldebord_live.mjs` (Chrome med to faner som designer og makker). Siden har fået visningerne Rummet og "Har du fået en rumkode?", navne ved pladserne og forbindelsens linje på bordet.

### Det, session 2 har måttet afgøre
1. **Live er standard** i lobbyen; link på skift og Øv alene er stadig valg.
2. **Værten (designeren) holder bordet.** Gæsten sender kun meldinger; værten kontrollerer tur og lovlighed med `anvendBud` og sender tilstanden tilbage. Gæsten kontrollerer også alt, der kommer fra værten (`gyldigFraVaert`), fordi det kommer fra en anden browser.
3. **Hvad gæsten får:** under meldingerne kun sin egen hånd, meldingerne og de Alert-forklaringer, han må se (`synligeAlerts`); målet og de tre andre hænder først i slut-beskeden.
4. **Rumkoden:** 8 tegn af 31 (uden 0, O, 1, I og L), og PeerJS-id'et er `kontraktbridge-meldebord-<kode>`. Er id'et optaget, laves en ny kode én gang. Rumlinket er `meldebord/?rum=<kode>` (Franks spec); koden kan også skrives i lobbyen.
5. **Én gæst ad gangen.** En tredje browser får "Bordet har allerede to spillere". Falder makker fra, ser designeren det med det samme (fanen lukker forbindelsen ved `pagehide`); makker kan komme ind igen med "Prøv igen" og får bordet, som det står, og designeren kan i stedet skifte til link på skift med samme bord.
6. **PeerJS hentes først ved "Opret rum" eller "Gå til bordet",** så Øv alene og link på skift ikke henter noget eller kalder ud. Kan forbindelsen ikke oprettes (net, firmanet, tjenesten nede), siger siden det og tilbyder link på skift.
7. **Privatliv:** teksten i rummet siger, at forbindelsen går direkte mellem browserne, at PeerJS' gratis tjeneste formidler mødet (og relæer, hvis browserne ikke kan nå hinanden), og at kun navne, makkers hånd og meldingerne sendes. Navnene gemmes kun i browseren (`meldebord:navn`) og renses (højst 20 tegn).
8. **Næste spil:** kun designeren starter det; med makker ved bordet hedder knappen "Start spillet", og bordet sendes til makker af sig selv.

### Ikke afprøvet her
Den rigtige PeerJS-tjeneste: dette miljø må ikke kalde 0.peerjs.com, så testene bruger det falske net, og den ægte forbindelse er kun tjekket til "kunne ikke oprettes" med fald tilbage. Frank afprøver med to rigtige browsere (gerne en mobil på mobilnet) før fletning. Ikke kørt: `node ../Forside/tools/tjek_topbjaelke.mjs`. `tjek_sprog` (2) og `tjek_bydeform` (4 i topbjælken) er røde som før på main.

## Sitets konventioner og modstandere, der melder (Franks ønske 10. december 2026)

Frank ønskede at kunne vælge blandt sitets konventioner og at lade Øst og Vest melde efter foruddefinerede kriterier,
automatisk eller efter instruks. Mock-up: `docs/specs/design/meldebord/meldebord-mockup-v3.html`. Frank valgte tre trin,
ét ad gangen:

1. **Sitets konventioner** (denne gren, `meldebord-konventioner`): Stayman, Texas Transfer, Smolen, Multi 2♦, Ekren 2♦ og
   Gazzilli kan vælges som udgangspunkt (udfylder rammer, giver og system) og som systemet til facit.
2. **Øst og Vest efter instruks:** rammer for Øst og Vest og én fast melding hver (fx "Øst åbner 1NT"), derefter pas. Så
   kan Brozel og Okuneff komme med.
3. **Øst og Vest automatisk** efter et regelsæt.

Splinter, Exclusion Blackwood og Trelde kræver nye betingelser i Mine konventioner (kontrol i farven, nøglekort, spild,
dame) og kommer senere. De andre trænere har ingen regelfil og kan ikke give facit.

### Trin 1 (10. december 2026)

- `data/sitets-konventioner.json` bygges af `python3 tools/build_sitets_konventioner.py` fra regelfilerne i
  `dealer/regler/` (betingelsessproget oversat til minekonv/1) og skabelonerne i `data/mine-skabeloner/`. Meldeforløbene
  tages fra puljerne; forløb uden modstandernes meldinger (Gazzilli) får deres Pas ind imellem. Ret aldrig i filen direkte.
- Accepttest: `node --test tools/sitets_konventioner.test.mjs`. Filen skal være bygget af de nuværende kilder, og de
  oversatte regler skal give puljens svar for alle puljehænder og regelmotorens svar for 1.500 tilfældige hænder pr.
  situation.
- Valget hedder `site:<id>` (`site:alle` er alle seks) og står i bordets `hash`, så makker og gennemgangen bruger det
  samme uden ændring af protokollen eller linket.
- Rammerne har fået feltet `jaevn` (afkrydsning), så 1NT-åbninger kan trækkes jævne.
- Det, trin 1 har måttet afgøre: `kunstig` (forslaget til Alert) sættes af et ord som transfer, Stayman eller relæ i
  `viser`; ellers er en farve, egen side har meldt før, naturlig, og en ny farve kunstig, når reglen ikke kræver 4+ kort i
  den. Flere regler med samme melding er bevaret, fordi rækkefølgen afgør svaret; Mine konventioners validering ville
  afvise dem, så filen er ikke en skabelon til kopiering. Startrammerne er mine forslag og står i scriptet.

### Trin 2 (10. december 2026)

- "Øst og Vest" i lobbyen: "Passer altid" (som før) eller "Melder efter instruks". Med instruks har Øst og Vest rammer som
  Nord og Syd og hver én melding (eller Dobl), som kommer, når pladsen er på tur for første eller anden gang, hvis den er
  lovlig; ellers og resten af tiden passer pladsen. Makker ser kun meldingerne.
- Instruksen står i bordets tilstand som `oev` ({ E: { bud, gang } }) og i linket som `o=E.1NT.1` (meldingen med
  budKode). Live behøver ingen ny protokol, fordi værten lægger alle meldinger på bordet.
- Brozel (Øst åbner 1NT) og Okuneff (Nord åbner 1♣, Øst melder 1♠) er kommet med i `data/sitets-konventioner.json`;
  "Dobl" i regelfilerne skrives X som på bordet.
- Rettet fra trin 1: afkrydsningen "jævn" kom ikke med, når bordet blev trukket.
- Kort og point (Franks ønske): `node --test tools/meldebord_kort.test.mjs` trækker 1.000 borde med tilfældige rammer og
  100 borde pr. konvention med startrammerne og tæller selv efter: 52 forskellige kort, 13 pr. hånd, længder, hp (4-3-2-1)
  og jævn holder rammerne, og linket bærer de samme kort. `tjek_meldebord_side.mjs` tæller de viste kort og hp i
  gennemgangen. Øst og Vest står nu som "modstander" under meldingerne, fordi de kan melde.

### Trin 3 (10. december 2026; Franks valg: et lille naturligt regelsæt)

- "Øst og Vest" har fået valget "Melder selv (naturligt)". Reglerne står i `meldebord/modstander.js`: 1NT 15–17 jævn,
  2NT 20–21 jævn, 12+ hp åbner 1 i major med 5+ (spar ved 5-5) ellers den længste minor, svag 2♥/2♠ med 6–10 hp og 6
  kort; indmelding med 5+ farve (8–16 hp på 1-trinnet, 10–16 på 2-trinnet), 1NT med 15–18 jævn og hold, og
  oplysningsdobling med 12+ hp, højst 2 i deres farve og 3+ i de andre; svar på makkers dobling i den længste umeldte
  farve op til 2-trinnet, et trins støtte med 6–10 hp og 4 i major med 11+ hp. Hver af dem melder højst én gang.
- Det, trin 3 har måttet afgøre: ingen 2♣-åbning (22+ hp åbner på 1-trinnet), ingen indmelding over 1NT eller over
  bud på 3-trinnet, og ingen Alert på Øst og Vests meldinger.
- `oev = { auto: true }` står i tilstanden og som `o=auto` i linket; `medAutoPas` får bordets kort med.
- Accepttest: `node --test tools/meldebord_modstander.test.mjs` (hænder for hver regel og 2.000 tilfældige borde, hvor
  alle meldinger er lovlige, Øst og Vest melder højst én gang hver, og linket bærer tilstanden).

### Slemkonventionerne (10. december 2026; Franks svar "tag dem med")

- Splinter, Exclusion Blackwood og Trelde er med i `data/sitets-konventioner.json`. Mine konventioner har ikke fået nye
  led: kontrol(farve), trekontrol, noeglekort, noeglekort_ekskl, trumftoppe, spild og har_dame skrives i
  `tools/build_sitets_konventioner.py` med de led, der findes (længder, esser, honnoer, toppe, enten og ikke). En
  sammenligning bliver til "en af de værdier, der holder". Situationens `trumf:` og `alfa:` bindes som i regelmotoren.
- `naeste`, der peger på samme hånds næste situation (Trelde), tages ud, fordi `naeste` i Mine konventioner er makkers
  næste situation.
- Accepttest: `node --test tools/sitets_konventioner.test.mjs` har fået et tjek af hvert slemmål med alle sammenligninger
  på 400 hænder mod regelmotoren; puljerne og de tilfældige hænder gælder også de tre nye.

## Opgaven som PBN-fil (30. december 2026; Franks valg "PBN med egne felter")
"Gem som fil" og "Hent fra fil" i lobbyen. Filen har `Board`, `Dealer` og `Vulnerable` i PBN's egne felter og resten i `Meldebord…`-felter (PBN 2.0 lader læsere springe ukendte felter over). Navn og kort gemmes ikke. Kun kendte værdier læses ind; ét ugyldigt felt afviser hele filen. PBN-filer uden `MeldebordIndstillinger` afvises; hænder fra andre PBN-filer indlæses ikke.
