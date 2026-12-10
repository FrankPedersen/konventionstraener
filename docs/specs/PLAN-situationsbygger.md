# Plan: Situation-bygger og træning i Mine konventioner

**Bygget 9. december 2026 (opgave N, fase 1 og 2 i én gren `mine-situationsbygger`).** Frank sagde "kør til N" uden at svare på de tre åbne spørgsmål nederst; svarene er derfor rådgiverens anbefalinger: "Luk hullet" udfylder kun hp-bånd og lange farver (ikke mønstret), fase 1 bygges før fase 2, og "hold i modstanderens farve" venter til fase 3 (i første version kun `stop` i en bestemt farve). Fase 3 (næste-kæder i træning, startpunkter, deling med fil/link) er ikke bygget.

9. dec. 2026 · plan, ingen kode endnu · Frank + Claude · hører under opgave N i PLAN-aabne-opgaver.md

## Kort version
Det meste af idéen findes allerede. Mine konventioner har et meldeforløb med meldeboks, regler med betingelses-mærker (hp, længde, jævn, enAf osv.), "næste runde" (`naeste`), systemer, Huljæger, gem i browseren og fil-eksport/import (JSON, `minekonv/1`). Det nye er: (1) en enklere "byg en situation"-vej ind, (2) et klik på et hul, der udfylder en ny regel, (3) træning mod egne regler (= opgave N).

## Hvad der allerede findes (tjekket i repoet)
- JS-håndgenerator med fast frø (`assets/mine/haender.js`, mulberry32) og evaluator (`regler.js`), samme betingelsessprog som `dealer/regelmotor.py`.
- Huljæger i JS (`huljaeger.js`): dækning, andel pr. regel, døde regler, overlap og huller i klasser (hp-bånd + fordelingsmønster + lange farver) med et eksempel pr. hul.
- Målt her i dag (Node 22): Staymans to situationer à 50.000 hænder på ca. 0,4 s. Arbejdet deles i bidder på 12 ms, så siden ikke låses. Ydelse er ikke et problem; en mobil er måske 3–5 gange langsommere, så højst et par sekunder.
- Hullerne beskrives allerede i almindelige håndtermer, fx "5-4-3-1 med 5 ♣ og 4 ♦, 8–10 hp".

## Vurdering af de fire trin
1. **Vælg situationen.** Gør: faste startpunkter (1NT – ?, 1♥ – 1♠ – ?, modstander åbner 1NT – ?) som knapper oven på den eksisterende meldeboks. Modpartens meldinger er faste dele af forløbet (SPEC, punkt Modparten); det bliver ved.
2. **Tilføj regel med felter.** Gør: en formular ("Hvis hånden har") med hp fra/til, længde pr. farve (rullelister ≥/=/≤ og tal) og håndtype (jævn/ujævn). Den skriver de samme mærker som i dag, så formatet ændres ikke. "Hold i modstanderens farve" kræver relative farver, som specen bevidst udelod; første version nøjes med `stop` i en valgt farve.
3. **Huljægeren live.** Ikke ved hvert tastetryk (Franks valg 1. dec.: ved "Gem og afprøv"). Nyt: knappen "Luk hullet" ved en hulklasse, som åbner formularen udfyldt med hp-båndet, mønsteret og de lange farver. Eneste forbehold: hulklassen er en præcis fordeling (5-4-3-1), og det er for snævert som regel. Formularen foreslår derfor kun hp-bånd + lange farver og lader mønsteret ligge, så den nye regel dækker flere hænder end den ene klasse.
4. **Træn.** Se næste afsnit.

## Træning mod egne regler (opgave N)
- Opgaven er: situationen og en hånd, svaret er den melding, reglerne giver. Hænderne kommer fra `delHaender` med forudsætningen; facit fra evaluatoren. Intet i `dealer/` eller `pools/` skal ændres, og der er ingen server.
- Valgmuligheder: meldingerne i situationens regler (+ Pas); eventuelt også meldinger fra forgængere i træet.
- Huller og "uden for": en hånd uden regel trækkes ikke til træning (der er intet facit); hånden vises i stedet som "din konvention har intet svar her" med en genvej til "Luk hullet". Det gør træningen til en ekstra huljæger.
- `naeste`-kæder: i v1 trænes én situation ad gangen (8 hænder i samme situation). v2: en hel kæde (1NT – 2♣ – 2♦ – ? ), hvor hånden er den samme hele vejen, og facit følger `naeste`.
- Opgave N nævner også deling med makker. En makker kan hente den samme `.json`; et link kræver enten server eller hele filen i URL'en (fragment, `#`), som går op til nogle få kB. Fil først, link i v2.

## Eksport/import
JSON findes (`minekonv/1`, "Gem som fil"/"Hent fra fil"). YAML er ikke nødvendigt for brugerne; Franks eget YAML-format (dealer/regler/*.yaml) hører til Python-motoren. Forslag: ingen YAML i v1. Hvis ønsket, kan en oversætter JSON → YAML skrives bagefter, fordi betingelsessproget er det samme.

## Mobil
Formularen stables lodret, felterne er rullelister og talfelter (ingen træk-og-slip), og knapperne ≥ 44 px. 320 px uden vandret scroll er allerede et tjek i siden og udvides til de nye dele.

## Risici
- To veje ind (chips og formular) til samme regel kan forvirre. Løsning: formularen er den eneste måde at tilføje på; mærkerne vises derefter, som i dag.
- Hul-genvejen kan føre til mange små regler. Løsning: foreslå bånd og lange farver, ikke hele mønstret, og vis dækningen før/efter.

## Foreslået faseopdeling
- **Fase 1 (M):** Formular til "Tilføj regel" og "Luk hullet"-knappen. Ingen nyt format. Accepttest: et hul fra Stayman lukkes med et klik og giver 0 % for det hul.
- **Fase 2 (M):** Træn: 8 opgaver pr. situation med facit og forklaring (reglens `viser`), "Luk hullet" ved huller. Gem-resultat lokalt.
- **Fase 3 (S):** Kæder med `naeste`, startpunkter som skabeloner, deling via fil/fragment-link.
Hver fase på sin egen gren, Sonnet; Frank godkender efter hver fase.

## Åbne spørgsmål til Frank
1. Er "Luk hullet" med bånd + lange farver (ikke hele mønstret) i orden?
2. Skal træningen vente, til fase 1 er brugt, eller bygges fase 1 og 2 i ét?
3. Er "hold i modstanderens farve" vigtig nok til at tage relative farver med nu?
