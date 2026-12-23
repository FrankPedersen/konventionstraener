# Kampen om delkontrakten: én indgang

Status: bygget 23. december 2026. Franks valg: punkt i menuen og kort på Træn (ikke kort på forsiden); menupunktet hedder "Delkontrakten", fordi et længere navn brækker sidefodens kolonner.

## Mål
Trænerne til konkurrerende meldeforløb findes, men er svære at finde. Siden `delkontrakten/` samler 11 eksisterende trænere efter situationen ved bordet. Ingen ny træner, ingen nye regler og ingen nye grænser.

| Situation | Trænere |
| --- | --- |
| Genåbning | kamp-gif, ff-genaabning |
| Kamp om fit | kamp-2020, ff-kravpas |
| Støtte efter antal trumf | kamp-stoette-def, -off, -minor, kamp-efter-od |
| Doblinger | kamp-doblinger, responsiv-dobling, ff-doblinger |

Hver træner viser sin aftale (Kampen om kontrakten, 2 over 1, alle systemer). Hver situation linker til det tilhørende afsnit i `viden/kampen-om-kontrakten.html`.

## Nye navne
- "GIF – genåbning i fjerde hånd (20-20)" → "Genåbning i fjerde hånd (GIF)". I dag står "20-20" i to titler.
- "20-20 – kampen om delkontrakten" → "Sælg ikke ud for billigt (20-20)", da siden selv hedder Kampen om delkontrakten.

## Kritisk gennemgang
- De to genåbningstrænere har forskellige aftaler. De vises side om side med aftalens navn og blandes ikke i samme runde.
- Der er ingen selvstændig træner i Loven. Den øves i kamp-2020 og ff-kravpas.
- Lightner-dobling handler om slem og er udeladt. "Bland doblinger" bliver på Træn.
- Lebensohl og forsvar mod spær og 1NT hører til indmeldingerne og bliver på Træn.
- Sidens korte forklaringer gentager kun reglerne i referencelaget og på trænerkortene.
- Forsidens gruppe Meldinger går 2 x 2 op; et femte kort dér kræver nyt layout.

## Bygget
Menupunkt i `data/topbjaelke.json` (kopier i fire repoer), kort på Træn, `tools/topbjaelke-sider.json`, sitemap, navne i `data/konventioner.json` og kort, `tjek_layout` ved 320/390/1280.
