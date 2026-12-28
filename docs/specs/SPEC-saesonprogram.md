# Sæsonprogram til udskrift

`viden/saesonprogram.html` med et kort under Værktøj på Viden (bygget 28. december 2026). Klubben angiver spilledage, ferier og klubkampe, indsætter eventuelt en liste med datoer og turneringer og udskriver sæsonen som liste (A4 højkant) eller vægkalender (A4 tværs). Kladden gemmes kun i browseren og kan gemmes og hentes som `.json`-fil.

Filer: `assets/saesonprogram-kerne.mjs` (datoer, indlæsning, forklaringer, fil; uden DOM), `assets/saesonprogram.mjs` (siden) og `assets/saesonprogram.css`. Test: `node --test tools/saesonprogram.test.mjs` og `node tools/tjek_saesonprogram.mjs` (bredder, trykflader, fil og A4; `--live` efter en udgivelse).

## A. Indbyggede forklaringer

Kun tekster med en læst kilde er indbyggede forslag. Alle kan rettes eller slettes.

| Form | Indbygget tekst | Kilde (læst 28. december 2026) |
| --- | --- | --- |
| Monrad | Efter hver runde møder man et par eller hold med omtrent samme pointtal. | [DBf § 307 I](https://www.bridge.dk/lov/love17/n95.htm) (runderne lægges efter mellemstillingen) og ordbogen: Schweizerturnering |
| Klubsølv | Landsdækkende parturnering i en uge, som DBf fastsætter. Alle klubber spiller de samme kort. | [DBf § 371](https://www.bridge.dk/lov/love17/n95.htm). Alternativ Klubsølv (§ 371 D) følger klubbens eget format |
| Enkeltmand | Der er ingen faste par: man skifter makker undervejs. | [Det engelske forbund](https://www.ebu.co.uk/documents/cmh/Individuals.pdf) (læst 28. december 2026) |
| Tvungen holddannelse | Ingen | Ikke fundet |
| Op- og nedrykning | Ingen | Ikke fundet |

Uden indbygget tekst bruges klubbens egen beskrivelse, og linjen får intet tal, hvis der heller ikke er en. Det, der ikke blev fundet (også "sølvpoint" og "samme modstander ikke to gange"), står i planen over åbne opgaver. De øvrige forklaringer står i specen med kilde.

## B. Krav, der kan kontrolleres

### Opbygning
- C0. Sæsonens start og slut angives i felterne "Sæsonen starter" og "Sæsonen slutter" (dato). Datoer i spec og fejlbeskeder, der siger "første" og "sidste aften", gælder disse felter.
- C1. Rækkefølge: 1 Spilledage, 2 Klubkampe og andre datoer, 3 Hver aften, 4 Forklaringer, 5 Gem og del.
- C2. Fra 1000 px: to kolonner, felter til venstre og ark til højre. Under 1000 px: én kolonne, arket nederst.
- C3. Præcis én orange primærknap: "Udskriv eller gem som PDF". Alle andre er sekundære.
- C4. Visning vælges som "Liste med forklaringer" (standard) eller "Kalender". Valget, afkrydsningen "Vis spilleaftener uden turnering" og udskriftsknappen står øverst ved arket. På pc bliver linjen synlig ved rulning, og arket følger med, når hele arket kan være på skærmen.
- C4-1. I listen vælges "Forklaringer: Nederst" (standard) eller "På linjen". På linjen står forklaringen efter turneringens navn, første gang formen optræder, og arket har hverken tal eller fodnoter.
- C4-2. I kalenderen står forklaringerne altid som sidefod under hver side med samme tal som i felterne. Valget "Forklaringer" skjules, for en kalenderrække har ikke plads til teksten.
- C4-3. Kalenderen vises på skærmen, så snart "Kalender" er valgt, med samme indhold som udskriften.
- C4a. Forklaringerne nummereres efter den dato, hvor de første gang optræder.
- C4b. Indledningen lover ikke ét ark: "… udskrives som liste eller kalender."
- C4c. Lukkede aftener vises altid. "Vis spilleaftener uden turnering" gælder kun tomme spilleaftener og er slået fra.

### Ferier, helligdage og ny sæson
- C4d. Påskeknappen lukker den faste spilledag fra palmesøndag til og med 2. påskedag. I 2027 er det 21.-29. marts, så en mandagsklub lukkes både 22. og 29. marts.
- C4e. Falder en spilleaften på en anden helligdag, juleaften eller nytårsaften (i 2026 begge torsdage), vises fx "Torsdag 6. maj 2027 er Kristi himmelfartsdag." med valgene "Der spilles" og "Lukket". Intet lukkes automatisk. Uden valg regnes den som spilleaften, og helligdagens navn står på kalenderen.
- C4f. "Ny sæson" står i trin 5 ved "Gem som fil" og "Hent fil". Den spørger først: "Den nuværende kladde tømmes. Gem den eventuelt som fil først." Den beholder overskrift, fast ugedag, forklaringer og visning og tømmer første og sidste aften, ferier, lukkede aftener, andre datoer og aftenernes tekster.

### Designskabelon
- C5. Kun farver, afstande og hjørner fra `tokens.css`. `node tools/tjek_design.mjs` består, uden at loftet hæves.
- C6. Manrope 800 til overskrifter, Inter til tekst, intet under 11 px. h1 40 px fra 600 px og 30 px under.
- C7. Fælles topbjælke, brødkrumme og sidefod. Siden står i `tools/topbjaelke-sider.json` og sitemap.

### Mobil og pc
- C8. Ingen vandret rulning ved 320, 390, 768 og 1280 px.
- C9. Kalendervisningen på skærm har så mange måneder ved siden af hinanden, som der er plads til (mindst 180 px pr. måned), og én ved 320 og 390 px. Udskriften har altid fem pr. side.
- C10. Et lag over siden må ikke kræves. Ingen funktion kræver hover.

### Udskrift
- C11. Kun arket udskrives. Topbjælke, felter, knapper og sidefod skjules.
- C11a. Arket sætter `print-color-adjust: exact`, men betydningen må ikke afhænge af baggrunde: tallene er sorte med ring, lukket har gennemstreget dato og ordet "Lukket", særlig dato har ramme og ★, og weekend ses af ugedagen.
- C12. Liste: A4 på højkant, 10 mm margen. Onsdagseksemplet fylder én side. Længere programmer fortsætter på side 2 med skrift på mindst 11 px, uden at en linje deles.
- C13. Kalender: A4 på tværs, 8 mm margen, fem måneder pr. side. Den begynder i måneden med den tidligste dato og slutter i måneden med den seneste. Har sidste side under fem måneder, beholder kolonnerne deres bredde, og resten af siden er tom. Dækker en side to kalenderår, står der fx "2026/27" øverst og årstal ved hver måned.
- C13a. Har en dato to eller flere poster, eller er teksten for lang til rækken, får rækken et notetal. Alle poster står fuldt ud under kalenderen på samme side ("15. okt.: … · …"). Er der ikke plads, fortsætter noterne på en ekstra side. Ingen post må forsvinde.
- C14. I sort/hvid kan spilleaften, lukket, særlig dato, weekend og helligdag skelnes. Forklaringslinjen står nederst på hver kalenderside.
- C15. Lang tekst i en kalenderrække afkortes med … og får et notetal efter C13a.

### Tomme felter og fejl (ordlyd)
| Tilfælde | Visning |
| --- | --- |
| Intet skrevet | "Arket vises her, når der er valgt første og sidste aften." Udskriftsknappen er slået fra. |
| Tom overskrift | Arket får "Sæsonprogram". |
| Sidste aften før første | "Sidste aften ligger før første aften." ved feltet |
| Mere end 18 måneder | "Perioden kan højst være 18 måneder." |
| Linje kan ikke læses | "1 linje kunne ikke læses:" efterfulgt af linjen. Intet slettes. |
| Turnering uden dato eller navn | "Dato og navn mangler." ved feltet; intet tilføjes |
| To poster på samme dato | Listen: under hinanden. Kalenderen: efter C13a |
| Indsat dato uden for sæsonen | "1 dato ligger uden for sæsonen: …" med valgene "Tag med som anden dato" og "Udelad" |
| Indsat dato, der ikke er den faste spilledag | Tages med som anden dato med beskeden "… er ikke en onsdag." |
| Forkert eller ødelagt fil | "Filen kan ikke læses som et sæsonprogram." Kladden ændres ikke. |
| Import oven i en kladde | Spørger først: "Den nuværende kladde erstattes." |
| Browseren kan ikke gemme | "Kladden gemmes ikke i denne browser. Gem den som fil." |

### Årstal for datoer uden år
- C15a. Et skrevet årstal bruges altid.
- C15b. Ellers vælges det år, der placerer datoen mellem første og sidste aften. Passer to år, vælges det første, og det meldes. Passer ingen, vælges det år, der ligger nærmest sæsonen, og datoen behandles som "uden for sæsonen".
- C15c. Er første og sidste aften ikke valgt, gælder august-december startåret og januar-juli året efter. Startåret er i år fra juli og ellers sidste år.

### Tilgængelighed
- C16. Alle trykflader mindst 44 × 44 px og tydelig `:focus-visible`. Alt kan betjenes med tastatur.
- C17. Hvert felt har en `label`. Ferieknapper har `aria-pressed`. Fejl meldes med `role="status"` og tekst, ikke kun farve.
- C18. Listen er en rigtig tabel med kolonneoverskrifter. Kalenderen har en skærmlæsertekst for hver markeret dato.
- C19. Tekstkontrast mindst 4,5:1, også oven på grå flader og skravering. `--sg-mute` (3,45:1 på hvid) bruges ikke til tekst. Ugenumre og "Lukket" er `--sg-body` (beregnet mindst 5,4:1 på skitsens mørkeste skravering).

### Data og sikkerhed
- C20. Alt gemmes kun i browseren (`localStorage`). Intet sendes.
- C21. Indtastet og importeret tekst sættes med `textContent`, aldrig `innerHTML`.
- C22. Filen har et versionsnummer, højst 200 kB og kun kendte felter. Alt andet afvises.
- C23. Ved "Gem som fil" står: "Filen indeholder alt, hvad der er skrevet, også eventuelle navne."
- C24. Ingen rigtige klub-, person- eller turneringsnavne i repoet eller i eksempler på sitet.
- C25. Siden følger sitets CSP (`tools/csp.mjs`), og forklarende tekst er i beskrivende form (`tjek_bydeform.py`).

## C. Accepttest

1. To opdigtede testprogrammer (én tabel med beskrivelser og én med to datokolonner) indlæses med alle datoer i rigtig rækkefølge.
2. Kalenderen for 2026/27 har rigtige ugedage, ugenumre og helligdage (påskedag 28. marts 2027, Kristi himmelfartsdag 6. maj 2027).
3. Uge 42 og 7 markerer 14. okt. 2026 og 17. feb. 2027 for en onsdagsklub.
4. Eksport, ryd og import giver samme ark.
5. C8, C16 og C12-C13 måles automatisk; C14 ses på et gråtoneaftryk.
6. Begge udskrifter laves også med baggrundsgrafik slået fra, og alle markeringer kan stadig skelnes.
7. "Ny sæson" spørger, beholder og tømmer som i C4f.
8. En torsdagsklub får beskeden om 24. og 31. december 2026 og 6. maj 2027, og en mandagsklub får lukket 22. og 29. marts 2027 med påskeknappen.
9. Husreglen fra 28. december: ændringen testes og holdes op mod `docs/DESIGN.md` før fletning og igen på det levende site. Designtjekkene er grønne uden hævede grænser, og afslutningen nævner de kontrollerede sider og bredder.
