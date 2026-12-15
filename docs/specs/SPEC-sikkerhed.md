# SPEC-sikkerhed: sikkerhedstest af sitets egne filer

Afgrænsning (Frank godkendt 15. dec 2026): en automatisk test i CI, som afviser farlige mønstre. CSP i `<head>` bygges senere, efter SEO- og finish-trådene, som en særskilt ændring.

- `tools/tjek_sikkerhed.mjs` (kun Node, ingen afhængigheder) gennemgår .js og .html (ikke docs, design, tools, tests, data) og fejler på eval, new Function, document.write, tekst til setTimeout/setInterval, javascript:-adresser, inline hændelser (onclick= m.fl.) og eksterne scripts.
- innerHTML, outerHTML og insertAdjacentHTML tælles pr. fil og må ikke blive flere end basislinjen i `tools/sikkerhed-innerhtml.json`. Alle nuværende steder er gennemgået stikprøvevis og escaper data; basislinjen forhindrer nye uden review. En gennemgået ændring registreres med `node tools/tjek_sikkerhed.mjs --skriv-basislinje`.
- `.github/workflows/sikkerhed.yml` kører testen ved pull request og på main med `permissions: contents: read`. `dependabot.yml` opdaterer Actions ugentligt.
- Repoet har ingen npm-afhængigheder, så `npm audit` giver ikke mening her.
