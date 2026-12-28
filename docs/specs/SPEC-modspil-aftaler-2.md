# Flere modspilsaftaler (28. december 2026)

Franks ønske efter gennemgangen af merebridge.dk/systemkort. Aftalerne ligger i Fordelingstrænerens
`src/modspil/content/metoder.json` og kopieres byte for byte til `data/modspilsaftaler.json`.

## Aftalerne

| Aftale | Hvor | Fælles kerne i kilderne |
| --- | --- | --- |
| 2./4. | Udspil mod sans og farve | 4.-højeste fra mindst fire kort med honnør (10 eller højere), næsthøjeste fra småkort |
| Længdemarkering som første afkast | Første afkast | Afkastet viser antal efter aftalen om længdemarkering |
| Smith og omvendt Smith | Signal i spilførers første farve | Mod sans, begge modspillere, høj-lav = udspilsfarven er god (omvendt: lav-høj); længde går forud |
| Senere udspil | Ny kategori | Som første udspil, eller lavt fra honnør og højt uden |

## Kritisk gennemgang

- **2./4. bruges ikke ens.** Kilderne er uenige om Hxx og xxxx. Frank valgte 28. december "4. med honnør, 2. uden";
  fra honnør tredje spilles det laveste, og fra doubleton det højeste. Det svarer til Bridgesystem-kortet Udspil.
- **Smith og omvendt forsinket kald bruger samme kort** (rækkefølgen i spilførers første farve), så de står i samme
  kategori og kan ikke vælges samtidig. Mod farve gælder Smith ikke.
- **Senere udspil** har ingen øvelse i Modspil. Valget i profilerne er "som første udspil".
- **Københavner-markeringer** er ikke fundet i nogen kilde og er ikke med.
- Gemte data fra før har ikke kategorien Senere udspil; de får Standards valg uden fejlbesked i begge apper.

## Kilder (læst 28. december 2026)

- Smith: https://larryco.com/bridge-articles/smith-echo, https://en.wikipedia.org/wiki/Smith_signal, https://bridgebum.com/smith_echo.php
- 2./4.: https://www.blakjak.org/brx_ste11.htm, https://www.bridgewebs.com/porthcawl/TUTORIAL%2012%20-%20OPENING%20LEADS.htm,
  https://bernardmageebridge.com/glossary/second-and-fourth-leads/, https://news.bridgebase.com/2026/10/27/how-bridge-terms-differ/,
  https://www.bridgebase.com/forums/topic/54347-2nd-and-4th
- Første afkast: DBf, Vejledning til det store systemkort; https://www.bridgewebs.com/ocala/Leads%20and%20Carding.pdf.
  Larry Cohen (https://www.larryco.com/bridge-articles/defensive-carding) har kald som det normale ved første afkast.
- Senere udspil: DBf, Vejledning til det lille systemkort; https://www.advinbridge.com/this-week-in-bridge/501

## Mangler (trin 2)

Øvelser i Modspil for Smith og for længdemarkering som første afkast. Indtil da springes Signal i spilførers første
farve (ved Smith) og Første afkast (ved længdemarkering) over i Modspil.

## Rusinow (tilføjet samme dag, Franks ønske)

En variant under Honnørudspil: mod farve spilles den næsthøjeste af to honnører i træk (K fra E K, D fra K D, B fra D B,
10 fra B 10, 9 fra 10 9), fra doubleton den højeste; mod sans top af sekvens. Kilder: https://en.wikipedia.org/wiki/Rusinow_leads,
https://bridgebum.com/rusinow_leads.php og https://kwbridge.com/bb/leads-conv.htm. Kilderne er enige om mod farve; nogle
par bruger den også mod sans, og det er ikke med. **Schneider-Rusinow** er ikke fundet i nogen kilde og er ikke bygget.
