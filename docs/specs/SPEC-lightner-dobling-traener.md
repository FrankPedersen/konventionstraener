# SPEC-lightner-dobling-traener

18. december 2026 · Frank. Status: **bygget på grenen `kort-lightner-dobling` (fra `main`)**, venter på Franks godkendelse af kortet.

Kort og træner for **Lightner-dobling** (makkers dobling af frivilligt slem beder om et usædvanligt udspil). Modspilskort (`type: modspil`) og en ny pulje i markeringstrænerens format (`markering.html?k=lightner-dobling`). Emne `doblinger`, så kortet står i Træn-emnet og kortets gruppe Doblinger. Udtrykket fandtes før kun som én sætning i Makker 2-dokumentet (afsnit 19). Franks valg og kildetjek står i projektets `doblinger/SPEC-responsiv-lightner.md`.

## Franks valg (18. december 2026)

1. Efter sans kun en kort omtale i kortet ("find min farve"), ikke i træneren.
2. Kilder: Wikipedia, kwbridge.com og Makker 2-dokumentet; "International standard, jf. Makker 2-aftalen", hvor en dansk lærebogskilde ikke er angivet.
3. Ét kort ad gangen (responsiv dobling først).

## Afgrænsning

| Sted | Ændring |
| --- | --- |
| `dealer/markering.py` | `lightner_udspil`, `lightner_deal` og puljen `lightner-dobling` (2 øvelser: giv og læs, 62 hænder hver) |
| `build_pools.py`, `pools/lightner-dobling.json` | `python3 build_pools.py lightner-dobling`: 124 hænder |
| `markering.html` | situationen kan selv bestemme mærkatet "Giv markering/Læs markering" (`giv`/`laes` på situationen); ellers uændret |
| `data/konventioner.json`, `data/kort/lightner-dobling.json`, `data/kort/index.json` | post og kort, 4 eksempler fra puljen |
| `tools/konventionskort.src.html` | `gruppe()` lægger alle kort med "dobling" i navnet i Doblinger, også modspilskort |
| `tools/tjek_konventionskort.py` | sammenligner Træn-emnet og kortgruppen uden undtagelse |
| `tools/tjek_lightner_dobling.py` (ny) | accepttest af puljen |

## Træneren

Forløbet er fast: Syd 1♠/1♥, Nord 2X, Syd 3♠/3♥, Nord 6♠/6♥, Øst dobler, resten pas. Syd har 6+ trumf og 15+ hp, Nord 5–6 i sidefarven X og mindst 28 hp sammen med Syd, Øst har renonce i X, og Vest (dig) har 1–5 kort i X. Bordet vises ikke, fordi udspillet endnu ikke er spillet.
- **Giv:** Vest spiller ud. Rigtigt er ethvert kort i X (bordets først meldte sidefarve); kilderne siger ikke, hvilket kort.
- **Læs:** "Makker har doblet 6♠. Hvad beder doblingen om?" Rigtigt er bordets først meldte sidefarve.

## Kildetjek

- Wikipedia, Lightner double: usædvanligt udspil; "oftest den første farve (ikke trumf), modparten har meldt"; doblerens hånd er oftest en renonce i en sidefarve, sommetider E-D eller K-D i bordets farve; almindelig strafdobling, hvis modparten ofrer.
- kwbridge.com (Relearning bridge 68): kun frivilligt slem; "undgå trumf"; uden bordfarve find doblerens renonce; dobling af 3NT og sansslem er "find min farve" (sommetider Lightner-dobling af udgang); standard, ikke en konvention, ikke alertérbar.
- Makker 2-dokumentet (afsnit 19): "dobling af slem beder om et usædvanligt udspil, ofte bordets først meldte farve".

## Åbent

- Forløbet i træneren og at kun 6♠/6♥ er med er træningsskøn, ikke kildernes. Hvilket kort i farven er ikke afgjort. Sans og dobling uden bordfarve er kun omtalt på kortet.
- Layout af markering.html med skjult bord ikke målt ved 320/390/1280 px.
