# Spec: Meldetræ og "Træn denne gren" (Konventionsbyggeren, trin 1)

1. januar 2027. Frank har godkendt bygning af 1a og 1b samme dag. Baggrund: Franks spec om et visuelt meldetræ; dette dækker kun trin 1.

## Mål
Brugeren kan se sine egne regler som ét træ og træne en valgt gren af det.

## Det findes allerede
`mine-konventioner.html`: regler med betingelser (`minekonv/1`), systemer (`minsystem/1`), huljæger, fil, og træning af én situation (8 opgaver). Trin 1 ændrer ikke filformatet, og gamle filer virker uændret.

## 1a. Meldetræet
- **Hvor:** en skifter "Regler | Meldetræ" på både en konvention og et system. Adresse `#k=<id>&v=trae` og `#sys=<id>&v=trae`.
- **Kilde:** træet gemmes ikke. Det udregnes af situationernes meldeforløb, hver gang det vises.
- **Noder:** én melding pr. node. Modpartens pas skjules; modpartens andre meldinger er egne noder, mærket "modparten". Hver node viser melding, "Viser"-teksten og hvem der melder (Åbner, Svarer, modparten).
- **Sammenkobling:** efter side (vi/de) og ikke efter "Dig"/"Makker", fordi konventionskortene skriver "?" fra forskellige pladser.
- **Manglende led:** findes der en situation, men ingen regel for en melding på vejen, vises noden som "ikke beskrevet".
- **System:** samme forløb i flere konventioner bliver én node. Øverste konvention vinder, som i huljægeren, og konventionens navn står på noden. Har flere konventioner samme melding med forskellig tekst eller forskellige betingelser, mærkes noden "<navn> overstyres af <navn>", og noderne nedenunder, der kommer fra den overstyrede, mærkes "fra <navn>, som overstyres af <navn>".
- **Mærker:** "uden betingelser" (kan ikke trænes); "kunstig uden svar" (kunstig melding uden fortsættelse). Slutmeldinger får intet mærke.
- **Betjening:** grene foldes ud og ind (to niveauer er åbne fra start), "Vis kun denne gren" med sti tilbage, og søgning i melding og tekst. Ingen zoom: træet er en indrykket liste, ikke en tegning.
- **Betingelser i detaljerne:** det, der faktisk gælder. Arvet og lokal grænse for det samme vises som ét mærke (15–17 hp og 16–17 hp bliver 16–17 hp). Kan de ikke begge holde, vises det som en fejl.
- **Detaljer:** et tryk på en node (ikke på fold-pilen) viser betingelserne, "Ret reglen" (åbner den eksisterende editor ved reglen) og "Træn denne gren". Fra 1000 px i en spalte til højre, ellers i en skuffe nedefra, så træet ikke flytter sig. Mock-up'en viser endnu den gamle udgave under noden.
- **Ikke i træet:** at tilføje, flytte, kopiere og slette. Det sker i editoren som i dag.

## 1b. Træn denne gren
- **Grenen** til en node er de situationer, der ligger under den. Øverst står "Træn hele træet".
- **Grenens slutning:** ligger der ingen situationer under noden, står der "Grenen slutter her, så der er intet at træne under den" i stedet for knappen.
- **Opgaver:** 8 ad gangen, én melding pr. opgave. Hver situation i grenen får mindst én opgave; er der over 8, vælges 8 tilfældige situationer.
- **Skærmen:** meldeforløbet, rollen, hånden og svarknapper med situationens meldinger. Facit viser reglens tekst og betingelser og har "Se i træet".
- **Facit:** den øverste regel, der passer, som i huljægeren. I et system bruges systemets rækkefølge.
- **Kan ikke trænes:** en situation kræver mindst to regler med betingelser og forskellig melding. En regel, der gælder alle hænder (tomme betingelser), tæller med; en regel, hvor betingelserne ikke er udfyldt, tæller ikke. Situationer, der ikke kan trænes, springes over og tælles ("3 situationer i grenen kan ikke trænes endnu").
- **Intet at træne:** har grenen ingen trænbare situationer, står der i stedet for knappen linket "Tilføj betingelser i editoren for at træne denne gren".
- **Kun én mulig melding:** er alle betingelser udfyldt, men har ingen situation to forskellige meldinger, står det i stedet for linket.
- **Halvt udfyldt situation:** har den regler uden betingelser, kan facit blive forkert, fordi de springes over. Så står der "2 regler uden betingelser er ikke med".
- **Ukendt hånd:** har hånden meldt tidligere i forløbet, uden at en forudsætning er skrevet eller arvet, står der "Din tidligere melding (1NT) har ingen betingelser i træet, så hånden er delt tilfældigt" med knappen "Skriv en forudsætning". Arven er den samme som i dag (`naeste`).
- **Resultat:** antal rigtige pr. situation. Intet gemmes.

## Ikke med i trin 1
Gentagelse af fejl, deling med link, versioner, zone/plads/forhåndspas, kravstatus, redigering i træet, og at spille hele forløbet med begge hænder.

## Teknik
- `assets/mine/trae.js` (uden DOM): træet af situationerne. Test i Node.
- `assets/mine/byg.js`: `lavGrenOpgaver` oven på `lavOpgaver`, med fælles kode for systemets rækkefølge og "uden for".
- `assets/mine/side.js`: de to visninger. Dansk og engelsk, al brugertekst escapes som i dag.

## Accepttests
1. Stayman-skabelonen giver træet 1NT → 2♣ → 2♦/2♥/2♠.
2. Kopien af 2/1-grundsystemkortet samles i træer under 1♥ og 1♠, ikke i løse situationer.
3. Alle gren-opgavers facit er lig `evaluer` for hånden (1.000 frø).
4. 320, 390 og 1280 px: ingen vandret rulning, trykflader mindst 44 px, røde ♥/♦; telefontest med rigtige tryk; tilstandene føjes til `tools/maal-sider.json`.
5. Eksisterende tests for Konventionsbyggeren er uændret grønne.

## Kritisk gennemgang
1. **Træningen kræver betingelser.** Kopier fra konventionskortene har ingen. De kan ses som træ, men ikke trænes, før betingelserne er skrevet. I dag har kun egne regler og de to skabeloner (Stayman, Multi 2♦) betingelser. Det er den største begrænsning.
2. **Systembyggeren er ikke med.** Dens svar er mest tekst, så aftaler skrevet dér dukker ikke op i træet.
3. **Store systemer.** 2/1-kortet giver 58 situationer. Uden sammenfoldning og "Vis kun denne gren" bliver træet uoverskueligt på telefon.
4. **Dybe hænder kan være forkerte** uden forudsætning (se "Ukendt hånd"). Advarslen retter det ikke; arv på tværs af et systems konventioner er en mulig udvidelse.
5. **Én melding ad gangen** træner ikke hukommelsen for et helt forløb. Det kan komme senere, hvor reglerne melder makkers hånd.
6. **Krav til tastatur:** ARIA-rollen `tree` forudsætter piletast-styring. Derfor bruges almindelige indlejrede lister med fold ud-knapper.

## Kilder, læst 1. januar 2027
- [Bidding Architect](https://bridgetricks.com/bidding-architect): har system som meldetræ, flashkort over betydninger, gentagelse og deling. Siden nævner ikke opgaver med hænder delt efter egne regler.
- [BML, bridge-markup](https://pypi.org/project/bridge-markup/2.5.0/): træ ved indrykning, modpartens meldinger i parentes, første definition gælder (svarer til "øverste vinder").
- [W3C ARIA, tree view](https://w3.org/WAI/ARIA/apg/patterns/treeview): tastaturkravene i punkt 6.
- [Nielsen Norman, mobile accordions](https://www.nngroup.com/articles/mobile-accordions/): handler kun om ét niveau og afgør ikke, hvor dybt et træ kan være på telefon.

Spec'en har ingen bridgegrænser (hp, længder), der skal kildetjekkes; de kommer fra brugerens egne regler.
