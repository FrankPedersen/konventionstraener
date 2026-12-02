// Mine konventioner: regelsproget minekonv/1 og systemformatet minsystem/1 med validering (SPEC-mine-konventioner.md).
// ES-modul, der også kører i Node (tools/tjek_mine_konventioner.mjs). Fejlteksterne står på dansk og engelsk som t(da, en).

export const KONVENTION = 'minekonv/1';
export const SYSTEM = 'minsystem/1';
export const FARVER = ['S', 'H', 'D', 'C'];
export const SPILLERE = ['Dig', 'Makker', 'Modstander'];
export const BENAEVNELSER = ['♣', '♦', '♥', '♠', 'NT'];
export const GRAENSE_LED = ['hp', 'sp', 'S', 'H', 'D', 'C', 'esser', 'kontroller'];
export const LED = [...GRAENSE_LED, 'jaevn', 'honnoer', 'toppe', 'stop', 'enAf', 'laengere', 'enten', 'ikke'];
// Kortene i leddet honnoer: es, konge, dame, bonde og tier
export const KORTNAVNE = { E: 14, K: 13, D: 12, B: 11, T: 10, 10: 10 };
// Specens ni fejltyper og vaerdi: et kendt felt med en værdi, formatet ikke kan bruge (fx "hp": 8 eller en ukendt farve)
export const KODER = ['skabelon', 'id', 'melding', 'ikke-hoejere', 'samme-melding', 'ukendt-led', 'graenser', 'naeste',
  'uden-spoergsmaal', 'vaerdi'];

const t = (da, en) => ({ da, en });
const MELDING = /^([1-7])(♣|♦|♥|♠|NT)$/;
const MAKKERBYT = { Dig: 'Makker', Makker: 'Dig' };

/** Et bud som tal: 5 (1♣) til 39 (7NT); 0 for pas, -1 for X, -2 for XX og null for en ulovlig melding. */
export function budVaerdi(bud) {
  if (bud === 'Pas') return 0;
  if (bud === 'X') return -1;
  if (bud === 'XX') return -2;
  const m = typeof bud === 'string' ? MELDING.exec(bud) : null;
  return m ? Number(m[1]) * 5 + BENAEVNELSER.indexOf(m[2]) : null;
}

const side = (spiller) => (spiller === 'Modstander' ? 'de' : 'vi');

/** Meldeforløbet efter "?" er erstattet af bud: Dig og Makker bytter plads, modparten melder, og Dig har "?" igen. */
export function naesteForloeb(forloeb, bud, modpart = 'Pas') {
  const byt = (p) => MAKKERBYT[p] ?? p;
  const sidste = forloeb[forloeb.length - 1];
  return [...forloeb.slice(0, -1).map(([p, m]) => [byt(p), m]), [byt(sidste[0]), bud], ['Modstander', modpart],
    [sidste[0], '?']];
}

/** Om til er det forløb, naeste fra fra med bud skal føre til (Meldetræet): modpartens melding må være enhver melding. */
export function foelger(fra, bud, til) {
  if (!Array.isArray(fra) || !fra.length || !Array.isArray(til) || til.length !== fra.length + 2) return false;
  const modpart = til[fra.length];
  if (!Array.isArray(modpart)) return false;
  const ventet = naesteForloeb(fra, bud, modpart[1]);
  return ventet.every((par, i) => Array.isArray(til[i]) && til[i][0] === par[0] && til[i][1] === par[1]);
}

/** Gennemgår meldingerne og giver det højeste bud (med side og dobling) og fejlene som { kode, i, melding }. */
function gennemgaa(meldinger) {
  let sidste = null;
  const fejl = [];
  meldinger.forEach(([spiller, melding], i) => {
    const v = budVaerdi(melding);
    if (v === null) fejl.push({ kode: 'melding', i, melding });
    else if (v > 0) {
      if (sidste && v <= sidste.v) fejl.push({ kode: 'ikke-hoejere', i, melding, over: sidste.melding });
      else sidste = { v, melding, side: side(spiller), dobling: 0 };
    } else if (v === -1) {
      if (!sidste || sidste.side === side(spiller) || sidste.dobling) fejl.push({ kode: 'melding', i, melding, dobling: true });
      else sidste.dobling = 1;
    } else if (v === -2) {
      if (!sidste || sidste.side !== side(spiller) || sidste.dobling !== 1) fejl.push({ kode: 'melding', i, melding, dobling: true });
      else sidste.dobling = 2;
    }
  });
  return { sidste, fejl };
}

/** Validerer en konvention (minekonv/1) eller et system (minsystem/1). Giver en liste fejl { kode, sti, da, en };
 *  listen er tom, når objektet er gyldigt. */
export function valider(objekt) {
  const fejl = [];
  const tilfoej = (kode, sti, tekst) => fejl.push({ kode, sti, da: tekst.da, en: tekst.en });
  if (!erObjekt(objekt)) {
    tilfoej('vaerdi', '', t('Filen indeholder ikke en konvention eller et system.', 'The file does not contain a convention or a system.'));
    return fejl;
  }
  if (objekt.skabelon === SYSTEM) {
    validerSystem(objekt, tilfoej);
    return fejl;
  }
  if (objekt.skabelon !== KONVENTION) {
    const s = JSON.stringify(objekt.skabelon ?? null);
    tilfoej('skabelon', 'skabelon', t(`Skabelonen ${s} kendes ikke. Kun minekonv/1 (konvention) og minsystem/1 (system) kan læses.`,
      `The template ${s} is unknown. Only minekonv/1 (convention) and minsystem/1 (system) can be read.`));
    return fejl;
  }
  validerKonvention(objekt, tilfoej);
  return fejl;
}

function erObjekt(x) {
  return x !== null && typeof x === 'object' && !Array.isArray(x);
}

const erId = (x) => typeof x === 'string' && x.trim() !== '';

function validerSystem(s, tilfoej) {
  if (!erId(s.id)) tilfoej('id', 'id', t('Systemet mangler et id.', 'The system has no id.'));
  if (s.navn !== undefined && typeof s.navn !== 'string') tilfoej('vaerdi', 'navn', t('Systemets navn skal være en tekst.', 'The name of the system must be a text.'));
  if (!Array.isArray(s.konventioner) || !s.konventioner.every(erId)) {
    tilfoej('vaerdi', 'konventioner', t('Systemets konventioner skal være en liste med konventionernes id.',
      "The system's conventions must be a list of the conventions' ids."));
    return;
  }
  const set = new Set();
  s.konventioner.forEach((id, i) => {
    if (set.has(id)) tilfoej('id', `konventioner[${i}]`, t(`Konventionen "${id}" står to gange i systemet.`, `The convention "${id}" is in the system twice.`));
    set.add(id);
  });
}

function validerKonvention(k, tilfoej) {
  if (!erId(k.id)) tilfoej('id', 'id', t('Konventionen mangler et id.', 'The convention has no id.'));
  for (const felt of ['navn', 'noter']) {
    if (k[felt] !== undefined && k[felt] !== null && typeof k[felt] !== 'string') {
      tilfoej('vaerdi', felt, t(`Feltet ${felt} skal være en tekst.`, `The field ${felt} must be a text.`));
    }
  }
  if (!Array.isArray(k.situationer)) {
    tilfoej('vaerdi', 'situationer', t('Konventionen mangler listen med situationer.', 'The convention has no list of situations.'));
    return;
  }
  const efterId = new Map();
  k.situationer.forEach((s, i) => {
    if (!erObjekt(s)) return;
    if (!erId(s.id)) tilfoej('id', `situationer[${i}].id`, t(`Situation nr. ${i + 1} mangler et id.`, `Situation no. ${i + 1} has no id.`));
    else if (efterId.has(s.id)) {
      tilfoej('id', `situationer[${i}].id`, t(`Id'et "${s.id}" bruges af flere situationer.`, `The id "${s.id}" is used by more than one situation.`));
    } else efterId.set(s.id, s);
  });
  k.situationer.forEach((s, i) => validerSituation(s, `situationer[${i}]`, i, efterId, tilfoej));
}

function validerSituation(s, sti, nr, efterId, tilfoej) {
  if (!erObjekt(s)) {
    tilfoej('vaerdi', sti, t(`Situation nr. ${nr + 1} er ikke et objekt.`, `Situation no. ${nr + 1} is not an object.`));
    return;
  }
  const navn = erId(s.id) ? s.id : String(nr + 1);
  const her = t(`situationen "${navn}"`, `situation "${navn}"`);
  const forloeb = s.auction;
  if (!Array.isArray(forloeb) || !forloeb.every((p) => Array.isArray(p) && p.length === 2 && SPILLERE.includes(p[0]) && typeof p[1] === 'string')) {
    tilfoej('vaerdi', `${sti}.auction`, t(`Meldeforløbet i ${her.da} skal være en liste med [spiller, melding], hvor spilleren er Dig, Makker eller Modstander.`,
      `The auction of ${her.en} must be a list of [player, call], where the player is Dig, Makker or Modstander.`));
    return;
  }
  const medSpoergsmaal = forloeb.length > 0 && forloeb[forloeb.length - 1][1] === '?';
  if (!medSpoergsmaal) {
    tilfoej('uden-spoergsmaal', `${sti}.auction`, t(`Meldeforløbet i ${her.da} ender ikke med "?".`, `The auction of ${her.en} does not end with "?".`));
  }
  const meldinger = medSpoergsmaal ? forloeb.slice(0, -1) : forloeb;
  const { sidste, fejl } = gennemgaa(meldinger);
  for (const f of fejl) {
    const fsti = `${sti}.auction[${f.i}]`;
    if (f.kode === 'ikke-hoejere') {
      tilfoej('ikke-hoejere', fsti, t(`Meldeforløbet i ${her.da}: ${f.melding} er ikke højere end ${f.over}.`,
        `The auction of ${her.en}: ${f.melding} is not higher than ${f.over}.`));
    } else if (f.dobling) {
      tilfoej('melding', fsti, t(`Meldeforløbet i ${her.da}: ${f.melding} er ikke lovlig på det sted.`, `The auction of ${her.en}: ${f.melding} is not legal there.`));
    } else {
      tilfoej('melding', fsti, t(`Meldeforløbet i ${her.da}: "${f.melding}" er ikke en lovlig melding.`, `The auction of ${her.en}: "${f.melding}" is not a legal call.`));
    }
  }
  if (s.rolle !== undefined && s.rolle !== null && typeof s.rolle !== 'string') {
    tilfoej('vaerdi', `${sti}.rolle`, t(`Rollen i ${her.da} skal være en tekst.`, `The role in ${her.en} must be a text.`));
  }
  validerGruppe(s.forudsaetning, `${sti}.forudsaetning`, t(`forudsætningen i ${her.da}`, `the prerequisite in ${her.en}`), tilfoej, true);
  validerGruppe(s.udenFor, `${sti}.udenFor`, t(`"Uden for" i ${her.da}`, `"Outside" in ${her.en}`), tilfoej, true);
  if (!Array.isArray(s.regler)) {
    tilfoej('vaerdi', `${sti}.regler`, t(`${her.da[0].toUpperCase()}${her.da.slice(1)} mangler listen med regler.`, `${her.en[0].toUpperCase()}${her.en.slice(1)} has no list of rules.`));
  } else {
    const budSet = new Set();
    const spiller = medSpoergsmaal ? forloeb[forloeb.length - 1][0] : 'Dig';
    s.regler.forEach((r, i) => validerRegel(r, i, `${sti}.regler[${i}]`, { s, her, sidste, spiller, medSpoergsmaal, budSet, efterId }, tilfoej));
  }
  if (s.bevidst !== undefined && s.bevidst !== null) validerBevidst(s.bevidst, `${sti}.bevidst`, her, tilfoej);
}

function validerRegel(r, i, sti, { s, her, sidste, spiller, medSpoergsmaal, budSet, efterId }, tilfoej) {
  const hvor = t(`regel ${i + 1} i ${her.da}`, `rule ${i + 1} in ${her.en}`);
  if (!erObjekt(r)) {
    tilfoej('vaerdi', sti, t(`Regel ${i + 1} i ${her.da} er ikke et objekt.`, `Rule ${i + 1} in ${her.en} is not an object.`));
    return;
  }
  const v = budVaerdi(r.bud);
  if (v === null) {
    tilfoej('melding', `${sti}.bud`, t(`Regel ${i + 1} i ${her.da}: "${r.bud ?? ''}" er ikke en lovlig melding.`, `Rule ${i + 1} in ${her.en}: "${r.bud ?? ''}" is not a legal call.`));
  } else if (v > 0 && sidste && v <= sidste.v) {
    tilfoej('ikke-hoejere', `${sti}.bud`, t(`Regel ${i + 1} i ${her.da}: ${r.bud} er ikke højere end ${sidste.melding}.`,
      `Rule ${i + 1} in ${her.en}: ${r.bud} is not higher than ${sidste.melding}.`));
  } else if (v < 0) {
    const lovlig = v === -1 ? sidste && sidste.side !== side(spiller) && !sidste.dobling
      : sidste && sidste.side === side(spiller) && sidste.dobling === 1;
    if (!lovlig) tilfoej('melding', `${sti}.bud`, t(`Regel ${i + 1} i ${her.da}: ${r.bud} er ikke lovlig her.`, `Rule ${i + 1} in ${her.en}: ${r.bud} is not legal here.`));
  }
  if (typeof r.bud === 'string') {
    if (budSet.has(r.bud)) {
      tilfoej('samme-melding', `${sti}.bud`, t(`${her.da[0].toUpperCase()}${her.da.slice(1)} har to regler med meldingen ${r.bud}.`,
        `${her.en[0].toUpperCase()}${her.en.slice(1)} has two rules with the call ${r.bud}.`));
    }
    budSet.add(r.bud);
  }
  if (r.viser !== undefined && r.viser !== null && typeof r.viser !== 'string') {
    tilfoej('vaerdi', `${sti}.viser`, t(`Feltet viser i ${hvor.da} skal være en tekst.`, `The field viser in ${hvor.en} must be a text.`));
  }
  if (r.kunstig !== undefined && r.kunstig !== null && typeof r.kunstig !== 'boolean') {
    tilfoej('vaerdi', `${sti}.kunstig`, t(`Feltet kunstig i ${hvor.da} skal være true eller false.`, `The field kunstig in ${hvor.en} must be true or false.`));
  }
  if (r.naeste !== undefined && r.naeste !== null) {
    const maal = efterId.get(r.naeste);
    if (!maal) {
      tilfoej('naeste', `${sti}.naeste`, t(`Regel ${i + 1} i ${her.da} peger på situationen "${r.naeste}", som ikke findes.`,
        `Rule ${i + 1} in ${her.en} points to situation "${r.naeste}", which does not exist.`));
    } else if (medSpoergsmaal && !foelger(s.auction, r.bud, maal.auction)) {
      tilfoej('naeste', `${sti}.naeste`, t(`Regel ${i + 1} i ${her.da} peger på situationen "${r.naeste}", men dens meldeforløb er ikke dette forløb med ${r.bud}, en melding fra modparten og "?", hvor Dig og Makker har byttet plads.`,
        `Rule ${i + 1} in ${her.en} points to situation "${r.naeste}", but its auction is not this auction with ${r.bud}, a call from the opponents and "?", with Dig and Makker swapped.`));
    }
  }
  validerGruppe(r.hvis, `${sti}.hvis`, hvor, tilfoej, true);
}

function validerBevidst(liste, sti, her, tilfoej) {
  const gyldig = (b) => erObjekt(b) && ((erObjekt(b.hul) && typeof b.hul.moenster === 'string')
    || (Array.isArray(b.overlap) && b.overlap.length === 2 && b.overlap.every((x) => typeof x === 'string')));
  if (!Array.isArray(liste) || !liste.every(gyldig)) {
    tilfoej('vaerdi', sti, t(`Listen bevidst i ${her.da} skal have { "hul": { "hp", "moenster", "lange" } } eller { "overlap": [melding, melding] }.`,
      `The list bevidst in ${her.en} must have { "hul": { "hp", "moenster", "lange" } } or { "overlap": [call, call] }.`));
  }
}

const erGraense = (v) => Array.isArray(v) && v.length === 2 && v.every((x) => x === null || (typeof x === 'number' && Number.isFinite(x)));
const overMax = (v) => v[0] !== null && v[1] !== null && v[0] > v[1];
const erFarve = (f) => FARVER.includes(f);

/** Validerer en gruppe betingelser. null (og et manglende felt) er lovligt øverst: ingen forudsætning, intet "uden for"
 *  eller en regel uden betingelser. */
function validerGruppe(g, sti, hvor, tilfoej, maaVaereNull) {
  if (g === null || g === undefined) {
    if (!maaVaereNull) tilfoej('vaerdi', sti, t(`Et alternativ i ${hvor.da} er tomt.`, `An alternative in ${hvor.en} is empty.`));
    return;
  }
  if (!erObjekt(g)) {
    tilfoej('vaerdi', sti, t(`Betingelserne i ${hvor.da} skal være et objekt med led.`, `The conditions in ${hvor.en} must be an object of conditions.`));
    return;
  }
  const ugyldig = (k, form) => tilfoej('vaerdi', `${sti}.${k}`, t(`Leddet ${k} i ${hvor.da} har en ugyldig værdi; det skal være ${form}.`,
    `The condition ${k} in ${hvor.en} has an invalid value; it must be ${form}.`));
  const graenser = (k, v) => tilfoej('graenser', `${sti}.${k}`, t(`Grænserne for ${k} i ${hvor.da} er [${v[0]}, ${v[1]}]: min er over max.`,
    `The limits of ${k} in ${hvor.en} are [${v[0]}, ${v[1]}]: min is above max.`));
  for (const [k, v] of Object.entries(g)) {
    if (!LED.includes(k)) {
      tilfoej('ukendt-led', `${sti}.${k}`, t(`"${k}" er ikke et led i regelsproget (${hvor.da}).`, `"${k}" is not a condition in the rule language (${hvor.en}).`));
    } else if (GRAENSE_LED.includes(k)) {
      if (!erGraense(v)) ugyldig(k, '[min, max]');
      else if (overMax(v)) graenser(k, v);
    } else if (k === 'jaevn') {
      if (typeof v !== 'boolean') ugyldig(k, 'true / false');
    } else if (k === 'honnoer') {
      if (!erObjekt(v) || !erFarve(v.farve) || !Array.isArray(v.kort) || !v.kort.length || !v.kort.every((c) => String(c) in KORTNAVNE)) {
        ugyldig(k, '{ "farve": "S", "kort": ["E", "K"] }');
      }
    } else if (k === 'toppe') {
      if (!erObjekt(v) || !erFarve(v.farve) || !Number.isInteger(v.af) || v.af < 1 || v.af > 5 || !Number.isInteger(v.min) || v.min < 0) {
        ugyldig(k, '{ "farve": "D", "af": 3, "min": 2 }');
      } else if (v.min > v.af) graenser(k, [v.min, v.af]);
    } else if (k === 'stop') {
      if (!erObjekt(v) || !erFarve(v.farve)) ugyldig(k, '{ "farve": "S" }');
    } else if (k === 'enAf') {
      if (!erObjekt(v) || !Array.isArray(v.farver) || !v.farver.length || !v.farver.every(erFarve) || !erGraense(v.laengde)) {
        ugyldig(k, '{ "farver": ["H", "S"], "laengde": [4, null] }');
      } else if (overMax(v.laengde)) graenser(k, v.laengde);
    } else if (k === 'laengere') {
      if (!erObjekt(v) || !erFarve(v.farve) || !erFarve(v.end) || (v.lige !== undefined && typeof v.lige !== 'boolean')) {
        ugyldig(k, '{ "farve": "D", "end": "C", "lige": false }');
      }
    } else if (k === 'enten') {
      if (!Array.isArray(v)) ugyldig(k, '[ { … }, { … } ]');
      else v.forEach((gg, i) => validerGruppe(gg, `${sti}.enten[${i}]`, hvor, tilfoej, false));
    } else if (k === 'ikke') {
      validerGruppe(v, `${sti}.ikke`, hvor, tilfoej, false);
    }
  }
}
