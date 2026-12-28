# Hvilket skifte, turneringsformer og sæsonforslag

Trin 2 og fremefter af turneringsplanlæggeren (Frank 28. december 2026: "fortsæt med de manglende elementer"). Trin 1 er [SPEC-saesonprogram.md](SPEC-saesonprogram.md).

## Kritisk gennemgang: hvad der bygges, og hvad der ikke gør

- **Tidsberegneren** bruger kun skemaerne fra det engelske forbunds klubvejledning ([Club Duplicate Pairs](https://www.ebu.co.uk/documents/cmh/Club%20Duplicate%20Pairs.pdf), 4–12 borde og tekstens råd for 13–16). Den oprindelige matrix brugtes ikke, fordi den flere steder overskred tiden. Under 4 borde og over 16 borde vises en forklaring og intet skema.
- **Tiden overskrides aldrig.** Et for langt skema forkortes ved at udelade runder til sidst (mindst 18 spil). Minutter pr. spil vælges af brugeren; 7,5 er udgangspunktet fra oplægget.
- **Afbudshjælpen** er knapperne −2, −1, +1 og +2 par i samme værktøj: før/nu og to linjer til salen. Den gælder ændringer før første runde.
- **EBU's 70 %-regel** vises ikke. Den afgør kun, om en engelsk turnering giver mesterpoint.
- **BC3-klikveje** bygges ikke: der er ikke fundet en kilde til valg eller skift af skema.
- **Huskekortene** har fakta fra kilderne under hvert kort; velkomst og tjekliste er skrevet til siden.
- **Sæsonforslaget** udfylder kun tomme spilleaftener. Blokkene er et forslag, ikke en regel. Rækker og op- og nedrykning er ikke med, fordi reglerne ikke er fundet.

## Filer og test

`viden/skiftevaelger.html` (`assets/skifte*.mjs`), `viden/turneringsformer.html` (`assets/turneringsformer.mjs`), stil i `assets/saesonprogram.css`. Test: `node --test tools/saesonprogram.test.mjs tools/turneringsvaerktoej.test.mjs`, `node tools/tjek_saesonprogram.mjs` og `node tools/tjek_turneringsvaerktoej.mjs`.
