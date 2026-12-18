# SPEC: Grundsystem Præcisionsklør (grundsystem-praecisionskloer)

Status: spec med kritisk gennemgang og kildetjek, 18. december 2026. **Intet er bygget, og intet bygges, før Frank siger til.**

## 1. Afgrænsning (version 1)
Kun åbningsvalget, som Polsk klør: én situation `aabning` (forløb "?"), samme mønster som `grundsystem-polsk-klor` og `grundsystem-center-system` (regelfil `dealer/regler/grundsystem-praecisionskloer.yaml`, modul, pulje, kort, `tjek_grundsystem_praecisionskloer.py`, gruppen Grundsystemer, én linje i `docs/specs/README.md`). Svar på 1♣ og åbners genmeldinger venter (se afsnit 5). Kortets "Ikke at forveksle med": Polsk klør og standard 5-korts major.

## 2. Kildetjek
- **Wikipedia, Precision Club** (hentet; lagret kopi fra 4. september 2026): 1♣ 16+; 1♦ 11–15 uden 5-farve major og uden 6-farve klør; 1♥/1♠ 11–15 med 5-farve; 1NT 13–15 jævn (12–15 i én opstilling, 14–16 i varianter); 2♣ 11–15 med 6 klør eller 5 klør + 4-farve major; 2♦ 11–15 med 4-3-1-5, 3-4-1-5, 4-4-1-4 eller 4-4-0-5 (♠-♥-♦-♣), uden 5-farve major og uden 6 klør; 2♥/2♠ svag 6–10 med 6-farve; **2NT 22–24 jævn**. Svar på 1♣: 1♦ 0–7; 1♥/1♠/2♣/2♦ 8+ med 5-farve; **1NT 8–10 jævn; 2NT 11–13 eller 16+ jævn; 3NT 14–15 jævn**; 2♥/2♠ 4–7 med 6-farve (i nyere varianter 8+ med 4-4-4-1).
- **Ikke åbnet:** C.C. Wei (1969/70), Truscott/Garozzo, BridgeHands/BridgeBum. De står i Franks tekst, men jeg har ikke set dem; en søgning gav kun lister over systemkort og forumtråde (fx BBO "Precision 1D/2C variant questions", Modified Precision-kort fra Bridge Canada). Kilderne skal åbnes, før kortets kildefelt nævner dem som belæg.

## 3. Kritisk gennemgang af Franks tekst
1. **2♦-mønstrene er i orden.** Fordelingerne står som ♠-♥-♦-♣, så 4-4-1-4, 4-4-0-5, 4-3-1-5 og 3-4-1-5 har alle 0–1 ruder, som Wikipedia. Ud over de fire er der ingen hænder med højst 1 ruder, som ikke er 5-farve major eller 6 klør (regnet igennem), så 1♦ får altid 2+ ruder.
2. **Overlap 2♣/2♦:** 4-3-1-5 og 3-4-1-5 har 5 klør og en 4-farve major, så de opfylder både 2♣ ("5 klør + 4 major") og 2♦. Wikipedia siger det ikke. Forslag: 2♦ går forud for 2♣, så 2♣ er 6+ klør eller 5 klør + 4 major med 2+ ruder.
3. **1NT-svar "8–10 eller 14+" har hul ved 11–13** og passer ikke med kilden: 1NT 8–10, 2NT 11–13 eller 16+, 3NT 14–15. Rettes til Wikipedias tal (kun relevant, når svar på 1♣ bygges).
4. **2NT-åbning:** Franks tabel har 21–22 (eller 20–21) og siger samtidig, at jævne 16–20 åbner 1♣; Wikipedia har 22–24. Med 21–22 er 21 hp jævn et hul, hvis 1♣-genmeldingerne ikke dækker det. Forslag: Wikipedias 22–24; jævne 16–21 og alt ubalanceret 16+ åbner 1♣.
5. **"Pas = 0–10 HP"** er næsten rigtigt: 6–10 hp med 6-farve major er svag 2M, og 11–15 hp åbner altid noget. Hænder med 5 hp og 6-farve major findes i Franks tekst (5–10) men ikke i kilden (6–10): forslag 6–10 og 0–5 med 6 major = Pas.
6. **1NT med 5-farve major:** Franks tabel tillader det, Wikipedia har 1♥/1♠ som "5-farve" uden at nævne jævn fordeling. Forslag: jævn 13–15 med 5 i major åbner 1NT (Franks tabel); ubalanceret med 5 major åbner 1M.
7. **Åbners genmeldinger (afsnit 4 i teksten) er ikke i kilderne** og modsiger tabellen (1NT 16–18 efterlader 19–21 jævn uden melding, 2NT 21–22 passer ikke med 2NT-åbningen). Udenfor v1.
8. **1♦ "(alerteres ved kort ruder)", "1 rundekrav", "alerteres":** DBf's alertregler er ikke tjekket; kortet bruger passivformen "alerteres" kun for 1♣, 2♣ og 2♦, som er kunstige, og nævner intet om 1♦.
9. **Grænsefladen til Polsk klør:** begge har 1♣ som stærk/kunstig; Polsk klør har 1♣ også med 12–14 jævn, Præcision kun 16+. Står i "Ikke at forveksle med".

## 4. Regler til version 1 (efter forslagene ovenfor)
Prioritet fra oven (første træf): 
- **1♣:** hp ≥ 16 (alle fordelinger) undtagen 2NT-hænder.
- **2NT:** jævn og hp 22–24 (jævn 25+ går i 1♣ og er uden for, hvis det ikke dækkes).
- **1NT:** jævn og hp 13–15.
- **1♠ / 1♥:** hp 11–15, 5+ i farven (længste major; 5-5 og 5 major + 6 klør er uden for, fordi kilden tier).
- **2♦:** hp 11–15, ikke 5+ major, ikke 6+ klør, ruder ≤ 1 (4-4-1-4, 4-4-0-5, 4-3-1-5, 3-4-1-5).
- **2♣:** hp 11–15, 6+ klør, eller 5 klør + 4 major, ikke 2♦-mønstret, ikke 5+ major.
- **1♦:** resten af 11–15 (12 hp jævn, 11–12 uden major osv.).
- **2♥ / 2♠:** hp 6–10, 6-farve major.
- **Pas:** hp ≤ 10 uden 6-farve major.
- **Uden for:** 7+ farve eller 3-åbninger (hp ≤ 10), 3NT gambling, 6-farve major med 11–15 og 5 major + 6 klør, jævn 16+ uden dækning, 5-5 i major (uenig kilde).
Kontrol: 0 huller og 0 overlap på 200.000 hænder (`huljaeger`), puljen genbygges, kortets eksempler tages fra puljen, derefter `tjek_kort_eksempler.py`, `tjek_konventionskort.py`, `byg_seo_kort.py --tjek`, `tjek_bydeform.py` og `tjek_sidefod.mjs`.

## 5. Efter version 1
Svar på 1♣ og åbners genmeldinger (kræver kilde: Wei eller BridgeHands, åbnet og læst), konkurrence.

## 6. Spørgsmål til Frank
1. 2NT-åbning 22–24 (kilden) eller 21–22 (din tekst)?
2. Rækkefølgen 2♦ før 2♣ ved 4-3-1-5 og 3-4-1-5 (forslag: ja)?
3. Jævn 13–15 med 5-farve major: 1NT (din tabel) eller 1M?
4. Må jeg åbne Wei/BridgeHands og bruge dem som kilde, eller kan du sende systemkort eller dokument (som med Center-system)?

## 7. Afklaret (Franks svar, 18. december 2026) og bygget
1. 2NT-åbning 22–24; jævne 16–21 åbner 1♣ (jævn 25+ er også 1♣).
2. 2♦ går forud for 2♣ ved 4-3-1-5 og 3-4-1-5; 2♣ med 5 klør og en 4-korts major kræver 2+ ruder.
3. Jævn 13–15 med 5-korts major åbner 1NT.
4. Kun Wikipedia (Precision Club) er læst og står i kildefeltet; Wei, Truscott/Garozzo og BridgeHands er ikke kilde endnu (BridgeHands må åbnes som forberedelse til version 2, svar på 1♣).
Rettelse til afsnit 4: en 6-korts major med 11–15 hp åbner 1M ("5+ kort"); den er ikke uden for. Uden for er 5-5 i majorerne, 5-korts major med 6+ klør, 6-korts major under 6 hp, 6–10 hp med 6-korts major og en anden 5+ farve, og 7+ farve under 11 hp.
Bygget: `dealer/regler/grundsystem-praecisionskloer.yaml`, 11 meldinger i én situation, `tools/tjek_grundsystem_praecisionskloer.py`.

## 8. Version 2: svar på 1♣ (bygget 19. december 2026)
Frank valgte kernen hvor Wikipedia og Hildebrand (bygget på Wei) er enige (se `/mnt/project-files/grundsystemer/KILDER-praecisionskloer-v2.md`): situationen `svar_1kl` ("1♣ - Pas - ?"): 1♦ 0–7 hp (ikke 4–7 hp med 6-korts major), 2♥/2♠ 4–7 hp med 6+, 1NT 8–10, 2NT 11–13 eller 16+, 3NT 14–15 (jævn uden 5-farve), 1♥/1♠ 8+ hp med 5+ (længste major), 2♣/2♦ 8+ hp med 5+ i den længste minor uden 5-korts major. Uden for: 8+ hp med 4-4-4-1, 4–7 hp med 7+ farve eller 6-6 i majorerne, 5-5 i majorerne og 5-5 i minorerne (8+ hp). Overførselssvar (Zaremba, Lambie-Hanson) og åbners genmeldinger efter 1♣–1♦ er ikke med.
