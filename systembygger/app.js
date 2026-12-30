// Systembygger: siden (SPEC-systembygger-spoergsmaal.md). Ét åbent spørgsmål ad gangen, svaret på en linje og det lille
// kort ved siden af. Al tekst sættes med textContent, aldrig som HTML.
import { dbfNummer, status, niveau, konflikter, validerSystem, tilMarkdown, tomtSystem, alerteringer, valgLinjer, effektiveSvar, valgStatus, oversigt, kanVaereTom, tommeRubrikker, udfyldSaet, flytValg, BLUFF, bluffTekst } from './logik.js';
import { SIDER, raekker, mangler, spoergsmaal, naeste, maalFor, udenBluff, antalUdspil, KOMBINATIONER } from './sider.js';
import { Y, UDSPIL, felter } from './dbf.js';
import { el, lavArk, visArk } from './kort.js';
import { standardudspil, grundlag } from './udspil.js';

const NOEGLE = 'systembygger:v1';
const dbfNr = (k) => dbfNummer(sys, k);
const NIVEAUNAVN = { 1: 'Basis', 2: 'Let videregående', 3: 'Videregående', 4: 'Avanceret', 5: 'Ekspert' };
// Skabelonerne på Start: fil i data/skabeloner/, navnet og en kort beskrivelse (efter skabelonens egne valg).
const SKABELONER = [['2-over-1', '2 over 1', '5-korts major, 2-over-1 er udgangskrav'], ['dansk-bridge-standard', 'Dansk Bridge Standard', '1♥ viser 4+ kort, 1♠ 5+ kort'], ['nordisk-standard', 'Nordisk Standard', '5-korts major, 2-over-1 er rundekrav'], ['acol', 'ACOL', '4-korts major, 1NT viser 12–14 hp'], ['sayc', 'SAYC', '5-korts major, 1NT viser 15–17 hp'], ['center-system', 'Center-system', '4-korts major'], ['praecisionskloer', 'Præcisionsklør', 'stærk 1♣, 1♥ og 1♠ viser 5+ kort'], ['polsk-klor', 'Polsk klør', 'flertydig 1♣, 1♥ og 1♠ viser 5+ kort'], ['makker2', 'Et eksempel', '2 over 1 med mange konventioner'], ['tomt', 'Et andet system', 'alt udfyldes fra bunden']];
const hent = (s) => fetch(s).then((r) => { if (!r.ok) throw new Error(s); return r.json(); });
const rod = document.getElementById('systembygger');

let rubrikker, moduler, valgData, skabeloner, sys;
// kap: 'start', en sides id, 'tjek', 'gem', 'moduler' eller 'rubrikker'. aaben: rækken med det åbne spørgsmål.
let kap = 'start', aaben = '', egen = '', menu = false, besked = null, oplyst = null;
let vis = 5, farver = false, rubrikNr = 0, tjekVis = 'kort', kortValg = 'lille', valgtSystem = '';
const kortCache = {};
let engelsk;
/** Ordbogen til WBF-kortet; hentes først, når det vises. En fejl huskes ikke. */
const hentEngelsk = () => (engelsk ||= hent('data/engelsk.json').then((d) => d.en).catch((e) => { engelsk = null; throw e; }));
const tegnArk = async (hvilket) => lavArk(hvilket, sys, valgData, rubrikker, hvilket === 'wbf' ? await hentEngelsk() : null);
const side = () => SIDER.find((s) => s.id === kap);

function gem() { try { localStorage.setItem(NOEGLE, JSON.stringify({ system: sys, vis, farver, kap, valgtSystem })); } catch { /* lageret er slået fra */ } }
function laes() {
  try {
    const d = JSON.parse(localStorage.getItem(NOEGLE) || 'null');
    if (d) flytValg(d.system, valgData);
    if (d && validerSystem(d.system, rubrikker, moduler, valgData).length === 0) {
      sys = d.system; vis = [1, 2, 3, 4, 5].includes(d.vis) ? d.vis : 5; farver = d.farver === true;
      if (SKABELONER.some(([id]) => id === d.valgtSystem)) valgtSystem = d.valgtSystem;
      if (SIDER.some((s) => s.id === d.kap) || ['tjek', 'gem', 'moduler', 'rubrikker'].includes(d.kap)) kap = d.kap;
      if (side()) aaben = foersteMangel();
      return;
    }
  } catch { /* ugyldigt gemt system */ }
  sys = tomtSystem();
}
const synlige = () => rubrikker.filter((r) => r.niveau <= vis);

function saetModul(id, til) {
  const m = moduler.find((x) => x.id === id);
  const sæt = new Set(sys.moduler);
  til ? sæt.add(id) : sæt.delete(id);
  sys.moduler = moduler.filter((x) => sæt.has(x.id)).map((x) => x.id);
  for (const [rid, t] of Object.entries(m.tekst || {})) {
    const linjer = (sys.svar[rid] || '').split('\n').filter((l) => l.trim() && l !== t);
    if (til) linjer.push(t);
    if (linjer.length) sys.svar[rid] = linjer.join('\n'); else delete sys.svar[rid];
  }
  gem();
}

function laesSkabelon(navn) {
  const { navne, bluff, udspil } = sys;
  sys = JSON.parse(JSON.stringify(skabeloner[navn]));
  if (navn !== 'tomt' && navne) sys.navne = navne;
  if (navn !== 'tomt' && bluff) sys.bluff = bluff;
  if (navn !== 'tomt' && udspil) sys.udspil = udspil;
  for (const id of sys.moduler) for (const [rid, t] of Object.entries(moduler.find((x) => x.id === id).tekst || {})) {
    const nu = (sys.svar[rid] || '').split('\n').filter(Boolean);
    if (!nu.includes(t)) sys.svar[rid] = [...nu, t].join('\n');
  }
  gem();
}

const erUdfyldt = () => Object.keys(sys.svar).length || Object.keys(sys.valg || {}).length || sys.moduler.length || sys.bluff || sys.udspil;

// ?skabelon=<id> fra Grundsystemer-siden. Et tomt system får skabelonen med det samme; et udfyldt røres ikke uden et ja.
let tilbudt = null;
function skabelonFraAdressen() {
  const u = new URL(location.href);
  const fundet = SKABELONER.find(([id]) => id === u.searchParams.get('skabelon'));
  if (!fundet) return;
  if (erUdfyldt()) { tilbudt = fundet; kap = 'start'; } else { laesSkabelon(fundet[0]); valgtSystem = fundet[0]; kap = SIDER[0].id; aaben = foersteMangel(); besked = `Skabelonen ${fundet[1]} er indlæst.`; gem(); }
  u.searchParams.delete('skabelon');
  history.replaceState(null, '', u);
}

// ---------- Bevægelse: det nye spørgsmål står dér, hvor det gamle stod ----------
const raekkerNu = () => raekker(side(), sys, valgData);
const foersteMangel = () => raekkerNu().find((r) => r.mangler)?.id || '';
const naesteId = (id) => { const n = naeste(side(), sys, valgData, id); return n === id ? '' : n; };
const aabenY = () => rod.querySelector('.sb-aaben')?.getBoundingClientRect().top;
function aabn(id, y) {
  aaben = id; egen = ''; tegn();
  const ny = rod.querySelector('.sb-aaben') || rod.querySelector('.sb-videre');
  if (!ny) return;
  scrollBy(0, ny.getBoundingClientRect().top - Math.max(90, Math.min(y ?? innerHeight * 0.25, innerHeight * 0.3)));
  (ny.querySelector('h2') || ny.querySelector('button'))?.focus({ preventScroll: true });
}
/** Svaret ses et øjeblik med flueben, før det næste spørgsmål åbnes. */
function besvar(id, knap) {
  const y = aabenY();
  knap?.setAttribute('aria-pressed', 'true');
  setTimeout(() => { if (aaben === id) aabn(naesteId(id), y); }, 220);
}
function gaaTil(id) {
  kap = id; menu = false; egen = ''; oplyst = null; aaben = side() ? foersteMangel() : '';
  gem(); tegn(); rod.scrollIntoView({ block: 'start' });
  rod.querySelector('h1')?.focus({ preventScroll: true });
}

const post = (f) => sys.valg?.[f.id] || { v: [], eget: '' };
const besvaret = (f) => { const x = post(f); return x.tomt || x.v.length > 0 || !!x.eget?.trim(); };
function saet(f, a) {
  const ny = { ...post(f), ...a };
  // Et valg eller en egen tekst afløser "Ingen aftale" og omvendt.
  if (a.tomt) Object.assign(ny, { v: [], eget: '' }); else if (ny.v.length || ny.eget?.trim()) delete ny.tomt;
  for (const k of ['tomt', 'udenLille']) if (!ny[k]) delete ny[k];
  sys.valg ||= {};
  if (ny.v.length || ny.eget?.trim() || ny.tomt) sys.valg[f.id] = ny; else delete sys.valg[f.id];
  if (!Object.keys(sys.valg).length) delete sys.valg;
  gem();
}

// ---------- Et svar: navnet først, forklaringen dæmpet på samme linje ----------
const delt = (label) => { const m = label.match(/^(.+?)[:,] (.+)$/); return m ? [m[1], m[2]] : [label, '']; };
function svarKnap([navn, detalje], valgt, klik, { flere = false, fra = false, om = '', id = '' } = {}) {
  return el('li', { class: 'sb-svar' },
    el('button', { type: 'button', class: flere ? 'flere' : null, 'data-svar': id || null, 'aria-pressed': String(valgt), disabled: fra, title: fra ? 'Kan ikke vælges sammen med et valgt svar' : null, onclick: (e) => klik(e.currentTarget) },
      el('i', { 'aria-hidden': 'true' }), el('span', {}, el('b', {}, navn), detalje ? el('small', {}, ' ', detalje) : null)),
    om ? el('a', { href: `../kort/${encodeURIComponent(om)}.html`, target: '_blank', rel: 'noopener', 'aria-label': `Om ${navn} (ny fane)` }, 'Læs om') : null);
}
const knap = (tekst, klik, klasse = 'sb-knap', a = {}) => el('button', { type: 'button', class: klasse, onclick: klik, ...a }, tekst);
const overskrift = (titel, over = 'Systembygger') => [el('p', { class: 'eyebrow' }, over), el('h1', { tabindex: '-1' }, titel)];
/** Det åbne spørgsmål: spørgsmålet, en eventuel besked om svar, der fulgte med, og svarene. */
const spoerg = (r, titel, ...b) => { const o = oplyst; oplyst = null; return el('div', { class: 'sb-aaben', 'data-id': r.id }, o ? el('p', { class: 'sb-note', role: 'status' }, o) : null, el('h2', { tabindex: '-1' }, titel), ...b); };
const faerdig = (r) => knap('Færdig', () => aabn(naesteId(r.id), aabenY()), 'sb-faerdig');

function aabentFelt(r) {
  const f = r.felt, x = post(f), skriv = egen === r.id || !!x.eget;
  const udelukket = new Set(f.valg.filter((o) => x.v.includes(o.id)).flatMap((o) => o.udelukker || []));
  const vaelg = (o) => (k) => {
    if (f.multi) { saet(f, { v: x.v.includes(o.id) ? x.v.filter((v) => v !== o.id) : [...x.v, o.id] }); tegn(); rod.querySelector(`.sb-aaben [data-svar="${o.id}"]`)?.focus({ preventScroll: true }); return; }
    saet(f, { v: [o.id], eget: '' });
    const med = udfyldSaet(sys, valgData, o.saet);
    if (med.length) { gem(); oplyst = `Også udfyldt efter ${delt(o.label)[0]}: ${med.map((m) => m.rubrik).join('; ')}.`; }
    besvar(r.id, k);
  };
  const skrivEget = (e) => { saet(f, { eget: e.target.value, ...(f.multi || !e.target.value.trim() ? {} : { v: [] }) }); visKort(); };
  const maxTekst = x.eget?.length > KORTMAX ? el('p', { class: 'sb-note' }, `Teksten er længere end ${KORTMAX} tegn og kan blive meget lille på kortet.`) : null;
  return spoerg(r, f.spoergsmaal,
    f.multi ? el('p', { class: 'sb-note' }, f.valgfri ? 'Flere svar kan vælges, eller spørgsmålet kan springes over.' : 'Flere svar kan vælges.') : null,
    el('ul', {},
      f.valg.map((o) => svarKnap(delt(o.label), x.v.includes(o.id), vaelg(o), { flere: f.multi, fra: udelukket.has(o.id), om: o.kortId, id: o.id })),
      svarKnap(['Noget andet', 'med egne ord'], skriv, () => { egen = r.id; tegn(); rod.querySelector('#sb-eget').focus({ preventScroll: true }); }, { flere: f.multi, id: 'eget' }),
      skriv ? el('li', { class: 'sb-eget' }, el('input', { type: 'text', id: 'sb-eget', maxlength: 200, value: x.eget || '', 'aria-label': `Egen tekst: ${f.rubrik}`, onchange: skrivEget, onkeydown: (e) => { if (e.key === 'Enter') { skrivEget(e); besvar(r.id); } } }), maxTekst) : null,
      kanVaereTom(f) ? svarKnap(['Ingen aftale', ''], x.tomt === true, (k) => { saet(f, { tomt: true }); besvar(r.id, k); }, { id: 'tom' }) : null),
    el('p', { class: 'sb-efter' },
      (f.multi && x.v.length) || skriv ? faerdig(r) : knap(besvaret(f) ? 'Uændret' : 'Spring over', () => aabn(naesteId(r.id), aabenY()), 'sb-link'),
      besvaret(f) && !x.tomt ? knap(x.udenLille ? 'Vis igen på det lille kort' : 'Skjul på det lille kort', () => { saet(f, { udenLille: !x.udenLille }); tegn(); }, 'sb-link') : null));
}

// ---------- Udspilstabellen nederst på det lille kort ----------
const UDSPILSNAVN = { 'fjerde-hoejeste': '4. højeste', 'tredje-femte': '3. og 5. højeste', 'anden-fjerde': '2./4. højeste', kompendiets: 'Kompendiets udspil', attitude: 'attitude', 'top-af-sekvens': 'top af sekvens', rusinow: 'Rusinow', 'ala-mod-sans': 'ALA' };
const antalTekst = (n) => (n === 1 ? '1 kombination' : `${n} kombinationer`);
function aabentUdspil(r) {
  const o = sys.udspil?.[r.hvor] || {}, g = grundlag(sys, valgData, r.hvor);
  const saetTabel = (ny) => {
    const alle = { ...sys.udspil };
    if (Object.keys(ny).length) alle[r.hvor] = ny; else delete alle[r.hvor];
    if (Object.keys(alle).length) sys.udspil = alle; else delete sys.udspil;
    gem(); tegn();
  };
  const vaelg = (n, i) => { const ny = { ...o }; if (ny[n] === i) delete ny[n]; else ny[n] = i; saetTabel(ny); rod.querySelector(`[data-udspil="${n} ${i}"]`)?.focus({ preventScroll: true }); };
  const antal = antalUdspil(sys, r.hvor), standard = standardudspil(sys, valgData, r.hvor), nye = Object.keys(standard).filter((n) => o[n] === undefined).length;
  const navne = [UDSPILSNAVN[g.lav], UDSPILSNAVN[g.honnoer]].filter(Boolean);
  return spoerg(r, `Hvilket kort spiller I ud mod ${r.hvor}?`,
    el('p', { class: 'sb-note' }, 'Et tryk understreger kortet, ligesom på systemkortet.'),
    el('p', { class: 'sb-efter' },
      nye ? knap('Udfyld standardudspil', () => { saetTabel({ ...standard, ...o }); rod.querySelector('.sb-aaben h2').focus({ preventScroll: true }); }, 'sb-knap') : null,
      antal ? knap('Ryd tabellen', () => { saetTabel({}); rod.querySelector('.sb-aaben h2').focus({ preventScroll: true }); }, 'sb-link') : null),
    el('p', { class: 'sb-note' }, nye ? `Knappen udfylder ${antalTekst(nye)}${navne.length ? ` efter ${navne.join(' og ')}` : ''}. Det, der allerede er markeret, ændres ikke.` : antal < KOMBINATIONER ? `${antalTekst(KOMBINATIONER - antal)} er ikke afgjort af aftalen og markeres selv.` : 'Alle kombinationer er markeret.'),
    el('div', { class: 'sb-komb' }, UDSPIL.flatMap((rk, a) => rk.map((k, b) => el('div', { role: 'group', class: b === 2 ? 'lang' : null, 'aria-label': `Udspil mod ${r.hvor}: ${k}` }, k.split(' ').map((c, i) => el('button', { type: 'button', 'data-udspil': `${a}-${b} ${i}`, 'aria-pressed': String(o[`${a}-${b}`] === i), onclick: () => vaelg(`${a}-${b}`, i) }, c)))))),
    el('p', { class: 'sb-efter' }, faerdig(r)));
}

function aabenTekst(r) {
  const q = rubrikker.find((x) => x.id === r.rubrik);
  return spoerg(r, r.linje,
    el('p', { class: 'sb-note' }, `${q.dbf}. Teksten kommer på kortet, som den skrives her.`),
    el('textarea', { rows: 2, maxlength: q.max, 'aria-label': q.dbf, oninput: (e) => { if (e.target.value.trim()) sys.svar[q.id] = e.target.value; else delete sys.svar[q.id]; gem(); }, onchange: () => visKort() }, sys.svar[q.id] || ''),
    el('p', { class: 'sb-efter' }, faerdig(r)));
}

function aabenJer(r) {
  const felt = (k, navn, a) => el('label', {}, navn, el('input', { type: 'text', autocomplete: 'off', ...a, value: k.startsWith('navn') ? sys.navne?.[k] || '' : dbfNr(k), oninput: (e) => { (sys.navne ||= {})[k] = e.target.value; gem(); }, onchange: () => visKort() }));
  const bluff = (k, v) => { sys.bluff = { ...sys.bluff, [k]: v }; gem(); tegn(); rod.querySelector(`[data-bluff="${k} ${v}"]`)?.focus({ preventScroll: true }); };
  return spoerg(r, 'Hvem er I, og hvor ofte bluffer I?',
    el('p', { class: 'sb-note' }, 'Navne og numre gemmes kun i denne browser og i jeres egen fil. Bluff krydses af for begge spillere (§ 112 B).'),
    el('div', { class: 'sb-jer' }, [['a', 'navn1', 'spiller1'], ['b', 'navn2', 'spiller2']].map(([n, navn, nr]) => el('div', {},
      felt(navn, `Spiller ${n}`, { maxlength: 40, placeholder: 'Navn' }), felt(nr, 'DBf-nr.', { maxlength: 12, inputmode: 'numeric' }),
      el('div', { class: 'sb-bluff', role: 'group', 'aria-label': `Bluff, spiller ${n}` }, el('span', {}, 'Bluffer'), el('div', {}, BLUFF.map((v) => el('button', { type: 'button', 'aria-pressed': String(sys.bluff?.[nr] === v), 'data-bluff': `${nr} ${v}`, onclick: () => bluff(nr, v) }, v))))))),
    el('p', { class: 'sb-efter' }, faerdig(r)));
}

/** En besvaret eller ventende række: rubrikken til venstre, svaret til højre. */
function lukket(r) {
  let navn, svar = null;
  if (r.type === 'jer') {
    navn = 'Spillerne';
    const n = [sys.navne?.navn1, sys.navne?.navn2].filter((v) => v?.trim()).join(' og ');
    if (!udenBluff(sys) || n) svar = el('span', {}, n || 'Uden navne', udenBluff(sys) ? el('span', { class: 'sb-mangel' }, ' bluff mangler') : null);
  } else if (r.type === 'felt') {
    const f = r.felt, x = post(f), v = f.valg.filter((o) => x.v.includes(o.id)).map((o) => delt(o.label));
    navn = f.rubrik;
    if (x.tomt) svar = el('span', { class: 'sb-graa' }, 'Ingen aftale');
    else if (v.length === 1 && !x.eget) svar = el('span', {}, v[0][0], v[0][1] ? el('small', {}, ' ', v[0][1]) : null);
    else if (v.length || x.eget) svar = el('span', {}, [...v.map((d) => d[0]), x.eget].filter(Boolean).join(', '));
    else if (f.valgfri) svar = el('span', { class: 'sb-graa' }, 'Kan vælges');
    if (x.udenLille) svar.append(el('small', {}, ' (ikke på det lille kort)'));
  } else if (r.type === 'udspil') {
    navn = r.navn;
    const n = antalUdspil(sys, r.hvor);
    if (n) svar = el('span', { class: n < KOMBINATIONER ? 'sb-mangel' : null }, n === KOMBINATIONER ? 'Udfyldt' : `${n} af ${KOMBINATIONER}`);
  } else { navn = r.linje; svar = sys.svar[r.rubrik] ? el('span', {}, sys.svar[r.rubrik]) : el('span', { class: 'sb-graa' }, 'Kan stå tom'); }
  return el('button', { type: 'button', class: 'sb-linje', 'data-id': r.id, onclick: (e) => aabn(r.id, e.currentTarget.getBoundingClientRect().top) }, el('span', { class: 'sb-rubrik' }, navn), svar || el('span', { class: 'sb-mangel' }, 'Vælg'));
}

// ---------- Siderne ----------
function start() {
  const vaelg = ([id]) => (k) => {
    if (erUdfyldt() && !confirm('Alt, der er udfyldt nu, erstattes.')) return;
    k?.setAttribute('aria-pressed', 'true');
    laesSkabelon(id); valgtSystem = id; tilbudt = null;
    setTimeout(() => gaaTil(SIDER[0].id), 220);
  };
  const videre = SIDER.find((s) => mangler(s, sys, valgData)) || SIDER[0];
  return [overskrift('Hvilket system spiller I?'),
    el('p', { class: 'sb-intro' }, 'Det system, der ligner mest, udfylder en del af svarene med systemets standard. Det er ikke jeres aftale, før I har set dem igennem sammen. Alt kan ændres.'),
    tilbudt ? el('div', { class: 'sb-besked', role: 'status' }, `Skabelonen ${tilbudt[1]} er ikke indlæst, da der allerede er udfyldt noget. `, knap(`Indlæs ${tilbudt[1]}`, () => vaelg(tilbudt)())) : null,
    erUdfyldt() ? el('p', { class: 'sb-efter' }, knap(`Fortsæt: ${videre.kort}`, () => gaaTil(videre.id), 'sb-knap pri'), el('span', { class: 'sb-note' }, 'Et nyt valg herunder erstatter de svar, der allerede er givet.')) : null,
    el('div', { class: 'sb-aaben' }, el('ul', {}, SKABELONER.map((s) => svarKnap([s[1], s[2]], valgtSystem === s[0], vaelg(s), { id: s[0] })))),
    el('div', { class: 'sb-del' }, el('h2', {}, 'En gemt fil'), el('p', { class: 'sb-note' }, 'Kun filer fra Systembyggeren. Filen kontrolleres, før den bruges.'), filFelt()),
    el('p', { class: 'sb-note' }, 'Alt gemmes kun i denne browser. Der er ingen login og ingen cookies.')];
}

function udfyld() {
  const s = side(), n = mangler(s, sys, valgData), i = SIDER.indexOf(s), sidste = i === SIDER.length - 1;
  const vis = { jer: aabenJer, felt: aabentFelt, udspil: aabentUdspil, tekst: aabenTekst };
  return [overskrift(s.titel, `Side ${i + 1} af ${SIDER.length}`),
    el('p', { class: 'sb-intro' }, n ? `${n} svar mangler. Et tryk på en linje ændrer svaret.` : 'Alt er besvaret. Et tryk på en linje ændrer svaret.'),
    el('div', { class: 'sb-liste' }, raekkerNu().map((r) => (r.id === aaben ? vis[r.type](r) : lukket(r)))),
    el('div', { class: 'sb-videre' }, knap(sidste ? 'Tjek kortet' : `Næste: ${SIDER[i + 1].kort}`, () => gaaTil(sidste ? 'tjek' : SIDER[i + 1].id), 'sb-knap' + (n ? '' : ' pri')), knap('← Tilbage', () => gaaTil(i ? SIDER[i - 1].id : 'start'), 'sb-link'))];
}

// Felterne øverst på de to store kort. Kategorien er WBF's farve for systemet.
const KATEGORIER = [['', 'Vælg'], ['Green', 'Green: naturligt system'], ['Blue', 'Blue: stærk klør eller ruder'], ['Red', 'Red: andet kunstigt system'], ['Yellow', 'Yellow: meget usædvanligt system']];
const HOVED = { stort: [['turnering', 'Turnering'], ['division', 'Division eller række'], ['holdnr', 'Holdnummer']], wbf: [['kategori', 'Kategori'], ['land', 'Land'], ['turnering', 'Turnering']] };
const KORTNAVN = { lille: 'lille', stort: 'store', wbf: 'engelske' };
function hovedFelter(nyt) {
  const skriv = (k) => (e) => { (sys.navne ||= {})[k] = e.target.value; gem(); };
  return el('div', { class: 'sb-hoved' }, HOVED[kortValg].map(([k, navn]) => el('label', {}, navn, k === 'kategori'
    ? el('select', { onchange: (e) => { skriv(k)(e); nyt(); } }, KATEGORIER.map(([v, t]) => el('option', { value: v, selected: (sys.navne?.[k] || '') === v }, t)))
    : el('input', { type: 'text', autocomplete: 'off', maxlength: 60, value: sys.navne?.[k] || '', oninput: skriv(k), onchange: nyt }))));
}
const KORTNOTE = {
  lille: 'Et tryk på en linje på kortet åbner spørgsmålet.',
  stort: 'Det store kort bruges til holdturnering. Resten af dets rubrikker står under Alle rubrikker.',
  wbf: 'Kortet har samme rubrikker som WBF’s systemkort og kan bruges ved turneringer i udlandet. WBF’s egne mesterskaber kræver WBF’s skabelon, som svarene kan skrives over i. Spillernes navne skrives på den første side.',
};

function kortVisning() {
  const boks = el('div', {});
  const valgt = (v, t) => el('label', {}, el('input', { type: 'radio', name: 'kort', checked: kortValg === v, onchange: () => { kortValg = v; tegn(); } }), t);
  const advar = (forLange, udenPlads) => [
    forLange.length ? el('p', { class: 'sb-besked advar' }, `Teksten er for lang til kortet i: ${forLange.slice(0, 8).join(', ')}. Et svar kan skjules på det lille kort eller skrives kortere.`) : null,
    udenPlads.length ? el('p', { class: 'sb-besked advar' }, `Uden plads på det ${KORTNAVN[kortValg]} kort: ${udenPlads.slice(0, 6).join('; ')}${udenPlads.length > 6 ? ` og ${udenPlads.length - 6} flere.` : '.'}`) : null].filter(Boolean);
  let nr = 0;
  const tegnStort = async () => {
    const n = ++nr;
    try {
      const { ark, forLange, udenPlads, uoversat } = await tegnArk(kortValg);
      if (n !== nr || !boks.isConnected) return;
      boks.replaceChildren(...(uoversat.length ? [el('p', { class: 'sb-besked' }, `Egne tekster oversættes ikke og står på dansk: ${uoversat.slice(0, 5).join('; ')}${uoversat.length > 5 ? ` og ${uoversat.length - 5} flere.` : '.'}`)] : []), ...advar(forLange, udenPlads));
      for (const a of ark) visArk(boks, a);
    } catch { boks.replaceChildren(el('p', { class: 'sb-besked fejl' }, 'Kortet kunne ikke hentes. Det kan prøves igen senere.')); }
  };
  if (kortValg !== 'lille') tegnStort();
  else {
    const kort = el('div', { class: 'sb-stort' }), note = el('div', {});
    boks.append(note, kort);
    tegnKort(kort, []).then((d) => d && note.append(...advar(d.forLange, d.udenPlads)));
  }
  return [el('div', { class: 'sb-raekke' }, valgt('lille', ' Lille kort'), valgt('stort', ' Stort kort (to liggende A4-sider)'), valgt('wbf', ' WBF-kort på engelsk (to liggende A4-sider)')),
    el('p', { class: 'sb-note' }, KORTNOTE[kortValg]),
    kortValg === 'lille' ? null : hovedFelter(tegnStort),
    boks,
    el('p', { class: 'sb-note' }, kortValg === 'wbf' ? 'Kortet er tegnet med samme rubrikker som WBF’s systemkort, men det er ikke WBF’s egen blanket.' : 'Kortene er tegnet efter DBf’s systemkort med samme rubrikker, men det er ikke DBf’s egne blanketter.')];
}

const farveValg = (tekst, efter) => el('label', { class: 'sb-kryds' }, el('input', { type: 'checkbox', checked: farver, onchange: (e) => { farver = e.target.checked; gem(); efter?.(); } }), tekst);
function dokumentVisning() {
  const boks = el('div', { class: 'sb-visning' });
  indlaesKort().then(() => boks.append(dokumentDOM(farver)));
  return [farveValg(' Med beskrivende farver', tegn), boks];
}
const oversigtVisning = () => [farveValg(' Med beskrivende farver', tegn), el('div', { class: 'sb-visning' }, oversigtDOM(farver))];
function alertVisning() {
  const boks = el('div', {});
  indlaesKort().then(() => {
    const rk = bilagRaekker();
    boks.append(rk.length ? el('div', { class: 'sb-tw' }, el('table', {}, el('thead', {}, el('tr', {}, el('th', {}, 'Konvention'), el('th', {}, 'Alerteres'))),
      el('tbody', {}, rk.map((x) => el('tr', {}, el('td', {}, x.titel), el('td', {}, x.alert)))))) : el('p', { class: 'sb-note' }, 'Ingen af de valgte svar har en tekst om alertering.'));
  });
  return [el('p', { class: 'sb-note' }, 'Bilag A: meldinger, der alerteres, samlet fra de valgte svar og moduler.'), boks];
}
const VISNINGER = [['kort', 'Systemkort', kortVisning], ['dok', 'Dokument', dokumentVisning], ['ovs', 'Oversigtsark', oversigtVisning], ['alert', 'Alerteringer', alertVisning]];

function tjek() {
  const l = SIDER.map((s) => [s, mangler(s, sys, valgData)]).filter((x) => x[1]), n = l.reduce((a, x) => a + x[1], 0);
  return [overskrift(n ? `${n} svar mangler` : 'Kortet er færdigt'),
    el('p', { class: 'sb-intro' }, n ? 'Et tryk på en linje åbner det, der mangler. En rubrik udfyldes, når I har en aftale (' : 'Det kan gemmes og printes.', n ? el('a', { href: 'https://www.bridge.dk/lov/love17/n95.htm' }, 'DBf § 113 B') : null, n ? ').' : null),
    n ? el('div', { class: 'sb-liste' }, l.map(([s, m]) => el('button', { type: 'button', class: 'sb-linje', onclick: () => gaaTil(s.id) }, el('span', { class: 'sb-rubrik' }, s.kort), el('span', { class: 'sb-mangel' }, `${m} mangler`)))) : null,
    el('div', { class: 'sb-faner', role: 'tablist', 'aria-label': 'Visning' }, VISNINGER.map(([id, t]) => el('button', { type: 'button', role: 'tab', 'aria-selected': String(id === tjekVis), onclick: () => { tjekVis = id; tegn(); rod.querySelector('[role=tab][aria-selected=true]').focus({ preventScroll: true }); } }, t))),
    VISNINGER.find((v) => v[0] === tjekVis)[2](),
    el('div', { class: 'sb-videre' }, knap('Gem og print', () => gaaTil('gem'), 'sb-knap' + (n ? '' : ' pri')), knap('← Tilbage', () => gaaTil(SIDER.at(-1).id), 'sb-link'))];
}

function gemOgPrint() {
  return [overskrift('Gem og print'),
    el('p', { class: 'sb-intro' }, 'Svarene gemmes automatisk i denne browser. En fil giver en kopi eller flytter systemet til en anden enhed.'),
    el('div', { class: 'sb-del' }, el('h2', {}, 'Systemkortet'),
      el('div', { class: 'sb-raekke' }, knap('Udskriv det lille kort', () => udskriv('lille'), 'sb-knap pri'), knap('Udskriv det store kort', () => udskriv('stort')), knap('Udskriv WBF-kortet på engelsk', () => udskriv('wbf'))),
      el('p', { class: 'sb-note' }, 'Udskrives i 100 % (faktisk størrelse). Det lille kort klippes ved de stiplede linjer. Det store kort er to liggende A4-sider til holdturnering, og WBF-kortet er to liggende A4-sider på engelsk.')),
    el('div', { class: 'sb-del' }, el('h2', {}, 'Fil til senere'),
      el('div', { class: 'sb-raekke' }, knap('Hent som systemfil', () => hentFil('Systemaftale.json', JSON.stringify(sys, null, 1), 'application/json'))),
      el('p', { class: 'sb-note' }, 'Filen hentes ind igen på Start.')),
    el('div', { class: 'sb-del' }, el('h2', {}, 'Dokument og oversigtsark'),
      farveValg(' Med beskrivende farver'),
      el('div', { class: 'sb-raekke' }, knap('Udskriv eller gem som PDF', () => udskriv('dok')), knap('Udskriv oversigtsark', () => udskriv('ovs')), knap('Hent som Word', () => dokumentFil('doc')), knap('Hent som HTML', () => dokumentFil('html')), knap('Hent som Markdown', () => hentFil('Systemaftale.md', tilMarkdown(sys, rubrikker, valgData), 'text/markdown')))),
    el('div', { class: 'sb-del sb-streg' }, knap('← Tilbage til Tjek', () => gaaTil('tjek'), 'sb-knap')),
    el('div', { class: 'sb-del sb-streg' }, el('p', { class: 'sb-note' }, 'Alle svar kan slettes fra denne browser. Det kan ikke fortrydes.'),
      knap('Slet alt', () => { if (confirm('Alt, der er udfyldt, slettes fra denne browser.')) { sys = tomtSystem(); valgtSystem = ''; besked = 'Alt er slettet.'; gaaTil('start'); } }, 'sb-link'))];
}

// ---------- Det store kort: moduler og alle rubrikker ----------
const nuStatus = () => status({ svar: effektiveSvar(sys, valgData, rubrikker) }, synlige(), tommeRubrikker(sys, valgData));

function statuslinje() {
  const s = nuStatus();
  const n = niveau(sys.moduler, moduler);
  return el('div', { class: 'sb-status', role: 'region', 'aria-label': 'Status' },
    el('div', { class: 'sb-raekke' }, el('span', { class: 'sb-tal' }, `${s.udfyldt} af ${s.i_alt} rubrikker udfyldt (${s.pct} %)`), el('span', {}, `${valgStatus(sys, valgData).besvaret} af ${valgStatus(sys, valgData).i_alt} spørgsmål besvaret`),
      n.niveau ? el('span', {}, `Jeres niveau: ${n.niveau} (${NIVEAUNAVN[n.niveau]})`) : null),
    el('progress', { max: s.i_alt, value: s.udfyldt, 'aria-label': 'Udfyldte rubrikker' }),
    el('div', { class: 'sb-niv' }, [1, 2, 3, 4, 5].filter((k) => k <= vis && s.niveauer[k].i_alt).map((k) => el('span', {}, `${k} ${NIVEAUNAVN[k]}: ${s.niveauer[k].udfyldt}/${s.niveauer[k].i_alt}`))));
}

function niveauValg() {
  return el('div', { class: 'sb-niveau', role: 'group', 'aria-label': 'Niveau' },
    el('p', { class: 'sb-niveau-titel' }, 'Niveau: rubrikker til og med'),
    el('div', { class: 'sb-faner' }, [1, 2, 3, 4, 5].map((k) => el('button', { type: 'button', 'aria-pressed': String(k === vis), onclick: () => { vis = k; rubrikNr = 0; gem(); tegn(); } }, `${k} ${NIVEAUNAVN[k]}`))),
    el('p', { class: 'sb-lille sb-forklaring' }, 'Niveauet styrer, hvilke af det store korts rubrikker der vises her, i dokumentet og i statuslinjen.'));
}

function modulerFane() {
  const n = niveau(sys.moduler, moduler);
  const k = konflikter(sys.moduler, moduler);
  const titel = (id) => moduler.find((x) => x.id === id).titel;
  return [overskrift('Moduler', 'Det store kort'),
    el('p', { class: 'sb-intro' }, 'Her markeres de konventioner, I spiller. Et modul udfylder de rubrikker, det hører til på det store kort, og kan altid rettes bagefter. Konventioner, der ikke står på listen, vælges ved spørgsmålene og kommer også på det store kort.'), statuslinje(),
    n.advarsler.map((a) => el('div', { class: 'sb-besked advar' }, `${a.titel} er niveau ${a.niveau}, mindst tre trin over jeres niveau (${n.niveau}). Det bør overvejes, om det passer til resten af systemet.`)),
    k.map((x) => el('div', { class: 'sb-besked advar' }, `Samme plads i systemet: ${x.moduler.map(titel).join(' og ')}. Aftal, hvilken der gælder.`)),
    [1, 2, 3, 4, 5].map((nv) => [
      el('h2', {}, `Niveau ${nv}: ${NIVEAUNAVN[nv]}`),
      el('ul', { class: 'sb-mod' }, moduler.filter((m) => m.niveau === nv).map((m) => el('li', {},
        el('label', {}, el('input', { type: 'checkbox', checked: sys.moduler.includes(m.id), onchange: (e) => { saetModul(m.id, e.target.checked); tegn(); } }),
          el('span', {}, m.titel, m.trener ? el('small', {}, el('a', { href: `../traener.html?k=${encodeURIComponent(m.trener)}` }, 'Træn')) : null)))))])];
}

function alleRubrikker() {
  const liste = synlige();
  if (rubrikNr >= liste.length) rubrikNr = liste.length - 1;
  const r = liste[rubrikNr];
  const flyt = (i) => { rubrikNr = Math.max(0, Math.min(liste.length - 1, i)); tegn(); rod.querySelector('.sb-del h2').focus({ preventScroll: true }); };
  let stat = statuslinje();
  return [overskrift('Alle rubrikker', 'Det store kort'),
    el('p', { class: 'sb-intro' }, 'Det store kort har flere rubrikker end det lille. Her kan de udfyldes med egne ord, én ad gangen.'), stat, niveauValg(),
    el('div', { class: 'sb-del' }, el('p', { class: 'sb-note' }, `Rubrik ${rubrikNr + 1} af ${liste.length} · ${r.gruppe} · niveau ${r.niveau}`),
      el('h2', { tabindex: '-1' }, r.dbf), el('p', { class: 'sb-forklaring' }, r.forklaring),
      el('textarea', { rows: 4, maxlength: r.max, 'aria-label': r.dbf, oninput: (e) => { if (e.target.value.trim()) sys.svar[r.id] = e.target.value; else delete sys.svar[r.id]; gem(); const ny = statuslinje(); stat.replaceWith(ny); stat = ny; } }, sys.svar[r.id] || ''),
      el('p', { class: 'sb-note' }, `Højst ${r.max} tegn. ${r.gruppe === 'Supplerende beskrivelse' ? 'Noten kan springes over.' : 'Rubrikken står kun tom, når I ikke har en aftale.'}`)),
    el('div', { class: 'sb-raekke' }, knap('Forrige rubrik', () => flyt(rubrikNr - 1), 'sb-knap', { disabled: rubrikNr === 0 }), knap('Næste rubrik', () => flyt(rubrikNr + 1), 'sb-knap pri', { disabled: rubrikNr === liste.length - 1 }),
      knap('Næste tomme', () => { const i = liste.findIndex((x, j) => j > rubrikNr && !(sys.svar[x.id] || '').trim()); if (i >= 0) flyt(i); }))];
}

const FARVE = { n: '#EDF3E9', k: '#E9EEF6', s: '#FAF3E0', u: '#F7EBE0', p: '#F4E3E3', d: '#F2F2F2' };
const KORTMAX = 35;

function chip(type, tekst, medFarver) {
  if (!tekst) return el('span', { class: 'sb-intet' }, '–');
  if (!medFarver || !type) return el('span', {}, tekst);
  return el('span', { class: 'sb-chip', style: 'background:' + FARVE[type] }, tekst, el('small', {}, valgData.typer[type]));
}

function farvenoegle() {
  return el('p', { class: 'sb-noegle' }, 'Farvenøgle: ', Object.entries(valgData.typer).map(([t, n]) => el('span', { class: 'sb-chip', style: 'background:' + FARVE[t] }, n)));
}

// ---------- Dokument og oversigtsark ----------
const kortIdFraValg = () => valgLinjer(sys, valgData).flatMap((l) => l.valgte.map((o) => o.kortId).filter(Boolean));
function bilagRaekker() { return alerteringer(sys.moduler, moduler, (k) => kortCache[k], kortIdFraValg()); }
function indlaesKort() {
  const ids = [...new Set([...sys.moduler.map((id) => moduler.find((m) => m.id === id).kort), ...kortIdFraValg()].filter(Boolean))];
  return Promise.all(ids.map((k) => (kortCache[k] ? 0 : hent('../data/kort/' + k + '.json').then((d) => { kortCache[k] = d; }).catch(() => { kortCache[k] = {}; }))));
}
const titelMed = (t) => { const n = [dbfNr('spiller1'), dbfNr('spiller2')].filter(Boolean); return n.length ? `${t}: DBf-nr. ${n.join(' og ')}` : t; };

function dokumentDOM(medFarver) {
  const rod2 = el('div', { class: 'sb-dok' }, el('h1', {}, titelMed('Systemaftale')));
  if (medFarver) rod2.append(farvenoegle());
  let del = '';
  for (const l of valgLinjer(sys, valgData)) {
    if (l.felt.dokumentdel !== del) { del = l.felt.dokumentdel; rod2.append(el('h2', {}, del)); }
    const farve = medFarver && l.valgte[0] ? 'background:' + FARVE[l.valgte[0].type] : null;
    rod2.append(el('p', { class: 'sb-dokafsnit', style: farve }, el('b', {}, l.felt.nr + '. ' + l.felt.rubrik + ': '), l.dokTekst));
  }
  if (bluffTekst(sys)) rod2.append(el('p', { class: 'sb-dokafsnit' }, el('b', {}, 'Bluff: '), bluffTekst(sys)));
  const tb = tabel(false);
  if (tb.length) rod2.append(el('h2', {}, 'Øvrige rubrikker'), ...tb);
  const rk = bilagRaekker();
  rod2.append(el('h2', {}, 'Bilag A: Alerteres'), rk.length ? el('table', {}, el('thead', {}, el('tr', {}, el('th', {}, 'Konvention'), el('th', {}, 'Alerteres'))), el('tbody', {}, rk.map((x) => el('tr', {}, el('td', {}, x.titel), el('td', {}, x.alert))))) : el('p', {}, 'Ingen alerteringer fra de valgte konventioner.'));
  return rod2;
}

function oversigtDOM(medFarver) {
  const rod2 = el('div', { class: 'sb-ovs' }, el('h1', {}, titelMed('Oversigtsark')));
  if (medFarver) rod2.append(farvenoegle());
  for (const g of oversigt(sys, valgData)) {
    rod2.append(el('h2', {}, 'Sektion ' + g.sektion + ': ' + g.navn),
      el('table', {}, el('thead', {}, el('tr', {}, el('th', {}, 'Nr.'), el('th', {}, 'Felt'), el('th', {}, 'Valg'))),
        el('tbody', {}, g.rader.map((r) => el('tr', {}, el('td', {}, r.nr), el('td', {}, r.rubrik), el('td', {}, chip(r.type, r.tekst, medFarver)))))));
  }
  return rod2;
}

function tabel(medNoter) {
  const ud = [];
  let gruppe = null, tbody = null;
  for (const r of synlige()) {
    const v = (sys.svar[r.id] || '').trim();
    if (!v) continue;
    if (r.gruppe !== gruppe) {
      gruppe = r.gruppe; tbody = el('tbody');
      ud.push(el('h3', {}, gruppe), el('div', { class: 'sb-tw' }, el('table', { class: 'sb-kort' }, el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, 'Rubrik'), el('th', { scope: 'col' }, 'Aftale'))), tbody)));
    }
    tbody.append(el('tr', {}, el('td', { 'data-l': 'Rubrik' }, r.dbf), el('td', { 'data-l': 'Aftale' }, v.split('\n').flatMap((l, i) => (i ? [el('br'), l] : [l])))));
  }
  return ud;
}

function hentFil(navn, tekst, type) {
  const a = el('a', { href: URL.createObjectURL(new Blob([tekst], { type: type + ';charset=utf-8' })), download: navn });
  document.body.append(a); a.click(); a.remove();
}
const STIL = 'body{font-family:Arial,sans-serif;font-size:10pt}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:3px 5px;text-align:left;vertical-align:top}.sb-chip{display:inline-block;padding:1px 6px;margin:1px 4px 1px 0}.sb-chip small{display:block;font-size:7pt}.sb-rod{color:#c62828}.sb-dokafsnit{padding:3px 6px}';
const jsonSikker = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

async function dokumentFil(type) {
  await indlaesKort();
  const d = dokumentDOM(farver);
  const html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>Systemaftale</title><style>' + STIL + '</style></head><body>' + d.outerHTML
    + (type === 'html' ? '<script id="system-data" type="application/json">' + jsonSikker(sys) + '<\/script>' : '') + '</body></html>';
  if (type === 'html') hentFil('Systemaftale.html', html, 'text/html'); else hentFil('Systemaftale.doc', '﻿' + html, 'application/msword');
}

async function udskriv(hvad) {
  await indlaesKort();
  let kortArk = null;
  try { if (KORTNAVN[hvad]) kortArk = (await tegnArk(hvad)).ark; } catch { besked = 'Kortet kunne ikke hentes. Det kan prøves igen senere.'; return tegn(); }
  let p = document.getElementById('sb-print');
  if (!p) { p = el('div', { id: 'sb-print' }); rod.append(p); }
  p.replaceChildren(...(kortArk || [hvad === 'ovs' ? oversigtDOM(farver) : dokumentDOM(farver)]));
  // Kortet skal stå i rigtig størrelse: ingen margin på papiret.
  const side = kortArk ? el('style', {}, `@page{size:A4${hvad === 'lille' ? '' : ' landscape'};margin:0}`) : null;
  if (side) document.head.append(side);
  document.body.dataset.print = kortArk ? 'kort' : hvad;
  const ryd = () => { delete document.body.dataset.print; side?.remove(); window.removeEventListener('afterprint', ryd); };
  window.addEventListener('afterprint', ryd);
  window.print();
}

function filFelt() {
  return el('input', { type: 'file', accept: '.json,application/json', 'aria-label': 'Systemfil', onchange: async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (f.size > 500000) { besked = 'Filen er for stor.'; return tegn(); }
    try {
      const d = flytValg(JSON.parse(await f.text()), valgData);
      const fejl = validerSystem(d, rubrikker, moduler, valgData);
      if (fejl.length) { besked = `Filen kunne ikke bruges: ${fejl.slice(0, 3).join(' ')}`; return tegn(); }
      sys = d; valgtSystem = ''; besked = 'Systemet er indlæst.'; gaaTil(SIDER[0].id);
    } catch { besked = 'Filen er ikke gyldig JSON.'; tegn(); }
  } });
}

// ---------- Det lille kort ved siden af og stort ----------
// Udsnittet 87–512 × 45–390 punkt er det øverste kort på arket; 1 punkt er 4/3 px.
const X = 87, Y0 = 45, BR = 425, HO = 345;
// Linjerne på kortet, der kan trykkes på. De tre sidste er spillerne, bluff og udspilstabellerne.
const FLADER = felter().celler.filter((c) => c.rubrikker.length).concat([
  { navn: 'Spillerne', x: 95.6, y: Y[0], b: 200.6, h: Y[1] - Y[0], rubrikker: ['jer'] }, { navn: 'Bluff', x: 95.6, y: Y[2], b: 200.6, h: Y[3] - Y[2], rubrikker: ['jer'] },
  { navn: 'Udspil mod farve', x: 299, y: Y[21], b: 100, h: Y[27] - Y[21], rubrikker: ['u-farve'] }, { navn: 'Udspil mod UT', x: 399, y: Y[21], b: 100, h: Y[27] - Y[21], rubrikker: ['u-sans'] }]);
const linjerI = (r) => (r.type === 'felt' ? maalFor(r.felt) : r.type === 'tekst' ? [r.rubrik] : [r.id]);
/** Rubrikkerne på kortet, som det åbne spørgsmål skriver i. */
const aktive = () => { const r = side() ? raekkerNu().find((x) => x.id === aaben) : null; return r ? linjerI(r) : []; };
function tilFlade(c) {
  for (const s of SIDER) {
    const l = raekker(s, sys, valgData).filter((r) => linjerI(r).some((x) => c.rubrikker.includes(x)));
    if (l.length) { dialog.close(); kap = s.id; menu = false; oplyst = null; aabn((l.find((r) => r.mangler) || l[0]).id); gem(); return; }
  }
}
const dialog = el('dialog', { class: 'sb-dialog', 'aria-label': 'Det lille systemkort', onclick: (e) => { if (e.target === dialog) dialog.close(); } });
document.body.append(dialog);
let kortNr = 0;
async function tegnKort(boks, nu) {
  const nr = (boks.nr = ++kortNr);
  const { ark: [ark], forLange, udenPlads } = await lavArk('lille', sys, valgData, rubrikker);
  if (boks.nr !== nr || !boks.isConnected) return null;
  // Hele kortet er én trykflade: linjen under fingeren eller den nærmeste åbnes. Med tastatur bruges listen ved siden af.
  const ramme = el('div', { class: 'sb-kortramme', onclick: (e) => {
    const m = ramme.getBoundingClientRect(), px = X + ((e.clientX - m.left) / m.width) * BR, py = Y0 + ((e.clientY - m.top) / m.height) * HO;
    const afstand = (c) => Math.hypot(Math.max(c.x - px, 0, px - c.x - c.b), Math.max(c.y - py, 0, py - c.y - c.h));
    tilFlade(FLADER.reduce((a, c) => (afstand(c) < afstand(a) ? c : a)));
  } }, ark);
  for (const c of FLADER) ramme.append(el('div', { class: 'sb-ramt' + (c.rubrikker.some((r) => nu.includes(r)) ? ' nu' : ''), title: c.navn, 'aria-hidden': 'true', style: `left:${((c.x - X) / BR) * 100}%;top:${((c.y - Y0) / HO) * 100}%;width:${(c.b / BR) * 100}%;height:${(c.h / HO) * 100}%` }));
  boks.replaceChildren(ramme);
  ark.style.transform = `scale(${ramme.clientWidth / (BR * 4 / 3)}) translate(${-X}pt, ${-Y0}pt)`;
  return { forLange, udenPlads, ramme };
}
let lilleKort = null;
/** Det lille kort ved siden af spørgsmålene på brede skærme. */
async function visKort() {
  if (!lilleKort?.boks.isConnected || !lilleKort.boks.offsetParent) return;
  const d = await tegnKort(lilleKort.boks, aktive());
  if (d) lilleKort.note.replaceChildren(...(d.forLange.length ? [el('span', {}, `Der er for lidt plads i: ${d.forLange.slice(0, 4).join(', ')}. Et svar kan skjules på det lille kort.`)] : []));
}
function visStort() {
  const boks = el('div', { class: 'sb-boks' });
  dialog.replaceChildren(el('div', { class: 'sb-dtop' }, el('p', {}, 'Et tryk på en linje åbner spørgsmålet.'), knap('Luk', () => dialog.close(), 'sb-link')), el('div', { class: 'sb-rul' }, boks));
  dialog.showModal();
  tegnKort(boks, aktive()).then((d) => d?.ramme.querySelector('.nu')?.scrollIntoView({ block: 'nearest', inline: 'center' }));
}

// ---------- Hele siden ----------
const PUNKTER = [['start', 'Start'], ...SIDER.map((s) => [s.id, s.kort]), ['tjek', 'Tjek kortet'], ['gem', 'Gem og print']];
const STORE = [['moduler', 'Moduler'], ['rubrikker', 'Alle rubrikker']];
const INDHOLD = { start, tjek, gem: gemOgPrint, moduler: modulerFane, rubrikker: alleRubrikker };
function navigation() {
  const punkt = ([id, navn]) => {
    const s = SIDER.find((x) => x.id === id), n = s ? mangler(s, sys, valgData) : 0;
    return el('li', {}, el('button', { type: 'button', 'data-kap': id, 'aria-current': id === kap ? 'page' : null, onclick: () => gaaTil(id) }, el('span', {}, navn), s && erUdfyldt() ? el('small', { class: n ? null : 'ok', 'aria-label': n ? `${n} mangler` : 'udfyldt' }, n ? String(n) : '✓') : null));
  };
  const ialt = spoergsmaal(sys, valgData), rest = SIDER.reduce((a, s) => a + mangler(s, sys, valgData), 0);
  return el('nav', { class: 'sb-nav', 'aria-label': 'Systemkortets sider' },
    el('button', { type: 'button', class: 'sb-skift', 'aria-expanded': String(menu), onclick: () => { menu = !menu; tegn(); rod.querySelector('.sb-skift').focus({ preventScroll: true }); } }, el('span', {}, [...PUNKTER, ...STORE].find((p) => p[0] === kap)[1]), el('small', {}, side() ? ` ${ialt - rest} af ${ialt} svar` : '')),
    el('div', { class: 'sb-menu' + (menu ? ' vis' : '') }, el('ol', {}, PUNKTER.map(punkt)), el('p', { class: 'sb-note' }, 'Det store kort'), el('ol', {}, STORE.map(punkt))));
}

function tegn() {
  const b = besked; besked = null;
  const s = side();
  const midt = el('div', { class: 'sb-midt' }, b ? el('div', { class: 'sb-besked', role: 'status' }, b) : null, s ? udfyld() : INDHOLD[kap]());
  // Kortets boks genbruges, så det gamle kort står, til det nye er tegnet.
  if (s) lilleKort ||= { boks: el('div', { class: 'sb-boks' }), note: el('p', { class: 'sb-note', role: 'status' }) };
  rod.replaceChildren(el('div', { class: 'sb-gitter' + (s ? '' : ' uden') }, navigation(), midt,
    s ? el('aside', { class: 'sb-kortet', 'aria-label': 'Det lille systemkort lige nu' }, lilleKort.boks, lilleKort.note, knap('Vis kortet stort', visStort, 'sb-link')) : null),
  s ? el('div', { class: 'sb-bund' }, knap('Se kortet', visStort, 'sb-faerdig')) : '');
  if (s) visKort();
}
let bredde = innerWidth;
addEventListener('resize', () => { if (innerWidth !== bredde) { bredde = innerWidth; visKort(); } });

Promise.all([hent('data/rubrikker.json'), hent('data/moduler.json'), hent('data/valg.json'), ...SKABELONER.map(([id]) => hent(`data/skabeloner/${id}.json`))]).then(([r, m, v, ...sk]) => {
  rubrikker = r; moduler = m; valgData = v; skabeloner = Object.fromEntries(SKABELONER.map(([id], i) => [id, sk[i]]));
  laes(); skabelonFraAdressen(); tegn();
}).catch(() => { rod.replaceChildren(el('div', { class: 'sb-besked fejl' }, 'Siden kunne ikke hente sine data. Det kan prøves igen senere.')); });
