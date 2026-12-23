# SPEC: Det lille systemkort i rigtig størrelse (22. december 2026)

Frank sendte et billede af DBf's lille systemkort (inderside, to kort pr. A4) og bad om skabelonen i løsningen i det rigtige mål.

## Valg

- **Egen tegning, ikke DBf's fil.** Sitet er åbent for alle, og der er ikke fundet vilkår, der tillader at lægge DBf's blanket eller logo op. Kortet tegnes derfor af `systembygger/app.js` efter målene og rubrikkerne i `systembygger/dbf.js`, uden logo og uden DBf's blanketnummer. Siden siger, at det ikke er DBf's egen blanket.
- **Mål:** taget fra DBf's blanket (A4, 595 × 842 punkt; kortet ca. 15 × 12 cm, to ens kort). Udskrift uden margin i 100 %.
- **Tekst:** hver celle får de udfyldte rubrikker, der hører til; gentagelser skrives én gang. Skriften går fra 7,5 ned til 4,5 punkt. Kan teksten stadig ikke være der, eller har en udfyldt rubrik ingen plads, står det over kortet.
- Skabelonernes rubriktekster er korte og gentager ikke valgenes tekster.
- Kun indersiden. Bluff krydses af i hånden. ♥ og ♦ er røde.

## Åbne punkter

- Vejledningen siger, at kortets format ikke må ændres. Om en egen tegning godtages i en turnering, er ikke afklaret; et skriftligt ja fra DBf ville også tillade deres egen blanket.

## Accepttest

`node --test tools/systembygger.test.mjs`; udskrift til PDF giver én A4-side; ingen vandret scroll ved 320, 390 og 1280 px.

## Udfyldt som et håndskrevet DBf-kort (Franks eksempel 23. december 2026)

- Parret skriver selv navne (a og b); de gemmes kun i browseren. Medlemsnumrene står på deres egen linje.
- 1♥ og 1♠ har hver sin åbningslinje (to og én). Svarene på de to majorer deler tre linjer.
- En celle over flere linjer får aftalerne fordelt linje for linje (6–7,5 pt). Er der for meget, samles linjerne til ét felt.
- Udspil: i hver kombination markeres kortet under Udfyld → Udspil, og det understreges på kortet.
