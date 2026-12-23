// Meldebordet: dommen over kontrakten (SPEC-meldebord-dom.md). Point efter bridgens pointtabel og sammenligning med den
// bedste Nord–Syd-kontrakt dobbeltdummy. Ingen DOM og ingen wasm her: stik(kort, farve, spilfører) gives udefra og svarer
// med spilførerens stik (tal eller løfte). ES-modul, der også kører i Node.
import { mulberry32 } from '../assets/mine/haender.js';
import { PLADSER, iZone, kontrakt, kodUddeling } from './logik.js';

export const BENAEVNELSER = ['♣', '♦', '♥', '♠', 'NT'];
export const FORDELINGER = 20;

/** Scoren set fra spilføreren for { niveau, farve, dobling: 0|1|2 } med stik stik og spilfører i zonen eller ej. */
export function point({ niveau, farve, dobling = 0 }, stik, iZonen) {
  const faktor = dobling === 2 ? 4 : dobling === 1 ? 2 : 1;
  const ned = niveau + 6 - stik;
  if (ned > 0) {
    if (!dobling) return -ned * (iZonen ? 100 : 50);
    let sum = 0;
    for (let i = 1; i <= ned; i++) sum += iZonen ? (i === 1 ? 200 : 300) : i === 1 ? 100 : i <= 3 ? 200 : 300;
    return -sum * (dobling === 2 ? 2 : 1);
  }
  const prStik = farve === '♣' || farve === '♦' ? 20 : 30;
  const kontraktPoint = (niveau * prStik + (farve === 'NT' ? 10 : 0)) * faktor;
  let sum = kontraktPoint + (kontraktPoint >= 100 ? (iZonen ? 500 : 300) : 50);
  if (niveau === 6) sum += iZonen ? 750 : 500;
  if (niveau === 7) sum += iZonen ? 1500 : 1000;
  if (dobling) sum += dobling === 2 ? 100 : 50;
  const overstik = -ned;
  sum += overstik * (dobling ? (iZonen ? 200 : 100) * (dobling === 2 ? 2 : 1) : prStik);
  return sum;
}

/** De udoblede kontrakter med højest score ud fra stikkene { '♠': { N, S }, … }: { score, liste } (liste tom og score 0,
 *  når ingen kontrakt går hjem). I hver benævnelse tages det laveste trin, der giver scoren. */
export function bedste(tabel, iZonen) {
  let score = 0;
  let liste = [];
  for (const farve of BENAEVNELSER) {
    const { N, S } = tabel[farve];
    const stik = Math.max(N, S);
    let top = null;
    for (let niveau = 1; niveau <= stik - 6; niveau++) {
      const p = point({ niveau, farve }, stik, iZonen);
      if (!top || p > top.score) top = { niveau, farve, stik, score: p, melder: S >= N ? 'S' : 'N', begge: N === S };
    }
    if (!top || top.score < score) continue;
    if (top.score > score) liste = [];
    score = top.score;
    liste.push(top);
  }
  return { score, liste };
}

/** Dommen: { kontrakt, stik, score, bedste, forskel }. score og forskel er set fra Nord–Syd. */
export async function dom({ kort, calls, giver, zone }, stik) {
  const tabel = {};
  for (const farve of BENAEVNELSER) tabel[farve] = { N: await stik(kort, farve, 'N'), S: await stik(kort, farve, 'S') };
  const vores = iZone(zone, 'N');
  const b = bedste(tabel, vores);
  const k = kontrakt(calls, giver);
  let faaet = null;
  let score = 0;
  if (k) {
    const ns = k.melder === 'N' || k.melder === 'S';
    faaet = ns ? tabel[k.farve][k.melder] : await stik(kort, k.farve, k.melder);
    score = point(k, faaet, iZone(zone, k.melder)) * (ns ? 1 : -1);
  }
  return { kontrakt: k, stik: faaet, score, bedste: b, forskel: b.score - score };
}

/** Har Øst og Vest kun passet? */
export const kunPas = (calls, giver) => calls.every((c, i) => c === 'Pas' || (PLADSER.indexOf(giver) + i) % 2 === 0);

/** n fordelinger af Øst–Vests 26 kort, altid de samme for det samme bord. */
export function andreFordelinger(kort, n = FORDELINGER) {
  let froe = 0x811c9dc5;
  for (const c of kodUddeling(kort)) froe = Math.imul(froe ^ c.charCodeAt(0), 0x01000193);
  const rng = mulberry32(froe >>> 0);
  const ew = [...kort.E, ...kort.W].sort((a, b) => a - b);
  return Array.from({ length: n }, () => {
    const b = ew.slice();
    for (let i = b.length - 1; i > 0; i--) { const j = rng.int(i + 1); [b[i], b[j]] = [b[j], b[i]]; }
    return { N: kort.N, E: b.slice(0, 13), S: kort.S, W: b.slice(13) };
  });
}

/** Hvor mange af fordelingerne kontrakten { niveau, farve, melder } går hjem i. */
export async function hjemI(k, fordelinger, stik) {
  let n = 0;
  for (const kort of fordelinger) if (await stik(kort, k.farve, k.melder) >= k.niveau + 6) n++;
  return n;
}

const RANG = '23456789TJQKA';
/** Bordet (talkort 0–51: ♠ ♥ ♦ ♣, 2 til es) som DDS' PBN, nord først. */
export const ddsPbn = (kort) => `N:${PLADSER.map((p) => [0, 1, 2, 3].map((f) =>
  kort[p].filter((k) => Math.floor(k / 13) === f).sort((a, b) => b - a).map((k) => RANG[k % 13]).join('')).join('.')).join(' ')}`;

const TRUMF = { '♠': 0, '♥': 1, '♦': 2, '♣': 3, NT: 4 };

/** Spilførerens stik med DDS-instansen (emscripten-modulet efter _dds_init): udspilleren til venstre får sit bedste. */
export function loesStik(dds, pbn, farve, melder) {
  const INTS = 13 * 3;
  const deal = dds.allocateUTF8(pbn);
  const ud = dds._malloc(INTS * 4);
  try {
    for (let i = 0; i < INTS; i++) dds.setValue(ud + i * 4, -1, 'i32');
    const udspiller = (PLADSER.indexOf(melder) + 1) % 4;
    if (dds._dds_solve_board(TRUMF[farve], udspiller, 0, 0, 0, 0, 0, 0, deal, ud) < 0) throw new Error('DDS fejlede');
    let top = 0;
    for (let i = 0; i < 13 && dds.getValue(ud + i * 12, 'i32') > 0; i++) top = Math.max(top, dds.getValue(ud + i * 12 + 8, 'i32'));
    return 13 - top;
  } finally {
    dds._free(ud);
    dds._free(deal);
  }
}
