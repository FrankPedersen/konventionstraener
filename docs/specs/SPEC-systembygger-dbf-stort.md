# SPEC: Det store systemkort (23. december 2026)

Frank: "Hvad med det store systemkort – kan det også komme med under det sidste punkt."

## Valg

- **Egen tegning** (`systembygger/dbf-stort.js`) med samme rubrikker og inddeling som DBf's store kort (01.07.2013), uden logo og uden DBf's fil, af samme grund som det lille kort.
- To liggende A4-sider: forsiden med forsvar, udspil, signaler, doblinger, turnering, spillere og system; bagsiden med åbningstabellen (1♣ til 4UT) og slemkonventioner.
- DBf-numrene står under "Medl.nr./navn". Turnering, division og holdnr. er tomme felter.
- Vælges og udskrives under "Hent og gem"; fanen "DBf-kort" viser det.

## Ikke med

- De ti noter ("supplerende beskrivelse"): udfyldte noter står som "uden plads" over kortet.
- Fra 3♥ og op viger "videre meldeforløb" og "forhåndspasset hånd" for slemkonventionerne, som på DBf's kort.

## Accepttest

`node --test tools/systembygger.test.mjs`; udskrift giver to liggende A4-sider; ingen vandret scroll ved 320, 390 og 1280 px.
