# Spec: åbners genmelding i 2/1 (19. dec 2026; valgene afgjort og bygget samme dag)

Grundlag: `hul_rapport.md` (analysemotor trin 1, 8.000 giv, seed 20261218; PR 80). Kun 2/1 her; Nordisk Standard følger bagefter, når 2/1 er bygget og målt.
Regel fra husreglerne: tal, som kilden ikke angiver, skrives ikke ind. Hvor jeg selv har regnet en grænse, står det som "regnet", ikke som kilde.

## 1. Hvad hullerne er (antal af 1.726 forløb i omfang)
| Sekvens | Antal | Status i dag |
|---|---|---|
| `1♥ - Pas - 1♠ - Pas - ?` | 196 | ingen situation |
| `1♠ - Pas - 2♠ - Pas - ?` | 168 | ingen situation |
| `1♥ - Pas - 2♥ - Pas - ?` | 110 | ingen situation |
| `1♠ - Pas - 1NT - Pas - ?` | 102 UDEN FOR (+0 hul) | situation findes, hånden udeladt |
| `1♥ - Pas - 1NT - Pas - ?` | 29 UDEN FOR | som ovenfor |

Dertil kommer, uden for din liste, åbners genmelding efter to over en (`1♠ - 2♦` 29, `1♠ - 2♣` 20, `1♥ - 2♦` 13, `1♥ - 2♣` 9; i alt 71, 4 %) og efter 3M (`1♥ - 3♥` 27, `1♠ - 3♠` 21). De er ikke med i denne spec, men er de næste, især 2/1 selv.

De 131 UDEN FOR-hænder i 1M-1NT fordeler sig sådan (første udeladelsesregel, der rammer):
| Hændertype | 1♠ | 1♥ |
|---|---|---|
| 5-4 i majorerne, højst 16 hp | 55 | 13 |
| 15 hp med 6+ trumf | 18 | 3 |
| 6+ trumf og 4+ i den anden major | 10 | 11 |
| 6+ trumf og 18+ hp | 11 | 1 |
| 19+ hp ubalanceret | 5 | 1 |
| 4-4 i minorerne | 3 | 0 |

## 2. Kildetjek
Læst: Dubois (pfdubois.github.io/BridgeBidding/OpenerRebid.html, kapitel 11), Marston (danluu.com/bridge/marston-2-over-1), Georgia Tech-klubbens "Opener's rebids" (PDF), Wikipedia "Forcing notrump", kwbridge.com/1ntforce.htm, Richmond BA "2over1 forcingnt" (PDF). Sider hentet via kopi; Cohen og SAYC-bogen er ikke læst direkte.

### 2.1 Efter 1M-1NT (forcerende)
- Forcerende: Dubois og Wikipedia (åbner må ikke passe). **Marston kalder den semi-forcerende** (åbner kan passe med flad minimum). Filen bruger allerede rundekrav; for flad 12–14 gør det ingen forskel, fordi 2♣/2♦ må være kort.
- 2M: 6+ kort. Dubois 12–15, kwbridge 12–15, Wikipedia 12–16 (variant).
- 3M: 6+ kort, Dubois 15–17, Marston 15–16, Georgia Tech/kwbridge 16–18. **15 hp er kildestridigt** (2M eller 3M), og filen udelader derfor 15 hp med 6+ trumf.
- 2NT: Dubois 18–19 jævn, Wikipedia ca. 18, kwbridge 17–18, Marston 17–19 hp.
- Hoppeskift: Dubois 19+, Wikipedia 19+ (standard) / 17+ (variant), kwbridge 18+. Krav til udgang.
- Ny farve billigt: naturlig; **2♥ efter 1♠** er kildestridigt. kwbridge og Richmond: 4+ hjerter, 12–15, ikke krav. Wikipedia (variant): 12–16. Dubois og filen i dag: reverse 17+, krav i en runde.
- 5-4-2-2 (5♥ 4♠ efter 1♥): Wikipedia: meld 2♣, "en to-korts farve". Dubois: åbner kan være nødt til at melde en kort minor.
- 3-korts minor: meld den; ved 3-3 i minorerne 2♣ (Wikipedia).
- 6-4 minimum: meld 6-farven (kwbridge); med 15–17 og en 4-farve melder Richmond 2 i 4-farven og prøver senere.

### 2.2 Efter 1M-2M (enkelt hævning, 6–9 hp)
- Dubois: svarer passer, medmindre udgang kan gå; "ud over 2M betyder omkring 26 point samlet". Anbefaler hjælpefarve-forsøg; 3M som forsøg kaldes "obstruktivt" af eksperter.
- Georgia Tech: **1M-2M-3M = 16–18 hp, inviterer til udgang.**
- Marston og Wikipedia dækker ikke sekvensen. Ingen kilde giver en grænse for, hvornår åbner passer, ud over Georgia Techs 16–18. Grænserne i punkt 3.2 er derfor regnede.

### 2.3 Efter 1♥-1♠ (svarer har 4+ spar, 6+ hp)
- Hævning: 2♠ med 4 spar (Dubois "normalt 4 spar"; Marston 13–15 point inkl. korthed; Georgia Tech 12–15). 3♠: Dubois 15–17, Marston 16–18 point. 4♠ eller splinter: Dubois over 17, Marston 19+.
- 1NT: Dubois "minimum, jævn"; Marston 12–14. 2♥ (6+): Dubois 12–14, Marston 12–15. 3♥: Dubois 15–17. 4♥: Dubois 19+. 2NT: Dubois 18–19, Marston 18–19.
- Anden farve på 2-trinnet (2♣/2♦): Marston 12–17, ikke reverse (efter 1♥-1♠ kan åbner ikke reverse).
- Dubois: 1♠ er ubegrænset, så åbner må melde igen.

## 3. Forslag til regler (efter kilderne ovenfor)
Alle meldinger fra åbners egen hånd (`hp`, længder, `jævn`), som i filens øvrige regler. "Ikke krav" betyder, at svarer må passe.

### 3.1 `1M - 1NT` (luk de 131)
Foreslår, at de to største grupper lukkes med kilder, og at resten forbliver udeladt, til du vælger:
1. **5-4 i majorerne, højst 16 hp (68 hænder).** Fjern udeladelsen. Meld længste minor med 3+ kort, **ellers 2♣** (Wikipedia, 5-4-2-2). 2♠/2♥ (reverse) bliver ved at kræve 17+, som i dag.
   - *Alternativ (kwbridge, Richmond, Wikipedia-varianten):* efter 1♠-1NT er 2♥ naturlig med 4+ hjerter og 12–16, ikke krav. Så er 2♥ ikke længere et rundekrav, og svarers opfølgning (fase 4) skal bygges om. Min anbefaling er første valg, fordi filen og svarers fase 4 allerede bygger på reverse 17+.
2. **6+ trumf og 4+ i den anden major (21 hænder).** Højst 14 hp: 2M (kwbridge: "meld 6-farven"). 15–17: 3M (Dubois; Richmond melder i stedet 2 i 4-farven, som her ville være et reverse). 17+ med 4 spar efter 1♥: Dubois og kwbridge siger reverse 2♠ (forcerende). Foreslår 2M ved højst 14 og 3M ved 15–17 (15 hp med 6 trumf er stadig udeladt), og 17+ forbliver udeladt (kilderne er enige om 2♠, men filens 3♥ fanger 17 hp først).
3. **15 hp med 6+ trumf (21):** forbliver udeladt (kildestridigt, punkt 2.1). Vælg: 15 = 2M (Dubois, kwbridge) eller 3M (Dubois' 15–17 og din fil).
4. **6+ trumf og 18+ hp (12) og 19+ ubalanceret (6):** foreslår 3 i ny farve som hoppeskift, krav til udgang, **19+ hp** (Dubois, Wikipedia standard); 18 hp ubalanceret er ikke dækket af nogen kilde (Dubois: 2NT til 19, hoppeskift 19+), så 18 hp forbliver udeladt.
5. **4-4 i minorerne (3):** ingen kilde siger, hvilken minor. Forbliver udeladt.

Forventet effekt: 68 + 21 (delvis) + 6 hænder lukkes; resten (ca. 40) er kildestridige og bliver ved at stå som "UDEN FOR", så huljægeren stadig er ren.

### 3.2 `1M - 2M` (6–9 hp, 3+ trumf)
Regnet ud fra svarers 6–9 hp og ca. 25 hp til udgang (Dubois nævner 26 samlet; Georgia Tech 16–18 for forsøget):
- **Pas: 12–15 hp** (15 + 9 = 24, kommer ikke i udgang).
- **3M, forsøg: 16–18 hp** (Georgia Tech; ikke krav).
- **4M: 19+ hp** (19 + 6 = 25).
- Hænder med 6+ trumf og 16+ hp følger samme trin; 4-korts bifarve (hjælpefarve-forsøg) tages ikke med i trin 2.
- Valg til dig: **A)** kun 3M som forsøg (min anbefaling: ét forsøg, få huller, simpel fase 4), eller **B)** Dubois' hjælpefarve-forsøg (ny farve på 3-trinnet) som tillæg. B kræver en regel for hver mulig bifarve og en fase 4 til svarers svar.
- Slem (19+ med korte farver/kontroller) er uden for denne spec.

### 3.3 `1♥ - 1♠` (svarer 6+ hp, 4+ spar)
Rækkefølge (første passende):
1. 4♠: 4+ spar og 18+ hp (Dubois "over 17"; Marston 19+). Vælg 18 eller 19; jeg foreslår 18 (Dubois).
2. 3♠: 4+ spar, 15–17.
3. 2♠: 4+ spar, 12–14.
4. 4♥: 6+ hjerter, 19+. 3♥: 6+, 15–17 (15 hp med 6 hjerter stadig udeladt som i 3.1). 2♥: 6+, højst 14.
5. 2NT: jævn, 18–19.
6. 1NT: jævn, højst 14 (mindre end 15–17, som åbner 1NT).
7. 2♣/2♦: 4+ kort i farven, 12–17, naturlig; ved 4-4 i minorerne ingen kilde (udeladt).
8. 3♣/3♦: hoppeskift, 4+ kort, 19+ (krav til udgang).
Åbne i 3.3: 3 spar med korthed (Dubois: nogle melder 2♠ med 3), 18 hp ubalanceret uden spar-støtte, splinter.

### 3.4 `1♠ - 2♠`/`1♥ - 2♥`: se 3.2.

## 4. Åbne punkter til dig (kun dem, kilderne ikke afgør)
1. 2♥ efter 1♠-1NT: reverse 17+ (min anbefaling) eller naturlig 12–16.
2. 15 hp med 6-farve efter 1M-1NT (og efter 1♥-1♠): 2M eller 3M.
3. 18 hp ubalanceret efter 1M-1NT og 1♥-1♠.
4. 4♠ efter 1♥-1♠: 18+ eller 19+.
5. 1M-2M: kun 3M-forsøg (A) eller også hjælpefarve (B).
6. 4-4 i minorerne: ingen kilde.

## 5. Verificering, når reglerne bygges
- Huljæger (200.000 hænder) på hver ny situation: 0 huller, 0 overlap, 0 døde regler (`regelmotor.huljaeger`).
- Analysemotor på de samme 8.000 giv: fuldførelsesgraden skal stige ud over de nuværende 18,3 %, men først når også svarers 2. melding (fase 4) findes, fuldføres forløbene (kun Pas efter 2M og udgangsbud afslutter nu). Specen til fase 4 følger efter dine valg i punkt 4.
- Ingen ændring af Nordisk Standard, DBS eller Center-system.

## 6. Afgjort 19. dec 2026 og bygget (Franks svar efter rådgiverens forslag; koordinatorens rettelse 18+)
1. 2♥ efter `1♠ - 1NT`: naturlig, ikke krav (hjerter er lavere end spar, så det er ingen reverse). Spring i ny farve med **18+** hp (3♥). **17 hp** er ikke afgjort af nogen kilde eller i svaret; reglen lader 17 hp melde 2♥ (12–17), så ingen hånd falder igennem. 2♠ efter `1♥ - 1NT` er stadig reverse med 17+.
2. 15 hp med 6-farve efter 1M-1NT: 2M (højst 15), 3M er 16–18 (invit), 4M 19+.
3. 18+ ubalanceret: spring i ny farve (3♣/3♦, efter 1♠ også 3♥), udgangskrav; med 6+ i åbningsfarven 3M (16–18) eller 4M (19+).
4. 4♠ efter `1♥ - 1♠`: 19+; 3♠ 16–18; 2♠ højst 15.
5. 1M-2M: Pas højst 15, 3M 16–18, 4M 19+. Hjælpefarve-forsøg hører til et eget konventionskort.
6. 4-4 i minorerne: 2♣ (3♣ med 18+). Samme valg efter `1♥ - 1♠`, uden at nogen kilde siger det.
Regnede, ikke kildefæstede grænser (står på kortet og i regelfilens kommentar): 16–18 og 19+ efter 1M-2M (kun 3M = 16–18 har en kilde), 19+ for 4♠, 17 hp for 2♥ og 4-4 klør.
Resultat: huljægeren melder 0 huller, 0 overlap og 0 døde regler på alle fem åbner-situationer (200.000 tilfældige hænder og alle fordelinger × hp). Analysemotoren på de samme 8.000 giv: fuldførte forløb for 2/1 steg fra 316 (18,3 %) til 553 (32,0 %).
