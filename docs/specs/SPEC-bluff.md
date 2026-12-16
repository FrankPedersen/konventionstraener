# SPEC-bluff (opgave Å)

16. dec 2026 · udkast til Franks godkendelse

Siden `viden/bluff.html` i repoet konventionstraener (www.kontraktbridge.dk/konventionstraener/viden/bluff.html), med en flise på Viden (`data/viden.json`), dansk og engelsk som de andre vidensider. Ordbogen får opslag i repoet frankpedersen.github.io (se sidst).

## Kildetjek af Franks udkast

| Påstand i udkastet | Fundet | Rettelse |
| --- | --- | --- |
| Bluff er lovlig (§ 40A) | **Rigtigt i sagen.** Lovene 2017, § 40A3: man må melde uden forudgående annoncering, når meldingen ikke bygger på en skjult makkeraftale. DBf's alertregler 2.7 og den ældre lovtekst: bluffmeldinger er en lovlig del af spillet. | Henvis til § 40A3 og § 40C, ikke bare "§ 40A". |
| Makker skal være lige så uvidende som modstanderne | **Rigtigt.** § 40C1: man må afvige fra sine oplyste aftaler, når makker ikke har mere grund end modstanderne til at vide det. WBF Appendix 4 og EBL: tilfældig bluff er tilladt uden varsel. | Beholdes. |
| Hyppig bluff bliver en systemaftale, der skal oplyses (§ 40B) | **Princippet er rigtigt, paragraffen forkert.** Gentagelse bliver til en stiltiende aftale efter **§ 40C1** (DBf's alertregler 2.7 citerer netop § 40C1; WBF: aftalen findes, når hyppigheden er stor nok til, at makker kan tage højde for den). **§ 40B** handler om "særlige aftaler", som den regulerende myndighed kan tillade eller begrænse. | Ret til § 40C1. Så får meldingen en betydning og skal alerteres (DBf alertregler 2.7). |
| Det er forbudt at bluffe i kunstige meldinger i DBf- og WBF-regi | **Ikke bekræftet, og sandsynligvis forkert som generel regel.** § 40B2(a)(v) giver blot den regulerende myndighed ret til at *begrænse* bluff med kunstige meldinger (i 2007-udgaven § 40B2d). WBF's Appendix 4 forbyder ikke kunstig bluff, men kræver oplysning, og systembeskyttet bluff er Brown Sticker. Jeg har ikke fundet noget DBf-reglement, der forbyder det; bridge.dk's turneringsreglement kunne ikke hentes her. De tre eksempler (stærk 2♣, Multi, Stayman) står heller ikke i nogen kilde. | **Udgår som påstand.** Siden skriver: "Loven lader turneringsledelsen begrænse bluff med kunstige meldinger. Tjek stævnets regler." Vil Frank have et egentligt forbud, skal han give mig kilden (§ 112 B?). |
| Rubrikken "Bluff" på DBf's systemkort: Aldrig / Sjældent / Ofte for hver spiller | **Rigtigt.** DBf's "Det lille systemkort" og kortet selv: "Bluff (for hver spiller markeres med et X, om man bluffer aldrig/sjældent/ofte)"; rubrikken hører til det mindste, der skal udfyldes. | Beholdes. Rubrikken hedder Bluff, ikke "psykiske meldinger". |
| "Særlige mønstre skal beskrives her" | **Ikke bekræftet.** Kortets rubrik har kun de tre valg. Et fast mønster er en aftale, og aftaler oplyses på kortet i deres egen rubrik og alerteres. | Skrives som: fast mønster = aftale, som oplyses og alerteres. |
| "§ 112 B" (fra planen) | **Ikke fundet** i nogen kilde, jeg kunne læse. Den ældre DBf-lovtekst (kap. 9.4.3) kræver bluffrekvens på kortet. | Siden nævner ikke § 112 B, før Frank har givet kilden. |
| 3. hånd uden for zonen, 6–9 hp, let åbning | Praksis, ikke regel. Rimeligt. | Står som eksempel med "det er et skøn". Jeg skriver ikke tal ud over det. |
| "Aldrig mod begyndere" | Etik og god kutyme, ikke regel. | Mærkes som kutyme. |
| (mangler) | **§ 73C og § 73F:** makker må ikke udnytte, at han ved eller mistænker en bluff. Og viser makkers melding, at han kender bluffen, og modstanderne tager skade, retter turneringslederen resultatet. | Tilføjes, det er kernen i "makker lige så uvidende". |
| (mangler) | **Definition:** DBf: "bevidst, markant vildledende melding, hvad angår honnørstyrke og/eller farvelængde". Lovene bruger *bluffmelding*; *psykisk melding* er det samme i daglig tale. | Tilføjes. |

Åbent, som jeg ikke kunne afgøre: 2017-lovens danske nummerering af § 73F og ordlyden i DBf's seneste turneringsreglement (kun 2007-tekst og WBF/EBL på engelsk er læst direkte). Siden henviser til paragraffer, ikke citerer dem.

## Sidens opbygning

1. Hvad er en bluff (definition, bluffmelding = psykisk melding).
2. Hvad loven siger: tilladt, når makker ikke ved mere end modstanderne (§ 40A3, § 40C1, § 73C).
3. Hvornår bluff bliver en aftale: hyppighed, fast mønster, hvad der så kræves (oplysning, alert), og hvad turneringslederen kan gøre (§ 73F).
4. Kunstige meldinger: loven tillader at begrænse; tjek stævnets regler.
5. Systemkortets rubrik Bluff: aldrig, sjældent, ofte, pr. spiller, og hvordan man vælger.
6. God kutyme (mærket som kutyme): eksempler, nødudgang, hensyn til makker.
7. Kilder (links) og "Kilderne er ikke sidens egne ord; tjek stævnets regler."

Ingen øvelse i denne omgang (planen: vurderes for sig). Ingen makkernavne.

## Ordbogen (repoet frankpedersen.github.io)

Opslag **Bluff** (se også Bluffmelding, Psykisk melding), **Bluffmelding** og **Systemkort**, hvis det sidste mangler. Ordbogen er kilden `Dansk_bridgeordbog.md`; jeg foreslår teksterne, og de lægges i en separat PR i det repo. Jeg læser først resten af ordbogen (kun 100.000 af 120.000 tegn er læst) for ikke at lave dubletter.

## Bygning og tjek

Gren `bluff-side`. Fagords-, bydeform-, sprog- og tjek_sidefod-tests, topbjælke-listen `tools/topbjaelke-sider.json`, CSP (`node tools/csp.mjs --skriv`), sitemap, 320/390/1280 px, live-tjek efter fletning.
