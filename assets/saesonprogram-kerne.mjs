// Sæsonprogram (docs/specs/SPEC-saesonprogram.md): datoer, indlæsning, forklaringer og fil. Ingen DOM her.

export const UGEDAGE = ['Mandag', 'Tirsdag', 'Onsdag', 'Torsdag', 'Fredag', 'Lørdag', 'Søndag'];
export const MAANEDER = ['Januar', 'Februar', 'Marts', 'April', 'Maj', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'December'];
const KORT_MND = ['jan', 'feb', 'mar', 'apr', 'maj', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];

/* ---------- datoer (alle datoer er "ÅÅÅÅ-MM-DD" og regnes i UTC) ---------- */
const to = (n) => String(n).padStart(2, '0');
export const iso = (aar, mnd, dag) => `${aar}-${to(mnd)}-${to(dag)}`;
const tid = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
const fraTid = (t) => new Date(t).toISOString().slice(0, 10);
export const erDato = (s) => typeof s === 'string' && /^(19|20)\d\d-\d\d-\d\d$/.test(s) && fraTid(tid(s)) === s;
export const plusDage = (s, n) => fraTid(tid(s) + n * 86400000);
/** 0 = mandag … 6 = søndag */
export const ugedag = (s) => (new Date(tid(s)).getUTCDay() + 6) % 7;
export function isoUge(s) {
  const torsdag = plusDage(s, 3 - ugedag(s));
  return Math.floor((tid(torsdag) - Date.UTC(+torsdag.slice(0, 4), 0, 1)) / 86400000 / 7) + 1;
}
export const kortDato = (s) => `${+s.slice(8, 10)}. ${KORT_MND[+s.slice(5, 7) - 1]}.`.replace('maj.', 'maj');
export const langDato = (s) => `${UGEDAGE[ugedag(s)]} ${+s.slice(8, 10)}. ${MAANEDER[+s.slice(5, 7) - 1].toLowerCase()} ${s.slice(0, 4)}`;

export function paaske(aar) {
  const a = aar % 19, b = Math.floor(aar / 100), c = aar % 100, d = Math.floor(b / 4), e = b % 4;
  const g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 19 * l) / 433);
  const n = Math.floor((h + l - 7 * m + 90) / 25), p = (h + l - 7 * m + 33 * n + 19) % 32;
  return iso(aar, n, p);
}
/** Helligdage (store bededag er afskaffet fra 2024) samt juleaften og nytårsaften, som giver samme besked. */
export function helligdag(s) {
  const aar = +s.slice(0, 4);
  const p = paaske(aar);
  const fra = { [-7]: 'Palmesøndag', [-3]: 'Skærtorsdag', [-2]: 'Langfredag', 0: 'Påskedag', 1: '2. påskedag', 39: 'Kristi himmelfartsdag', 49: 'Pinsedag', 50: '2. pinsedag' };
  const afstand = Math.round((tid(s) - tid(p)) / 86400000);
  if (fra[afstand]) return fra[afstand];
  return { '01-01': 'Nytårsdag', '12-24': 'Juleaften', '12-25': 'Juledag', '12-26': '2. juledag', '12-31': 'Nytårsaften' }[s.slice(5)] || '';
}

/* ---------- kladden ---------- */
export function tomKladde() {
  return {
    titel: '', ugedag: 0, start: '', slut: '',
    ferier: { u42: false, u7: false, u8: false, paaske: false },
    lukkede: {}, aabne: {}, andre: [], aftener: {}, beskrivelser: {}, hellig: {}, forklaringer: {},
    visning: 'liste', placering: 'nederst', tomme: false,
  };
}
export function periodeFejl(k) {
  if (!erDato(k.start) || !erDato(k.slut)) return 'mangler';
  if (k.slut < k.start) return 'Sidste aften ligger før første aften.';
  const mdr = (+k.slut.slice(0, 4) - +k.start.slice(0, 4)) * 12 + +k.slut.slice(5, 7) - +k.start.slice(5, 7);
  if (mdr > 18) return 'Perioden kan højst være 18 måneder.';
  return '';
}
export function spilledage(k) {
  if (periodeFejl(k)) return [];
  const ud = [];
  for (let d = plusDage(k.start, (k.ugedag - ugedag(k.start) + 7) % 7); d <= k.slut; d = plusDage(d, 7)) ud.push(d);
  return ud;
}
export const erLukketTekst = (t) => /ingen bridge|\blukket\b/i.test(t || '');
export const erSaerlig = (t) => /velkommen|sæsonstart|afslutning|generalforsamling|tilmelding/i.test(t || '');
function ferieNavn(k, d) {
  const uge = isoUge(d);
  if (k.ferier.u42 && uge === 42) return 'Efterårsferie';
  if ((k.ferier.u7 && uge === 7) || (k.ferier.u8 && uge === 8)) return 'Vinterferie';
  if (k.ferier.paaske) {
    const p = paaske(+d.slice(0, 4));
    if (d >= plusDage(p, -7) && d <= plusDage(p, 1)) return 'Påskeferie';
  }
  return '';
}
/** Navnet på en lukket spilleaften, eller '' når der spilles. */
export function lukketNavn(k, d) {
  if (Object.hasOwn(k.lukkede, d)) return k.lukkede[d] || 'Lukket';
  if (k.aabne[d]) return '';
  if (erLukketTekst(k.aftener[d])) return k.aftener[d];
  const ferie = ferieNavn(k, d);
  if (ferie) return ferie;
  if (k.hellig[d] === 'lukket') return helligdag(d) || 'Lukket';
  return '';
}
/** Spilleaftener på en helligdag, som der endnu ikke er taget stilling til. */
export const uafklarede = (k) => spilledage(k).filter((d) => helligdag(d) && !k.hellig[d] && !lukketNavn(k, d));

/** Alle poster i datoorden: { dato, navn, slags: 'spil'|'saer'|'luk'|'anden'|'tom', beskrivelse } */
export function poster(k) {
  const ud = [];
  for (const d of spilledage(k)) {
    const lukket = lukketNavn(k, d);
    const navn = (k.aftener[d] || '').trim();
    if (lukket) {
      const tekst = erLukketTekst(lukket) ? lukket : lukket === 'Lukket' ? lukket : `${lukket} – ingen bridge`;
      ud.push({ dato: d, navn: tekst, slags: 'luk' });
    } else if (navn) ud.push({ dato: d, navn, slags: erSaerlig(navn) ? 'saer' : 'spil', beskrivelse: k.beskrivelser[d] || '' });
    else ud.push({ dato: d, navn: '', slags: 'tom' });
  }
  for (const a of k.andre) {
    if (!erDato(a.dato) || !a.navn) continue;
    ud.push({ dato: a.dato, navn: a.sted ? `${a.navn} (${a.sted})` : a.navn, slags: erSaerlig(a.navn) ? 'saer' : 'anden', beskrivelse: a.beskrivelse || '' });
  }
  return ud.map((p, i) => [p, i]).sort((a, b) => a[0].dato.localeCompare(b[0].dato) || a[1] - b[1]).map((x) => x[0]);
}

/* ---------- forklaringer ---------- */
export const INDBYGGEDE = {
  klubsolv: 'Landsdækkende parturnering i en uge, som DBf fastsætter. Alle klubber spiller de samme kort.',
  monrad: 'Efter hver runde møder man et par eller hold med omtrent samme pointtal.',
  barometer: 'Alle borde spiller de samme spil samtidig, og stillingen kan følges runde for runde.',
  handicap: 'Handicappet er et tal for spillerens styrke, hvor lavt er godt.',
  imp: 'Forskellen til feltet omregnes til imp. Størrelsen af gevinsten tæller.',
  hold: '4–6 spillere pr. hold, 4 spiller ad gangen. Der sammenlignes med et andet hold og regnes i imp.',
  enkeltmand: 'Der er ingen faste par: man skifter makker undervejs.',
  par: 'Resultatet på hvert spil sammenlignes med de par, der har haft de samme kort i samme retning.',
};
export function indbygget(navn) {
  const n = navn.toLowerCase();
  if (/klubsølv/.test(n)) return INDBYGGEDE.klubsolv;
  if (/monrad|schweizer/.test(n)) return INDBYGGEDE.monrad;
  if (/barometer/.test(n)) return INDBYGGEDE.barometer;
  if (/handicap/.test(n)) return INDBYGGEDE.handicap;
  if (/enkeltmand/.test(n)) return INDBYGGEDE.enkeltmand;
  if (/klubmesterskab/.test(n)) return '';
  if (/holdturnering/.test(n)) return INDBYGGEDE.hold;
  if (/\bimp\b|imp-/.test(n)) return INDBYGGEDE.imp;
  if (/parturnering/.test(n)) return INDBYGGEDE.par;
  return '';
}
/** Navnet uden seriens nummer: "Holdturnering (2 af 3)" og "Parturnering 1 – 2/3" bliver til formen. */
export function grundnavn(navn) {
  return navn
    .replace(/\(?\s*\d+\s*(af|\/)\s*\d+\s*\)?/gi, '')
    .replace(/[\s–—-]+$/g, '')
    .replace(/\s+\d+$/g, '')
    .replace(/[\s–—-]+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}
/** Formerne i den rækkefølge, de optræder første gang: { noegle, navn, tekst }. Brugerens tekst går forud. */
export function former(liste, egne = {}) {
  const ud = new Map();
  for (const p of liste) {
    if (p.slags === 'luk' || p.slags === 'tom') continue;
    const navn = grundnavn(p.navn);
    const noegle = navn.toLowerCase();
    if (!noegle) continue;
    const f = ud.get(noegle) || { noegle, navn, klub: '', tekst: '' };
    f.klub = f.klub || (p.beskrivelse || '').trim();
    ud.set(noegle, f);
  }
  return [...ud.values()].map((f) => ({ noegle: f.noegle, navn: f.navn, tekst: Object.hasOwn(egne, f.noegle) ? egne[f.noegle] : f.klub || indbygget(f.navn) }));
}
/** Nummerering: ens tekster deler tal. Giver { numre: Map(noegle → tal), liste: [{ tal, navn, tekst }] } */
export function nummerer(formliste) {
  const numre = new Map();
  const liste = [];
  for (const f of formliste) {
    const tekst = f.tekst.trim();
    if (!tekst) continue;
    let post = liste.find((x) => x.tekst === tekst);
    if (!post) { post = { tal: liste.length + 1, navn: f.navn, tekst }; liste.push(post); }
    numre.set(f.noegle, post.tal);
  }
  return { numre, liste };
}

/* ---------- indlæsning af en indsat liste ---------- */
const UGE = '(?:(?:man|tirs|ons|tors|fre|lør|søn)dag|ma|ti|on|to|fr|lø|sø)\\.?\\s+(?:d\\.\\s*)?';
const MND_ORD = 'jan(?:uar)?|feb(?:ruar)?|mar(?:ts)?|apr(?:il)?|maj|jun(?:i)?|jul(?:i)?|aug(?:ust)?|sep(?:t(?:ember)?)?|okt(?:ober)?|nov(?:ember)?|dec(?:ember)?';
const DATO_ORD = new RegExp(`^(?:${UGE})?(\\d{1,2})\\s*[./]?\\s*(${MND_ORD})(?![a-zæøå])\\.?(?:\\s+'?(\\d{4}|\\d{2}(?![\\d./])))?`, 'i');
const DATO_TAL = new RegExp(`^(?:${UGE})?(\\d{1,2})[./-](\\d{1,2})[./-](\\d{4}|\\d{2})(?!\\d)`, 'i');
// Uden år læses 2/9 og 2.9. kun i linjens første felt, så seriens nummer (1/3) ikke bliver til en dato.
const DATO_UDEN_AAR = new RegExp(`^(?:${UGE})?(\\d{1,2})[./](\\d{1,2})\\.?(?![\\d./-])`, 'i');
export const MAKS_NAVN = 200, MAKS_BESKRIVELSE = 600, MAKS_ANDRE = 500;

function laesDato(celle, foerst) {
  let m = DATO_ORD.exec(celle), mnd;
  if (m) mnd = KORT_MND.indexOf(m[2].slice(0, 3).toLowerCase()) + 1;
  else { m = DATO_TAL.exec(celle) || (foerst ? DATO_UDEN_AAR.exec(celle) : null); if (!m) return null; mnd = +m[2]; }
  const rest = celle.slice(m[0].length);
  if (rest && !/^[\s:–—-]/.test(rest)) return null;
  const aar = m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : null;
  return { dag: +m[1], mnd, aar, rest: rest.replace(/^[\s:–—-]+/, '').trim() };
}

/** C15a-c: året, der placerer datoen i sæsonen. */
export function findAar({ dag, mnd, aar }, start, slut, idag) {
  if (aar) return { dato: iso(aar, mnd, dag), to: false };
  if (erDato(start) && erDato(slut) && slut >= start) {
    const bud = [];
    for (let y = +start.slice(0, 4); y <= +slut.slice(0, 4); y++) bud.push(iso(y, mnd, dag));
    const inde = bud.filter((d) => d >= start && d <= slut);
    if (inde.length) return { dato: inde[0], to: inde.length > 1 };
    const naer = [];
    for (let y = +start.slice(0, 4) - 1; y <= +slut.slice(0, 4) + 1; y++) naer.push(iso(y, mnd, dag));
    const afstand = (d) => Math.min(Math.abs(tid(d) - tid(start)), Math.abs(tid(d) - tid(slut)));
    return { dato: naer.sort((a, b) => afstand(a) - afstand(b))[0], to: false };
  }
  const startaar = +idag.slice(0, 4) - (+idag.slice(5, 7) >= 7 ? 0 : 1);
  return { dato: iso(mnd >= 8 ? startaar : startaar + 1, mnd, dag), to: false };
}

/** Læser en indsat tabel eller liste. Giver poster med rå datoer og de linjer, der ikke kunne læses. */
export function laesListe(tekst) {
  const fundet = [];
  const fejl = [];
  let forrige = null;
  for (const linje of String(tekst).split(/\r?\n/)) {
    if (!linje.trim()) continue;
    if (/^\s*dato\b/i.test(linje)) continue;
    const celler = linje.split(/\t| {2,}/).map((c) => c.trim());
    const nye = [];
    let her = null;
    for (const [i, celle] of celler.entries()) {
      if (!celle) continue;
      const d = laesDato(celle, i === 0);
      if (d) { her = { dag: d.dag, mnd: d.mnd, aar: d.aar, navn: d.rest, beskrivelse: '' }; nye.push(her); }
      else if (!her) continue;
      else if (!her.navn) her.navn = celle;
      else her.beskrivelse = `${her.beskrivelse} ${celle}`.trim();
    }
    if (nye.length) {
      fundet.push(...nye);
      forrige = nye.length === 1 ? nye[0] : null;
    } else if (forrige && forrige.beskrivelse) forrige.beskrivelse += ` ${linje.trim()}`;
    else fejl.push(linje.trim());
  }
  let afkortet = 0;
  for (const p of fundet) {
    if (p.navn.length > MAKS_NAVN || p.beskrivelse.length > MAKS_BESKRIVELSE) afkortet++;
    p.navn = p.navn.slice(0, MAKS_NAVN);
    p.beskrivelse = p.beskrivelse.slice(0, MAKS_BESKRIVELSE);
  }
  return { poster: fundet, fejl: fejl.map((f) => (f.length > 80 ? `${f.slice(0, 80)}…` : f)), afkortet };
}

/**
 * Lægger en indsat liste ind i kladden. Er sæsonen ikke valgt, sættes den efter listen.
 * Giver { kladde, fejl, udenfor, andredage, toAar, sat, antal }. Datoer uden for sæsonen lægges ikke ind.
 */
export function indsaet(kladde, tekst, idag) {
  const k = structuredClone(kladde);
  const { poster: raa, fejl, afkortet } = laesListe(tekst);
  // Er kun den ene ende af sæsonen valgt, placeres årstallene ud fra den.
  const fra = k.start || (k.slut && plusDage(k.slut, -365));
  const til = k.slut || (k.start && plusDage(k.start, 365));
  const toAar = [];
  const liste = [];
  for (const p of raa) {
    const { dato, to: flere } = findAar(p, fra, til, idag);
    if (!erDato(dato)) { fejl.push(`${p.dag}/${p.mnd} ${p.navn}`.trim()); continue; }
    if (flere) toAar.push(dato);
    liste.push({ dato, navn: p.navn, beskrivelse: p.beskrivelse });
  }
  let sat = false;
  const medNavn = liste.filter((p) => p.navn).sort((a, b) => a.dato.localeCompare(b.dato));
  // Kun tomme felter udfyldes; ugedagen ændres kun, når ingen af datoerne var valgt.
  if (periodeFejl(k) === 'mangler' && medNavn.length) {
    if (!k.start && !k.slut) {
      const taelling = [0, 0, 0, 0, 0, 0, 0];
      medNavn.forEach((p) => taelling[ugedag(p.dato)]++);
      k.ugedag = taelling.indexOf(Math.max(...taelling));
      sat = 'alt';
    } else sat = 'ene';
    const faste = medNavn.filter((p) => ugedag(p.dato) === k.ugedag);
    if (faste.length) {
      k.start = k.start || faste[0].dato;
      k.slut = k.slut || faste[faste.length - 1].dato;
    } else sat = false;
  }
  const udenfor = [];
  const andredage = [];
  const brugt = new Set();
  let antal = 0;
  for (const p of medNavn) {
    if (p.dato < k.start || p.dato > k.slut) { udenfor.push(p); continue; }
    antal++;
    if (ugedag(p.dato) === k.ugedag && !brugt.has(p.dato)) {
      brugt.add(p.dato);
      k.aftener[p.dato] = p.navn;
      if (p.beskrivelse) k.beskrivelser[p.dato] = p.beskrivelse;
      else delete k.beskrivelser[p.dato];
    } else {
      if (ugedag(p.dato) !== k.ugedag) andredage.push(p.dato);
      tilfoejAnden(k, p);
    }
  }
  return { kladde: k, fejl, udenfor, andredage, toAar, sat, antal, afkortet };
}
export function tilfoejAnden(k, { dato, navn, sted = '', beskrivelse = '' }) {
  if (k.andre.length >= MAKS_ANDRE || k.andre.some((a) => a.dato === dato && a.navn === navn && a.sted === sted)) return;
  k.andre.push({ dato, navn, sted, beskrivelse });
}

export function nySaeson(k) {
  return { ...tomKladde(), titel: k.titel, ugedag: k.ugedag, forklaringer: { ...k.forklaringer }, visning: k.visning, placering: k.placering };
}

/* ---------- filen ---------- */
export const MAKS_BYTES = 200 * 1024;
export const tilFil = (k) => JSON.stringify({ type: 'saesonprogram', version: 1, kladde: k }, null, 1);
const erObjekt = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const tekstFelt = (x) => typeof x === 'string' && x.length <= 2000;
const datoKort = (o, ok) => erObjekt(o) && Object.entries(o).every(([d, v]) => erDato(d) && ok(v));

/** Kladden fra en fil, eller null når filen ikke er et sæsonprogram. Kun kendte felter med kendte typer. */
export function fraFil(tekst) {
  if (typeof tekst !== 'string' || new TextEncoder().encode(tekst).length > MAKS_BYTES) return null;
  let data;
  try { data = JSON.parse(tekst); } catch { return null; }
  if (!erObjekt(data) || data.type !== 'saesonprogram' || data.version !== 1 || !erObjekt(data.kladde)) return null;
  if (Object.keys(data).length !== 3) return null;
  const k = data.kladde;
  const tom = tomKladde();
  if (Object.keys(k).some((f) => !Object.hasOwn(tom, f))) return null;
  const ud = { ...tom, ...k };
  const gyldig = tekstFelt(ud.titel)
    && Number.isInteger(ud.ugedag) && ud.ugedag >= 0 && ud.ugedag <= 6
    && [ud.start, ud.slut].every((d) => d === '' || erDato(d))
    && erObjekt(ud.ferier) && Object.entries(ud.ferier).every(([n, v]) => Object.hasOwn(tom.ferier, n) && typeof v === 'boolean')
    && datoKort(ud.lukkede, tekstFelt) && datoKort(ud.aftener, tekstFelt) && datoKort(ud.beskrivelser, tekstFelt)
    && datoKort(ud.aabne, (v) => v === true) && datoKort(ud.hellig, (v) => v === 'spil' || v === 'lukket')
    && erObjekt(ud.forklaringer) && Object.entries(ud.forklaringer).every(([n, v]) => n !== '__proto__' && tekstFelt(v))
    && Array.isArray(ud.andre) && ud.andre.length <= 500
    && ud.andre.every((a) => erObjekt(a) && Object.keys(a).every((f) => ['dato', 'navn', 'sted', 'beskrivelse'].includes(f))
      && erDato(a.dato) && tekstFelt(a.navn) && tekstFelt(a.sted ?? '') && tekstFelt(a.beskrivelse ?? ''))
    && ['liste', 'kalender'].includes(ud.visning) && ['nederst', 'linje'].includes(ud.placering) && typeof ud.tomme === 'boolean';
  if (!gyldig) return null;
  ud.ferier = { ...tom.ferier, ...ud.ferier };
  return ud;
}

/* ---------- kalenderen ---------- */
/** Månederne fra den tidligste til den seneste post, fem pr. side. */
export function kalenderSider(liste, k) {
  const datoer = liste.map((p) => p.dato);
  if (!periodeFejl(k)) datoer.push(k.start, k.slut);
  if (!datoer.length) return [];
  datoer.sort();
  let aar = +datoer[0].slice(0, 4), mnd = +datoer[0].slice(5, 7);
  const sidst = datoer[datoer.length - 1].slice(0, 7);
  const mdr = [];
  while (`${aar}-${to(mnd)}` <= sidst && mdr.length < 60) {
    mdr.push({ aar, mnd });
    if (++mnd > 12) { mnd = 1; aar++; }
  }
  const sider = [];
  for (let i = 0; i < mdr.length; i += 5) sider.push(mdr.slice(i, i + 5));
  return sider;
}
export const forkort = (navn) => navn
  .replace(/– ingen bridge/i, '')
  .replace(/Kvalifikation(sturnering)?/g, 'Kval.')
  .replace(/Klubmesterskab(er)?/g, 'KM')
  .replace(/Parturnering/g, 'Par')
  .replace(/Holdturnering/g, 'Hold')
  .replace(/ (med|m\/) ?imp-?(beregning|score)/i, ' imp')
  .replace(/\s{2,}/g, ' ')
  .trim();

/* ---------- forslag til de tomme aftener ---------- */
// Blokke [navn, antal aftener]. Et forslag, ikke en regel; kun tomme spilleaftener udfyldes.
export const PROFILER = {
  klassisk: { navn: 'Klassisk og sportslig', blokke: [['Parturnering', 4], ['Holdturnering', 3], ['Barometer', 1], ['Parturnering med imp-beregning', 2], ['Klubmesterskab', 3]] },
  social: { navn: 'Social og varieret', blokke: [['Parturnering', 3], ['Handicapturnering', 3], ['Pro-Am', 1], ['Holdturnering', 2], ['Enkeltmand', 1]] },
  blandet: { navn: 'Blandet klub', blokke: [['Parturnering', 3], ['Handicapturnering', 2], ['Holdturnering', 3], ['Monrad', 2], ['Pro-Am', 1], ['Barometer', 1]] },
};
export function foreslaa(kladde, profil) {
  const k = structuredClone(kladde);
  const p = PROFILER[profil] || PROFILER.blandet;
  const tomme = poster(k).filter((x) => x.slags === 'tom').map((x) => x.dato);
  let i = 0;
  for (let b = 0; i < tomme.length; b++) {
    const [navn, antal] = p.blokke[b % p.blokke.length];
    const n = Math.min(antal, tomme.length - i);
    for (let j = 1; j <= n; j++, i++) k.aftener[tomme[i]] = n > 1 ? `${navn} (${j} af ${n})` : navn;
  }
  return { kladde: k, antal: tomme.length };
}

/** Programmet som ren tekst til klubbens hjemmeside eller nyhedsbrev. */
export function somTekst(k) {
  const liste = poster(k).filter((x) => x.slags !== 'tom');
  const linjer = [k.titel.trim() || 'Sæsonprogram', ''];
  for (const p of liste) linjer.push(`${kortDato(p.dato)} ${p.dato.slice(0, 4)}: ${p.navn}`);
  const { liste: forkl } = nummerer(former(liste, k.forklaringer));
  if (forkl.length) linjer.push('', 'Turneringsformerne', ...forkl.map((f) => `${f.navn}: ${f.tekst}`));
  return linjer.join('\n');
}
