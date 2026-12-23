# SPEC-meldebord-dom: dom over kontrakten på Meldebordet

23. december 2026 · Frank sagde ja til punktet: "Når parret har meldt færdig, vises kontrakten i forhold til den bedste (dobbeltdummy)". Ændrer SPEC-meldebord.md, hvor dobbeltdummy var uden for v1.

## Hvad gennemgangen viser
Under målet står "Dom over kontrakten":
- **Jeres kontrakt:** stik og score efter meldingerne, med zone og dobling.
- **Det bedste:** den eller de udoblede Nord–Syd-kontrakter, der giver højest score på netop disse kort (laveste trin i hver benævnelse; spilfører Nord eller Syd). Kan intet vindes, er det bedste at passe.
- **Forskellen** i point.

## Kritisk gennemgang
| Problem | Løsning |
| --- | --- |
| Én fordeling belønner held: en slem, der hviler på en knibning, bliver "bedst". | Har Øst og Vest kun passet, trækkes Øst–Vests 26 kort 20 gange til, og der vises, hvor mange gange jeres og den bedste kontrakt går hjem. Har de meldt, udelades tallet, for tilfældige hænder ville se bort fra deres meldinger. |
| "Bedst" kan være par-kontrakten med modstandernes ofring. | Sammenligningen er med Nord–Syds egne kontrakter. Siden siger, at ofringer ikke er regnet med. |
| Øst–Vest kan have vundet meldingerne. | Deres kontrakt vises med stik og score set fra Nord–Syd, med samme sammenligning og en linje om, at de kunne have meldt videre. |
| Dobbeltdummy ser alle kort. | Står under dommen. |
| Ventetid og vægt: wasm er 705 KB. | Hentes først i gennemgangen og regnes i en Web Worker. Dommen står først, de 20 fordelinger kommer bagefter. |

## Kilder
- Pointtabellen (stikværdier, bonus, dobling, nedstik): Wikipedia, "Bridge scoring", https://en.wikipedia.org/wiki/Bridge_scoring, læst 23. december 2026.
- Dobbeltdummy: Bo Haglunds og Soren Heins DDS som wasm, `@bridge-tools/dd` 0.2.2 (MIT, DDS Apache-2.0), den samme fil som Spilplan i Fordelingstræneren, hvor den er prøvet mod endplay (SPEC-spilplan-v2.md).

## Accepttest
1. `node --test tools/meldebord_dom.test.mjs`: point efter tabellen; bedste kontrakt på kendte fordelinger med den rigtige wasm; kontrakt af Øst–Vest; samme kort giver samme 20 fordelinger.
2. `node tools/tjek_meldebord_side.mjs`: dommen vises i gennemgangen uden fejl i konsollen og uden vandret scroll ved 320, 390 og 1280 px på dansk og engelsk.

## Filer
`meldebord/dom.js` (regler uden DOM), `meldebord/dds-arbejder.js`, `meldebord/dds/` (kopieret uændret), `meldebord/app.js`, `meldebord/style.css`.
