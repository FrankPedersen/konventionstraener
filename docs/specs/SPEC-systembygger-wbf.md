# SPEC: WBF-kort på engelsk i Systembyggeren

Frank 30. december 2026: Systembyggeren skal kunne lave et kort som et udfyldt WBF-kort (to liggende sider på engelsk), og det, der mangler for at kunne udfylde det, tilføjes. Samme dag er fem systemkort mere holdt op mod valgene.

## Kortet
- Tredje visning under Tjek kortet, "WBF-kort på engelsk (to liggende A4-sider)", og en knap under Gem og print.
- **Egen tegning** (`side1(en)` og `side2(en)` i `systembygger/dbf-stort.js`): samme rubrikker som det store DBf-kort med WBF's overskrifter fra `ENGELSK`. Uden WBF's logo og blanket. WBF's egne mesterskaber kræver WBF's skabelon; det står ved kortet.
- Linjen "Gennem spilfører" findes ikke på WBF's kort og står under Other. Svarene på 1♥ og 1♠ står i ét felt over begge linjer, og egen tekst, der kun gælder den ene, får åbningen foran. Svaret om spærreåbninger gentages ved 3♣–3♠ og 4♣–4♦.
- Øverst: kategori (Green, Blue, Red, Yellow), land, turnering og navne. Det store DBf-kort har på samme måde fået turnering, division og holdnummer. Felterne gemmes i `navne` (`land` og `kategori` er nye); formatet er stadig `systembygger/1`.
- Er feltet om særligt forsvar tomt, listes de kunstige og tofarvede åbninger (ikke den stærke 2♣).

## Oversættelsen
- `systembygger/data/engelsk.json`: korttekst på dansk → engelsk, skrevet i hånden. Hentes først, når kortet vises. Teksterne beskriver meldingen (styrke og fordeling) og ikke kun konventionens navn, som WBF's vejledning beder om.
- Udspilskort (E, D, B → A, Q, J; lille udspillet kort = X) og bluff oversættes af koden.
- En tekst, der kun betyder noget bestemt i én rubrik ("11–14 hp" i 4. hånd er en genåbning), står i ordbogen med rubrikken foran.
- Parrets egne tekster bliver stående, som de er skrevet, og siden siger det.
- Testen fejler, når et valg, en skabelon eller et modul får en tekst uden engelsk oversættelse.

## Rubrikker, der følger af svarene (begge store kort)
Mindste antal kort og kunstig (`ekstra` i valgene) og "hvad udspillet er fra" (markeringerne i udspilstabellen). De skrives kun, når parret ikke selv har udfyldt rubrikken.

## Nye spørgsmål (90–99) og svar
- Fra WBF-kortet: Walsh, Modified Bart, overføringer efter modstandernes Michaels, svag 2-åbning doblet, 1NT doblet, flere tofarvede indmeldinger og overmeldinger, oplysningsdoblingens styrke og højeste negative dobling samt ca. 20 svar i de gamle spørgsmål.
- Fra de fem kort: overføringssvar på 1♣, 1♦ altid ubalanceret, 2♦ = 18–19 jævn, 2♥ = begge major, svag to med 5 kort, Sydafrikansk Texas, Toronto, overføringer over svag 2, 4-farve ved indmelding, 2NT = støtte efter makkers indmelding, og dobling = major/1NT = minor mod stærk 1♣.
- Fra et kort mere (Milan Standard) og skærmbilleder af indstillinger for markering: udspil i makkers farve (98), særlige udspil (99: K fra E K på 5-trinnet, konge mod sans beder om afblokering eller længde), fransk Smith, invit-spring over minor, 2NT spørger efter korthed, korthedsprøver, sandwich 1NT, 2♦ over minor = begge major og scrambling 2NT. Alt andet på skærmbillederne kunne vælges i forvejen.

## Med vilje ikke med
- Aftaler uden en læst definition eller med kun ét pars version: skrives som egen tekst.
- Forskellige systemer i og uden for zonen (eller i 1.–2. og 3.–4. hånd): ét kort beskriver ét system; forskellen skrives som egen tekst.

## Kilder
WBF's side om systemkort og vejledningen til WBF-kortet (Guide to completion), DBf's beskrivelse af Toronto (bridge.dk), Bernard Magee (South African Texas), Wikipedia (Transfer Walsh), Advinbridge (Transfer McCabe), ibridge.fr (fransk Smith) og Bridge Base-foraets tråde om Modified Bart, DONT-flugt og splinter i to styrker.

## Accept
`node --test tools/systembygger.test.mjs`, WBF-kortet i `tools/maal-sider.json` og udskrift på præcis to A4-sider.
