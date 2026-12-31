# Tre modspilsaftaler mere (30. december 2026)

Franks ja 30. december 2026. Aftalerne ligger i Fordelingstrænerens `src/modspil/content/metoder.json` og kopieres byte
for byte til `data/modspilsaftaler.json`. Systembyggeren havde dem i forvejen som svar uden kort og øvelse.

## Aftalerne

| Aftale | Hvor | Fælles kerne i kilderne |
| --- | --- | --- |
| Fransk Smith | Signal i spilførers første farve | Mod sans: udspillerens makker viser en god udspilsfarve med højt kort (høj-lav), udspilleren med lavt (lav-høj) |
| Konge for afblokering | Honnørudspil | Mod sans: kongen beder om makkers honnør og ellers længden; es og dame beder om kald eller afvisning |
| Udspil i makkers farve | Ny kategori, nyt kort `ms-makkers-farve` | Efter støtte: lavt fra honnør, højt uden. Uden støtte: længden som ellers. Doubleton: den højeste |

## Kritisk gennemgang

- **Fransk Smith** stod på én kilde. Nu er tre franske kilder enige om makkerens signal. Udspillerens omvendte signal
  står på ibridge.fr, og et indlæg på BBO's forum beskriver det samme par af signaler: højt fra udspilleren betyder "ikke
  mere af farven", højt fra makkeren "mere af farven". En fjerde fransksproget kilde (Hebdobridge) lader begge vise en god
  farve med et lavt kort; det er omvendt Smith, som findes i forvejen. Kilderne er på fransk eller engelsk; navnet "fransk
  Smith" er husets.
- **Konge for afblokering ligner ALA**, men makker lægger først sin honnør, og fra E K x x x er udspillet ikke kongen.
  Kilderne er enige om kongen fra E K B 10, K D B og K D 10 (kwbridge har damen fra K D 10 9) og om damen fra K D x x. Fra
  E K med fem kort eller flere er de uenige, så det er "table feeling", og øvelserne bruger ikke de hænder.
- **Hvilke honnører** makker lægger, er es, dame eller knægt; 10'eren tæller ikke med. Har bordet en honnør, eller har
  makker to, er svaret ikke klart, og øvelsen stiller ikke spørgsmålet.
- **Udspil i makkers farve:** kilderne giver kun lavt fra honnør og højt uden, når udspilleren har støttet. Varianten, der
  gælder mod sans uanset støtte, findes i de markeringsindstillinger og det system, Frank sendte 30. december, og er derfor
  sin egen metode. Profilerne har "som i andre farver".
- **Makkers farve i øvelserne:** Find udspillet i Modspil følger aftalen, når makker har åbnet med 1♥ og kontrakten er 3NT.
  Støtte forekommer ikke dér, så "honnør vises efter støtte" trænes kun i quizzen og på kortet.
- Gemte data fra før har ikke den nye kategori og får "som i andre farver" uden fejlbesked i begge apper.

## Kilder (læst 30. december 2026)

- Fransk Smith: https://www.ibridge.fr/public/fichedetails/159, https://www.ibridge.fr/public/fichedetails/463,
  http://www.bridge-chailley.fr/dictionnaires/termes-de-bridge-a-l/a-l/,
  https://www.bridgebase.com/forums/topic/62523-hybrid-reverse-smith/,
  https://cbwsl.be/index.php/hebdobridge/2084866870-hebdobridge0049
- Konge for afblokering: https://kwbridge.com/bb/leads-conv.htm, https://lajollabridge.com/French/defensehandbook/01-01.pdf,
  https://www.bridgewebs.com/porthcawl/TUTORIAL%2012%20-%20OPENING%20LEADS.pdf
- Udspil i makkers farve: advinbridge.com, This Week in Bridge nr. 396 (Leading Partner's Suit),
  https://www.bridgewebs.com/duplicatelite/NTLeadsHandout.pdf og de to første under kongen

## Øvelserne

Modspil træner fransk Smith (samme øvelse som Smith) og tilspillet til kongen; reglerne står i Fordelingstrænerens
`docs/specs/SPEC-modspil.md`, "Flere aftaler". Quizzen har to nye spørgsmål pr. metode (60 i alt).
