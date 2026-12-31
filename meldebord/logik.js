// Meldebordet: reglerne uden DOM (SPEC-meldebord.md). Uddeling inden for designerens rammer, meldeboksens lovlige bud,
// slut og kontrakt, zone, PBN, linket på skift og facit mod ens eget system. ES-modul, der også kører i Node.
import { mulberry32, haandFraKort } from '../assets/mine/haender.js';
import { hvisFraFelter } from '../assets/mine/byg.js';
import { kompiler, maalFraKort, kompilerSituation, udfald, forudsaetning as arvetForudsaetning } from '../assets/mine/regler.js';
import { budVaerdi } from '../assets/mine/format.js';
import { naturligMelding } from './modstander.js';

export const PLADSER = ['N', 'E', 'S', 'W'];
export const PLADS_NAVN = { N: 'Nord', E: 'Øst', S: 'Syd', W: 'Vest' };
export const ZONER = ['None', 'NS', 'EW', 'All'];
export const MAAL = ['fri', 'delkontrakt', '2♠', '3NT', '4♥', '4♠', '5♣', '5♦', '6♥', '6♠', '6NT', '7NT'];
const FARVER = ['S', 'H', 'D', 'C'];
const FARVE_SYM = { C: '♣', D: '♦', H: '♥', S: '♠', NT: 'NT' };
const KODE = { '♣': 'C', '♦': 'D', '♥': 'H', '♠': 'S' };
const KODE_TILBAGE = { C: '♣', D: '♦', H: '♥', S: '♠' };
const BUD_FARVER = ['♣', '♦', '♥', '♠', 'NT'];

export const partner = (p) => PLADSER[(PLADSER.indexOf(p) + 2) % 4];
export const naestePlads = (p) => PLADSER[(PLADSER.indexOf(p) + 1) % 4];
const side = (p) => PLADSER.indexOf(p) % 2;

// ---------- giver og zone efter spilnummer ----------

/** Giver og zone for spil nr. 1–16 (rotationen som på bridgeborde; derefter forfra). */
export function giverForNr(nr) { return PLADSER[(nr - 1) % 4]; }
const ZONE_RAEKKE = ['None', 'NS', 'EW', 'All', 'NS', 'EW', 'All', 'None', 'EW', 'All', 'None', 'NS', 'All', 'None', 'NS', 'EW'];
export function zoneForNr(nr) { return ZONE_RAEKKE[(nr - 1) % 16]; }
/** Er pladsen i zonen? */
export const iZone = (zone, plads) => zone === 'All' || (zone === 'NS' && side(plads) === 0) || (zone === 'EW' && side(plads) === 1);

// ---------- uddelingen ----------

const tal = (v) => (v === '' || v == null || Number.isNaN(Number(v)) ? null : Math.round(Number(v)));

/** Længden som tekst til et felt: "3" præcis, "3+" mindst, "-3" eller "3-" højst; tom = vilkårlig. */
export function laengdeFelt(farve, tekst) {
  const t = String(tekst ?? '').trim();
  if (!t) return null;
  let m;
  if ((m = /^(\d+)\+$/.exec(t))) return { farve, op: 'min', n: m[1] };
  if ((m = /^(?:-(\d+)|(\d+)-)$/.exec(t))) return { farve, op: 'hoejst', n: m[1] ?? m[2] };
  if ((m = /^\d+$/.exec(t))) return { farve, op: 'praecis', n: t };
  return { fejl: true };
}

/** Rammerne for en hånd { laengder: { S, H, D, C }, hpFra, hpTil, jaevn } som en betingelse i minekonv/1; null og en fejlliste
 *  ved ulæselige felter. */
export function rammeBetingelse(ramme) {
  const fejl = [];
  const laengder = [];
  for (const f of FARVER) {
    const l = laengdeFelt(f, ramme?.laengder?.[f]);
    if (l?.fejl) fejl.push(f);
    else if (l) laengder.push(l);
  }
  const hvis = hvisFraFelter({ hpFra: ramme?.hpFra, hpTil: ramme?.hpTil, laengder, type: ramme?.jaevn ? 'jaevn' : 'alle' });
  const sum = laengder.reduce((s, l) => s + (l.op === 'praecis' ? Number(l.n) : l.op === 'min' ? Number(l.n) : 0), 0);
  if (sum > 13) fejl.push('sum');
  return { hvis, fejl };
}

function traekHaand(rng, bunke, maal, forsoeg, graense) {
  // En hånd af bunken (Fisher–Yates over de første 13 pladser), til maal holder; giver kortene eller null.
  for (let f = 0; f < forsoeg; f++) {
    for (let i = 0; i < 13; i++) {
      const j = i + rng.int(bunke.length - i);
      const k = bunke[i]; bunke[i] = bunke[j]; bunke[j] = k;
    }
    const kort = bunke.slice(0, 13);
    graense.n++;
    if (!maal || maal(maalFraKort(kort))) return kort;
  }
  return null;
}

/** lavBord({ froe, syd, nord, oest, vest }) → { kort: { N, E, S, W } (talkort 0–51), haender: { N, E, S, W } ({S,H,D,C}) }
 *  eller { fejl: 'ramme' | 'snaever' }. Syd trækkes først, så Nord af de 39 kort, der er tilbage, så Øst og Vest, når de har
 *  rammer; ellers får de resten. Samme frø og samme rammer giver samme bord. */
export function lavBord({ froe = Date.now() >>> 0, syd = null, nord = null, oest = null, vest = null, maksForsoeg = 400000 } = {}) {
  const s = rammeBetingelse(syd);
  const n = rammeBetingelse(nord);
  const o = rammeBetingelse(oest);
  const v = rammeBetingelse(vest);
  if (s.fejl.length || n.fejl.length || o.fejl.length || v.fejl.length) return { fejl: 'ramme' };
  const mS = kompiler(s.hvis);
  const mN = kompiler(n.hvis);
  const tomt = (h) => !h || Object.keys(h).length === 0;
  const mE = tomt(o.hvis) ? null : kompiler(o.hvis);
  const mW = tomt(v.hvis) ? null : kompiler(v.hvis);
  const rng = mulberry32(froe);
  const graense = { n: 0 };
  const bund = Array.from({ length: 52 }, (_, i) => i);
  while (graense.n < maksForsoeg) {
    const bunke = bund.slice();
    const kortS = traekHaand(rng, bunke, mS, 5000, graense);
    if (!kortS) break;
    const rest = bunke.filter((k) => !kortS.includes(k));
    const kortN = traekHaand(rng, rest, mN, 5000, graense);
    if (!kortN) continue;
    let resten = rest.filter((k) => !kortN.includes(k));
    if (mE || mW) {
      // Øst og Vest med rammer: Øst af de 26 kort, der er tilbage, og Vest får resten (eller omvendt)
      const foerst = mE ? 'E' : 'W';
      const kortA = traekHaand(rng, resten.slice(), foerst === 'E' ? mE : mW, 2000, graense);
      if (!kortA) continue;
      const kortB = resten.filter((k) => !kortA.includes(k));
      const anden = foerst === 'E' ? mW : mE;
      if (anden && !anden(maalFraKort(kortB))) continue;
      const kort = foerst === 'E' ? { N: kortN, E: kortA, S: kortS, W: kortB } : { N: kortN, E: kortB, S: kortS, W: kortA };
      return { kort, haender: haenderFraKort(kort), forsoeg: graense.n };
    }
    // Øst og Vest: resten blandes videre med frøet
    for (let i = resten.length - 1; i > 0; i--) {
      const j = rng.int(i + 1);
      [resten[i], resten[j]] = [resten[j], resten[i]];
    }
    const kort = { N: kortN, E: resten.slice(0, 13), S: kortS, W: resten.slice(13, 26) };
    return { kort, haender: haenderFraKort(kort), forsoeg: graense.n };
  }
  return { fejl: 'snaever' };
}

export function haenderFraKort(kort) {
  const h = {};
  for (const p of PLADSER) h[p] = haandFraKort(kort[p]);
  return h;
}

export const hpAf = (hand) => FARVER.reduce((s, f) => s + (hand[f] || []).reduce((t, v) => t + Math.max(0, v - 10), 0), 0);
export const moensterAf = (hand) => FARVER.map((f) => (hand[f] || []).length).join('-');

// ---------- meldingerne ----------

const BUD = ['Pas', 'X', 'XX', ...[1, 2, 3, 4, 5, 6, 7].flatMap((n) => BUD_FARVER.map((f) => `${n}${f}`))];

/** De lovlige meldinger for den, der er på tur: de meldinger, der er højere end det sidste bud, og dobling og redobling,
 *  når de er lovlige. calls er alle meldingerne fra giver. */
export function lovlige(calls, giver) {
  const gi = PLADSER.indexOf(giver);
  let hoej = null;
  calls.forEach((c, i) => {
    const v = budVaerdi(c);
    if (v > 0) hoej = { v, p: (gi + i) % 4, dbl: 0 };
    else if (v === -1 && hoej) hoej.dbl = 1;
    else if (v === -2 && hoej) hoej.dbl = 2;
  });
  const nu = (gi + calls.length) % 4;
  return BUD.filter((b) => {
    const v = budVaerdi(b);
    if (v === 0) return true;
    if (v > 0) return !hoej || v > hoej.v;
    if (v === -1) return !!hoej && hoej.dbl === 0 && hoej.p % 2 !== nu % 2;
    return !!hoej && hoej.dbl === 1 && hoej.p % 2 === nu % 2;
  });
}

/** Meldingerne er slut: fire pas fra start, eller tre pas efter et bud. */
export function slut(calls) {
  let pas = 0;
  for (let i = calls.length - 1; i >= 0 && calls[i] === 'Pas'; i--) pas++;
  return calls.some((c) => c !== 'Pas') ? pas >= 3 : pas >= 4;
}

export const paaTur = (calls, giver) => PLADSER[(PLADSER.indexOf(giver) + calls.length) % 4];

/** Øst og Vest melder selv, så længe en af dem er på tur og meldingerne ikke er slut: med oev = { auto: true } efter
 *  det naturlige regelsæt i modstander.js (kort er bordets talkort), ellers instruksens melding (oev, fx
 *  { E: { bud: '1NT', gang: 1 } }) den gang, pladsen skal melde for gang nr. gang (1 eller 2), hvis den er lovlig; ellers pas. */
export function medAutoPas(calls, giver, oev = null, kort = null) {
  const c = calls.slice();
  const gi = PLADSER.indexOf(giver);
  while (!slut(c) && (paaTur(c, giver) === 'E' || paaTur(c, giver) === 'W')) {
    const p = paaTur(c, giver);
    if (oev?.auto && kort?.[p]?.length === 13) {
      c.push(naturligMelding({ kort: kort[p], calls: c, giver, plads: p, lovlig: lovlige(c, giver) }));
      continue;
    }
    const ins = oev?.[p];
    const gang = c.filter((_, i) => PLADSER[(gi + i) % 4] === p).length + 1;
    c.push(ins?.bud && gang === (ins.gang || 1) && lovlige(c, giver).includes(ins.bud) ? ins.bud : 'Pas');
  }
  return c;
}

/** Instruksen til Øst og Vest som tekst til linket: "E.1NT.1,W.X.2" (meldingen med budKode). */
export function kodInstruks(oev) {
  if (oev?.auto) return 'auto';
  return ['E', 'W'].filter((p) => oev?.[p]?.bud).map((p) => `${p}.${budKode(oev[p].bud)}.${oev[p].gang === 2 ? 2 : 1}`).join(',');
}

/** Læser instruksen fra linket; null ved en ugyldig værdi, {} når der ingen er. */
export function laesInstruks(tekst) {
  if (tekst === 'auto') return { auto: true };
  const oev = {};
  for (const del of String(tekst || '').split(',').filter(Boolean)) {
    const [p, k, g] = del.split('.');
    const bud = kodeBud(k ?? '');
    if (!['E', 'W'].includes(p) || !BUD.includes(bud) || bud === 'Pas' || !['1', '2'].includes(g)) return null;
    oev[p] = { bud, gang: Number(g) };
  }
  return oev;
}

/** Kontrakten efter meldingerne: { niveau, farve, dobling, melder } eller null, hvis alle har passet. */
export function kontrakt(calls, giver) {
  const gi = PLADSER.indexOf(giver);
  let sidste = null;
  const forste = {};
  let dbl = 0;
  calls.forEach((c, i) => {
    const v = budVaerdi(c);
    const p = PLADSER[(gi + i) % 4];
    if (v > 0) {
      const m = /^(\d)(.+)$/.exec(c);
      sidste = { niveau: Number(m[1]), farve: m[2], p };
      dbl = 0;
      if (!forste[`${side(p)}${m[2]}`]) forste[`${side(p)}${m[2]}`] = p;
    } else if (v === -1) dbl = 1;
    else if (v === -2) dbl = 2;
  });
  if (!sidste) return null;
  return { niveau: sidste.niveau, farve: sidste.farve, dobling: dbl, melder: forste[`${side(sidste.p)}${sidste.farve}`] };
}

export const kontraktTekst = (k) => (k ? `${k.niveau}${k.farve}${k.dobling === 1 ? 'X' : k.dobling === 2 ? 'XX' : ''}` : 'Pas');

const udgang = (k) => (k.farve === 'NT' ? k.niveau >= 3 : ['♥', '♠'].includes(k.farve) ? k.niveau >= 4 : k.niveau >= 5);

/** Er målet nået? maal er 'fri', 'delkontrakt' eller en kontrakt som "4♠". Giver 'fri' | 'ja' | 'nej'. */
export function naaetMaal(maal, calls, giver) {
  if (!maal || maal === 'fri') return 'fri';
  const k = kontrakt(calls, giver);
  if (maal === 'delkontrakt') return k && !udgang(k) ? 'ja' : 'nej';
  return k && `${k.niveau}${k.farve}` === maal ? 'ja' : 'nej';
}

// ---------- PBN ----------

const KORTBOGSTAV = { 14: 'A', 13: 'K', 12: 'Q', 11: 'J', 10: 'T' };
const pbnHaand = (h) => FARVER.map((f) => (h[f] || []).map((v) => KORTBOGSTAV[v] ?? String(v)).join('') || '-').join('.');
const ZONE_PBN = { None: 'None', NS: 'NS', EW: 'EW', All: 'All' };

/** Spillet som PBN (Portable Bridge Notation 2.1). Alert-forklaringer bliver til noter. */
export function pbn({ nr = 1, giver, zone, haender, calls, alerts = {}, dato = '' }) {
  const ordre = [0, 1, 2, 3].map((i) => PLADSER[(PLADSER.indexOf('N') + i) % 4]);
  const linjer = [
    '[Event "Meldebord"]', `[Date "${dato || '????.??.??'}"]`, `[Board "${nr}"]`, `[Dealer "${giver}"]`,
    `[Vulnerable "${ZONE_PBN[zone] ?? 'None'}"]`, `[Deal "N:${ordre.map((p) => pbnHaand(haender[p])).join(' ')}"]`,
    `[Auction "${giver}"]`,
  ];
  const noter = [];
  const ord = calls.map((c, i) => {
    let t = c === 'Pas' ? 'Pass' : c;
    if (alerts[i]) { noter.push(alerts[i]); t += ` =${noter.length}=`; }
    return t;
  });
  if (slut(calls) && calls.some((c) => c !== 'Pas')) ord.push('');
  linjer.push(ord.join(' ').trim());
  noter.forEach((n, i) => linjer.push(`[Note "${i + 1}:${n.replace(/"/g, "'")}"]`));
  return `${linjer.join('\n')}\n`;
}

// ---------- indstillingerne som PBN-fil ----------

// Opgaven (lobbyens valg) i en PBN-fil: spilnummer, giver og zone i PBN's egne felter og resten i Meldebordets egne
// (andre programmer springer felter over, de ikke kender). PBN er ISO 8859-1, så kulørerne skrives S, H, D og C.
// Navnet gemmes ikke. Kortene gemmes ikke; de trækkes først, når spillet starter.
const ASCII = (b) => String(b ?? '').replace(/[♠♥♦♣]/g, (c) => KODE[c]);
const SYMBOL = (b) => String(b ?? '').replace(/^([1-7])([CDHS])$/, (_, n, f) => `${n}${KODE_TILBAGE[f]}`);
const TILSTANDE = ['live', 'link', 'alene'];
const OEV = ['pas', 'instruks', 'auto'];
const HAENDER = [['Syd', 'syd'], ['Nord', 'nord'], ['Oest', 'oest'], ['Vest', 'vest']];
const LAENGDE = /^(\d{1,2}[+-]?|-\d{1,2})?$/;

// Det, der gemmes, skal kunne hentes igen: felterne skrives i den form, indlæseren kræver (ulæselige bliver tomme).
const hpUd = (v) => (tal(v) == null ? '' : Math.min(40, Math.max(0, tal(v))));
const laengdeUd = (f, v) => { const t = String(v).trim(); const l = laengdeFelt(f, t); return !l || l.fejl ? '' : t.replace(/\d+/, (n) => Math.min(13, Number(n))); };
const nrUd = (v) => (tal(v) >= 1 && tal(v) <= 999 ? tal(v) : 1);
const rammeTekst = (r) => `${FARVER.map((f) => `${f}=${laengdeUd(f, r.laengder[f])}`).join(' ')} hp=${hpUd(r.hpFra)}..${hpUd(r.hpTil)} jaevn=${r.jaevn ? 1 : 0} bud=${ASCII(r.bud)} gang=${r.gang === '2' ? 2 : 1}`;

export function indstillingerTilPbn(form, tilstand) {
  const linje = (navn, v) => `[${navn} "${String(v ?? '').replace(/["\\\r\n]/g, '')}"]`;
  return `${[
    '% PBN 2.0', linje('Event', 'Meldebord'), linje('Board', nrUd(form.nr)), linje('Dealer', form.giver), linje('Vulnerable', ZONE_PBN[form.zone] ?? 'None'),
    linje('MeldebordIndstillinger', 1), linje('MeldebordTilstand', tilstand), linje('MeldebordMaal', ASCII(form.maal)), linje('MeldebordStart', form.start),
    linje('MeldebordSystem', form.system), linje('MeldebordOestVest', form.oevMaade),
    ...HAENDER.map(([navn, k]) => linje(`Meldebord${navn}`, rammeTekst(form[k]))),
  ].join('\n')}\n`;
}

/** → { form, tilstand } eller { fejl: 'ingen' | 'felt' }; kun kendte værdier slipper igennem. */
export function indstillingerFraPbn(tekst) {
  const felter = new Map();
  for (const m of String(tekst).matchAll(/^\s*\[(\w+)\s+"([^"\r\n]*)"\]/gm)) if (!felter.has(m[1])) felter.set(m[1], m[2]);
  if (felter.get('MeldebordIndstillinger') !== '1') return { fejl: 'ingen' };
  let fejl = false;
  const en = (v, lovlig) => { if (!lovlig.includes(v)) fejl = true; return v; };
  const passer = (v, re) => { if (!re.test(v)) fejl = true; return v; };
  const nr = Number(passer(felter.get('Board') ?? '', /^[1-9]\d{0,2}$/));
  const form = {
    nr,
    giver: en(felter.get('Dealer'), PLADSER),
    zone: en(Object.keys(ZONE_PBN).find((k) => ZONE_PBN[k] === felter.get('Vulnerable')), ZONER),
    maal: en(SYMBOL(felter.get('MeldebordMaal')), MAAL),
    start: passer(felter.get('MeldebordStart') ?? '', /^[\w-]{0,60}$/),
    system: passer(felter.get('MeldebordSystem') ?? '', /^[\w:.-]{0,80}$/),
    oevMaade: en(felter.get('MeldebordOestVest'), OEV),
  };
  for (const [navn, k] of HAENDER) {
    const del = Object.fromEntries(String(felter.get(`Meldebord${navn}`) ?? '').split(' ').map((d) => d.split('=')));
    const [hpFra = '', hpTil = ''] = String(del.hp ?? '..').split('..');
    const bud = SYMBOL(del.bud ?? '');
    form[k] = {
      laengder: Object.fromEntries(FARVER.map((f) => [f, passer(del[f] ?? '', LAENGDE)])),
      hpFra: passer(hpFra, /^\d{0,2}$/), hpTil: passer(hpTil, /^\d{0,2}$/), jaevn: del.jaevn === '1',
      bud: bud === 'X' || bud === '' || BUD.includes(bud) ? bud : ((fejl = true), ''), gang: del.gang === '2' ? '2' : '1',
    };
  }
  const tilstand = en(felter.get('MeldebordTilstand'), TILSTANDE);
  return fejl ? { fejl: 'felt' } : { form, tilstand };
}

// ---------- linket på skift ----------

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/** Uddelingen som 52 × 2 bit (pladsen for hvert kort) i 18 tegn. */
export function kodUddeling(kort) {
  const plads = new Array(52).fill(0);
  PLADSER.forEach((p, i) => kort[p].forEach((k) => { plads[k] = i; }));
  const bits = plads.map((x) => x.toString(2).padStart(2, '0')).join('');
  let s = '';
  for (let i = 0; i < bits.length; i += 6) s += B64[parseInt(bits.slice(i, i + 6).padEnd(6, '0'), 2)];
  return s;
}

export function afkodUddeling(tekst) {
  if (typeof tekst !== 'string' || tekst.length !== 18 || [...tekst].some((c) => !B64.includes(c))) return null;
  const bits = [...tekst].map((c) => B64.indexOf(c).toString(2).padStart(6, '0')).join('').slice(0, 104);
  const kort = { N: [], E: [], S: [], W: [] };
  for (let k = 0; k < 52; k++) kort[PLADSER[parseInt(bits.slice(k * 2, k * 2 + 2), 2)]].push(k);
  return PLADSER.every((p) => kort[p].length === 13) ? kort : null;
}

const budKode = (c) => (c === 'Pas' ? 'P' : c.replace(/[♣♦♥♠]/, (x) => KODE[x]));
const kodeBud = (k) => (k === 'P' ? 'Pas' : k.replace(/[CDHS]$/, (x) => KODE_TILBAGE[x]));

/** Bordets tilstand som `#`-delen af et link. tilstand: { kort, giver, nr, zone, maal, designer, melder, calls, alerts, hash }. */
export function lavLink(t) {
  const p = new URLSearchParams();
  p.set('b', kodUddeling(t.kort));
  p.set('g', t.giver);
  p.set('n', String(t.nr));
  p.set('z', t.zone);
  if (t.maal && t.maal !== 'fri') p.set('t', t.maal);
  p.set('d', t.designer);
  if (t.melder) p.set('p', t.melder);
  if (t.calls.length) p.set('m', t.calls.map(budKode).join(','));
  for (const [i, tekst] of Object.entries(t.alerts || {})) p.append('a', `${i}~${tekst}`);
  if (t.hash) p.set('h', t.hash);
  const o = kodInstruks(t.oev);
  if (o) p.set('o', o);
  return p.toString();
}

/** Læser `#`-delen. Giver { tilstand } eller { fejl } med en kode: 'uddeling', 'felt', 'melding'. */
export function laesLink(hash) {
  const p = new URLSearchParams(String(hash || '').replace(/^#/, ''));
  const kort = afkodUddeling(p.get('b'));
  if (!kort) return { fejl: 'uddeling' };
  const giver = p.get('g');
  const zone = p.get('z');
  const nr = Number(p.get('n'));
  const designer = p.get('d');
  const melder = p.get('p');
  const maal = p.get('t') || 'fri';
  if (!PLADSER.includes(giver) || !ZONER.includes(zone) || !Number.isInteger(nr) || nr < 1 || !PLADSER.includes(designer)
    || (melder && !PLADSER.includes(melder)) || (maal !== 'fri' && maal !== 'delkontrakt' && !/^[1-7](♣|♦|♥|♠|NT)$/.test(maal))) return { fejl: 'felt' };
  const calls = [];
  for (const k of (p.get('m') || '').split(',').filter(Boolean)) {
    const c = kodeBud(k);
    if (!BUD.includes(c) || !lovlige(calls, giver).includes(c) || slut(calls)) return { fejl: 'melding' };
    calls.push(c);
  }
  const oev = laesInstruks(p.get('o'));
  if (!oev) return { fejl: 'felt' };
  const alerts = {};
  for (const a of p.getAll('a')) {
    const [i, ...r] = a.split('~');
    if (/^\d+$/.test(i) && Number(i) < calls.length) alerts[Number(i)] = r.join('~').slice(0, 80);
  }
  return { tilstand: { kort, giver, nr, zone, maal, designer, melder: melder || null, calls, alerts, hash: p.get('h') || '', oev } };
}

// ---------- facit mod ens eget system ----------

const relativ = (fra, plads) => (plads === fra ? 'Dig' : plads === partner(fra) ? 'Makker' : 'Modstander');
const sammeForloeb = (a, b) => a.length === b.length && a.every((x, i) => x[0] === b[i][0] && x[1] === b[i][1]);

/** Situationen i systemets konventioner, hvis meldeforløb passer til meldingerne før calls[i], set fra den, der melder. */
function findSituation(konventioner, calls, giver, i) {
  const fra = paaTur(calls.slice(0, i), giver);
  const gi = PLADSER.indexOf(giver);
  const rel = calls.slice(0, i).map((c, j) => [relativ(fra, PLADSER[(gi + j) % 4]), c]);
  const udenForspil = rel.slice();
  while (udenForspil.length && udenForspil[0][1] === 'Pas') udenForspil.shift();
  const maal = [...rel, ['Dig', '?']];
  const maal2 = [...udenForspil, ['Dig', '?']];
  for (const k of konventioner) {
    for (const s of k.situationer || []) {
      const a = (s.auction || []).map((x) => [x[0], x[1]]);
      if (sammeForloeb(a, maal) || sammeForloeb(a, maal2)) return { k, s };
    }
  }
  return null;
}

/** Facit for hver melding fra Nord eller Syd: { i, plads, bud, status, forventet?, viser?, situation? }. status er 'ok',
 *  'afviger' (systemet siger forventet), 'ingenRegel' (hullet), 'udenFor' (hånden hører ikke til situationen) eller
 *  'ingenSituation' (systemet har intet om dette forløb). konventioner er listen fra det valgte system. */
export function facit({ haender, calls, giver, konventioner }) {
  const gi = PLADSER.indexOf(giver);
  const ud = [];
  calls.forEach((bud, i) => {
    const plads = PLADSER[(gi + i) % 4];
    if (plads === 'E' || plads === 'W') return;
    const fund = findSituation(konventioner, calls, giver, i);
    if (!fund) { ud.push({ i, plads, bud, status: 'ingenSituation' }); return; }
    const k = kompilerSituation(fund.s, { forudsaetning: arvetForudsaetning(fund.k, fund.s.id) });
    const u = udfald(k, maalFraKort(talkortFraHaand(haender[plads])));
    const navn = fund.s.navn || fund.k.navn || fund.k.id;
    if (u.udfald === 'melding') {
      const r = fund.s.regler[u.regel];
      ud.push({ i, plads, bud, status: u.bud === bud ? 'ok' : 'afviger', forventet: u.bud, viser: r.viser ?? '', situation: navn });
    } else ud.push({ i, plads, bud, status: u.udfald === 'hul' ? 'ingenRegel' : 'udenFor', situation: navn });
  });
  return ud;
}

function talkortFraHaand(h) {
  const k = [];
  FARVER.forEach((f, fi) => (h[f] || []).forEach((v) => k.push(fi * 13 + v - 2)));
  return k;
}

/** Forslaget til Alert-forklaringen: reglens viser, når den bud-regel, der passer til meldeforløbet, er kunstig. */
export function alertForslag({ calls, giver, bud, konventioner }) {
  const fund = findSituation(konventioner, [...calls, bud].slice(0, calls.length + 1), giver, calls.length);
  if (!fund) return null;
  const r = (fund.s.regler || []).find((x) => x.bud === bud && x.kunstig);
  return r ? { viser: r.viser ?? '', navn: fund.s.navn || fund.k.navn || fund.k.id } : null;
}

/** Fingeraftrykket af et system (FNV-1a over systemet og dets konventioner), som i Mine konventioner. */
export function fingeraftryk(system, konventioner) {
  const tekst = JSON.stringify([system, ...(system.konventioner || []).map((id) => konventioner.find((k) => k.id === id) ?? null)]);
  let h = 0x811c9dc5;
  for (let i = 0; i < tekst.length; i++) h = Math.imul(h ^ tekst.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16);
}

/** Konventionerne i et system i systemets rækkefølge. */
export const konventionerIForloeb = (system, alle) => (system?.konventioner || []).map((id) => alle.find((k) => k.id === id)).filter(Boolean);

// ---------- en melding lægges på bordet ----------

/** Lægger meldingen fra pladsen på bordet og lader Øst og Vest passe. Giver den nye tilstand (calls og alerts) eller null,
 *  hvis pladsen ikke er på tur, meldingerne er slut, eller meldingen ikke er lovlig. alert er forklaringen (højst 80 tegn). */
export function anvendBud(t, plads, bud, alert = '') {
  if (slut(t.calls) || paaTur(t.calls, t.giver) !== plads || !lovlige(t.calls, t.giver).includes(bud)) return null;
  const alerts = { ...t.alerts };
  const tekst = String(alert ?? '').trim().slice(0, 80);
  if (tekst) alerts[t.calls.length] = tekst;
  return { ...t, alerts, calls: medAutoPas([...t.calls, bud], t.giver, t.oev, t.kort) };
}

/** De Alert-forklaringer, pladsen må se: under meldingerne kun dens egne og modstandernes (Øst og Vest melder ikke her),
 *  bagefter alle. */
export function synligeAlerts(t, plads) {
  if (slut(t.calls)) return { ...t.alerts };
  const gi = PLADSER.indexOf(t.giver);
  const ud = {};
  for (const [i, tekst] of Object.entries(t.alerts || {})) {
    const fra = PLADSER[(gi + Number(i)) % 4];
    if (fra === plads || side(fra) !== side(plads)) ud[i] = tekst;
  }
  return ud;
}
