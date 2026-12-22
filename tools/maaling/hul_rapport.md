Giv: 8000, seed 20261218, kontrolsum b3f4d7045d3e6f8a

## Fuldførelse pr. system

| System | Giv i omfang (åbner 1♥/1♠) | Fuldført | UFULDSTÆNDIG | HUL | UDEN FOR | Uden for omfang |
|---|---|---|---|---|---|---|
| 2/1 | 1726 | 1497 (86.7 %) | 226 (13.1 %) | 0 | 3 (0.2 %) | 6274 |
| Dansk Bridge Standard | 1890 | 1755 (92.9 %) | 130 (6.9 %) | 0 | 5 (0.3 %) | 6110 |
| Nordisk Standard | 1726 | 1362 (78.9 %) | 330 (19.1 %) | 0 | 34 (2.0 %) | 6274 |
| Center-system | 1963 | 1800 (91.7 %) | 160 (8.2 %) | 0 | 3 (0.2 %) | 6037 |
| Præcisionsklør | 1561 | 465 (29.8 %) | 875 (56.1 %) | 0 | 221 (14.2 %) | 6439 |

## Nøgletal på fuldførte forløb (eget udsnit)

| System | Fuldførte | Ramt niveau | Strain-træf | Kontrakt går hjem | IMP-tab pr. giv (95 % CI) |
|---|---|---|---|---|---|
| 2/1 | 1497 | 69.9 % | 59.8 % | 73.9 % | 3.35 ± 0.21 |
| Dansk Bridge Standard | 1755 | 69.2 % | 56.4 % | 72.8 % | 3.54 ± 0.20 |
| Nordisk Standard | 1362 | 60.9 % | 68.9 % | 81.6 % | 3.77 ± 0.22 |
| Center-system | 1800 | 71.4 % | 54.6 % | 71.4 % | 3.39 ± 0.19 |
| Præcisionsklør | 465 | 89.0 % | 54.0 % | 66.5 % | 1.56 ± 0.23 |

## Fælles fuldført snitflade (1203 giv)

| System | Fuldførte | Ramt niveau | Strain-træf | Kontrakt går hjem | IMP-tab pr. giv (95 % CI) |
|---|---|---|---|---|---|
| 2/1 | 1203 | 72.4 % | 62.3 % | 73.4 % | 3.01 ± 0.22 |
| Dansk Bridge Standard | 1203 | 71.6 % | 60.6 % | 74.2 % | 3.16 ± 0.22 |
| Nordisk Standard | 1203 | 62.0 % | 69.1 % | 81.2 % | 3.55 ± 0.22 |
| Center-system | 1203 | 72.4 % | 59.3 % | 73.2 % | 3.12 ± 0.22 |

Præcisionsklør er **ikke** med i den fælles snitflade (åbner har 11–15 hp mod 12+ hos de andre, og forløbene stopper ved åbners genmelding); dens tal ovenfor er derfor ikke sammenlignelige med de andres.

Snitfladen er et skævt udsnit: systemerne fuldfører i forskellige hænder (se profilen af de forløb, der ikke fuldføres, i hulrapporten).


# Hulrapport: meldesekvenser uden regelfil (trin 1, analysemotor)

Hver række er en sekvens, hvor motoren stoppede. **UFULDSTÆNDIG** = ingen situation i regelfilen for sekvensen; **HUL** = situationen findes, men ingen regel passer hånden; **UDEN FOR** = reglen siger bevidst, at hånden ikke er med. Profil = hp-spænd (minimum–maksimum, median) og de tre hyppigste fordelinger (spar-hjerter-ruder-klør) for den, der manglede en regel.

## 2/1

229 af 1726 forløb i omfang stoppede.

| # | Status | Sekvens | Antal | % af i omfang | hp (min–maks, median) | Hyppigste fordelinger | Trumf i åbners farve (min–maks) |
|---|---|---|---|---|---|---|---|
| 1 | UFULDSTÆNDIG | `1♠ - Pas - 2NT - Pas - ?` | 24 | 1.4 % | 12–19, 13 | 5-4-2-2 (3), 5-2-2-4 (3), 5-4-1-3 (2) | 5–7 |
| 2 | UFULDSTÆNDIG | `1♥ - Pas - 2NT - Pas - ?` | 17 | 1.0 % | 12–17, 13 | 2-5-4-2 (4), 2-5-2-4 (2), 3-5-1-4 (2) | 5–6 |
| 3 | UFULDSTÆNDIG | `1♠ - Pas - 4♣ - Pas - ?` | 9 | 0.5 % | 12–13, 12 | 5-3-2-3 (2), 7-1-2-3 (1), 5-2-2-4 (1) | 5–7 |
| 4 | UFULDSTÆNDIG | `1♠ - Pas - 1NT - Pas - 2♦ - Pas - 2♥ - Pas - ?` | 7 | 0.4 % | 12–15, 14 | 5-3-3-2 (2), 5-3-4-1 (2), 5-2-4-2 (1) | 5–5 |
| 5 | UFULDSTÆNDIG | `1♥ - Pas - 1♠ - Pas - 2♦ - Pas - 3♦ - Pas - ?` | 7 | 0.4 % | 13–17, 15 | 1-5-4-3 (3), 2-5-4-2 (2), 1-5-5-2 (1) | 5–5 |
| 6 | UFULDSTÆNDIG | `1♥ - Pas - 1♠ - Pas - 2♣ - Pas - 2♦ - Pas - ?` | 7 | 0.4 % | 12–13, 13 | 3-5-1-4 (2), 1-5-3-4 (2), 0-5-4-4 (1) | 5–5 |
| 7 | UFULDSTÆNDIG | `1♠ - Pas - 1NT - Pas - 2♣ - Pas - 3♣ - Pas - ?` | 6 | 0.3 % | 12–16, 14 | 5-3-1-4 (3), 5-3-2-3 (1), 5-2-3-3 (1) | 5–5 |
| 8 | UFULDSTÆNDIG | `1♥ - Pas - 1♠ - Pas - 3♦ - Pas - 3♥ - Pas - ?` | 6 | 0.3 % | 18–20, 20 | 2-5-5-1 (2), 2-5-4-2 (1), 1-5-4-3 (1) | 5–5 |
| 9 | UFULDSTÆNDIG | `1♥ - Pas - 1♠ - Pas - 2♣ - Pas - 3♣ - Pas - ?` | 5 | 0.3 % | 12–17, 13 | 2-5-2-4 (2), 0-5-4-4 (1), 1-5-2-5 (1) | 5–5 |
| 10 | UFULDSTÆNDIG | `1♠ - Pas - 4♥ - Pas - ?` | 5 | 0.3 % | 12–17, 13 | 6-2-2-3 (2), 7-1-2-3 (1), 6-1-3-3 (1) | 5–7 |
| 11 | UFULDSTÆNDIG | `1♠ - Pas - 1NT - Pas - 2♣ - Pas - 3♦ - Pas - ?` | 5 | 0.3 % | 12–14, 12 | 5-3-2-3 (3), 5-2-2-4 (1), 5-3-1-4 (1) | 5–5 |
| 12 | UFULDSTÆNDIG | `1♠ - Pas - 1NT - Pas - 2♥ - Pas - 3♣ - Pas - ?` | 5 | 0.3 % | 12–15, 13 | 5-4-2-2 (2), 5-4-3-1 (2), 5-5-3-0 (1) | 5–5 |
| 13 | UFULDSTÆNDIG | `1♠ - Pas - 4♦ - Pas - ?` | 5 | 0.3 % | 12–15, 14 | 6-1-2-4 (1), 5-2-4-2 (1), 5-3-3-2 (1) | 5–6 |
| 14 | UFULDSTÆNDIG | `1♠ - Pas - 1NT - Pas - 2♣ - Pas - 2♥ - Pas - ?` | 4 | 0.2 % | 12–13, 13 | 5-1-3-4 (2), 5-3-1-4 (1), 5-2-3-3 (1) | 5–5 |
| 15 | UFULDSTÆNDIG | `1♠ - Pas - 2♦ - Pas - 2♠ - Pas - 2NT - Pas - ?` | 4 | 0.2 % | 13–14, 14 | 6-3-2-2 (2), 5-2-2-4 (1), 6-1-2-4 (1) | 5–6 |
| 16 | UFULDSTÆNDIG | `1♥ - Pas - 1NT - Pas - 2♣ - Pas - 3♣ - Pas - ?` | 4 | 0.2 % | 12–15, 14 | 1-5-3-4 (1), 1-5-2-5 (1), 3-5-2-3 (1) | 5–5 |
| 17 | UFULDSTÆNDIG | `1♥ - Pas - 4♣ - Pas - ?` | 4 | 0.2 % | 12–15, 14 | 3-6-1-3 (2), 3-5-4-1 (1), 2-5-3-3 (1) | 5–6 |
| 18 | UFULDSTÆNDIG | `1♠ - Pas - 2♦ - Pas - 2♠ - Pas - 3♠ - Pas - ?` | 4 | 0.2 % | 12–14, 12 | 5-2-1-5 (1), 6-1-2-4 (1), 5-0-4-4 (1) | 5–6 |
| 19 | UFULDSTÆNDIG | `1♠ - Pas - 1NT - Pas - 2♣ - Pas - 3♥ - Pas - ?` | 4 | 0.2 % | 13–14, 14 | 5-2-3-3 (2), 5-1-2-5 (1), 5-0-3-5 (1) | 5–5 |
| 20 | UFULDSTÆNDIG | `1♥ - Pas - 1♠ - Pas - 2♦ - Pas - 2♠ - Pas - ?` | 4 | 0.2 % | 12–16, 16 | 1-5-5-2 (2), 1-5-4-3 (2) | 5–5 |

## Dansk Bridge Standard

135 af 1890 forløb i omfang stoppede.

| # | Status | Sekvens | Antal | % af i omfang | hp (min–maks, median) | Hyppigste fordelinger | Trumf i åbners farve (min–maks) |
|---|---|---|---|---|---|---|---|
| 1 | UFULDSTÆNDIG | `1♥ - Pas - 1♠ - Pas - 2♣ - Pas - 2♦ - Pas - ?` | 10 | 0.5 % | 12–15, 13 | 3-5-1-4 (4), 2-5-2-4 (3), 1-5-3-4 (2) | 5–5 |
| 2 | UFULDSTÆNDIG | `1♥ - Pas - 1♠ - Pas - 2♦ - Pas - 3♦ - Pas - ?` | 7 | 0.4 % | 13–17, 15 | 1-5-4-3 (3), 2-5-4-2 (2), 1-5-5-2 (1) | 5–5 |
| 3 | UFULDSTÆNDIG | `1♥ - Pas - 1♠ - Pas - 3♦ - Pas - 3♥ - Pas - ?` | 7 | 0.4 % | 18–21, 20 | 2-5-4-2 (2), 2-5-5-1 (2), 1-5-4-3 (1) | 5–5 |
| 4 | UFULDSTÆNDIG | `1♥ - Pas - 1♠ - Pas - 2♦ - Pas - 2♠ - Pas - ?` | 6 | 0.3 % | 12–16, 16 | 1-5-5-2 (3), 1-5-4-3 (2), 3-5-4-1 (1) | 5–5 |
| 5 | UFULDSTÆNDIG | `1♥ - Pas - 1♠ - Pas - 2♣ - Pas - 3♣ - Pas - ?` | 5 | 0.3 % | 12–17, 13 | 2-5-2-4 (2), 0-5-4-4 (1), 1-5-2-5 (1) | 5–5 |
| 6 | UFULDSTÆNDIG | `1♠ - Pas - 2♣ - Pas - 2♥ - Pas - 3♦ - Pas - ?` | 5 | 0.3 % | 12–16, 13 | 5-4-3-1 (2), 5-5-2-1 (1), 5-5-1-2 (1) | 5–5 |
| 7 | UFULDSTÆNDIG | `1♥ - Pas - 1♠ - Pas - 1NT - Pas - 2♠ - Pas - ?` | 4 | 0.2 % | 12–13, 12 | 3-5-3-2 (2), 3-4-3-3 (1), 2-5-3-3 (1) | 4–5 |
| 8 | UFULDSTÆNDIG | `1♠ - Pas - 2♦ - Pas - 2♥ - Pas - 3♦ - Pas - ?` | 4 | 0.2 % | 12–17, 16 | 5-4-3-1 (1), 5-4-1-3 (1), 5-4-2-2 (1) | 5–5 |
| 9 | UFULDSTÆNDIG | `1♥ - Pas - 1♠ - Pas - 4♠ - Pas - 4NT - Pas - ?` | 4 | 0.2 % | 16–18, 18 | 4-4-3-2 (1), 4-4-2-3 (1), 4-5-1-3 (1) | 4–6 |
| 10 | UFULDSTÆNDIG | `1♠ - Pas - 2♣ - Pas - 2♥ - Pas - 3♣ - Pas - ?` | 4 | 0.2 % | 13–16, 14 | 5-4-2-2 (2), 5-5-3-0 (1), 5-5-1-2 (1) | 5–5 |
| 11 | UFULDSTÆNDIG | `1♥ - Pas - 1♠ - Pas - 2♦ - Pas - 3♣ - Pas - ?` | 4 | 0.2 % | 13–14, 14 | 2-5-4-2 (3), 1-5-4-3 (1) | 5–5 |
| 12 | UFULDSTÆNDIG | `1♥ - Pas - 1♠ - Pas - 3♣ - Pas - 3♥ - Pas - ?` | 4 | 0.2 % | 19–21, 19 | 3-5-1-4 (2), 1-5-3-4 (1), 1-5-2-5 (1) | 5–5 |
| 13 | UFULDSTÆNDIG | `1♥ - Pas - 2♣ - Pas - 2♦ - Pas - 2♠ - Pas - ?` | 3 | 0.2 % | 12–13, 12 | 2-5-4-2 (2), 4-5-4-0 (1) | 5–5 |
| 14 | UFULDSTÆNDIG | `1♠ - Pas - 2♣ - Pas - 3♠ - Pas - 4NT - Pas - ?` | 3 | 0.2 % | 16–17, 16 | 6-2-4-1 (1), 7-3-1-2 (1), 6-3-3-1 (1) | 6–7 |
| 15 | UFULDSTÆNDIG | `1♠ - Pas - 2♦ - Pas - 3♣ - Pas - ?` | 3 | 0.2 % | 10–17, 10 | 1-3-6-3 (1), 1-5-6-1 (1), 3-4-4-2 (1) | 1–3 |
| 16 | UFULDSTÆNDIG | `1♠ - Pas - 2♦ - Pas - 4♦ - Pas - ?` | 3 | 0.2 % | 11–17, 11 | 3-3-4-3 (2), 3-2-5-3 (1) | 3–3 |
| 17 | UFULDSTÆNDIG | `1♠ - Pas - 2♥ - Pas - 3♦ - Pas - ?` | 3 | 0.2 % | 10–10, 10 | 0-7-3-3 (1), 1-5-4-3 (1), 1-7-0-5 (1) | 0–1 |
| 18 | UFULDSTÆNDIG | `1♥ - Pas - 1♠ - Pas - 3♠ - Pas - 4NT - Pas - ?` | 3 | 0.2 % | 12–13, 12 | 4-6-3-0 (1), 4-5-3-1 (1), 4-6-2-1 (1) | 5–6 |
| 19 | UFULDSTÆNDIG | `1♥ - Pas - 1NT - Pas - 3♦ - Pas - 3♥ - Pas - ?` | 3 | 0.2 % | 18–21, 18 | 3-5-4-1 (1), 2-5-4-2 (1), 3-5-5-0 (1) | 5–5 |
| 20 | UDEN FOR | `1♠ - Pas - ?` | 3 | 0.2 % | 12–17, 13 | 3-4-3-3 (1), 4-3-3-3 (1), 4-0-5-4 (1) | 3–4 |

## Nordisk Standard

364 af 1726 forløb i omfang stoppede.

| # | Status | Sekvens | Antal | % af i omfang | hp (min–maks, median) | Hyppigste fordelinger | Trumf i åbners farve (min–maks) |
|---|---|---|---|---|---|---|---|
| 1 | UFULDSTÆNDIG | `1♠ - Pas - 1NT - Pas - 2♥ - Pas - 2♠ - Pas - ?` | 16 | 0.9 % | 12–17, 14 | 5-4-2-2 (5), 5-4-3-1 (5), 5-4-1-3 (3) | 5–5 |
| 2 | UFULDSTÆNDIG | `1♠ - Pas - 1NT - Pas - 2♦ - Pas - 2♠ - Pas - ?` | 13 | 0.8 % | 13–18, 14 | 5-2-4-2 (6), 5-3-4-1 (2), 5-2-5-1 (1) | 5–5 |
| 3 | UDEN FOR | `1♥ - Pas - 1♠ - Pas - 2♥ - Pas - ?` | 12 | 0.7 % | 10–14, 11 | 4-1-5-3 (3), 5-1-5-2 (2), 4-1-3-5 (1) | 0–1 |
| 4 | UFULDSTÆNDIG | `1♠ - Pas - 2♥ - Pas - 2♠ - Pas - 3♠ - Pas - ?` | 11 | 0.6 % | 12–15, 13 | 6-1-3-3 (3), 6-5-2-0 (1), 7-1-2-3 (1) | 6–7 |
| 5 | UFULDSTÆNDIG | `1♠ - Pas - 1NT - Pas - 2♣ - Pas - 2♠ - Pas - ?` | 11 | 0.6 % | 12–18, 14 | 5-2-2-4 (3), 5-1-2-5 (3), 5-2-1-5 (2) | 5–5 |
| 6 | UFULDSTÆNDIG | `1♥ - Pas - 1♠ - Pas - 2♦ - Pas - 3♦ - Pas - ?` | 10 | 0.6 % | 13–18, 15 | 1-5-4-3 (4), 2-5-5-1 (2), 1-5-5-2 (2) | 5–5 |
| 7 | UFULDSTÆNDIG | `1♥ - Pas - 2NT - Pas - ?` | 10 | 0.6 % | 12–20, 14 | 3-6-3-1 (2), 3-7-1-2 (1), 4-6-2-1 (1) | 5–7 |
| 8 | UFULDSTÆNDIG | `1♥ - Pas - 1♠ - Pas - 3♥ - Pas - ?` | 8 | 0.5 % | 7–12, 10 | 5-2-3-3 (2), 5-1-3-4 (2), 4-3-3-3 (1) | 0–3 |
| 9 | UFULDSTÆNDIG | `1♥ - Pas - 1♠ - Pas - 3♠ - Pas - ?` | 8 | 0.5 % | 8–13, 10 | 4-1-3-5 (1), 4-2-6-1 (1), 4-3-3-3 (1) | 0–3 |
| 10 | UFULDSTÆNDIG | `1♠ - Pas - 2♥ - Pas - 3♦ - Pas - 3♠ - Pas - ?` | 7 | 0.4 % | 12–15, 13 | 5-2-5-1 (2), 5-1-5-2 (2), 5-0-6-2 (1) | 5–5 |
| 11 | UFULDSTÆNDIG | `1♥ - Pas - 1♠ - Pas - 2NT - Pas - ?` | 7 | 0.4 % | 6–9, 7 | 5-1-3-4 (2), 4-0-8-1 (1), 4-1-4-4 (1) | 0–2 |
| 12 | UFULDSTÆNDIG | `1♠ - Pas - 1NT - Pas - 2NT - Pas - ?` | 7 | 0.4 % | 6–10, 8 | 2-3-4-4 (1), 2-4-4-3 (1), 2-5-4-2 (1) | 0–2 |
| 13 | UFULDSTÆNDIG | `1♠ - Pas - 2♥ - Pas - 3♣ - Pas - 3♠ - Pas - ?` | 7 | 0.4 % | 12–17, 12 | 5-2-2-4 (3), 5-0-3-5 (2), 5-1-2-5 (2) | 5–5 |
| 14 | UFULDSTÆNDIG | `1♥ - Pas - 1♠ - Pas - 2♣ - Pas - 2♦ - Pas - ?` | 7 | 0.4 % | 12–17, 13 | 1-5-3-4 (3), 0-5-4-4 (1), 2-5-0-6 (1) | 5–5 |
| 15 | UFULDSTÆNDIG | `1♥ - Pas - 1♠ - Pas - 2♦ - Pas - 3♥ - Pas - ?` | 6 | 0.3 % | 12–18, 15 | 1-5-5-2 (2), 2-5-4-2 (2), 1-5-4-3 (1) | 5–5 |
| 16 | UFULDSTÆNDIG | `1♠ - Pas - 2♦ - Pas - 2♠ - Pas - 3♠ - Pas - ?` | 6 | 0.3 % | 12–15, 13 | 6-4-1-2 (3), 6-4-2-1 (1), 6-1-2-4 (1) | 6–6 |
| 17 | UFULDSTÆNDIG | `1♥ - Pas - 1♠ - Pas - 2♣ - Pas - 2♥ - Pas - ?` | 6 | 0.3 % | 12–14, 13 | 1-5-3-4 (3), 2-5-2-4 (1), 1-5-2-5 (1) | 5–5 |
| 18 | UFULDSTÆNDIG | `1♠ - Pas - 2♣ - Pas - 2♥ - Pas - 3♦ - Pas - ?` | 6 | 0.3 % | 12–16, 13 | 5-4-3-1 (2), 5-5-2-1 (1), 5-4-0-4 (1) | 5–5 |
| 19 | UFULDSTÆNDIG | `1♥ - Pas - 1♠ - Pas - 2♣ - Pas - 3♣ - Pas - ?` | 5 | 0.3 % | 12–17, 16 | 2-5-2-4 (2), 1-5-3-4 (1), 0-5-4-4 (1) | 5–5 |
| 20 | UFULDSTÆNDIG | `1♠ - Pas - 2♣ - Pas - 2♠ - Pas - 3♠ - Pas - ?` | 5 | 0.3 % | 12–15, 15 | 6-4-2-1 (1), 7-1-2-3 (1), 6-2-3-2 (1) | 6–7 |

## Center-system

163 af 1963 forløb i omfang stoppede.

| # | Status | Sekvens | Antal | % af i omfang | hp (min–maks, median) | Hyppigste fordelinger | Trumf i åbners farve (min–maks) |
|---|---|---|---|---|---|---|---|
| 1 | UFULDSTÆNDIG | `1♠ - Pas - 3♦ - Pas - ?` | 21 | 1.1 % | 12–18, 13 | 5-2-2-4 (3), 4-3-3-3 (2), 6-3-2-2 (2) | 4–7 |
| 2 | UFULDSTÆNDIG | `1♠ - Pas - 3♣ - Pas - ?` | 19 | 1.0 % | 12–17, 13 | 5-2-3-3 (3), 4-3-3-3 (2), 5-4-3-1 (2) | 4–8 |
| 3 | UFULDSTÆNDIG | `1♥ - Pas - 3♣ - Pas - ?` | 16 | 0.8 % | 12–14, 13 | 2-5-4-2 (2), 4-6-2-1 (2), 2-5-2-4 (2) | 4–6 |
| 4 | UFULDSTÆNDIG | `1♥ - Pas - 3♦ - Pas - ?` | 8 | 0.4 % | 12–14, 13 | 4-5-2-2 (2), 2-6-2-3 (1), 4-4-3-2 (1) | 4–6 |
| 5 | UFULDSTÆNDIG | `1♥ - Pas - 2♠ - Pas - ?` | 7 | 0.4 % | 12–14, 13 | 1-5-3-4 (2), 3-4-3-3 (1), 0-5-4-4 (1) | 4–6 |
| 6 | UFULDSTÆNDIG | `1♠ - Pas - 2♦ - Pas - 2♥ - Pas - 3♦ - Pas - ?` | 5 | 0.3 % | 12–18, 16 | 5-4-2-2 (2), 5-4-3-1 (1), 5-4-1-3 (1) | 5–5 |
| 7 | UFULDSTÆNDIG | `1♥ - Pas - 2♦ - Pas - 3♣ - Pas - ?` | 4 | 0.2 % | 10–12, 10 | 3-3-4-3 (1), 4-2-4-3 (1), 4-1-5-3 (1) | 1–3 |
| 8 | UFULDSTÆNDIG | `1♥ - Pas - 1♠ - Pas - 2♦ - Pas - 3♦ - Pas - ?` | 4 | 0.2 % | 14–16, 15 | 1-5-4-3 (2), 2-5-4-2 (2) | 5–5 |
| 9 | UFULDSTÆNDIG | `1♥ - Pas - 1♠ - Pas - 3♦ - Pas - 3♥ - Pas - ?` | 4 | 0.2 % | 19–20, 20 | 2-5-4-2 (1), 1-5-4-3 (1), 3-5-4-1 (1) | 5–5 |
| 10 | UFULDSTÆNDIG | `1♥ - Pas - 1♠ - Pas - 2♦ - Pas - 2♠ - Pas - ?` | 4 | 0.2 % | 12–16, 16 | 1-5-5-2 (2), 1-5-4-3 (2) | 5–5 |
| 11 | UFULDSTÆNDIG | `1♠ - Pas - 2♣ - Pas - 2♥ - Pas - 3♣ - Pas - ?` | 4 | 0.2 % | 13–16, 14 | 5-4-2-2 (2), 5-5-3-0 (1), 5-5-1-2 (1) | 5–5 |
| 12 | UFULDSTÆNDIG | `1♠ - Pas - 2♣ - Pas - 4♣ - Pas - ?` | 3 | 0.2 % | 10–14, 10 | 2-3-4-4 (1), 1-1-5-6 (1), 1-2-4-6 (1) | 1–2 |
| 13 | UFULDSTÆNDIG | `1♠ - Pas - 2♦ - Pas - 3♣ - Pas - ?` | 3 | 0.2 % | 10–12, 10 | 2-4-4-3 (1), 1-3-6-3 (1), 3-4-4-2 (1) | 1–3 |
| 14 | UFULDSTÆNDIG | `1♠ - Pas - 2♥ - Pas - 3♦ - Pas - ?` | 3 | 0.2 % | 10–10, 10 | 0-7-3-3 (1), 1-5-4-3 (1), 1-7-0-5 (1) | 0–1 |
| 15 | UFULDSTÆNDIG | `1♠ - Pas - 2♣ - Pas - 2♦ - Pas - 3♦ - Pas - ?` | 3 | 0.2 % | 12–17, 14 | 5-3-4-1 (1), 5-2-5-1 (1), 5-2-4-2 (1) | 5–5 |
| 16 | UFULDSTÆNDIG | `1♥ - Pas - 4♥ - Pas - 4NT - Pas - ?` | 2 | 0.1 % | 13–13, 13 | 3-4-3-3 (1), 3-6-2-2 (1) | 4–6 |
| 17 | UFULDSTÆNDIG | `1♠ - Pas - 2♥ - Pas - 3♣ - Pas - ?` | 2 | 0.1 % | 11–15, 15 | 2-5-3-3 (1), 4-5-2-2 (1) | 2–4 |
| 18 | UFULDSTÆNDIG | `1♠ - Pas - 4♠ - Pas - 4NT - Pas - ?` | 2 | 0.1 % | 13–13, 13 | 5-2-4-2 (1), 4-3-2-4 (1) | 4–5 |
| 19 | UFULDSTÆNDIG | `1♥ - Pas - 2♦ - Pas - 4♦ - Pas - ?` | 2 | 0.1 % | 10–11, 11 | 4-2-4-3 (1), 2-3-5-3 (1) | 2–3 |
| 20 | UFULDSTÆNDIG | `1♥ - Pas - 1NT - Pas - 2♠ - Pas - 2NT - Pas - ?` | 2 | 0.1 % | 16–17, 17 | 4-5-2-2 (1), 4-5-1-3 (1) | 5–5 |

## Præcisionsklør

1096 af 1561 forløb i omfang stoppede.

| # | Status | Sekvens | Antal | % af i omfang | hp (min–maks, median) | Hyppigste fordelinger | Trumf i åbners farve (min–maks) |
|---|---|---|---|---|---|---|---|
| 1 | UFULDSTÆNDIG | `1♥ - Pas - 1♠ - Pas - ?` | 169 | 10.8 % | 11–15, 12 | 2-5-3-3 (9), 2-5-4-2 (8), 4-5-2-2 (8) | 5–8 |
| 2 | UFULDSTÆNDIG | `1♠ - Pas - 1NT - Pas - ?` | 166 | 10.6 % | 11–15, 12 | 5-3-2-3 (11), 5-3-3-2 (11), 5-4-3-1 (10) | 5–8 |
| 3 | UDEN FOR | `1♥ - Pas - ?` | 131 | 8.4 % | 2–17, 11 | 4-3-2-4 (11), 4-3-3-3 (10), 4-4-3-2 (10) | 0–6 |
| 4 | UFULDSTÆNDIG | `1♠ - Pas - 2♠ - Pas - ?` | 125 | 8.0 % | 11–15, 12 | 5-2-4-2 (9), 5-4-2-2 (9), 6-2-3-2 (7) | 5–8 |
| 5 | UDEN FOR | `1♠ - Pas - ?` | 90 | 5.8 % | 3–19, 12 | 3-4-4-2 (9), 2-4-3-4 (8), 2-4-4-3 (6) | 1–5 |
| 6 | UFULDSTÆNDIG | `1♥ - Pas - 2♥ - Pas - ?` | 69 | 4.4 % | 11–15, 12 | 3-6-2-2 (5), 2-5-3-3 (5), 2-5-4-2 (4) | 5–7 |
| 7 | UFULDSTÆNDIG | `1♥ - Pas - 1NT - Pas - ?` | 66 | 4.2 % | 11–15, 12 | 4-6-2-1 (5), 2-5-4-2 (5), 2-5-2-4 (4) | 5–8 |
| 8 | UFULDSTÆNDIG | `1♠ - Pas - 2♦ - Pas - ?` | 50 | 3.2 % | 11–15, 12 | 5-2-2-4 (5), 5-4-1-3 (5), 6-3-1-3 (4) | 5–7 |
| 9 | UFULDSTÆNDIG | `1♠ - Pas - 3♠ - Pas - ?` | 43 | 2.8 % | 11–15, 12 | 5-4-2-2 (6), 5-2-3-3 (4), 5-3-2-3 (3) | 5–7 |
| 10 | UFULDSTÆNDIG | `1♠ - Pas - 2♣ - Pas - ?` | 37 | 2.4 % | 11–15, 12 | 5-4-2-2 (6), 5-2-4-2 (4), 6-3-2-2 (3) | 5–8 |
| 11 | UFULDSTÆNDIG | `1♠ - Pas - 2NT - Pas - ?` | 24 | 1.5 % | 11–15, 12 | 5-4-1-3 (3), 5-4-3-1 (3), 5-4-2-2 (2) | 5–7 |
| 12 | UFULDSTÆNDIG | `1♥ - Pas - 2♠ - Pas - ?` | 20 | 1.3 % | 11–14, 12 | 1-5-5-2 (2), 4-6-1-2 (2), 1-5-3-4 (2) | 5–8 |
| 13 | UFULDSTÆNDIG | `1♥ - Pas - 2NT - Pas - ?` | 18 | 1.2 % | 11–14, 12 | 2-5-4-2 (4), 1-5-4-3 (2), 2-5-2-4 (2) | 5–6 |
| 14 | UFULDSTÆNDIG | `1♥ - Pas - 3♥ - Pas - ?` | 18 | 1.2 % | 11–15, 13 | 2-5-4-2 (4), 1-5-4-3 (3), 4-5-1-3 (2) | 5–6 |
| 15 | UFULDSTÆNDIG | `1♥ - Pas - 2♣ - Pas - ?` | 18 | 1.2 % | 11–15, 11 | 2-5-4-2 (3), 4-5-3-1 (2), 2-6-4-1 (2) | 5–7 |
| 16 | UFULDSTÆNDIG | `1♥ - Pas - 2♦ - Pas - ?` | 16 | 1.0 % | 11–15, 13 | 2-6-2-3 (2), 4-5-2-2 (2), 2-7-0-4 (1) | 5–8 |
| 17 | UFULDSTÆNDIG | `1♠ - Pas - 2♥ - Pas - ?` | 12 | 0.8 % | 11–14, 12 | 5-2-5-1 (1), 6-2-4-1 (1), 5-1-3-4 (1) | 5–7 |
| 18 | UFULDSTÆNDIG | `1♠ - Pas - 4♣ - Pas - ?` | 9 | 0.6 % | 11–15, 12 | 5-2-2-4 (2), 5-2-5-1 (2), 5-2-3-3 (1) | 5–5 |
| 19 | UFULDSTÆNDIG | `1♥ - Pas - 4♣ - Pas - ?` | 4 | 0.3 % | 11–13, 13 | 3-6-1-3 (1), 3-5-4-1 (1), 2-5-1-5 (1) | 5–6 |
| 20 | UFULDSTÆNDIG | `1♥ - Pas - 4♦ - Pas - ?` | 3 | 0.2 % | 11–14, 11 | 3-5-4-1 (1), 2-5-4-2 (1), 3-5-3-2 (1) | 5–5 |
