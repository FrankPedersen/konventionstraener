# Gentag dine fejl i Konventionstræneren

23. december 2026. Godkendt af Frank ("Byg med ny hånd") og bygget samme dag. Logikken står i `assets/fejl.js`, testen i `tools/fejl.test.mjs`.

## Problemet
Træneren gemmer kun profil, variant og senest trænet. En forkert besvaret opgave kommer kun igen ved et tilfælde.

## Forslaget
1. **Hvad der huskes:** opgavetypen, ikke hånden: træner + situation + rigtigt svar. Gentagelsen viser en **ny hånd** af samme type, så man øver reglen og ikke husker kortene. Har typen kun én hånd, vises den igen.
2. **Hvornår:** forkert → igen efter 1 dag. Rigtigt, når den er forfalden → efter 3 dage, næste gang efter 7 dage, og tredje gang fjernes den. Forkert igen → forfra. Rigtigt med 💡 rykker ikke. Svar før forfald rykker ikke. Dagen skifter kl. 04 (som i Fordelingstræneren).
3. **I en almindelig runde:** højst 4 af de 8 opgaver er gentagelser (ældste forfaldne først). De får mærket "Gentagelse" med dagen for fejlen.
4. **Efter runden:** knappen "Prøv de N igen nu" giver nye hænder af de forkerte typer. Den flytter ikke forfaldsdatoen.
5. **På Træn-forsiden:** feltet "Dine fejl" med antal forfaldne på tværs af trænere og en runde på højst 8 (`traener.html?k=fejl`, bygget på den blandede runde). Feltet skjules, når intet er forfaldent. "Glem mine fejl" sletter listen.
6. **Lagring:** kun i browseren (`localStorage`, nøglen `fejl:v1`), højst 300 typer. Intet sendes. Ulæselige data eller ingen lagring: træneren virker som i dag.

## Ikke med i første udgave
- Bonusspørgsmålet (det handler om situationen og kan komme senere).
- `markering.html`, `multi-svar-traener.html` og modspilsaftalerne.
- Synkronisering mellem telefon og pc (kræver login).

## Kritisk gennemgang
- **Ny hånd, ikke samme:** valgt, fordi forsøg viser bedre overførsel med skiftende eksempler end med samme eksempel. Forsøgene handlede ikke om bridge.
- **1, 3 og 7 dage** er vores valg, ikke et forskningstal. Kilderne støtter kun princippet: forkerte tilbage til start, længere mellemrum ved rigtige, og flere gentagelser på forskellige dage.
- **Typerne er få nok:** 81 trænere har 4.293 typer (median 24 pr. træner). 382 typer har under 3 hænder, og der kan hånden gå igen.
- **Stabilt ved nye puljer:** nøglen afhænger ikke af hænderne. Ændres reglen, så typen ikke findes længere, slettes posten.
- **Profiler:** et andet rigtigt svar er en anden type. Typer, der ikke findes i den valgte profil, venter.
- **Markeringsopgaver i blandede doblinger:** typen er træner + situation + slags (giv eller læs).
- **Risiko:** ryddes browserens data, er listen væk. iPhone kan selv slette lagring for sider, der ikke har været besøgt længe.

## Tjek
Logikken i `assets/fejl.js` med `node --test`: forfald, oprykning, loft, ødelagte data, ukendt type, profil. Tekster på dansk og engelsk. CSP (`node tools/csp.mjs --skriv`), innerHTML-basislinje, `tjek_bydeform.py`, `tjek_fagord.py`, `tjek_sidefod.mjs`, layout ved 320/390/1280 px. Sitets tekst om privatliv tjekkes og rettes, hvis den opremser, hvad der gemmes.

## Læste kilder
- [Leitner system, Wikipedia](https://en.wikipedia.org/wiki/Leitner_system)
- [Successive relearning (Dunlosky m.fl.)](https://www.unh.edu/teaching-learning-resource-hub/sites/default/files/media/2023-06/itow-successive-relearning-dunlosky-greve-badali-wissman-rawson.pdf)
- [Butler m.fl.: skiftende eksempler og overførsel](https://scholars.duke.edu/publication/1292911) (resumé)
