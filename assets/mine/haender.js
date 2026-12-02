// Mine konventioner: hænderne til huljægeren (SPEC-mine-konventioner.md). 13 tilfældige kort af 52 med en fast frøværdi
// (mulberry32 som i Fordelingstræneren), så samme frø giver de samme hænder. ES-modul, der også kører i Node.
import { kompiler, maalFraKort } from './regler.js';

export const MAKS_FORSOEG = 1000000;
const FARVER = ['S', 'H', 'D', 'C'];

/** mulberry32 som src/engine/rng.ts i Fordelingstræneren: uint32, next og int(n) med afvisning, så modulo ikke skævvrider. */
export function mulberry32(froe) {
  let tilstand = froe >>> 0;
  const uint32 = () => {
    tilstand = (tilstand + 0x6d2b79f5) | 0;
    let t = Math.imul(tilstand ^ (tilstand >>> 15), tilstand | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  };
  return {
    uint32,
    next: () => uint32() / 2 ** 32,
    int(n) {
      const graense = 2 ** 32 - (2 ** 32 % n);
      let x = uint32();
      while (x >= graense) x = uint32();
      return x % n;
    },
  };
}

/** En kortgiver: hvert kald giver 13 nye kort (tal 0–51) med Fisher–Yates over de første 13 pladser i bunken. Bunken
 *  blandes videre fra kald til kald; hvert udtræk er ligefordelt blandt alle 13-kortshænder. Kortene genbruges i næste
 *  kald, så de kopieres, hvis de skal gemmes. */
export function kortgiver(froe) {
  const rng = mulberry32(froe);
  const bunke = Uint8Array.from({ length: 52 }, (_, i) => i);
  const haand = new Uint8Array(13);
  return () => {
    for (let i = 0; i < 13; i++) {
      const j = i + rng.int(52 - i);
      const k = bunke[i];
      bunke[i] = bunke[j];
      bunke[j] = k;
      haand[i] = bunke[i];
    }
    return haand;
  };
}

/** 13 kort som tal 0–51 som en hånd { S, H, D, C } med valørerne 2–14, højeste først. */
export function haandFraKort(kort) {
  const h = { S: [], H: [], D: [], C: [] };
  for (const c of kort) h[FARVER[(c / 13) | 0]].push((c % 13) + 2);
  for (const f of FARVER) h[f].sort((a, b) => b - a);
  return h;
}

/** delHaender({ froe, antal, forudsaetning, maksForsoeg }) → { haender, forsoeg, graenseNaaet }. Hænder uden for
 *  forudsætningen springes over og trækkes om, højst maksForsoeg gange; graenseNaaet er sand, når færre end antal er
 *  fundet. forudsaetning er en gruppe i regelsproget (null holder altid). */
export function delHaender({ froe, antal, forudsaetning = null, maksForsoeg = MAKS_FORSOEG }) {
  const giv = kortgiver(froe);
  const holder = kompiler(forudsaetning);
  const haender = [];
  let forsoeg = 0;
  while (haender.length < antal && forsoeg < maksForsoeg) {
    const kort = giv();
    forsoeg++;
    if (holder && !holder(maalFraKort(kort))) continue;
    haender.push(haandFraKort(kort));
  }
  return { haender, forsoeg, graenseNaaet: haender.length < antal };
}
