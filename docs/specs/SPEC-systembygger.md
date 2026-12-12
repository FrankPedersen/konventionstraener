# SPEC-systembygger

12. december 2026 · Frank. Status: **under bygning, fase 1** (gren `systembygger`, før: `v-foer-systembygger`). Planen med alle faser og begrundelser ligger i `_lab/systembygger/PLAN-systembygger.md`.

**Systembygger** er en side uden login og cookies, hvor et par beskriver sit system rubrik for rubrik, ser hvad der mangler og får det ud som dokument. Senere faser tilføjer DBf's lille og store systemkort som layouts. Siden er offentlig: der står aldrig rigtige makkernavne, kun "Spiller 1" og "Spiller 2" (skabelonerne "Makker 1" og "Makker 2").

## Afgrænsning, fase 1

| Sted | Ændring |
| --- | --- |
| `systembygger/index.html`, `app.js`, `style.css` (nye) | siden: start, guide, aftaler, alerteringer, udskrift og eksport |
| `systembygger/logik.js` (ny, ES-modul, kører i Node) | status, niveau, konflikter, validering, eksport |
| `systembygger/data/rubrikker.json` (ny) | rubrikkerne med id, DBf-overskrift, kort (lille/stort), niveau 1–5, hjælpetekst og feltlængde |
| `systembygger/data/moduler.json` (ny) | moduler med `kort`-id, træner-id, `plads`, niveau 1–5 og kort tekst til rubrikkerne |
| `systembygger/data/skabeloner/` (ny) | Makker 2 og Tomt system |
| `tools/systembygger.test.mjs` (ny) | accepttest af `logik.js` og dataene |
| `tools/tjek_systembygger_320.mjs` (ny) | ingen vandret rulning ved 320, 390 og 1280 px |
| `index.html`, `makkeraftaler.html` | indgangskort |
| `tools/topbjaelke-sider.json`, `tools/tjek_fagord.py`, `tools/tjek_bydeform.py` | siden og mappen tilføjes |
| `SYSTEM.md` | opdateres |

Ikke i fase 1: DBf-kortene som layout (fase 2–3), delingslink, sammenligning, huljæger-kobling, træning, WBF, engelsk.

## Krav

1. **Rubrikmodel.** Parrets system er et objekt `{format: "systembygger/1", navne, niveau, svar: {rubrik-id: tekst}, moduler: [id]}`. Ét felt er udfyldt, når svaret ikke er tomt efter beskæring. Svar kan være modulernes tekst eller parrets egen.
2. **Status.** `status()` giver udfyldte og samlede rubrikker, procent og tal pr. niveau 1–5 og en liste af tomme rubrikker med de vigtigste først ("Åbent forsvar-aftaler" og åbningerne). Statuslinjen vises altid på siden.
3. **Niveau.** Parrets niveau er medianen af de valgte modulers niveau, afrundet op. Advarsel, når et modul ligger mindst 3 trin over medianen.
4. **Konflikter.** Hvert modul har en `plads`; to moduler på samme plads advares ("Flannery og Multi 2♦ bruger begge 2♦").
5. **Guiden.** Spørger rubrik for rubrik, hvert svar kan springes over; kategorier fra basis til ekspert; "Vis kun mit niveau".
6. **Gem og hent.** Autogem i `localStorage` (nøgle `systembygger:v1`). Eksport og import som JSON.
7. **Import er sikker.** Kun JSON; ukendte rubrik-id'er og moduler afvises; svar længere end 2000 tegn afvises; indholdet sættes aldrig ind som HTML.
8. **Eksport.** Udskrift/PDF, Word (`.doc`, som `doc-export.js`), Markdown og HTML, alle uden rigtige navne.
9. **Alerteringer.** Bilag A samles af de valgte modulers kort (`alert`) og vises som tabel.
10. **Form.** Dansk først; husets fagord og beskrivende form; ingen vandret rulning ved 320, 390 og 1280 px; alt kan bruges med tastatur.

## Accepttest

`node --test tools/systembygger.test.mjs` og `node tools/tjek_systembygger_320.mjs --url=<egen server>` er grønne, og de øvrige tests (`tjek_fagord`, `tjek_bydeform`, `tjek_sprog`, `sprogtjek`, `tjek_sidefod`, topbjælken) er uændret grønne. Dataene dækker alle rubrikker på det lille og det store kort (231 felter) og alle moduler peger på kort, der findes.

## Afklaret

- Navnet er **Systembygger** (Franks valg 12. december 2026).
- Flere layouts, det store systemkort, statuslinje og kategorier fra basis til ekspert er ønsket (12. december 2026); layouts kommer i fase 2–3.
- Det lille kort bruges uden logo (Franks svar 10. december 2026).
- Makker 1 som skabelon venter; Åbningerne drøftes i fase 2 sammen med huljægeren (Franks svar 10. december 2026).
- Niveauerne 1–5 er mit forslag og afventer Franks godkendelse, før siden udgives.
