// Mine konventioner: huljægeren (SPEC-mine-konventioner.md). Afprøver reglerne på 50.000 hænder pr. situation og giver
// dækning, andel pr. regel, døde regler, overlap og huller i klasser. ES-modul, der også kører i Node. Arbejdet deles i
// bidder på ca. 12 ms, så siden ikke låses.
import { kompiler, forudsaetning as samletForudsaetning, maalFraKort } from './regler.js';
import { kortgiver, haandFraKort, MAKS_FORSOEG } from './haender.js';

export const FROE = 20261201;
export const ANTAL = 50000;
// En advarsel vises først, når grænsen på forsøg er nået med under 10.000 hænder (Franks valg, punkt 8).
export const ADVARSEL_UNDER = 10000;
export const HP_BAAND = [[0, 4], [5, 7], [8, 10], [11, 12], [13, 15], [16, 18], [19, null]];

const FARVER = ['S', 'H', 'D', 'C'];
const SYM = { S: '♠', H: '♥', D: '♦', C: '♣' };
const BID_MS = 12;
const t = (da, en) => ({ da, en });

const nu = () => (globalThis.performance ? globalThis.performance.now() : Date.now());

function pause() {
  if (typeof setImmediate === 'function') return new Promise((r) => setImmediate(r));
  if (typeof MessageChannel === 'function') {
    return new Promise((r) => {
      const kanal = new MessageChannel();
      kanal.port1.onmessage = () => { kanal.port1.close(); r(); };
      kanal.port2.postMessage(0);
    });
  }
  return new Promise((r) => setTimeout(r, 0));
}

function liste(dele, og) {
  return dele.length < 2 ? dele.join('') : `${dele.slice(0, -1).join(', ')} ${og} ${dele[dele.length - 1]}`;
}

/** Hulklassen for målene x: hp-båndet, fordelingsmønstret og farverne med 4+ kort, længste først. */
function hulklasse(x) {
  const baand = HP_BAAND.findIndex(([lo, hi]) => x.hp >= lo && (hi === null || x.hp <= hi));
  const moenster = [...x.L].sort((a, b) => b - a).join('-');
  const lange = Object.fromEntries([0, 1, 2, 3].filter((f) => x.L[f] >= 4).sort((a, b) => x.L[b] - x.L[a] || a - b)
    .map((f) => [FARVER[f], x.L[f]]));
  return { noegle: `${baand}|${moenster}|${Object.entries(lange).map(([f, l]) => f + l).join('')}`, baand, moenster, lange };
}

function klassetekst(baand, moenster, lange) {
  const [lo, hi] = HP_BAAND[baand];
  const hp = hi === null ? `${lo}+` : `${lo}–${hi}`;
  const farver = Object.entries(lange).map(([f, n]) => `${n} ${SYM[f]}`);
  return t(`${moenster} med ${liste(farver, 'og')}, ${hp} hp`, `${moenster} with ${liste(farver, 'and')}, ${hp} HCP`);
}

function sammeLange(a, b) {
  const ka = Object.keys(a || {});
  return ka.length === Object.keys(b || {}).length && ka.every((f) => a[f] === b[f]);
}

/** Afprøver dele af en situation: [{ konvention, situation, forudsaetning }] i systemets rækkefølge. */
async function afproevDele(dele, { froe, antal, maksForsoeg, fremdrift, signal }) {
  const flere = dele.length > 1;
  // Hænderne deles efter forudsætningen; i et system er det hænder, der opfylder mindst én konventions forudsætning.
  const deling = !flere ? dele[0].forudsaetning ?? null
    : dele.some((d) => d.forudsaetning == null) ? null : { enten: dele.map((d) => d.forudsaetning) };
  const holder = kompiler(deling);
  const kd = dele.map((d) => ({
    fore: flere ? kompiler(d.forudsaetning) : null,
    uden: kompiler(d.situation.udenFor),
    regler: (d.situation.regler || []).map((r) => kompiler(r.hvis)),
  }));
  const regler = [];
  const start = [];
  dele.forEach((d, di) => {
    start.push(regler.length);
    for (const r of d.situation.regler || []) regler.push({ di, r });
  });
  const R = regler.length;
  const vinder = new Int32Array(R);
  const taget = Array.from({ length: R }, () => new Map());
  const par = new Map();
  const klasser = new Map();
  const passede = new Int32Array(Math.max(R, 1));
  let n = 0;
  let forsoeg = 0;
  let melding = 0;
  let hul = 0;
  let uden = 0;
  const giv = kortgiver(froe);
  if (signal && signal.aborted) throw signal.reason ?? new Error('afbrudt');
  let sidst = nu();

  while (n < antal && forsoeg < maksForsoeg) {
    if ((forsoeg & 1023) === 0 && nu() - sidst > BID_MS) {
      if (fremdrift) fremdrift(n / antal);
      await pause();
      if (signal && signal.aborted) throw signal.reason ?? new Error('afbrudt');
      sidst = nu();
    }
    const kort = giv();
    forsoeg++;
    const x = maalFraKort(kort);
    if (holder && !holder(x)) continue;
    n++;
    let p = 0;
    let udenAlle = true;
    for (let di = 0; di < kd.length; di++) {
      const k = kd[di];
      // En konvention, hvis forudsætning ikke holder, eller som har hånden uden for, er ikke med for denne hånd.
      if ((k.fore && !k.fore(x)) || (k.uden && k.uden(x))) continue;
      udenAlle = false;
      for (let i = 0; i < k.regler.length; i++) if (k.regler[i] && k.regler[i](x)) passede[p++] = start[di] + i;
    }
    if (p > 0) {
      melding++;
      const w = passede[0];
      vinder[w]++;
      for (let a = 1; a < p; a++) taget[passede[a]].set(w, (taget[passede[a]].get(w) || 0) + 1);
      for (let a = 0; a < p; a++) {
        for (let b = a + 1; b < p; b++) {
          const noegle = passede[a] * R + passede[b];
          let o = par.get(noegle);
          if (!o) par.set(noegle, (o = { n: 0, eksempel: haandFraKort(kort) }));
          o.n++;
        }
      }
    } else if (udenAlle) uden++;
    else {
      hul++;
      const k = hulklasse(x);
      let c = klasser.get(k.noegle);
      if (!c) klasser.set(k.noegle, (c = { ...k, n: 0, eksempel: haandFraKort(kort) }));
      c.n++;
    }
  }
  if (fremdrift) fremdrift(1);

  const andel = (c) => (n ? c / n : 0);
  const konv = dele.map((d) => d.konvention);
  const navn = (di) => konv[di].navn || konv[di].id;
  const bevidst = dele.flatMap((d) => (Array.isArray(d.situation.bevidst) ? d.situation.bevidst : []));
  const bevidstHul = (c) => bevidst.some((b) => b && b.hul && b.hul.moenster === c.moenster
    && Array.isArray(b.hul.hp) && b.hul.hp[0] === HP_BAAND[c.baand][0] && b.hul.hp[1] === HP_BAAND[c.baand][1]
    && sammeLange(b.hul.lange, c.lange));
  const bevidstOverlap = (a, b) => bevidst.some((x) => x && Array.isArray(x.overlap)
    && ((x.overlap[0] === a && x.overlap[1] === b) || (x.overlap[0] === b && x.overlap[1] === a)));

  const s0 = dele[0].situation;
  const ud = {
    id: s0.id,
    auction: s0.auction,
    rolle: s0.rolle ?? null,
    konventioner: konv.map((k) => k.id),
    forudsaetning: deling,
    antal: n,
    forsoeg,
    graenseNaaet: n < antal,
    advarsel: n < antal && n < ADVARSEL_UNDER,
    daekning: { melding: andel(melding), hul: andel(hul), udenFor: andel(uden) },
    regler: regler.map(({ di, r }, i) => ({
      konvention: konv[di].id,
      navn: navn(di),
      bud: r.bud,
      viser: r.viser ?? '',
      kunstig: !!r.kunstig,
      udfyldt: r.hvis != null,
      andel: andel(vinder[i]),
      doed: vinder[i] === 0,
      tagesAf: [...taget[i].keys()].sort((a, b) => a - b),
    })),
    overlap: [...par].map(([noegle, o]) => {
      const i = Math.floor(noegle / R);
      const j = noegle % R;
      return {
        regler: [i, j],
        bud: [regler[i].r.bud, regler[j].r.bud],
        vinder: i,
        andel: andel(o.n),
        eksempel: o.eksempel,
        konventioner: [navn(regler[i].di), navn(regler[j].di)],
        bevidst: bevidstOverlap(regler[i].r.bud, regler[j].r.bud),
      };
    }).sort((a, b) => b.andel - a.andel),
  };
  const alle = [...klasser.values()].sort((a, b) => b.n - a.n).map((c) => {
    const tekst = klassetekst(c.baand, c.moenster, c.lange);
    return { hp: HP_BAAND[c.baand], moenster: c.moenster, lange: c.lange, tekst: tekst.da, tekstEn: tekst.en,
      andel: andel(c.n), eksempel: c.eksempel, bevidst: bevidstHul(c) };
  });
  const aabne = alle.filter((c) => !c.bevidst);
  ud.hulklasser = aabne.slice(0, 5);
  ud.hulAndre = aabne.slice(5).reduce((s, c) => s + c.andel, 0);
  ud.hulAndreKlasser = Math.max(aabne.length - 5, 0);
  ud.hulBevidst = alle.filter((c) => c.bevidst);
  return ud;
}

async function koer(grupper, valg) {
  const { froe = FROE, antal = ANTAL, maksForsoeg = MAKS_FORSOEG, fremdrift = null, signal = null } = valg || {};
  const situationer = [];
  for (let i = 0; i < grupper.length; i++) {
    const del = fremdrift ? (a) => fremdrift({ situation: i, af: grupper.length, andel: a }) : null;
    situationer.push(await afproevDele(grupper[i], { froe, antal, maksForsoeg, fremdrift: del, signal }));
  }
  return { froe, antal, situationer };
}

/** afproev(konvention, { froe, antal, maksForsoeg, fremdrift, signal }) → løfte om { froe, antal, situationer }.
 *  Hver situation deles med sin forudsætning, også den, der arves gennem naeste. */
export async function afproev(konvention, valg) {
  const grupper = (konvention.situationer || []).map((s) => [
    { konvention, situation: s, forudsaetning: samletForudsaetning(konvention, s.id) },
  ]);
  return koer(grupper, valg);
}

/** afproevSystem(system, konventioner, valg): situationer med samme meldeforløb lægges sammen i systemets rækkefølge,
 *  så reglerne fra den øverste konvention kommer først og vinder. Hver konventions "uden for" gælder kun dens egne
 *  regler, og en hånd uden melding, der er uden for i dem alle, tæller under udenFor ("uden for dit system").
 *  mangler er de id'er i systemet, der ikke findes blandt konventionerne. */
export async function afproevSystem(system, konventioner, valg) {
  const efterId = new Map((konventioner || []).map((k) => [k.id, k]));
  const valgte = [];
  const mangler = [];
  for (const id of system.konventioner || []) {
    if (efterId.has(id)) valgte.push(efterId.get(id));
    else mangler.push(id);
  }
  const grupper = new Map();
  for (const k of valgte) {
    for (const s of k.situationer || []) {
      const noegle = JSON.stringify(s.auction);
      if (!grupper.has(noegle)) grupper.set(noegle, []);
      grupper.get(noegle).push({ konvention: k, situation: s, forudsaetning: samletForudsaetning(k, s.id) });
    }
  }
  const res = await koer([...grupper.values()], valg);
  return { system: system.id, mangler, ...res };
}
