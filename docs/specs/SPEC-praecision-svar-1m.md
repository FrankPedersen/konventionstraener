# Spec: svar på 1♥ og 1♠ i Præcisionsklør (udkast 19. dec 2026, ingen regelfiler skrevet)

Status: bygget 19. december 2026 efter Franks valg (afsnit 8): regelfil, pulje, kort, tjek og analysemotor. Resten af teksten er specen, som den blev godkendt. Gælder `dealer/regler/grundsystem-praecisionskloer.yaml` (v1 åbning PR 76, v2 svar på 1♣ PR 78); der kommer to nye situationer i samme fil.
Husregel: tal, som ingen læst kilde angiver, skrives ikke ind som kilde. Hvor jeg selv har regnet en grænse, står der "regnet". Hvad kilderne ikke afgør, står i "uden for".

## 1. Kilder (alle læst 19. dec; nævner kun dem)
| Kilde | Hvad den giver om svar på 1M |
|---|---|
| **Hildebrand** (hildjj.github.io/bidding/precision.htm, opdateret 4. dec 2026, "bygget på notes fra C.C. Weis bog 1973") | Træ over alle svar (se nedenfor). Det mest komplette. Træets indrykning er aflæst i sidens HTML, fordi tekstudtræk blander svarers og åbners bud. |
| **Meckwell Lite** (bridgewebs.com/ocala/precision-meckwell_lite.pdf) | Tal for 1NT, 2/1, 2♥-hævning, Bergen, Jacoby 2NT, svag 2♠. |
| **CBF Modified Precision** (cbf.ca, Level 2, 1. jan 2024; ældre afsnit okt 2023) | 1NT forcerende, 2/1 udgangskrav, hævning 8–10 med 3 trumf, Bergen, 2NT 13+. |
| **Lambie-Hanson/Slusky** (math.cmu.edu/~clambieh/precision.pdf, 2014) | Kun: 1NT 8–11; ny farve forcerende og på 2-trinnet 12+; splinter, Jacoby 2NT. Intet om hævninger. |
| **ACBL Encyclopedia** (7. udg., via tcgdefinesit) | Hævninger begrænsede og ikke-krav; 1NT forcerende; 3NT stærk jævn hævning; dobbelte hop er splintere. Ingen tal. |
| **Wikipedia, Precision Club** | Kun åbningen (11–15 hp, 5+ kort). **Intet om svar på 1M.** |
Ikke læst: Wei selv, Truscott/Garozzo, BridgeHands (kan ikke hentes). Wikipedia kan derfor ikke bruges som belæg her; Hildebrand er hovedkilden.

### Hildebrand: svarers bud over 1♥ (over 1♠ i parentes)
- 1♠ (kun over 1♥): 8+ hp, 4+ spar. 1NT: 8–12 hp, jævn, "semi-forcing one round" (over 1♠: "mostly-forcing"), ikke 4 spar.
- 2♣/2♦ (over 1♠ også 2♥): **udgangskrav**, intet hp-tal. 2♥ (2♠): **8–10, 3 trumf**. 2♠ over 1♥: svag.
- 2NT: Jacoby, udgangskrav, slem-interesse, ingen singleton/renonce, normalt 4 trumf. 3♥ (3♠): **10–11 "total points", normalt 4 trumf, invit**.
- 3NT: **13–15 hp, 3 trumf**. 3♠ over 1♥ og 4♣/4♦ (over 1♠ også 4♥): splinter.
- Åbners genmelding efter 1NT (kun omtalt, ikke i denne spec): Pas 11–12 jævn, 2♣/2♦ 3+ kort, 2M 6+ minimum, reverse 2♠ efter 1♥ (max, 4-5), 3♣/3♦ max invit, 3M max 6+.

## 2. Hvor kilderne er enige og uenige (grundlag for punkt 1–4)
| Punkt | Hildebrand | Meckwell Lite | CBF 2024 | Lambie-Hanson |
|---|---|---|---|---|
| Første svar, laveste hp | 8+ (alle svar) | 8+ | 8+ (ældre: 1NT 5–12) | 8+ (1NT) |
| 1NT | 8–12, semi-krav | 8–15 "intet andet bud", forcerende | forcerende ("Pas-hånd semi-forcerende"); ældre 5–12 | 8–11 |
| Enkel hævning | 8–10, 3 trumf | 8–10, 3 trumf | 8–10, 3 trumf | – |
| Invit med 4+ trumf | 3M 10–11 total points | Bergen 3♦ 10–12 | Bergen 3♦ 11–12 (3♣ 7–10) | – |
| 2NT | Jacoby, GF | 13+, Jacoby | 13+, Jacoby | Jacoby |
| 3NT | 13–15, 3 trumf | – | 9–15 til spil | – |
| 2/1 | udgangskrav | udgangskrav 11+, 4+ kort | udgangskrav | forcerende, 12+ på 2-trinnet |
| 3M | invit | "jump raise 6- spærrende" (4M: god 6-farve) | ældre afsnit: 4–6 spærrende | – |

## 3. Svar på Franks fire punkter (min stilling, kildebelagt; afvigelser fra Franks tekst er markeret)
**1. Pointgrænser (11–15-åbner).**
- **Pas: 0–7 hp** (alle læste kilder starter svar ved 8; undtagelser: svag 2♠, se punkt 3).
- **Enkel støtte 2M: 8–10 hp, 3+ trumf** (Hildebrand, Meckwell, CBF enige). Med 4+ trumf og præcis 10 hp går 3M forud.
- **Invit 3M: 10–12 hp, 4+ trumf.** Kilderne: Hildebrand 10–11 *total points*, Meckwell 10–12, CBF 11–12. **Franks 11–12 passer kun med CBF;** 10–12 dækker de tre kilder uden hul og overlap mod 2M (3 trumf → 2M, 4+ trumf → 3M ved 10).
- **Udgangskrav: 13+ hp med 4+ trumf** = Jacoby 2NT (ingen korthed) eller splinter (Meckwell/CBF: 13+). Franks "13–14+" er derfor 13+ uden øvre grænse.
- **3NT: 13–15 hp, præcis 3 trumf, jævn** (Hildebrand; "jævn" er regnet, kilden skriver kun "13–15, 3♥").

**2. 1NT-svaret: 8–12 hp, semi-krav (en runde), ikke "ikke-krav 6–10/11" som i opgaveteksten.** Alle læste kilder kalder det forcerende eller semi-forcerende; laveste hp 8 (Hildebrand, Meckwell, CBF, Lambie-Hanson). Øvre grænse: Hildebrand 12, Lambie-Hanson 11, Meckwell 15 (uden for her). Jeg vælger **8–12 (Hildebrand)**: åbner må kun passe med 11–12 jævn (Hildebrand). Alle hænder uden bedre bud melder 1NT, uanset fordeling (Meckwell "intet andet bud"; Hildebrands "jævn" er derfor ikke krav til reglen).

**3. 2NT og 3M.**
- **Ingen kilde har naturlig 2NT.** 2NT er Jacoby (4+ trumf, 13+, udgangskrav). En **jævn 11–12-hånd uden fit melder 1NT**, ikke 2NT (Hildebrand: 1NT 8–12 inkl. "Pas 11–12 jævn" hos åbner).
- **3M er inviterende** (Hildebrand), ikke spærrende. Spærring findes i to andre varianter (Meckwell "6-", CBF-ældre 4–6 hp) og er **uden for her**: hænder med højst 7 hp og 5+ trumf er uden for.

**4. Ny farve på 2-trinnet: udgangskrav, ikke "1 rundes krav".** Hildebrand, Meckwell og CBF skriver alle udgangskrav; kun Lambie-Hanson siger blot "forcerende" og 12+. Franks formulering ("1 rundes krav, ikke udgang mod 11–12") har **ingen støtte i en læst kilde** og ville gøre 11–12 mod 11 til en usund udgang. Hp: Meckwell 11+, Lambie-Hanson 12+, de andre ingen tal. **Jeg vælger 12+ med 4+ kort i farven** (11 hp uden fit melder 1NT; der mangler ellers en melding for 11 hp med en 4-kortsfarve). Alternativ 11+ (Meckwell): se spørgsmål 2.

## 4. Regler, der skal skrives (efter forslagene ovenfor)
Efter **1♥** (spejlet efter 1♠; "t" = trumf = den åbnede major; `trumf: hjerter`/`spar`). Første træf, uden_for vurderes først:
1. **2♠** (kun over 1♥): 6+ spar, højst 9 hp, højst 2 hjerter. Svag (Meckwell 0–9; Hildebrand "svag"). Over 1♠ findes intet tilsvarende.
2. **2NT**: t ≥ 4, hp ≥ 13, alle andre farver ≥ 2 (ingen singleton/renonce). Jacoby, udgangskrav.
3. **Splinter**: t ≥ 4, hp ≥ 13, præcis én anden farve med højst 1 kort: over 1♥ **3♠** (spar), **4♣**, **4♦**; over 1♠ **4♣**, **4♦**, **4♥**. Udgangskrav.
4. **3M**: t ≥ 4, 10–12 hp. Inviterende.
5. **3NT**: t == 3, 13–15 hp, jævn **og ingen farve med 5+ kort** (dvs. 4-3-3-3 eller 4-4-3-2 med præcis 3 trumf) **og over 1♥ højst 3 spar** (Franks præcisering 19. dec). Over 1♠ er 4 hjerter tilladt.
6. **1♠** (kun over 1♥): 4+ spar, 8+ hp. Forcerende. (Rækkefølgen før 2/1 er regnet; kilderne er tavse.)
7. **2/1** (over 1♥: 2♣/2♦; over 1♠: 2♣/2♦/2♥): hp ≥ 12, t ≤ 3, 4+ kort i den **længste** af de lavere farver. Udgangskrav.
8. **2M**: 8–10 hp, t ≥ 3 (efter 3M ved 10 hp og 4+ trumf).
9. **1NT**: 8–12 hp, ellers ingen bud. Semi-krav.
10. **Pas**: højst 7 hp.

**Uden for (kilderne tier eller er uenige; ingen gæt):**
- t ≥ 5 og højst 7 hp (spærring: Meckwell/CBF-ældre mod Hildebrand uden bud).
- t == 3 og 11–12 hp (3 trumf mellem 2M og 3M; kilderne tier, samme valg som 2/1-filen).
- 1♠ over 1♥ og 4+ spar samtidig med t ≥ 3 og højst 12 hp (3-korts støtte mod 4-korts major: ingen kilde); 13+ med 4+ spar og t ≥ 4 er Jacoby/splinter.
- t == 3, jævn, 13–15, 4+ spar (3NT eller 1♠: ingen kilde); t == 3, jævn, 13–15 med 5+ kort i en anden farve.
- To eller flere korte farver (≤ 1) med t ≥ 4 og 13+ (splinter uafgjort).
- 12+ hp, t ≤ 3, ingen af de lavere farver ≥ 4, eller lige lange længste farver (4-4 i minorerne, 5-5): ingen kilde.
- hp ≥ 13 uden 4+ kort i nogen anden farve og t ≤ 2 (3NT-lignende hænder uden fit): Meckwells "1NT 8–15" er den eneste kilde, så de er uden for.

**Åbners genmelding efter disse svar er ikke med** (Hildebrand har kun et træ uden hp-tal; Meckwell, CBF og Lambie-Hanson er tavse), så analysemotoren stopper dér som UFULDSTÆNDIG, undtagen Pas efter 1M (0–7 hp), 3NT og andre udgangsbud, som motoren allerede tæller som fuldført.

## 5. Plads i analysemotoren (`tools/maaling/analysemotor.py`, PR 80)
Motoren slår sekvensen op i `forloeb`; de nye situationer skal hedde `1♥ - Pas - ?` og `1♠ - Pas - ?` med `trumf: hjerter`/`spar` (som 2/1-filen). To ændringer i motoren, når reglerne er skrevet (ikke gjort):
1. `SYSTEMER` får "Præcisionsklør", og `aabning()` bruger **dens egen** `aabning`-situation (som Center-system) i stedet for den fælles 5-korts major-regel: åbningen er 1♥/1♠ med 11–15 hp, men jævn 13–15 åbner 1NT (derfor åbner kun 11–12 jævn og alle ubalancerede 11–15 med 5+ major).
2. Docstringens "Præcisionsklør er ikke med (de har ikke svar på 1♣)" rettes: de har nu svar på 1♣ (PR 78), men målingen kræver svar på 1♥/1♠, fordi analysemotoren kun går efter forløb, der begynder med 1♥ eller 1♠.
Forventning: kun få forløb fuldføres (Pas, 3NT, 4M-splintere uden åbnersituation), resten rapporteres som UFULDSTÆNDIG; sammenligning med de andre systemer er først rimelig, når åbners genmelding findes. Snitfladen bliver skæv: Præcisions åbner har 11–15, de andre 12–17/12+.

## 6. Verificering, når reglerne bygges
- `huljaeger` på de to situationer: 0 huller, 0 overlap, 0 døde regler (200.000 hænder); `tjek_grundsystem_praecisionskloer.py` udvides.
- Pulje og kortets eksempler tages fra puljen; derefter `tjek_kort_eksempler.py`, `tjek_konventionskort.py`, `byg_seo_kort.py --tjek`, `tjek_bydeform.py`, `tjek_sidefod.mjs`.
- Kortets kildefelt nævner kun Hildebrand, Meckwell Lite, CBF og Lambie-Hanson for svar på 1M (ikke Wikipedia og ikke Wei).

## 7. Spørgsmål til Frank
1. **Invit 3M: 10–12 (min anbefaling) eller 11–12 (CBF)?** Og 3M som invit (Hildebrand), ikke Bergen 3♣/3♦ (Meckwell, CBF)? Bergen kræver egne regler og er uden for denne version.
2. **2/1: udgangskrav (alle tre kilder) med 12+ (anbefalet) eller 11+ (Meckwell)?** Franks "1 rundes krav" har ingen læst kilde.
3. 1NT 8–12 semi-krav (Hildebrand) eller 8–11 (Lambie-Hanson)?
4. Må jeg tilføje "Præcisionsklør" til analysemotoren med egen åbning (punkt 5)?
5. Kan du sende Weis bog eller et systemkort (fx fra Truscott/Garozzo), så kortet kan nævne Wei som belæg? Uden den er Hildebrand hovedkilde.

## 8. Franks valg 19. dec 2026 (svar på punkt 7)
1. 3M = invit 10–12 hp, 4+ trumf, ikke Bergen. 10 hp med 3 trumf = 2M. 2. 2/1 = udgangskrav, 12+ hp, 4+ kort i længste lavere farve. 3. 1NT = 8–12 semi-krav. 4. Præcisionsklør tilføjes analysemotoren med egen åbning; rapporten markerer tydeligt, at den ikke er med i den fælles snitflade. 5. Kortets kildefelt nævner kun Hildebrand, Meckwell Lite, Lambie-Hanson/Slusky og CBF. 6. 3NT: jævn = 4-3-3-3 eller 4-4-3-2, uden 4 spar over 1♥ (indarbejdet i regel 5).
Afgjort (Frank, 19. dec): 3 trumf med 11–12 hp bliver i `uden_for`; 1NT dækker kun hænder uden 3-korts støtte.

## 9. Som bygget (19. dec 2026)
- Regelfilen har situationerne `svar_1hj` (`1♥ - Pas - ?`) og `svar_1sp` (`1♠ - Pas - ?`) med `trumf:`; reglerne er skrevet gensidigt udelukkende. Huljæger: 0 huller og 0 overlap på 200.000 hænder og på alle fordelinger × hp; ingen døde regler. `tools/tjek_grundsystem_praecisionskloer.py` tjekker grænserne (afsnit 4), eksempler og uden-for-hænder.
- 1NT har i praksis 8–11 hp: en hånd med 12 hp uden støtte og uden 4+ spar har altid en 4+ farve i en lavere farve og melder to over en (12+). Teksten på meldingen siger fortsat 8–12.
- Analysemotoren (`tools/maaling/analysemotor.py`) har Præcisionsklør med sin egen åbning; den er ikke i den fælles snitflade. 8.000 giv, seed 20261218: 1.561 i omfang, 465 fuldført (29,8 %), 875 ufuldstændige (åbners genmelding), 221 uden for. Splinteren 4♥ efter 1♠ tælles ikke som udgang.
- Fuldførte forløb er mest Pas (0–7 hp), 3NT og enkelt hævning med åbners pas; tallene (IMP-tab 1,56 pr. giv) kan derfor ikke sammenlignes med de andre systemers, før åbners genmelding findes.
- **23. december 2026 (Franks valg):** Jacoby 2NT og splinter er taget ud af grundsystemtræneren (regelfil, pulje og kort). Hænder med 4+ trumf og 13+ hp står som `uden_for`; konventionerne har egne trænere.
