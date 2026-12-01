Franks valg er truffet 1. december 2026 ("som anbefalet", Afklaret). Session 1 (`a9fe18f`) og session 2 er gjort på grenen `mine-konventioner`; det næste er mock-up'en i rådgiverchatten og derefter session 3.

# SPEC-mine-konventioner

1. december 2026 · Frank og rådgiveren · opgave K i `PLAN-aabne-opgaver.md`. Byggeriet efter specen er opgave M.

**Mine konventioner** er et nyt spor i Konventionstræner, hvor man selv beskriver en konvention som regler, og hvor appen afprøver reglerne på tusindvis af hænder (huljægeren). Første version er bevidst lille: regelsproget, editoren, systemet og huljægeren. At træne mod egne regler og at dele med makker kommer i opgave N, og Meldebordet i opgave O. Formatet skal allerede nu kunne bære dem.

**Beslutninger, der gælder** (planens beslutning 3 og Franks valg 26. nov.): "system" er med i første version; huljægeren kører ved "Gem og afprøv", ikke ved hver ændring; Gazzilli bruges ikke som accepttest, men konventioner, der allerede findes i Konventionstræner.

## Afgrænsning

**Med i første version:**
- regelsproget (`minekonv/1`) og systemformatet (`minsystem/1`) med validering;
- en evaluator, der giver den melding, reglerne siger, for en given hånd i en given situation;
- huljægeren: huller, overlap, døde regler og dækning pr. regel på 50.000 hænder;
- siden `mine-konventioner.html`: oversigt, editor, system, huljægerens resultat, gem i browseren, eksport og import som fil;
- to skabeloner, der også er accepttestens data: Stayman og Multi 2♦ (åbningen og svaret).

**Ikke med** (senere opgaver eller senere versioner):
- træning mod egne regler og deling via link (N); Meldebordet (O);
- modpartens og makkers hænder: kun hånden, der melder, deles og vurderes; meldeforløbet er fast tekst;
- zone, relative farver ("den anden major", "din korte farve"), nøglekort og trumfdame;
- huljæger ved hver ændring;
- ændringer i `traener.html`, puljerne, `dealer/` og konventionskortene.

## Begreberne

| Begreb | Betydning |
| --- | --- |
| Konvention | En navngivet samling situationer, fx "Stayman". |
| Situation (node) | Et meldeforløb, der ender med "?", hvem der melder, og en ordnet liste regler. |
| Regel | En melding (`bud`), hvad den viser (`viser`), om den er kunstig, og betingelser. Reglerne prøves oppefra, og den første, der passer, gælder. |
| Forudsætning | Det, hånden allerede har vist med egne meldinger i forløbet. Hænder uden for forudsætningen deles ikke. Den arves fra den samme hånds sidste regel i træet (to situationer oppe via `naeste`); findes den ikke i konventionen, fx 1NT i Stayman, skrives den med hånden. |
| Uden for | Håndtyper, konventionen bevidst ikke dækker, fx "5+ i major meldes med transfer". De tæller ikke som huller, men vises for sig. |
| Hul | En hånd, der opfylder forudsætningen, ikke er "uden for" og ikke passer til nogen regel. |
| Overlap | En hånd, der passer til to eller flere regler. Den øverste vinder. |
| Død regel | En regel, som ingen af de 50.000 hænder ender ved, fordi reglerne over den tager dem alle. |
| System | En navngivet liste egne konventioner. Situationer med samme meldeforløb lægges sammen i konventionernes rækkefølge, og den øverste konvention vinder. |

## Regelsproget `minekonv/1`

En konvention er én JSON-fil (og ét objekt i browserens lager):

```json
{
 "skabelon": "minekonv/1",
 "id": "egen-stayman",
 "navn": "Stayman",
 "noter": "",
 "kilde": { "kort": "stayman" },
 "situationer": [
  {
   "id": "svar",
   "auction": [["Makker", "1NT"], ["Modstander", "Pas"], ["Dig", "?"]],
   "rolle": "Svarer",
   "forudsaetning": null,
   "udenFor": { "enten": [ { "S": [5, null] }, { "H": [5, null] }, { "hp": [16, null] } ] },
   "regler": [
    { "bud": "2♣", "viser": "Stayman", "kunstig": true, "naeste": null,
      "hvis": { "hp": [8, null], "enAf": { "farver": ["H", "S"], "laengde": [4, 4] } } },
    { "bud": "Pas", "viser": "For svag", "hvis": { "hp": [null, 7] } }
   ],
   "bevidst": []
  }
 ]
}
```

**Betingelser.** En gruppe er et objekt, hvor alle led skal holde. `{ "enten": [gruppe, …] }` holder, når mindst én gruppe holder. `{ "ikke": gruppe }` holder, når gruppen ikke holder. `null` betyder ingen grænse. Leddene i første version:

| Led | Eksempel | Betydning |
| --- | --- | --- |
| `hp` | `[8, null]` | Honnørpoint 4-3-2-1. |
| `sp` | `[10, 12]` | Hp + kortfarvepoint 5/3/1 for alle korte farver, som `sp_of` i `dealer/core.py`. |
| `S`, `H`, `D`, `C` | `[4, 4]` | Længden i farven. |
| `jaevn` | `true` | 4-3-3-3, 4-4-3-2 eller 5-3-3-2 (som `BALANCED` i `dealer/stayman.py`). `false` er alle andre. |
| `esser` | `[0, 1]` | Antal esser. |
| `kontroller` | `[3, null]` | Es = 2, konge = 1. |
| `honnoer` | `{ "farve": "H", "kort": ["E"] }` | Hånden har alle de nævnte kort i farven. |
| `toppe` | `{ "farve": "D", "af": 3, "min": 2 }` | Mindst `min` af de `af` øverste honnører (3 = E K D, 4 = også B), som `toppe` i `dealer/multi_2ru.py`. |
| `stop` | `{ "farve": "S" }` | E; K + 1 kort; D + 2 kort; B + 3 kort. |
| `enAf` | `{ "farver": ["H", "S"], "laengde": [4, null] }` | Mindst én af farverne har længden, fx "mindst én 4-farve i major". |
| `laengere` | `{ "farve": "D", "end": "C", "lige": false }` | Farven er længere end den anden (med `lige: true` mindst lige så lang). |

**Pas er en regel som alle andre.** Der findes intet underforstået pas: en hånd, der ikke passer til nogen regel, er et hul. En svag hånd skal derfor have sin egen regel, fx `{ "bud": "Pas", "hvis": { "hp": [null, 7] } }`.

Grupper kan indlejres (`enten` og `ikke` i en gruppe). Editoren viser højst to niveauer; dybere indlejring kan importeres og vises som tekst.

**Modparten.** Modpartens meldinger er faste dele af meldeforløbet, fx `1NT – (2♥) – ?` eller `2♦ – (X) – ?`, og en situation med indmelding er bare en anden situation med sit eget forløb. Modparten vælger aldrig selv at melde ind, og modpartens hænder deles ikke.

**Meldetræet.** En regel kan pege på den næste situation i træet med `naeste`; det er normalt makkers tur. Valideringen tjekker, at den situations meldeforløb er det forrige forløb, hvor "?" er erstattet af reglens melding, efterfulgt af modpartens melding (pas eller en fast melding) og en ny "?", og at Dig og Makker har byttet plads. Forudsætningen i en situation arves fra den samme hånds regel to situationer oppe (Begreberne). Editoren laver det selv med "+ Næste runde".

**Validering** (`assets/mine/format.js`) afviser med en dansk og en engelsk fejltekst: ukendt `skabelon`; manglende eller dobbelt `id`; ulovlig melding; melding, der ikke er højere end den sidste i forløbet; to regler med samme melding i én situation; ukendt led; grænser med min over max; `naeste` til en situation, der ikke findes eller ikke følger forløbet; et meldeforløb uden "?" til sidst.

**Kopiér fra konventionskort.** Et kort i `data/kort/` giver en konvention med kortets `situation` og hver `fortsaettelser` som situationer og hver melding som en regel med `bud` og `viser`, men uden betingelser. Huljægeren viser så 100 % huller, indtil betingelserne er skrevet ind. `kilde.kort` husker, hvilket kort der blev kopieret.

## Huljægeren

**Hænderne.** 50.000 hænder à 13 tilfældige kort af 52 med en fast frøværdi (mulberry32 som i Fordelingstræneren), så samme regler giver samme resultat, og en rettelse afprøves på de samme hænder som før. Frøet står i resultatet. Hænder uden for forudsætningen springes over og trækkes om, højst 1.000.000 forsøg. Nås grænsen, afprøves de hænder, der er fundet, og resultatet siger det som oplysning, fx "Afprøvet på 48.800 hænder (forudsætningen er snæver)". En advarsel vises først under 10.000 hænder. Makkers og modpartens kort ignoreres (Afgrænsning).

**Resultatet pr. situation:**
1. **Dækning:** andelen, der har en melding, er hul og er "uden for".
2. **Pr. regel:** andelen, der ender ved reglen. 0 % er en død regel med navnet på de regler over den, der tager hænderne.
3. **Huller i klasser:** hullerne grupperes efter hp-bånd (0–4, 5–7, 8–10, 11–12, 13–15, 16–18, 19+) og fordelingsmønster med de lange farver nævnt (fx "5-4-2-2 med 5 ♦ og 4 ♣"). De fem største klasser vises med andel og et eksempel; resten samles i "andre".
4. **Overlap:** for hvert par regler, der begge passer: andelen og et eksempel og hvilken der vinder.
5. **Bevidst:** et hul i en klasse eller et overlap kan markeres som bevidst (`bevidst` i situationen) og vises derefter nederst i en lukket liste.

**System.** Køres huljægeren på et system, lægges situationer med samme meldeforløb sammen i konventionernes rækkefølge: alle regler fra den øverste konvention i systemet kommer før reglerne fra den næste, så den øverste vinder, når to konventioner passer til samme hånd. Hver konventions "uden for" gælder kun dens egne regler: en hånd, der er uden for i den øverste konvention, går videre til den næste, og en hånd, som én konvention har "uden for", men som en anden dækker, er dækket. En hånd, som er "uden for" i alle, vises som "uden for dit system". Overlap mellem regler fra to konventioner nævner begge konventioners navn.

**Ydelse.** 50.000 hænder for én situation tager under 2 s i Node 22 på Franks computer. Arbejdet kører uden at låse siden (opdelt i bidder eller i en worker).

## Siden `mine-konventioner.html`

- **Oversigt:** egne konventioner og systemer som kort med "Ny konvention", "Kopiér fra konventionskort", "Kopiér skabelon" (Stayman og Multi 2♦), "Nyt system", "Gem som fil" og "Hent fra fil".
- **Editor:** navn og noter; situationerne som en liste; pr. situation meldeforløbet (meldeboks som i træneren), rolle, forudsætning, "Uden for" og reglerne med op/ned, "+ Tilføj regel", "+ Næste runde" og betingelserne som chips ("+ hp", "+ længde", "+ jævn", "+ esser", "+ kontroller", "+ honnør", "+ toppe", "+ stop", "+ længere end", "+ enten … eller", "+ ikke").
- **Gem og afprøv:** gemmer og kører huljægeren for alle situationer; resultatet vises under editoren og kan foldes sammen pr. situation.
- **System:** navn og en ordnet liste med egne konventioner; "Afprøv systemet".
- **Lagring:** `localStorage`-nøglen `mine-konventioner:v1` med `{ "konventioner": [...], "systemer": [...] }`. Læsning og skrivning står i `try/catch`; uden lager virker siden for den åbne fane og siger det. "Gem som fil" giver én JSON-fil med begge dele; "Hent fra fil" validerer og spørger ved samme `id`.
- **Sprog:** siden følger `assets/lang.js` (dansk og engelsk). Brugerens egne tekster oversættes ikke.
- **Indgang:** et kort på Konventionstræners forside (`index.html`) og et link fra "Mine makkeraftaler"; brødkrummen er "Konventionstræner › Mine konventioner". Siden er for alle besøgende, ikke kun Franks makkerskaber (Afklaret, punkt 12).
- **Info-boksen** "ⓘ Sådan bruges Mine konventioner" står øverst på oversigten med fem punkter og en linje om lagringen; den er åben ved første besøg og derefter lukket, og valget huskes i `localStorage` (`mine-konventioner:info`). Editoren har en kortere boks, "ⓘ Sådan bruges editoren", der er lukket fra start. Teksterne er Franks; mock-up'ens tekster er rådgiverens forslag (Afklaret, punkt 13).
- **Layoutet** følger mock-up'en i `docs/specs/design/mine-konventioner/` (Afklaret, punkt 14).
- **Opbygning:** siden bruger `assets/site.css`, topbjælken og `assets/footer.js` som de andre sider. Logikken står i `assets/mine/` som ES-moduler, der også kan køres i Node: `format.js`, `regler.js` (evaluator), `haender.js` (deling og frø), `huljaeger.js` og `side.js`. Skabelonerne står i `data/mine-skabeloner/`.

## Accepttest

Accepttestene skrives først og skal være røde, før byggeriet begynder. `python3 tools/tjek_mine_konventioner.py` kører 1–7 (den kalder Node for JS-delen); `node tools/tjek_mine_konventioner_side.mjs` kører 8.

1. **Formatet:** `data/mine-skabeloner/stayman.json` og `multi-2ru.json` validerer; ni ugyldige filer i `tools/fixtures/mine/` (én pr. fejltype under Validering) afvises med den forventede fejl.
2. **Evaluatoren mod puljerne:** for hver hånd i `pools/stayman.json` (begge situationer) og i `pools/multi-2ru.json` (situationerne `aabning` og `svar`) giver skabelonen samme melding som `correct`. 100 %, ingen undtagelser.
3. **Evaluatoren mod Python på tilfældige hænder:** 50.000 hænder med frøet 20261201 for de fire situationer. Hvor klassifikatoren i `dealer/stayman.py` og `dealer/multi_2ru.py` giver en melding, giver skabelonen den samme. Hvor klassifikatoren giver `None`, giver skabelonen "hul" eller "uden for".
4. **Huljægeren finder de kendte huller:** i Stayman-svaret er hullerne netop de ujævne hænder uden 4-farve i major inden for klassifikatorens grænser, og i Multi-svaret netop hænderne med to lige lange minorer, der begge opfylder 3♣/3♦-reglen. Andelene regnes uafhængigt i Python på de samme hænder og skal være ens.
5. **Overlap og døde regler:** `tools/fixtures/mine/overlap.json` (svar på 1NT med Stayman over overføringerne og en 3NT-regel, som reglerne over tager helt) giver de overlap og den døde regel, som en uafhængig optælling i Python giver, med samme andele.
6. **Systemet:** et system med `tools/fixtures/mine/stayman-54.json` (Stayman uden "uden for 5+ i major", som mange spiller med 5-4 i majorerne) og `tools/fixtures/mine/egen-transfer.json` (som transferkortet) lægger svarsituationen sammen; en hånd med 5♠, 4♥ og 8+ hp passer til både 2♣ og 2♥, overlappet nævner begge konventioners navn, den øverste konvention vinder, og når rækkefølgen byttes om, vinder den anden. Et system med skabelonen `stayman.json` og `egen-transfer.json` viser, at 5+ i major ikke længere er "uden for".
7. **Hulklasserne og ydelsen:** den største hulklasse i Stayman-svaret og dens andel er som i Python; 50.000 hænder i Multi-svaret tager under 2 s i Node.
8. **Siden i Chrome** (headless som de andre `.mjs`-tjek): "Kopiér fra konventionskort" med `stayman` giver situationerne og meldingerne fra kortet; betingelser kan sættes på og "Gem og afprøv" viser huljægerens resultat; en genindlæsning beholder konventionen; "Gem som fil" og "Hent fra fil" giver samme JSON; et system kan oprettes og afprøves; ingen vandret scroll ved 320, 390 og 1280 px, åben og lukket, på dansk og engelsk; kortet på `index.html` og linket på `makkeraftaler.html` fører til siden; info-boksen er åben ved første besøg og lukket efter en genindlæsning, når den er lukket.
9. **Det eksisterende er uændret:** `tjek_konventionskort.py`, `tjek_fagord.py`, `tjek_bydeform.py`, `tjek_sprog.py` og `tjek_sidefod.mjs` (med den nye side i `SIDER`) er grønne, og `pools/`, `dealer/`, `data/kort/` og `traener.html` er uændrede mod tagget. Ændrer indgangen en side med pixeltest, gælder Overdragelsens regel om siden før fra commit H.

## Trin

Tag `v-foer-mine-konventioner` på `main` og grenen `mine-konventioner`. Hver session i en frisk Claude Code-session med denne spec; tokenforbruget i fire tal under Afklaret.

| Session | Model | Indhold |
| --- | --- | --- |
| 1 | Opus, high | Skabelonerne `stayman.json` og `multi-2ru.json` skrives ud fra `dealer/` (bridgen), fixtures og accepttest 1–7 og 9. Røde, fordi `assets/mine/` ikke findes. "Tekster til gennemgang" med skabelonernes `viser`. |
| 2 | Opus, high | `format.js`, `regler.js`, `haender.js` og `huljaeger.js`. Accepttest 1–7 grønne. |
| – | Rådgiverchatten | Mock-up af siden; Frank vælger (som ved Modspil v2). Kopien i `docs/specs/design/mine-konventioner/`. |
| 3 | Opus, high | Accepttest 8 først (rød), derefter siden efter mock-up'en. |
| 4 | Sonnet, medium | Hele suiten, sprog- og stavekontrol, skærmbilleder ved 320, 390 og 1280 px, `SYSTEM.md` og README. Stop før fletning. |
| Afslutning | Sonnet, medium | Efter Franks "godkendt": flet, push, live-tjek, arkivér specen, slet grenen. |

## Afklaret

Åbne valg til Frank (rådgiverens anbefaling står først):

1. **Accepttestens konventioner:** Stayman (svar og åbners svar) og Multi 2♦ (åbningen og svaret). Stayman er enkel, Multi kræver "enten … eller", "ikke", "længere end" og "toppe", og dens kendte hul (lige lange minorer) prøver huljægeren.
2. **Leddene i første version:** som i tabellen. Zone, relative farver og nøglekort venter.
3. **Indgangen:** et kort øverst på "Mine makkeraftaler" og en linje i `viden/` eller på forsiden af Konventionstræner? Anbefaling: kun "Mine makkeraftaler" i første version, så topbjælken, sidefoden og pixeltestene er uændrede.
4. **Hulklasserne:** hp-bånd og fordelingsmønster som ovenfor.
5. **Mock-up før session 3:** ja.
6. **Navnet:** "Mine konventioner" (engelsk "My conventions").

Præciseret 1. dec. efter Franks anden rådgivers gennemlæsning: pas er en regel som alle andre (intet underforstået pas); den øverste konvention i et system vinder; 50.000 hænder i stedet for 10.000; leddet `enAf`; modpartens meldinger er faste dele af forløbet, og modparten melder aldrig selv ind.

### Franks valg (1. december 2026)

Frank svarede "som anbefalet" på punkt 1–6 ovenfor og på rådgiverens svar på session 1's spørgsmål:

1. Accepttesten bruger Stayman og Multi 2♦ (åbningen og svaret).
2. Leddene som i tabellen, med `enAf`; zone, relative farver og nøglekort venter.
3. Indgangen er kun et kort på "Mine makkeraftaler"; topbjælken og sidefoden ændres ikke.
4. Hulklasserne efter hp-bånd og fordelingsmønster.
5. Mock-up i rådgiverchatten før session 3.
6. Navnet er "Mine konventioner" (engelsk "My conventions").
7. **`naeste`** (session 1, punkt 2): peger på den næste situation i træet, normalt makkers; reglen står under Meldetræet. Forudsætningen arves fra den samme hånds regel to situationer oppe og skrives ellers med hånden. Stayman-skabelonen bruger `naeste` fra 2♣ til åbners svar (åbners forudsætning 15–17 og jævn skrives med hånden). Accepttest 1 får en ugyldig fil, hvor `naeste` peger på en situation, der findes, men hvis forløb ikke følger.
8. **Grænsen på 1.000.000 forsøg** (punkt 7) bliver; teksten er en oplysning, ikke en fejl, og en advarsel vises først under 10.000 hænder.
9. **"Uden for" prøves før reglerne** (punkt 1): som session 1 har bygget det. Et manglende `hvis` (`null`) betyder "ikke udfyldt" og passer ingen hånd; `hvis: {}` passer alle hænder og bruges til en sidste regel for resten (fx Multis 2♥). Editoren viser en regel uden `hvis` som "mangler betingelser".
10. **Multi-åbningens huller** (punkt 3): bevidst; de er kortets åbne spørgsmål.
11. **Systemtesten** (punkt 5): `egen-transfer.json` føres tilbage til transferkortet, og overlappet i accepttest 6 kommer fra den nye fixture `stayman-54.json` (se accepttesten). Session 2 retter skabelonen, fixtures og testen efter punkt 7 og 11, før modulerne bygges, og testene skal være røde igen, før byggeriet begynder.

**Franks valg efter mock-up'en (1. december 2026):**

12. **For alle på sitet:** punkt 3 er ændret. Indgangen er et kort på Konventionstræners forside og et link fra "Mine makkeraftaler"; brødkrummen er "Konventionstræner › Mine konventioner". Topbjælken og sidefoden ændres stadig ikke.
13. **Info-boksen:** som i mock-up'en, åben ved første besøg og derefter lukket (huskes i browseren); en kortere, lukket boks i editoren. Teksterne står i "Tekster til gennemgang" i session 3, og Frank godkender dem før fletning.
14. **Layoutet som mock-up'en** ("Mine konventioner – mockup", Claude-artefakt; kopien i `docs/specs/design/mine-konventioner/`): editor og huljægerens resultat på samme side med resultatet under editoren; situationerne i en liste til venstre (over editoren på en smal skærm); betingelserne som mærker med "+ hp", "+ længde" osv.; "Hænder pr. regel" som søjler under resultatet, uden procenter i editoren.

### Session 1 (1. december 2026, Opus)

Bygget på grenen `mine-konventioner` (før: tagget `v-foer-mine-konventioner` på `322da71`): `data/mine-skabeloner/stayman.json` og `multi-2ru.json`, de ni ugyldige filer og `overlap.json` og `egen-transfer.json` i `tools/fixtures/mine/` og accepttest 1–7 og 9 i `tools/tjek_mine_konventioner.py` med Node-delen `tools/tjek_mine_konventioner.mjs`.

**Status: rød som ventet.** `python3 tools/tjek_mine_konventioner.py` giver 1–7 røde ("assets/mine/ mangler format.js, regler.js, haender.js, huljaeger.js") og 9 rød, alene fordi `mine-konventioner.html` ikke står i `SIDER` i `tools/tjek_sidefod.mjs`; resten af 9 er grønt. Testens egne Python-dele er grønne: skabelonerne validerer, de ni ugyldige filer giver hver netop deres fejl, og skabelonerne giver puljernes `correct` og klassifikatorernes melding på 50.000 hænder i hver af de fire situationer. Testlogikken er prøvet mod en midlertidig attrap af JS-delen, som ikke er i repoet: med en evaluator efter kontrakten er 1–7 grønne, og med reglerne prøvet før "uden for" er punkt 3 rødt. `python3 tools/tjek_mine_konventioner.py 3 4` kører kun de nævnte punkter.

#### Tekster til gennemgang

Skabelonernes `viser`. Kilden er konventionskortet (`data/kort/`) eller klassifikatoren i `dealer/`; mine egne begrundelser er markeret "(tilføjelse)". "Hvornår" er reglens betingelser sagt med ord.

| Skabelon og situation | Melding | Viser | Hvornår | Kilde |
| --- | --- | --- | --- | --- |
| Stayman, svar (1NT – pas – ?) | Pas | For svag til Stayman | 0–7 hp med en 4-farve i major eller jævn | kortet |
| | 2♣ | Stayman: mindst én 4-farve i major | 8+ hp og en 4-farve i major | kortet |
| | 2NT | Jævn uden 4-farve i major, naturlig invit | 8–9 hp, jævn, højst 3 i hver major | kortet |
| | 3NT | Jævn uden 4-farve i major, slutmelding | 10–15 hp, jævn, højst 3 i hver major | kortet (10+ hp), `dealer/stayman.py` (10–15) |
| | uden for | – | 5+ i en major, 6+ i en minor, en renonce eller 16+ hp | `dealer/stayman.py` |
| Stayman, åbners svar (1NT – pas – 2♣ – pas – ?); forudsætning 15–17 hp og jævn | 2♦ | Ingen 4-farve i major | højst 3 i hver major | kortet |
| | 2♥ | 4 eller 5 hjerter – med begge majorer meldes 2♥ først | 4+ hjerter | kortet |
| | 2♠ | 4 eller 5 spar, ikke 4 hjerter | 4+ spar og højst 3 hjerter | kortet |
| Multi 2♦, åbning (?) | Pas | Seksfarve i major, men under 5 hp: for svag til Multi 2♦ | 0–4 hp | `dealer/multi_2ru.py`, omskrevet |
| | 1♥ | Seksfarve i hjerter og 11–15 hp: for stærk til Multi 2♦ | 6 hjerter og 11–15 hp | `dealer/multi_2ru.py` |
| | 1♠ | Seksfarve i spar og 11–15 hp: for stærk til Multi 2♦ | 6 spar og 11–15 hp | `dealer/multi_2ru.py` |
| | 2♦ | Seksfarve i hjerter eller spar. Ingen firfarve i den anden major og højst ét es. | 5–10 hp, højst ét es, 6 i en major og højst 3 i den anden | kortet |
| | uden for | – | ingen seksfarve i major, seksfarve i begge majorer eller 16+ hp | `dealer/multi_2ru.py`; at 5–10 hp med to esser eller en firfarve i den anden major er huller og ikke uden for (tilføjelse, punkt 3 nedenfor) |
| Multi 2♦, svar (2♦ – pas – ?); prøves i denne rækkefølge | 4♥ / 4♠ | Egen farve, og åbner passer | 7+ i majoren med 2 af de 3 øverste og 10+ hp | kortet |
| | 3♣ / 3♦ | Egen farve, krav | 6+ i minoren med 2 af de 3 øverste, 13+ hp og ikke 3+ i begge majorer; med to gode minorer den længste | kortet |
| | 2NT | Spørger om styrken | 16+ hp, ikke hullet | kortet |
| | 4♦ | Åbner melder sin farve | 3+ i begge majorer og 13–15 hp | kortet |
| | 2♠ | Invit med hjerter: åbner passer med spar | 3+ hjerter og 11–12 hp | kortet |
| | 3♠ | Pas eller ret: spærremelding i makkers farve | 4+ i begge majorer og 6–10 hp | kortet |
| | 3♥ | Pas eller ret: spærremelding i makkers farve | 3+ i begge majorer og 6–10 hp | kortet |
| | 2♥ | Søger farven (pas eller ret): åbner passer med hjerter og melder 2♠ med spar | resten under 16 hp, ikke hullet | kortet |

Tallene i Multi-svarets regler er grænserne under "Grænser, som kilderne ikke giver tal for" i `dealer/multi_2ru.py`.

**Noter** (feltet `noter`):
- Stayman: "1NT er 15–17 hp og kan rumme en 5-farve i major. Stayman kræver 8+ hp, og 3NT er 10–15 hp. Med begge majorer svarer åbner 2♥. Svarers hænder med 5+ i major (transfer), 6+ i minor, en renonce eller 16+ hp er uden for." (`dealer/stayman.py`) "En ujævn hånd uden 4-farve i major har ingen melding her og står som hul." (tilføjelse)
- Multi 2♦: "2♦ viser en seksfarve i hjerter eller spar, 5–10 hp, ingen firfarve i den anden major og højst ét es (Jyderup Bridgeklubs ark). Svarets regler prøves oppefra i samme rækkefølge som i træneren: 4♥/4♠, 3♣/3♦, 2NT, 4♦, 2♠, 3♠, 3♥ og til sidst 2♥. Tallene i svarets regler er trænerens grænser, hvor kilderne ikke giver tal. 4♣ og 3NT som svar er ikke med." (`dealer/multi_2ru.py`) "Åbningshænder med 5–10 hp og to esser eller en firfarve i den anden major står som huller (kortets åbne spørgsmål), og det samme gør svarhænder med to lige lange gode minorer og 13+ hp." (tilføjelse)

**Kunstig** (tilføjelse; kortet nævner kun, at Multi 2♦ alerteres): `kunstig: true` på Staymans 2♣, åbners 2♦, Multi 2♦ og svarene 2NT, 4♦, 2♠ og 2♥; de øvrige er naturlige.

**Dækning på testens egne 50.000 hænder** (Python, frø 20261201; huljægeren deler sine egne hænder, så dens tal bliver lidt anderledes): Stayman-svaret 45,6 % melding, 4,0 % huller og 50,4 % uden for, og den største hulklasse er 8–10 hp, 5-4-3-1 med 5 ♦ og 4 ♣ (0,29 %). Åbners svar 48.780 hænder (grænsen nået, punkt 7 nedenfor) og ingen huller. Multi-åbningen 6,8 % melding, 0,8 % huller og 92,3 % uden for. Multi-svaret 0,01 % huller (fem hænder, alle 6-6 i minorerne) og intet uden for.

#### Det, session 1 har måttet afgøre

1. **"Uden for" prøves før reglerne.** En hånd, der er uden for, får ingen melding, selv om en regel passer. Specens eksempel har 5+ i major under `udenFor` og ikke i 2♣-reglen, og kun sådan giver skabelonen klassifikatorens svar. I et system gælder hver konventions `udenFor` kun dens egne regler. `forudsaetning: null` holder altid, `udenFor: null` rammer ingen hånd, og en regel med `hvis: null` passer ingen hånd, så "Kopiér fra konventionskort" giver 100 % huller som i specen; `{}` holder altid.
2. **`naeste` er `null` i begge skabeloner.** Specens regel for `naeste` (forrige forløb + reglens melding + pas + ny "?") giver en situation, hvor det er makkers tur, mens forudsætningen i en situation nået via `naeste` skal være reglens betingelser, altså samme hånd. Åbners svar på 2♣ og Multi-svaret vurderer en anden hånd end situationen før, så de har hver sin forudsætning i stedet. Før session 2 skal det afklares, hvad valideringen af `naeste` præcis tjekker; `ugyldig-naeste.json` tester kun en situation, der ikke findes.
3. **Hvor klassifikatoren giver None: uden for eller hul.** Stayman-svaret: klassifikatorens grænser (5+ i major, 6+ i minor, renonce, 16+ hp) er uden for, og de ujævne hænder uden 4-farve i major er huller (accepttest 4), også de svage, fordi klassifikatoren ikke melder pas med dem. Pas-reglen dækker derfor kun 0–7 hp med en 4-farve i major eller en jævn hånd. Multi-åbningen: ingen seksfarve i major, seksfarve i begge majorer og 16+ hp er uden for, mens 5–10 hp med to esser eller 4+ i den anden major er huller, fordi kortet har dem som åbent spørgsmål. Multi-svaret har intet uden for.
4. **Multi-svarets 2NT og 2♥ udelukker hullet med `ikke`.** Klassifikatoren stopper ved to lige lange gode minorer og giver None; uden `ikke` ville 2NT (16+ hp) og 2♥ (resten) tage hænderne.
5. **Ét led af hver slags pr. gruppe.** En JSON-gruppe kan ikke have to `toppe`, så "begge minorer gode" står som `toppe` plus en `enten` med ét alternativ. Et led `og` (en liste grupper, der alle skal holde) ville gøre det pænere; skabelonerne virker uden.
6. **Testens kontrakt med modulerne** står øverst i `tools/tjek_mine_konventioner.py`: funktionerne (`valider`, `evaluer`, `delHaender`, `afproev`, `afproevSystem`), udfaldene (`forudsaetning`, `udenFor`, `melding`, `hul`), fejlkoderne (`skabelon`, `id`, `melding`, `ikke-hoejere`, `samme-melding`, `ukendt-led`, `graenser`, `naeste`, `uden-spoergsmaal`) og resultatets felter. Systemformatet er `{ "skabelon": "minsystem/1", "id", "navn", "konventioner": [id, …] }`. I hulklasserne er de lange farver dem med 4+ kort; alle andele er af alle situationens hænder; overlap tælles kun for hænder, der ikke er uden for.
7. **Grænsen på 1.000.000 forsøg nås i åbners svar på Stayman.** 15–17 hp og jævn er ca. 4,9 % af hænderne, så 50.000 hænder kræver i snit ca. 1.027.000 forsøg, og huljægeren får ca. 48.800 hænder og siger, at grænsen er nået. Testen kræver kun, at resultatet siger det. Frank vælger, om det er i orden, eller om grænsen skal hæves (fx til 2.000.000).
8. **`egen-transfer.json`:** 2♠ er både 6+ klør og den jævne invit med 8–9 hp (transferkortet har kun klør). Med Stayman-skabelonens `udenFor` har en ren transferkonvention ingen hænder fælles med Stayman, og accepttest 6 kræver et overlap mellem dem.
9. **Skabelonernes `id` og sprog:** `egen-stayman` (som i specens eksempel) og `egen-multi-2ru`. `viser` og `noter` er kun på dansk: de bliver brugerens egne tekster, når de kopieres, og de oversættes ikke.
10. **Multi-hullet er sjældent:** ca. 0,01 % af hænderne, så accepttest 4 tjekker det også med fem konstruerede hænder omkring hullet.
11. **Specen står stadig som udkast** med Afklaret 1–6 som åbne valg. Session 1 følger anbefalingerne i 1, 2 og 4, som er dem, den bygger på; 3, 5 og 6 rører ikke session 1. Accepttest 9's regel om sider med pixeltest kan først tjekkes, når indgangen (punkt 3) er valgt.
12. Kørt med Python 3.14 og Node 24 (specen nævner Node 22). Sprogtestene læser kun filer, git kender, så skabelonerne er tjekket med `tjek_fagord.py`, `tjek_bydeform.py` og `tjek_sprog.py`, efter de var lagt i git.

**Tokenforbrug i session 1** (36 svar, 18:12–18:36 UTC, målt før den sidste commit): nye input 74 · skrevet til cachen 222.376 · læst fra cachen 5.829.011 · output 139.181; i alt 6.190.642.

### Session 2 (1. december 2026, Opus)

Bygget på grenen `mine-konventioner`. Trin 1 (`26a461a`, røde): Stayman-skabelonens 2♣ peger på åbners svar med `naeste`, `tools/fixtures/mine/ugyldig-naeste-forloeb.json` (en `naeste`, hvis forløb ikke følger), `egen-transfer.json` som transferkortet, den nye `stayman-54.json` og accepttest 1 og 6 efter punkt 7 og 11. Trin 2: `assets/mine/format.js`, `regler.js`, `haender.js` og `huljaeger.js` efter kontrakten øverst i `tools/tjek_mine_konventioner.py` og enhedstesten `tools/mine_konventioner.test.mjs`.

**Status:** `python3 tools/tjek_mine_konventioner.py` giver 1–7 grønne og 9 rød alene på `SIDER` ("mine-konventioner.html står ikke i SIDER i tools/tjek_sidefod.mjs"); resten af 9 er grønt. `node --test tools/mine_konventioner.test.mjs` er grøn (9 tests), og `tjek_konventionskort.py`, `tjek_fagord.py`, `tjek_bydeform.py` og `tjek_sprog.py` er grønne med modulerne i git. Prøvet modsat: med rækkefølgen i systemet vendt om i `afproevSystem` er accepttest 6 rød.

**Ydelsen i Node** (Node 24.18 på Franks computer; specen nævner Node 22). 50.000 hænder pr. situation med frøet 20261201, median af fem kørsler med `afproev` på én situation ad gangen:

| Situation | Tid | Hænder / forsøg | Melding · hul · uden for |
| --- | --- | --- | --- |
| Stayman, svar | 30 ms | 50.000 / 50.000 | 45,1 % · 4,0 % · 50,8 % |
| Stayman, åbners svar | 267 ms | 48.826 / 1.000.000 (grænsen nået) | 100 % · 0 % · 0 % |
| Multi 2♦, åbning | 16 ms | 50.000 / 50.000 | 6,9 % · 0,9 % · 92,3 % |
| Multi 2♦, svar | 27 ms | 50.000 / 50.000 | 100 % · 1 hånd · 0 % |

Accepttest 7 måler Multi-svaret til 35–37 ms med Node-delens egen tidtagning. Den største hulklasse i Stayman-svaret er "5-4-3-1 med 5 ♣ og 4 ♦, 8–10 hp" (0,33 %); Multi-svarets ene hul er 6-6 i minorerne med 16–18 hp. Ingen af skabelonernes regler er døde.

#### Det, session 2 har måttet afgøre

1. **Multi-skabelonens 2♦ peger også videre med `naeste`** (til svaret), af samme grund som Staymans 2♣ i punkt 7: svaret er makkers næste situation, og forløbet følger. Svarets forudsætning er stadig `null`, fordi der ikke er nogen regel med samme hånd to situationer oppe.
2. **Valideringen af `naeste`:** situationens forløb skal være det forrige forløb, hvor "?" er erstattet af reglens melding, med Dig og Makker byttet om, derefter en lovlig melding fra Modstander og til sidst "?" hos den samme spiller som før. `naesteForloeb(forloeb, bud, modpart)` i `format.js` laver forløbet, så "+ Næste runde" i session 3 bruger samme regel som valideringen.
3. **Den arvede forudsætning** står i `forudsaetning(konvention, id)` i `regler.js`: situationens egen forudsætning og de hænder, der i situationen to oppe ender ved reglen, dvs. den situations egen (arvede) forudsætning, ikke uden for, ingen regel over den og reglens `hvis`. Huljægeren deler hænderne efter den. En regel uden betingelser (`hvis: null`) springes over i arven, så en ufærdig regel ikke giver en situation uden hænder. I Stayman arver åbners svar intet (1NT er ikke i konventionen), og forudsætningen er 15–17 hp og jævn som skrevet.
4. **En tiende fejlkode, `vaerdi`:** et kendt felt med en værdi, formatet ikke kan bruge, fx `"hp": 8`, en ukendt farve eller et meldeforløb, der ikke er [spiller, melding]. Specens ni koder er uændrede. Hver fejl har også `sti` (fx `situationer[0].regler[1].hvis.hp`), som editoren kan pege på.
5. **X og XX valideres under `melding`:** X er kun lovlig mod modpartens bud og XX kun efter modpartens X af vores bud. Et "?" midt i forløbet er en ulovlig melding.
6. **Systemer med forskellige forudsætninger** for samme forløb: hænderne deles, når mindst én konventions forudsætning holder, og en konvention, hvis forudsætning ikke holder for hånden, behandles som "uden for" for den hånd. Konventioner i systemet, der ikke findes, står i resultatets `mangler`.
7. **`bevidst`:** `{ "hul": { "hp": [8, 10], "moenster": "5-4-3-1", "lange": { "D": 5, "C": 4 } } }` markerer en hulklasse og `{ "overlap": ["2♣", "2♥"] }` overlappet mellem to meldinger. Bevidste hulklasser står i `hulBevidst` og tæller ikke med blandt de fem største; bevidste overlap har `bevidst: true`. Dækningen er den samme. Skabelonerne har stadig `bevidst: []`: punkt 10 er læst sådan, at Multi-åbningens huller bliver huller, men de er ikke markeret, fordi de fordeler sig på mange hulklasser (to hp-bånd og mange mønstre).
8. **Resultatets felter ud over kontrakten:** `rolle`, `konventioner` (også for én konvention), `forudsaetning` (den, hænderne er delt efter), `advarsel` (grænsen er nået med under 10.000 hænder, punkt 8), pr. regel `navn`, `viser`, `kunstig`, `udfyldt` (`false` ved `hvis: null`, "mangler betingelser") og `tagesAf` for alle regler, pr. overlap `bud` og `bevidst`, pr. hulklasse `tekstEn` og `bevidst`, og `hulAndreKlasser` og `hulBevidst`; i et system også `system` og `mangler`. Hulklassens tekst er fx "5-4-3-1 med 5 ♣ og 4 ♦, 8–10 hp" (engelsk "… with 5 ♣ and 4 ♦, 8–10 HCP").
9. **Kortgiveren:** `mulberry32` og `int` med afvisning som `src/engine/rng.ts` i Fordelingstræneren og Fisher–Yates over bunkens første 13 pladser, som blandes videre fra hånd til hånd (ét forsøg er én hånd). Hænderne er ikke de samme som Fordelingstrænerens `deal(seed)`, men samme frø giver altid de samme hænder.
10. **Uden at låse siden:** huljægeren arbejder i bidder på ca. 12 ms og venter med `setImmediate` i Node og `MessageChannel` i browseren; `fremdrift` og `signal` (afbrydelse) kan gives med. En worker var ikke nødvendig.
11. **`evaluer` kompilerer en situation én gang pr. objekt.** Siden ændrer derfor ikke en situation, efter den er evalueret, men giver en ny kopi; huljægeren kompilerer forfra ved hver afprøvning.
12. **`stayman-54.json` hedder "Stayman med 5-4"**, så overlappets to navne er forskellige, og har åbners svar med, så 2♣'s `naeste` er gyldig. I `egen-transfer.json` meldes 2♥ med lige lange majorer (tilføjelse fra session 1; kortet nævner det ikke).
13. **Enhedstesten** `tools/mine_konventioner.test.mjs` dækker det, accepttestene ikke rører: arven i en tredje runde, X og XX, `vaerdi` og `graenser`, `hvis: null` og `{}`, `bevidst`, hulklassens tekst på begge sprog og afbrydelse. `SYSTEM.md` og README venter til session 4 som i Trin.

**Tokenforbrug i session 2** (40 svar, 19:46–20:05 UTC, målt før den sidste commit): nye input 82 · skrevet til cachen 210.104 · læst fra cachen 6.828.490 · output 109.113; i alt 7.147.789.
