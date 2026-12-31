# Konventionstræner — arbejdsregler

Det, der gælder alle repoer – arbejdsgangen, husets ord, hemmeligheder og systemdokumentationen `../SYSTEM.md` – står i `../CLAUDE.md`.

## Konventionskort

Alle konventioner beskrives som konventionskort efter den faste skabelon i `docs/konventionskort-skabelon.md`. Læs den, før du opretter eller ændrer en konvention.

- Ét kort = én JSON-fil i `data/kort/`, med filnavn = `id`. Tilføj filnavnet i `data/kort/index.json`.
- Kortene er uafhængige af makker: ingen systemnavne, makkernavne eller status som aftalt/forslag.
- Hvert kort har `type`: `melding` eller `modspil`. Alle fem afsnit (meldinger, fortsættelser, indmelding, eksempler, faldgruber) bruges i den rækkefølge for begge typer. Ingen nye afsnit eller felter uden at skabelonen, skemaet og `viden/konventionskort.html` opdateres samtidig, og versionen i `skabelon` hæves.
- Meldeforløb og hænder bruger samme format som træner-puljerne i `pools/`. Modspilseksempler bruger markeringstrænerens format og hentes helst fra dens puljer.
- Tal, som kilden ikke angiver, skrives ikke ind.
- Kortene har intet afsnit med åbne spørgsmål (Franks valg 23. december 2026). Et uafklaret punkt afklares mod kilderne, før kortet udgives, eller skrives i projektets plan over åbne opgaver.
- Kør `python3 tools/tjek_konventionskort.py` efter hver ændring. Den skal melde "i orden", før der committes.

Siden `viden/konventionskort.html` viser kortene; `viden/konventionskort.html#<id>` åbner et bestemt kort. Siden genereres: ret i `tools/konventionskort.src.html` og kør `python3 tools/build_konventionskort.py`. Ret aldrig i `viden/konventionskort.html` direkte.

**Kortsiderne til søgemaskiner** (SEO; Franks valg 15. december 2026): hvert kort har sin egen adresse `kort/<id>.html` på www.kontraktbridge.dk/konventionstraener/kort/, bygget af `python3 tools/byg_seo_kort.py` (kør det efter `build_konventionskort.py`; `--tjek` fejler, hvis filerne ikke er bygget af den nuværende kilde). Siden er `viden/konventionskort.html` med kortets egen title, beskrivelse, canonical, JSON-LD (Article og BreadcrumbList; ikke FAQPage, som Google ikke længere viser) og hele kortet som ren HTML i `#kk-seo`, som siden fjerner, når kortet er tegnet. Titel, beskrivelse og JSON-LD kommer fra `seoMeta` og `jsonLd` i `tools/konventionskort.src.html`, så siden og de statiske sider bruger de samme. Rullelisten og kortlinkene på siden skifter adresse med `pushState` og opdaterer title, beskrivelse, canonical, JSON-LD og brødkrumme; `viden/konventionskort.html#<id>` sender videre til `kort/<id>.html`. `kort/sitemap.xml` (uden priority, changefreq og lastmod; `--lastmod` tager datoen fra git i et fuldt klon) peges på fra forsidens sitemapindeks. Kortsidernes poster i `tools/topbjaelke-sider.json` har `"genereret": true` og skrives af scriptet. Ret aldrig i `kort/*.html`. Hver kortside har samme antal innerHTML som `viden/konventionskort.html` (9) i `tools/sikkerhed-innerhtml.json`; efter ændringer i kildens innerHTML køres `node tools/tjek_sikkerhed.mjs --skriv-basislinje` efter gennemgang. `node tools/tjek_seo_kort.mjs` er accepttesten (uden JavaScript, med JavaScript, rullelisten, Tilbage, `#id` og sitemappen; `--live` efter en udgivelse); `tjek_sidefod.mjs` tjekker også kortsiderne. Modspilskortene (`ms-*`) får deres "Din aftale" først med JavaScript, så testen sammenligner dem på tegn.

Trænerne viser kortets kompaktvisning bag et ⓘ ved titlen, når der findes et kort med trænerens `id`. Komponenten `assets/konventionskort-hint.js` bygges af det samme script fra `tools/konventionskort.src.html` og `tools/konventionskort-hint-shell.js`. Ret aldrig i den direkte (SPEC-konventionskort.md, Afklaret 5–13).

Et kort har samme `id` som konventionen i `data/konventioner.json`, når der findes en træner til den. Hver træner får sit eget kort, også når samme konvention trænes i begge makkerskaber; kortet nævner ikke makkerskabet.

### Nye kort – arbejdsgang

- Ét emne ad gangen på en gren `kort-<emne>`. Claude fletter selv, når alle tjek er grønne (Franks valg 15. og 19. december 2026; afløser godkendelsen i `docs/specs/SPEC-konventionskort.md`, Afklaret 14–16). Er kilderne uenige, vælger Frank, før kortet bygges.
- Kilder: systemdokumentet i trænerens felt `viden` og trænerens pulje i `pools/`. Eksempler er hænder fra puljen med samme meldeforløb og svar.
- Tilføj filen i `data/kort/index.json`, kør `python3 tools/tjek_konventionskort.py` og `python3 tools/tjek_kort_eksempler.py <id>`, og byg siden. Træneren får sin ⓘ af sig selv.

## Sprog og fagord

- Husets fagord står i `../CLAUDE.md` (specen er `docs/specs/SPEC-sprog-og-ordbog.md`). Kør `python3 tools/tjek_fagord.py` efter tekstændringer; den skal melde "i orden". `python3 tools/tjek_sprog.py` er specens accepttest.
- Beskrivende form (`../CLAUDE.md`; `docs/specs/SPEC-beskrivende-form.md`, listen med de gamle og nye tekster i `docs/beskrivende-form.md`): `python3 tools/tjek_bydeform.py` fejler, hvis en dansk instruktion eller forklaring begynder med et udsagnsord i bydeform. Knapper, links og navne står på testens `UNDTAGELSER`; en ny knap i bydeform kommer på listen. Konventionskortene, puljerne, `dealer/` og systemdokumenterne i `viden/` følger kilderne, og testen springer dem over.
- Stavekontrol med hånden før udgivelse: `python3 tools/sprogtjek.py` (kræver `pip install spylls`; den danske ordbog hentes første gang). Rigtige ord, som hunspell ikke kender, står i `tools/ordliste.txt`; stavefejl rettes i teksten.

## Vedligeholdelse

- **Makker 2-dokumentet:** `viden/2-over-1-makker2.html` er kilden og rettes direkte i siden. Der importeres ikke længere fra Claude Design (Franks valg 25. oktober 2026); `tools/import_design.py` er kun til historik og stopper med en fejl, medmindre det køres med `--overskriv`.
- **Specerne** ligger i `docs/specs/` med én linje pr. spec i `docs/specs/README.md`. En ny spec kan ligge i roden, mens den er i arbejde, og flyttes dertil, når den er færdig. `_config.yml` udelukker `docs/` og `SPEC-*.md` og udviklerfilerne `CLAUDE.md`, `build_pools.py`, `dealer/` og `tools/` fra GitHub Pages, så de ligger på GitHub, men ikke på www.kontraktbridge.dk (Franks valg 27. og 28. oktober 2026). Mapper, der begynder med `_`, udgives ikke. En ny mappe eller fil, som siderne skal hente, må ikke stå i `exclude`.
- **Makker 2, aftalerne fra Bilag C** (`docs/specs/SPEC-makker2-bilag-c.md`, Franks valg 3. november 2026): 2♣ har kontrolsvar, og 2♦ er Flannery. Reglen om 1♥ med 5-4 under 16 hp står i `flannery` i `dealer/core.py`. `python3 tools/tjek_makker2_bilag_c.py` er accepttesten. Puljen `bekkasin` deles med Makker 1 og er bevidst ikke ændret.
- **Topbjælken og den lokale række** (`../SPEC-navigation-og-layout.md`, del 2b; grenen `topbjaelke`, før: `v-foer-topbjaelke-faelles`, fordi `v-foer-topbjaelke` allerede var brugt til den gamle bjælke; godkendt af Frank og flettet 5. december 2026): `assets/topbjaelke.js`, `assets/topbjaelke.css` og `data/topbjaelke.json` er kopier byte for byte fra Forside og rettes kun dér. Træn, Viden og Mine makkeraftaler står i `assets/lokalraekke.js`. Hver side har `data-under` (undtagen forsiden), og `data-sprog` kun når sprogknappen skal vises; en ny side skal på `tools/topbjaelke-sider.json`. Tjek: `node ../Forside/tools/tjek_topbjaelke.mjs --sider=tools/topbjaelke-sider.json --url=<egen server>` og i Forside uden tilvalg (kopierne). Tjek, der sammenligner med et ældre tag, ser bort fra bjælken og rækken (`tools/uden_bjaelke.py`) og i pixelsammenligningerne også fra sidefoden.
- **Sidefoden** står kun i `assets/footer.js`, har de fælles lister fra `data/topbjaelke.json` og er ens med forsidens (`docs/specs/SPEC-sidefod.md`, Franks valg, udgivet 5. november 2026): logo og "Om mig og kontakt", Trænere, Opslag og ©-linjen; "Aftaler og notater" er væk fra den, og siderne nås fra topbjælken og Viden. `node tools/tjek_sidefod.mjs` tjekker målene på siderne ved 1280, 390 og 320 px og på engelsk; `--billeder=mappe` gemmer sidefoden. Efter en udgivelse tjekker `--live` www.kontraktbridge.dk/konventionstraener/ (docs/specs/SPEC-tjek-live.md).
- **Siderne i `viden/` ved 320 px** (docs/specs/SPEC-viden-320.md; bygget på grenen `viden-320`, før: `v-foer-viden-320`; godkendt af Frank og udgivet 5. november 2026): ingen vandret scroll ved 320 px, og 390 og 1280 px er pixel for pixel som før. `node tools/tjek_viden_320.mjs` tjekker alle sider og kort på begge sprog, lukket og åbent; `ingen` springer pixelsammenligningen over, og `--billeder=mappe` gemmer udsnit før og efter. Efter en udgivelse tjekker `--live` www.kontraktbridge.dk/konventionstraener/: tjekkene af vandret scroll kører mod sitet, og pixelsammenligningen med tagget springes over, og testen skriver hvor mange tjek (docs/specs/SPEC-tjek-live.md; bygget på grenen `tjek-live`, før: `v-foer-tjek-live`; godkendt af Frank og udgivet 6. november 2026). Rettelserne står i `@media`-regler under 360 og 390 px, og chips brækker under 399 px (se crowhurst-kortet nedenfor). Kortsidens regler står i `tools/konventionskort.src.html`, som bygges med `python3 tools/build_konventionskort.py`.
- **Vandret scroll uden for `viden/`**: `node tools/tjek_layout.mjs` tjekker alle trænere med alle hænder i puljen og de øvrige sider ved 320, 390 og 1280 px på dansk og engelsk (ca. 30 min; trænernes id'er som argumenter kører kun dem, `--live` efter en udgivelse).
- **Støj i pixelsammenligningen** (docs/specs/SPEC-pixeltolerance.md, Franks valg 15. november 2026): `tjek_viden_320.mjs` og `tjek_crowhurst_390.mjs` bruger `tools/pixelstoej.mjs`, hvor en pixel kun tæller, når den afviger mere end `TRIN = 5` farvetrin i én kanal, og højst `LOFT = 5` tællende pixels pr. skærmbillede er støj (NB-linje); over loftet gælder de tre forsøg som før. Begge scripts sammenligner Makker 2-dokumentet med den godkendte udgave i commit `bca7e0c` (`NYERE`). Enhedstesten køres med `node --test tools/pixelstoej.test.mjs`.
- **Crowhurst-kortet ved 390–398 px** (docs/specs/SPEC-crowhurst-390.md; bygget på grenen `crowhurst-390`, før: `v-foer-crowhurst-390`; godkendt af Frank og udgivet 6. november 2026): chips må brække under 399 px (`@media (max-width:398px)` i `tools/konventionskort.src.html`), så chippen "Crowhurst (checkback efter åbners 1NT-genmelding)" ikke giver vandret scroll. `node tools/tjek_crowhurst_390.mjs` er accepttesten: crowhurst ved 390, 393, 395 og 398 px i alle visninger og i hint-vinduet, de andre kort og siderne ved 390 px og alt ved 399 og 1280 px pixel for pixel som tagget; `ingen` springer pixelsammenligningen over, og `--billeder=mappe` gemmer kortet før og efter. Efter en udgivelse tjekker `--live` www.kontraktbridge.dk/konventionstraener/ på samme måde: vandret scroll og hint-vinduet mod sitet, uden pixelsammenligningen (docs/specs/SPEC-tjek-live.md).
- **Multi-svar-træneren** står fra 1000 px i to spalter med hånden til venstre (`docs/specs/SPEC-bred-layout.md`, bud A som i Fordelingstræneren; Franks valg 31. oktober 2026). Reglerne står i sidens egen `<style>` i én `@media (min-width: 1000px)`; under 1000 px er siden pixel for pixel som før. `node tools/tjek_bred_multi.mjs` er accepttesten (tagget `v-foer-bred-layout` vises med `git show`).

- **Sæsonprogrammet** (`docs/specs/SPEC-saesonprogram.md`): `viden/saesonprogram.html` med `assets/saesonprogram*`. Efter ændringer køres `node --test tools/saesonprogram.test.mjs` og `node tools/tjek_saesonprogram.mjs`. Testprogrammerne er opdigtede; rigtige klub-, person- og turneringsnavne kommer ikke i repoet. `viden/skiftevaelger.html` og `viden/turneringsformer.html` (`docs/specs/SPEC-turneringsvaerktoej.md`) deler stilarket og testes med `tools/turneringsvaerktoej.test.mjs` og `tools/tjek_turneringsvaerktoej.mjs`. Skemaer og fakta skrives kun ind fra en læst kilde.

- **Systembyggeren** (`docs/specs/SPEC-systembygger-spoergsmaal.md`): valgene rettes i `tools/bygge_systembygger_valg.mjs` og skabelonerne i `tools/bygge_systembygger_skabeloner.mjs`, som skriver `systembygger/data/`. Et nyt konventionskort eller en ny modspilsaftale skal være et valg eller stå i `systembygger/data/kort-daekning.json`; `node --test tools/systembygger.test.mjs` fejler ellers, også i CI (`design.yml`).

- **CSP og referrer** (docs/specs/SPEC-sikkerhed-csp.md): hver side har en Content-Security-Policy som meta-tag med hash for inline scripts. Efter at siderne er bygget (kortsider, ordbog, Scoring), køres `node tools/csp.mjs --skriv`; CI fejler, hvis politikken mangler eller er forældet. Nye eksterne adresser (connect-src) lægges i `CONNECT` i scriptet.

- **Dagens blanding** (`fordelingstraeneren-repoets docs/specs/SPEC-dagens-blanding.md`): `traener.html?k=fejl&blanding=1` er konventionsstoppet. Antallet kommer fra `blanding:v1`, og slutkortet fører til næste stop.

## Brug af skills

* Følg altid kontraktbridge-husregler.
* Foreslå en skill i én linje, når den passer til opgaven, og sig hvorfor. Det gælder også dem, jeg selv skal starte, fx /grill-me.
* Foreslå højst én ad gangen, og ingen ved små rettelser.
* Ved uenighed mellem en skill og husreglerne gælder husreglerne.

## Tjek før fletning

- **Telefontest:** Er noget synligt eller trykbart ændret, testes siden med Playwright som iPhone, før den går live: 320, 375 og 390 px med `hasTouch` og rigtige tryk (`tap`, ikke `click`), og hvert tryk skal ramme det element, fingeren står på. Skyen har kun Chromium, så Safari og en rigtig iPhone er ikke dækket; det skrives i afslutningen.
- **/code-review:** Køres før fletning af større kodeændringer, ikke ved små tekstrettelser.

## Designskabelon

Læs `docs/DESIGN.md`, før en side oprettes eller ændres. Fælles farver og mål står i `tokens.css` (kilden i Forside). Kør `node tools/tjek_design.mjs` efter ændringer i stilark; den fejler ved nye løse afstande og farver.

`node tools/tjek_maal.mjs` køres efter ændringer i layout, knapper eller tekst med kulører. En ny øvelse eller skærm får en tilstand i `tools/maal-sider.json`.
