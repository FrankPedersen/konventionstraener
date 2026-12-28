// Systembygger: siden (SPEC-systembygger.md). Al tekst sættes med textContent, aldrig som HTML.
import { dbfNummer, status, niveau, konflikter, validerSystem, tilMarkdown, tomtSystem, alerteringer, valgLinjer, effektiveSvar, valgStatus, oversigt, kanVaereTom, tommeRubrikker, BLUFF, bluffTekst } from './logik.js';
import { SIDER, tekstfelter, mangler } from './sider.js';
import { ARK, KORT_AFSTAND, R, Y, UDSPIL, felter, kortTekster } from './dbf.js';
import { ARK as STORT, storeTekster } from './dbf-stort.js';

const NOEGLE = 'systembygger:v1';
const dbfNr = (k) => dbfNummer(sys, k);
const NIVEAUNAVN = { 1: 'Basis', 2: 'Let videregående', 3: 'Videregående', 4: 'Avanceret', 5: 'Ekspert' };
// Skabelonerne på Start: fil i data/skabeloner/, knappens navn og en kort beskrivelse (efter skabelonens egne valg).
const SKABELONER = [['2-over-1', '2 over 1', '5-korts major; 2-over-1 er udgangskrav'], ['dansk-bridge-standard', 'Dansk Bridge Standard', '1♥ viser 4+ kort, 1♠ 5+ kort'], ['nordisk-standard', 'Nordisk Standard', '5-korts major; 2-over-1 er rundekrav'], ['center-system', 'Center-system', '4-korts major'], ['praecisionskloer', 'Præcisionsklør', 'Stærk 1♣; 1♥ og 1♠ viser 5+ kort'], ['polsk-klor', 'Polsk klør', 'Flertydig 1♣; 1♥ og 1♠ viser 5+ kort'], ['makker2', 'Eksempel med mange konventioner', 'Til at se et fyldigt kort'], ['tomt', 'Tomt system', 'Alt udfyldes fra bunden']];
const hent = (s) => fetch(s).then((r) => { if (!r.ok) throw new Error(s); return r.json(); });
const rod = document.getElementById('systembygger');

function el(tag, a = {}, ...b) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(a)) {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, '');
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  for (const c of b.flat(Infinity)) if (c != null && c !== false) e.append(...(c.nodeType ? [c] : tag === 'option' || tag === 'textarea' ? [String(c)] : roede(c)));
  return e;
}

// ♥ og ♦ er altid røde (docs/DESIGN.md).
const roede = (t) => String(t).split(/([♥♦]+)/).filter(Boolean).map((d) => {
  if (!/^[♥♦]/.test(d)) return document.createTextNode(d);
  const s = document.createElement('span');
  s.className = 'sb-rod';
  s.textContent = d;
  return s;
});

let rubrikker, moduler, valgData, skabeloner, sys, fane = 'start', gIndex = 0, vis = 5, besked = null, farver = false, sideNr = 0;
const egetAabent = new Set();
const kortCache = {};

function gem() { try { localStorage.setItem(NOEGLE, JSON.stringify({ system: sys, vis, farver, side: sideNr })); } catch { /* lageret er slået fra */ } }
function laes() {
  try {
    const d = JSON.parse(localStorage.getItem(NOEGLE) || 'null');
    if (d && validerSystem(d.system, rubrikker, moduler, valgData).length === 0) { sys = d.system; vis = [1, 2, 3, 4, 5].includes(d.vis) ? d.vis : 5; farver = d.farver === true; sideNr = SIDER[d.side] ? d.side : 0; return; }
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
  sideNr = 0; egetAabent.clear(); gem();
}

const erUdfyldt = () => Object.keys(sys.svar).length || Object.keys(sys.valg || {}).length || sys.moduler.length || sys.bluff || sys.udspil;

// ?skabelon=<id> fra Grundsystemer-siden. Et tomt system får skabelonen med det samme; et udfyldt røres ikke uden et ja.
let tilbudt = null;
function skabelonFraAdressen() {
  const u = new URL(location.href);
  const fundet = SKABELONER.find(([id]) => id === u.searchParams.get('skabelon'));
  if (!fundet) return;
  if (erUdfyldt()) tilbudt = fundet;
  else { laesSkabelon(fundet[0]); fane = 'sider'; besked = `Skabelonen ${fundet[1]} er indlæst.`; }
  u.searchParams.delete('skabelon');
  history.replaceState(null, '', u);
}

const nuStatus = () => status({ svar: effektiveSvar(sys, valgData, rubrikker) }, synlige(), tommeRubrikker(sys, valgData));

function statuslinje() {
  const s = nuStatus();
  const n = niveau(sys.moduler, moduler);
  return el('div', { class: 'sb-status', role: 'region', 'aria-label': 'Status' },
    el('div', { class: 'sb-raekke' }, el('span', { class: 'sb-tal' }, `${s.udfyldt} af ${s.i_alt} rubrikker udfyldt (${s.pct} %)`), el('span', {}, `${valgStatus(sys, valgData).besvaret} af ${valgData.felter.length} valgfelter besvaret`),
      n.niveau ? el('span', {}, `Jeres niveau: ${n.niveau} (${NIVEAUNAVN[n.niveau]})`) : null),
    el('progress', { max: s.i_alt, value: s.udfyldt, 'aria-label': 'Udfyldte rubrikker' }),
    el('div', { class: 'sb-niv' }, [1, 2, 3, 4, 5].filter((k) => k <= vis && s.niveauer[k].i_alt).map((k) => el('span', {}, `${k} ${NIVEAUNAVN[k]}: ${s.niveauer[k].udfyldt}/${s.niveauer[k].i_alt}`))));
}

function niveauValg() {
  return el('div', { class: 'sb-niveau', role: 'group', 'aria-label': 'Niveau' },
    el('p', { class: 'sb-niveau-titel' }, 'Niveau: rubrikker til og med'),
    el('div', { class: 'sb-faner' }, [1, 2, 3, 4, 5].map((k) => el('button', { type: 'button', 'aria-pressed': String(k === vis), onclick: () => { vis = k; gIndex = 0; gem(); tegn(); } }, `${k} ${NIVEAUNAVN[k]}`))),
    el('p', { class: 'sb-lille sb-forklaring' }, 'Niveauet styrer, hvilke af det store korts rubrikker Guiden, dokumentet og statuslinjen viser.'));
}

function start() {
  const vaelg = ([id, t]) => {
    if (erUdfyldt() && !confirm('Alt, der er udfyldt nu, erstattes.')) return;
    laesSkabelon(id);
    besked = id === 'tomt' ? 'Tomt system.' : `Skabelonen ${t} er indlæst.`; gaaTil('sider', true);
  };
  return el('section', {},
    erUdfyldt() ? el('div', { class: 'sb-boks' }, el('p', {}, 'Der ligger allerede et system her.'),
      el('button', { type: 'button', class: 'sb-knap pri', onclick: () => gaaTil('sider', true) }, `Fortsæt: ${SIDER[sideNr].kort} →`)) : null,
    tilbudt ? el('div', { class: 'sb-besked', role: 'status' }, `Skabelonen ${tilbudt[1]} er ikke indlæst, da der allerede er udfyldt noget. `,
      el('button', { type: 'button', class: 'sb-knap', onclick: () => { const v = tilbudt; tilbudt = null; vaelg(v); } }, `Indlæs ${tilbudt[1]}`)) : null,
    el('h2', {}, erUdfyldt() ? 'Eller begynd forfra' : 'Hvilket system spiller I?'),
    el('p', {}, 'Det system, der ligner mest, udfylder en del af kortet. Resten udfyldes side for side.'),
    el('div', { class: 'sb-systemer' }, SKABELONER.map((x) => el('button', { type: 'button', class: 'sb-system', onclick: () => vaelg(x) }, el('b', {}, x[1]), el('span', {}, x[2])))),
    el('h3', {}, 'Hent en gemt fil'), el('p', { class: 'sb-lille sb-forklaring' }, 'Kun filer fra Systembyggeren. Filen læses som tekst og kontrolleres, før den bruges.'), filFelt(),
    el('p', { class: 'sb-lille sb-forklaring' }, 'Alt gemmes kun i denne browser; der er ingen login og ingen cookies.'));
}

function navneSide() {
  const felt = (k, t, a) => el('label', {}, t, el('input', { type: 'text', ...a, value: k.startsWith('navn') ? (sys.navne || {})[k] || '' : dbfNr(k), oninput: (e) => { (sys.navne ||= {})[k] = e.target.value; gem(); }, onchange: () => visKort() }));
  return [el('p', { class: 'sb-forklaring' }, 'Navne og DBf-numre kommer med på systemkortet. De gemmes kun i denne browser og i jeres egen fil.'),
    el('div', { class: 'sb-boks' },
      el('div', { class: 'sb-raekke' }, felt('navn1', 'Navn a ', { maxlength: 40, autocomplete: 'off' }), felt('navn2', 'Navn b ', { maxlength: 40, autocomplete: 'off' })),
      el('div', { class: 'sb-raekke' }, felt('spiller1', 'DBf-nr. a ', { maxlength: 12, inputmode: 'numeric' }), felt('spiller2', 'DBf-nr. b ', { maxlength: 12, inputmode: 'numeric' }))),
    el('div', { class: 'sb-boks' }, bluffValg())];
}

function bluffValg() {
  const saet = (k, v) => {
    const ny = { ...sys.bluff };
    if (v) ny[k] = v; else delete ny[k];
    if (Object.keys(ny).length) sys.bluff = ny; else delete sys.bluff;
    gem(); tegn();
    rod.querySelector(`[data-bluff="${k} ${v}"]`)?.focus();
  };
  return el('div', {}, el('h3', {}, 'Bluff'),
    el('p', { class: 'sb-maerke' }, el('span', { class: 'sb-oblig' }, 'Obligatorisk'), ' for begge spillere (§ 112 B).'),
    [['a', 'spiller1'], ['b', 'spiller2']].map(([n, k]) => el('div', { class: 'sb-raekke sb-bluff', role: 'group', 'aria-label': 'Bluff, spiller ' + n },
      el('span', {}, 'Spiller ' + n),
      BLUFF.map((v) => el('label', {}, el('input', { type: 'checkbox', 'data-bluff': `${k} ${v}`, checked: sys.bluff?.[k] === v, onchange: (e) => saet(k, e.target.checked ? v : '') }), v)))));
}

// Udspilstabellen nederst på det lille kort: i hver kombination markeres det kort, der spilles ud.
function udspilFane() {
  const vaelg = (hvor, n, i) => {
    const alle = { ...sys.udspil }, o = { ...alle[hvor] };
    if (o[n] === i) delete o[n]; else o[n] = i;
    if (Object.keys(o).length) alle[hvor] = o; else delete alle[hvor];
    if (Object.keys(alle).length) sys.udspil = alle; else delete sys.udspil;
    gem(); tegn();
    rod.querySelector(`[data-udspil="${hvor} ${n} ${i}"]`)?.focus();
  };
  return el('div', {}, el('h3', {}, 'Udspil i hver kortkombination'),
    el('p', {}, 'I hver kombination markeres det kort, der spilles ud. Det understreges på det lille systemkort.'),
    el('p', { class: 'sb-maerke' }, el('span', { class: 'sb-oblig' }, 'Obligatorisk'), ' for alle kortkombinationer (§ 113 B).'),
    [['farve', 'Udspil mod farve'], ['sans', 'Udspil mod UT']].map(([hvor, titel]) => [el('h4', {}, titel),
      el('div', { class: 'sb-udspil' }, UDSPIL.flatMap((rk, r) => rk.map((komb, k) => el('div', { class: 'sb-komb', role: 'group', 'aria-label': `${titel}: ${komb}` },
        komb.split(' ').map((kort, i) => el('button', { type: 'button', 'data-udspil': `${hvor} ${r}-${k} ${i}`, 'aria-pressed': String(sys.udspil?.[hvor]?.[`${r}-${k}`] === i), onclick: () => vaelg(hvor, `${r}-${k}`, i) }, kort))))))]));
}

function modulerFane() {
  const n = niveau(sys.moduler, moduler);
  const k = konflikter(sys.moduler, moduler);
  const titel = (id) => moduler.find((x) => x.id === id).titel;
  return el('section', {},
    el('h2', {}, 'Moduler'),
    el('p', {}, 'Her markeres de konventioner, I spiller. Et modul udfylder de rubrikker, det hører til, og kan altid rettes bagefter.'),
    n.advarsler.map((a) => el('div', { class: 'sb-besked advar' }, `${a.titel} er niveau ${a.niveau}, mindst tre trin over jeres niveau (${n.niveau}). Det bør overvejes, om det passer til resten af systemet.`)),
    k.map((x) => el('div', { class: 'sb-besked advar' }, `Samme plads i systemet: ${x.moduler.map(titel).join(' og ')}. Aftal, hvilken der gælder.`)),
    [1, 2, 3, 4, 5].map((nv) => [
      el('h3', {}, `Niveau ${nv}: ${NIVEAUNAVN[nv]}`),
      el('ul', { class: 'sb-mod' }, moduler.filter((m) => m.niveau === nv).map((m) => el('li', {},
        el('label', {}, el('input', { type: 'checkbox', checked: sys.moduler.includes(m.id), onchange: (e) => { saetModul(m.id, e.target.checked); tegn(); } }),
          el('span', {}, m.titel, m.trener ? el('small', {}, el('a', { href: `../traener.html?k=${encodeURIComponent(m.trener)}` }, 'Træn')) : null)))))]));
}

function guide() {
  const liste = synlige();
  if (gIndex >= liste.length) gIndex = liste.length - 1;
  const r = liste[gIndex];
  const flyt = (d) => { gIndex = Math.max(0, Math.min(liste.length - 1, gIndex + d)); tegn(); };
  const ta = el('textarea', { maxlength: r.max, 'aria-label': r.dbf, oninput: (e) => { const v = e.target.value; if (v.trim()) sys.svar[r.id] = v; else delete sys.svar[r.id]; gem(); stat(); } }, sys.svar[r.id] || '');
  return el('section', {},
    el('h2', {}, 'Guide'),
    el('p', { class: 'sb-lille' }, `Rubrik ${gIndex + 1} af ${liste.length}`),
    el('div', { class: 'sb-boks' },
      el('p', { class: 'sb-lille sb-forklaring' }, `${r.gruppe} · niveau ${r.niveau}`),
      el('h3', {}, r.dbf), el('p', { class: 'sb-forklaring' }, r.forklaring), ta,
      el('p', { class: 'sb-lille sb-forklaring' }, `Højst ${r.max} tegn. ${r.gruppe === 'Supplerende beskrivelse' ? 'Noten kan springes over.' : 'Rubrikken kan kun stå tom, når I ikke har en aftale.'}`)),
    el('div', { class: 'sb-guide-nav' },
      el('button', { type: 'button', class: 'sb-knap', disabled: gIndex === 0, onclick: () => flyt(-1) }, 'Forrige rubrik'),
      el('button', { type: 'button', class: 'sb-knap pri', disabled: gIndex === liste.length - 1, onclick: () => flyt(1) }, 'Næste rubrik'),
      el('button', { type: 'button', class: 'sb-knap', onclick: () => { const i = liste.findIndex((x, j) => j > gIndex && !(sys.svar[x.id] || '').trim()); if (i >= 0) { gIndex = i; tegn(); } } }, 'Næste tomme')));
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

// ---------- Udfyldning side for side ----------
const paaKortet = (f) => {
  const x = (sys.valg || {})[f.id];
  const l = valgLinjer(sys, valgData).find((y) => y.felt.id === f.id);
  if (!l) return [];
  const kort = l.valgte.filter((o) => o.kortId);
  return [el('p', { class: 'sb-lille' }, x.udenLille ? 'Ikke på det lille kort: ' : 'På kortet: ', el('b', {}, l.kortTekst),
      l.overflow ? el('span', { class: 'sb-advar' }, ' Egen tekst er længere end ' + KORTMAX + ' tegn og kan blive afkortet på kortet.') : null),
    el('div', { class: 'sb-egenraekke' },
      el('label', { class: 'sb-lillekort' }, el('input', { type: 'checkbox', 'data-k': f.id + ' lille', checked: !x.udenLille, onchange: (e) => saetFelt(f, { udenLille: !e.target.checked }, f.id + ' lille') }), 'På det lille systemkort'),
      kort.map((o) => el('a', { class: 'sb-kortlink', href: '../kort/' + encodeURIComponent(o.kortId) + '.html' }, `Om ${/^(Ja|Nej)/.test(o.label) ? f.rubrik : o.label.split(':')[0]}`)))];
};

function gemFelt(f, aendring) {
  const x = (sys.valg || {})[f.id] || { v: [], eget: '' };
  const ny = { ...x, ...aendring };
  // Et valg eller en egen tekst afløser "Ingen aftale" og omvendt.
  if (aendring.tomt) Object.assign(ny, { v: [], eget: '' });
  else if (ny.v.length || ny.eget.trim()) delete ny.tomt;
  if (!ny.tomt) delete ny.tomt;
  if (!ny.udenLille) delete ny.udenLille;
  sys.valg ||= {};
  if (ny.v.length || ny.eget.trim() || ny.tomt || ny.udenLille) sys.valg[f.id] = ny; else delete sys.valg[f.id];
  if (!Object.keys(sys.valg).length) delete sys.valg;
  gem();
}
function saetFelt(f, aendring, fokus) {
  gemFelt(f, aendring); tegn();
  rod.querySelector(`[data-k="${fokus}"]`)?.focus({ preventScroll: true });
}

function feltEl(f) {
  const x = (sys.valg || {})[f.id] || { v: [], eget: '' };
  const udelukket = new Set();
  for (const o of f.valg) if (x.v.includes(o.id)) for (const u of o.udelukker || []) udelukket.add(u);
  const visEget = !!x.eget || egetAabent.has(f.id);
  const knap = (noegle, tekst, valgt, klik, a = {}) => el('button', { type: 'button', class: 'sb-chipknap' + (a.ekstra ? ' ekstra' : ''), 'aria-pressed': String(valgt), 'data-k': `${f.id} ${noegle}`, disabled: a.fra, title: a.fra ? 'Kan ikke vælges sammen med et valgt valg' : null, onclick: klik }, tekst);
  const paa = el('div', {}, paaKortet(f));
  const ubesvaret = !x.tomt && !x.v.length && !x.eget?.trim();
  return el('fieldset', { class: 'sb-felt' + (ubesvaret ? ' mangler' : ''), id: 'felt-' + f.nr },
    el('legend', {}, f.rubrik, f.multi ? el('small', {}, ' (flere valg)') : null, ubesvaret ? el('small', { class: 'sb-mangel' }, ' · mangler') : null),
    el('div', { class: 'sb-chips' },
      f.valg.map((o) => knap(o.id, o.label, x.v.includes(o.id), () => saetFelt(f, { v: x.v.includes(o.id) ? x.v.filter((v) => v !== o.id) : f.multi ? [...x.v, o.id] : [o.id] }, `${f.id} ${o.id}`), { fra: udelukket.has(o.id) })),
      knap('eget', 'Andet …', visEget, () => {
        if (visEget) { egetAabent.delete(f.id); saetFelt(f, { eget: '' }, `${f.id} eget`); } else { egetAabent.add(f.id); tegn(); rod.querySelector(`#felt-${f.nr} input[type=text]`)?.focus(); }
      }, { ekstra: true }),
      kanVaereTom(f) ? knap('tom', 'Ingen aftale', x.tomt === true, () => { egetAabent.delete(f.id); saetFelt(f, { tomt: !x.tomt }, `${f.id} tom`); }, { ekstra: true }) : null),
    visEget ? el('label', { class: 'sb-eget' }, 'Egen tekst ',
      el('input', { type: 'text', maxlength: 200, value: x.eget || '', 'aria-label': 'Egen tekst: ' + f.rubrik,
        onchange: (e) => { gemFelt(f, { eget: e.target.value }); paa.replaceChildren(...paaKortet(f)); opdater(); } })) : null,
    paa);
}

// Tekstfelter til de linjer på kortet, som valgfelterne ikke dækker.
function tekstDel(side) {
  const liste = tekstfelter(side, sys, valgData);
  if (!liste.length) return null;
  return el('div', {}, el('h3', {}, 'Tekst på kortet'),
    el('p', { class: 'sb-lille sb-forklaring' }, 'Linjer uden faste valg og tekst, der allerede står på kortet. Kan rettes.'),
    el('div', { class: 'sb-boks' }, liste.map(({ linje, rubrik }) => {
      const r = rubrikker.find((x) => x.id === rubrik);
      return el('label', { class: 'sb-tekstlinje' }, el('span', {}, el('b', {}, linje), ' · ', r.dbf),
        el('textarea', { rows: 2, maxlength: r.max, oninput: (e) => { if (e.target.value.trim()) sys.svar[rubrik] = e.target.value; else delete sys.svar[rubrik]; gem(); }, onchange: () => visKort() }, sys.svar[rubrik] || ''));
    })));
}

const antalTekst = (side) => { const n = mangler(side, sys, valgData); return n ? `${n} mangler` : side.felt.length || side.id === 'navne' ? '✓' : ''; };
function gaaTilSide(i) {
  sideNr = i; gem(); fane = 'sider'; tegn();
  const h = rod.querySelector('.sb-sidetitel');
  rod.querySelector('.sb-trin').scrollIntoView({ block: 'start' });
  h.focus({ preventScroll: true });
}
const sideListe = () => el('ol', { class: 'sb-sideliste' }, SIDER.map((x, i) => el('li', {}, el('button', { type: 'button', 'aria-current': i === sideNr ? 'page' : null, onclick: () => gaaTilSide(i) },
  el('span', {}, x.kort), el('small', { 'data-antal': i }, antalTekst(x))))));

let miniBoks = null, miniNr = 0;
/** Det lille kort (øverste eksemplar) ved siden af siderne på brede skærme. */
async function visKort() {
  const boks = miniBoks, nr = ++miniNr;
  if (!boks || !window.matchMedia('(min-width:1000px)').matches) return;
  const { ark } = await lavArk('lille');
  if (nr !== miniNr || !boks.isConnected) return;
  const ramme = el('div', { class: 'sb-mini' }, ark[0]);
  boks.replaceChildren(ramme);
  // Udsnittet 87–512 × 45–390 punkt er det øverste kort; 1 punkt er 4/3 px.
  const k = ramme.clientWidth / (425 * 4 / 3);
  ark[0].style.transform = `scale(${k}) translate(-87pt, -45pt)`;
  ramme.style.height = 345 * 4 / 3 * k + 'px';
}
function opdater() {
  SIDER.forEach((x, i) => { for (const e of rod.querySelectorAll(`[data-antal="${i}"]`)) e.textContent = antalTekst(x); });
  visKort();
}

function siderFane() {
  const side = SIDER[sideNr];
  const i = sideNr;
  miniBoks = el('div', {});
  const indhold = el('div', { class: 'sb-side' },
    el('p', { class: 'sb-lille sb-forklaring' }, `Side ${i + 1} af ${SIDER.length}`),
    el('div', { class: 'sb-segmenter', 'aria-hidden': 'true' }, SIDER.map((x, j) => el('i', { class: j === i ? 'nu' : mangler(x, sys, valgData) ? '' : 'faerdig' }))),
    el('h2', { class: 'sb-sidetitel', tabindex: '-1' }, side.titel),
    el('details', { class: 'sb-allesider' }, el('summary', {}, 'Alle sider'), sideListe()),
    side.felt.length ? el('p', { class: 'sb-forklaring' }, 'Det, I spiller, markeres med et tryk. Felterne udfyldes, når I har en aftale (', el('a', { href: 'https://www.bridge.dk/lov/love17/n95.htm' }, 'DBf § 113 B'), ').') : null,
    side.id === 'navne' ? navneSide() : side.felt.map((n) => feltEl(valgData.felter.find((f) => f.nr === n))),
    side.id === 'udspil' ? udspilFane() : null,
    tekstDel(side),
    el('div', { class: 'sb-videre' },
      el('button', { type: 'button', class: 'sb-knap', onclick: () => (i ? gaaTilSide(i - 1) : gaaTil('start', true)) }, `← ${i ? SIDER[i - 1].kort : 'Start'}`),
      el('button', { type: 'button', class: 'sb-knap pri', onclick: () => (i < SIDER.length - 1 ? gaaTilSide(i + 1) : gaaTil('aftalen', true)) }, `Næste: ${i < SIDER.length - 1 ? SIDER[i + 1].kort : 'Tjek'} →`)),
    el('p', { class: 'sb-lille sb-forklaring' }, 'Til holdturnering kan det store kort udfyldes: ', el('button', { type: 'button', class: 'sb-link', onclick: () => gaaTil('guide', true) }, 'alle rubrikker og moduler')));
  return el('section', { class: 'sb-gitter' }, el('nav', { class: 'sb-sidenav', 'aria-label': 'Sider' }, sideListe()), indhold,
    el('aside', { class: 'sb-kortvisning', 'aria-label': 'Det lille systemkort' }, el('p', { class: 'sb-lille sb-forklaring' }, 'Det lille kort lige nu'), miniBoks));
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

function aftalen() {
  const sec = el('section', {}, el('h2', {}, 'Dokument'));
  const rest = SIDER.map((x, i) => [x, i, mangler(x, sys, valgData)]).filter(([, , n]) => n);
  sec.append(rest.length ? el('div', { class: 'sb-besked advar' }, el('p', {}, 'Der mangler noget på disse sider:'), el('div', { class: 'sb-raekke' }, rest.map(([x, i, n]) => el('button', { type: 'button', class: 'sb-knap', onclick: () => gaaTilSide(i) }, `${x.kort}: ${n}`)))) : el('div', { class: 'sb-besked' }, 'Alle felter er besvaret.'));
  const boks = el('div', { class: 'sb-visning' });
  sec.append(el('label', {}, el('input', { type: 'checkbox', checked: farver, onchange: (e) => { farver = e.target.checked; gem(); tegn(); } }), ' Med beskrivende farver'), boks);
  indlaesKort().then(() => boks.append(dokumentDOM(farver)));
  return sec;
}

function oversigtFane() {
  const boks = el('div', { class: 'sb-visning' }, oversigtDOM(farver));
  return el('section', {}, el('h2', {}, 'Oversigtsark'),
    el('p', {}, 'Ét ark med alle felter og det valgte. Arket udskrives under Gem og print.'),
    el('div', { class: 'sb-raekke' },
      el('label', {}, el('input', { type: 'checkbox', checked: farver, onchange: (e) => { farver = e.target.checked; gem(); tegn(); } }), ' Med beskrivende farver')), boks);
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

// ---------- Det lille systemkort (dbf.js) ----------
function svg(tag, a, tekst) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(a || {})) e.setAttribute(k, v);
  if (tekst != null) for (const d of roede(tekst)) {
    if (d.nodeType === 3) e.append(d);
    else e.append(svg('tspan', { class: 'sb-rod' }, null)), e.lastChild.textContent = d.textContent;
  }
  return e;
}

/** Den fortrykte del: linjer, rubriknavne og klippemærker for begge kort. */
function tegning() {
  const { aabninger, nederst, hoejre, x } = felter();
  const rod3 = svg('svg', { viewBox: `0 0 ${ARK.b} ${ARK.h}`, class: 'sb-ark-tegning', 'aria-hidden': 'true' });
  for (const dy of [0, KORT_AFSTAND]) {
    const g = svg('g', { transform: `translate(0 ${dy})` });
    const linje = (x1, y1, x2, y2, a = {}) => g.append(svg('line', { x1, y1, x2, y2, stroke: '#000', 'stroke-width': 0.7, ...a }));
    const t = (tx, ty, tekst, a = {}) => g.append(svg('text', { x: tx, y: ty, ...a }, tekst));
    const bund = (r) => Y[r + 1] - 2.8;
    const klip = { stroke: '#888', 'stroke-dasharray': '12 8' };
    linje(87, 45, 512, 45, klip); linje(87, 390, 512, 390, klip); linje(87, 46, 87, 390, klip); linje(512, 52, 512, 390, klip);
    // Venstre halvdel
    for (const r of [0, 1, 2, 3, 4, 6, 8, 11, 13, 15, 16, 17, 18, 19, 20, 21, 23, 25, 27]) linje(x.V, Y[r], x.DELER, Y[r]);
    for (const r of [5, 7, 9, 10, 12, 14]) linje(x.V, Y[r], x.DELER, Y[r]);
    for (const r of [22, 24, 26]) linje(x.V, Y[r], x.DELER, Y[r]);
    linje(x.MIDT, Y[3], x.MIDT, Y[21]);
    linje(x.DELER, Y[0], x.DELER, Y[27]); linje(x.HV, Y[0], x.HV, Y[27]);
    linje(x.V, Y[0] + R, x.DELER, Y[0] + R);
    t(98, Y[0] + R - 2.8, 'a:'); t(197, Y[0] + R - 2.8, 'b:');
    t(98, bund(0), 'Medlemsnumre:', { 'font-weight': 700 });
    t(98, bund(1), 'Grundsystem:', { 'font-weight': 700 });
    t(98, bund(2), 'Bluff:', { 'font-weight': 700 });
    [[120, 'aldrig'], [141, 'a'], [157, 'b'], [172, '/  sjældent'], [210, 'a'], [226, 'b'], [241, '/  ofte'], [263, 'a'], [279, 'b']].forEach(([x0, ord]) => t(x0, bund(2), ord));
    for (const x0 of [147, 163, 216, 232, 269, 285]) g.append(svg('rect', { x: x0, y: Y[2] + 2.5, width: 7, height: 7, fill: 'none', stroke: '#000', 'stroke-width': 0.6 }));
    t((x.V + x.MIDT) / 2, bund(3), 'Åbningsmeldinger', { 'font-weight': 700, 'text-anchor': 'middle' });
    t((x.MIDT + x.DELER) / 2, bund(3), 'Konventionelle svar', { 'font-weight': 700, 'text-anchor': 'middle' });
    for (const [m, r] of [...aabninger, ...nederst]) t(98, bund(r), m);
    // Højre halvdel
    for (let r = 0; r <= 21; r++) linje(x.HV, Y[r], x.H, Y[r]);
    linje(x.HV, Y[27], x.H, Y[27]);
    t((x.HV + x.H) / 2, bund(0), 'Defensive meldinger og modspilskonventioner', { 'font-weight': 700, 'text-anchor': 'middle' });
    for (const [m, r] of hoejre) t(302, bund(r), m);
    t(430, bund(1), '4. hånd');
    for (const [titel, x0] of [['Udspil mod farve:', 302], ['Udspil mod UT:', 402]]) {
      t(x0, Y[21] + 9, titel, { 'font-weight': 700 });
      const hvor = x0 === 302 ? 'farve' : 'sans';
      UDSPIL.forEach((rk, i) => rk.forEach((k, j) => {
        const celle2 = svg('text', { x: x0 + j * 31, y: Y[21] + 18 + i * 7.6, 'font-size': 7.5 });
        k.split(' ').forEach((kort, n) => {
          if (n) celle2.append(' ');
          celle2.append(svg('tspan', sys.udspil?.[hvor]?.[`${i}-${j}`] === n ? { 'text-decoration': 'underline', 'font-weight': 700 } : {}, kort));
        });
        g.append(celle2);
      }));
    }
    // Krydser fra Start: aldrig, sjældent og ofte har hver en boks til a og en til b.
    [['spiller1', 0], ['spiller2', 16]].forEach(([k, forskudt]) => {
      const x0 = [147, 216, 269][BLUFF.indexOf(sys.bluff?.[k])];
      if (x0 === undefined) return;
      const [x1, y1] = [x0 + forskudt, Y[2] + 2.5];
      linje(x1, y1, x1 + 7, y1 + 7, { 'stroke-width': 1 }); linje(x1, y1 + 7, x1 + 7, y1, { 'stroke-width': 1 });
    });
    rod3.append(g);
  }
  return rod3;
}

const celle = (c, dy = 0) => el('div', { class: 'sb-celle', 'data-navn': c.navn, style: `left:${c.x}pt;top:${c.y + dy}pt;width:${c.b}pt;height:${c.h}pt` }, el('span', {}, c.tekst));

/** Hele A4-arket med to ens udfyldte kort. */
function arket(tekster) {
  const ark = el('div', { class: 'sb-ark' }, tegning());
  // En celle over flere linjer deles, så hver linje får sin egen tekst, og kortets streger bliver stående.
  for (const dy of [0, KORT_AFSTAND]) for (const c of tekster.celler) {
    if (!c.tekst) continue;
    const n = c.raekker || 1;
    for (let i = 0; i < n; i++) {
      const e = celle({ ...c, y: c.y + (i * (c.h + 1.2)) / n, h: (c.h + 1.2) / n - 1.2, tekst: i ? '' : c.tekst }, dy);
      if (n > 1) { e.dataset.gruppe = c.navn + dy; e.dele = c.dele; e.hel = c; }
      ark.append(e);
    }
  }
  return ark;
}

/** En side af det store kort: bjælker, linjer og faste tekster som SVG, svarene i celler ovenpå. */
function storSide(side) {
  const g = svg('svg', { viewBox: `0 0 ${STORT.b} ${STORT.h}`, class: 'sb-ark-tegning', 'aria-hidden': 'true' });
  for (const b of side.baand) g.append(svg('rect', { x: b.x, y: b.y, width: b.b, height: b.h, fill: b.farve }));
  for (const [x1, y1, x2, y2] of side.linjer) g.append(svg('line', { x1, y1, x2, y2, stroke: '#000', 'stroke-width': 0.6 }));
  for (const t of side.tekster) g.append(svg('text', { x: t.x, y: t.y, ...(t.fed ? { 'font-weight': 700 } : {}), ...(t.midt ? { 'text-anchor': 'middle' } : {}), ...(t.hvid ? { fill: '#fff' } : {}), ...(t.str ? { style: `font-size:${t.str}px` } : {}) }, t.tekst));
  const ark = el('div', { class: 'sb-ark sb-liggende' }, g);
  for (const c of side.celler) if (c.tekst) ark.append(celle(c));
  return ark;
}

/** Lægger en celles aftaler på dens linjer med én skriftstørrelse. Kan det ikke lade sig gøre, samles linjerne til ét felt. */
function fordel(linjer) {
  const dele = linjer[0].dele;
  const bred = (c) => c.firstChild.getBoundingClientRect().width > c.clientWidth - 1;
  for (const c of linjer) c.firstChild.style.whiteSpace = 'nowrap';
  for (let s = 7.5; s >= 6; s -= 0.25) {
    let i = 0;
    for (const c of linjer) {
      c.style.fontSize = s + 'pt';
      let tekst = '';
      while (i < dele.length) {
        c.firstChild.textContent = tekst ? `${tekst}; ${dele[i]}` : dele[i];
        if (bred(c)) break;
        tekst = c.firstChild.textContent; i++;
      }
      c.firstChild.textContent = tekst;
    }
    if (i === dele.length) return;
  }
  const [foerste, ...resten] = linjer;
  foerste.style.height = foerste.hel.h + 'pt';
  foerste.firstChild.style.whiteSpace = 'normal';
  foerste.firstChild.textContent = dele.join('; ');
  delete foerste.dataset.gruppe;
  for (const c of resten) c.remove();
}

/** Gør skriften mindre, til teksten er i sin celle. Giver navnene på de celler, hvor den ikke kan være. */
function tilpas(ark) {
  const forLange = new Set();
  const grupper = new Map();
  for (const c of ark.querySelectorAll('.sb-celle[data-gruppe]')) grupper.set(c.dataset.gruppe, [...(grupper.get(c.dataset.gruppe) || []), c]);
  for (const linjer of grupper.values()) fordel(linjer);
  for (const c of ark.querySelectorAll('.sb-celle:not([data-gruppe])')) {
    let s = 7.5;
    const over = () => c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1;
    c.style.fontSize = s + 'pt';
    while (over() && s > 4.5) c.style.fontSize = (s -= 0.25) + 'pt';
    if (over()) forLange.add(c.dataset.navn);
  }
  return [...forLange];
}

/** Kortets ark ('lille': ét A4-ark, 'stort': to liggende) tegnet uden for skærmen og tilpasset til visning eller udskrift. */
async function lavArk(hvilket) {
  await document.fonts.ready;
  const stort = hvilket === 'stort' ? storeTekster(sys, valgData, rubrikker) : null;
  const tekster = stort || kortTekster(sys, valgData, rubrikker);
  const ark = stort ? stort.sider.map(storSide) : [arket(tekster)];
  const forLange = new Set();
  for (const a of ark) {
    const skjult = el('div', { class: 'sb-maal' }, a);
    rod.append(skjult);
    for (const n of tilpas(a)) forLange.add(n);
    skjult.remove();
  }
  return { ark, forLange: [...forLange], udenPlads: tekster.udenPlads };
}

/** Viser arket skaleret til sidens bredde. */
function vis_(boks, ark) {
  const ramme = el('div', { class: 'sb-ramme' }, ark);
  boks.append(ramme);
  const skaler = () => {
    if (!ramme.isConnected) return window.removeEventListener('resize', skaler);
    const k = Math.min(1, ramme.clientWidth / ark.offsetWidth);
    ark.style.transform = `scale(${k})`;
    ramme.style.height = ark.offsetHeight * k + 'px';
  };
  window.addEventListener('resize', skaler);
  skaler();
}

let kortValg = 'lille';
function kortFane() {
  const boks = el('div', {});
  const valgt = (v, t) => el('label', {}, el('input', { type: 'radio', name: 'kort', checked: kortValg === v, onchange: () => { kortValg = v; tegn(); } }), t);
  const sec = el('section', {}, el('h2', {}, 'Systemkort'),
    el('p', {}, 'Kortene er tegnet efter DBf’s lille og store systemkort med samme rubrikker, men det er ikke DBf’s egne blanketter.'),
    el('div', { class: 'sb-raekke' }, valgt('lille', ' Lille kort (to ens på et A4-ark)'), valgt('stort', ' Stort kort (to liggende A4-sider)')),
    el('p', { class: 'sb-lille sb-forklaring' }, 'Her ses kortet. Det udskrives under Gem og print.'),
    boks);
  const hvilket = kortValg;
  lavArk(hvilket).then(({ ark, forLange, udenPlads }) => {
    if (forLange.length) boks.append(el('div', { class: 'sb-besked advar' }, 'Teksten er for lang til kortet i: ' + forLange.slice(0, 8).join(', ') + '.'));
    if (udenPlads.length) boks.append(el('div', { class: 'sb-besked advar' }, `Uden plads på det ${hvilket === 'stort' ? 'store' : 'lille'} kort: ` + udenPlads.slice(0, 6).join('; ') + (udenPlads.length > 6 ? ' og ' + (udenPlads.length - 6) + ' flere.' : '.')));
    for (const a of ark) vis_(boks, a);
  });
  return sec;
}

function alerter() {
  const sec = el('section', {}, el('h2', {}, 'Alerteringer'), el('p', {}, 'Bilag A: meldinger, der skal alerteres, samlet fra de valgte moduler og valg.'));
  indlaesKort().then(() => {
    const rk = bilagRaekker();
    sec.append(rk.length ? el('div', { class: 'sb-tw' }, el('table', {}, el('thead', {}, el('tr', {}, el('th', {}, 'Konvention'), el('th', {}, 'Alerteres'))),
      el('tbody', {}, rk.map((x) => el('tr', {}, el('td', {}, x.titel), el('td', {}, x.alert)))))) : el('p', { class: 'sb-forklaring' }, 'Ingen af de valgte moduler og valg har en tekst om alertering.'));
  });
  return sec;
}

// ---------- Hent, gem og udskriv ----------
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
  const kortArk = hvad === 'lille' || hvad === 'stort' ? (await lavArk(hvad)).ark : null;
  let p = document.getElementById('sb-print');
  if (!p) { p = el('div', { id: 'sb-print' }); rod.append(p); }
  p.replaceChildren(...(kortArk || [hvad === 'ovs' ? oversigtDOM(farver) : dokumentDOM(farver)]));
  // Kortet skal stå i rigtig størrelse: ingen margin på papiret.
  const side = kortArk ? el('style', {}, `@page{size:A4${hvad === 'stort' ? ' landscape' : ''};margin:0}`) : null;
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
      const d = JSON.parse(await f.text());
      const fejl = validerSystem(d, rubrikker, moduler, valgData);
      if (fejl.length) { besked = 'Filen kunne ikke bruges: ' + fejl.slice(0, 3).join(' '); return tegn(); }
      sys = d; sideNr = 0; gem(); besked = 'Systemet er indlæst.'; gaaTil('sider', true);
    } catch { besked = 'Filen er ikke gyldig JSON.'; tegn(); }
  } });
}

function hentOgGem() {
  const k = (t, f, pri) => el('button', { type: 'button', class: 'sb-knap' + (pri ? ' pri' : ''), onclick: f }, t);
  return el('section', {},
    el('h2', {}, 'Gem og print'),
    el('p', {}, 'Ændringerne gemmes automatisk i denne browser. En fil giver en kopi eller flytter systemet til en anden enhed.'),
    el('label', {}, el('input', { type: 'checkbox', checked: farver, onchange: (e) => { farver = e.target.checked; gem(); } }), ' Med beskrivende farver i oversigtsark og dokument'),
    el('h3', {}, 'Systemkortet'),
    el('div', { class: 'sb-raekke' }, k('Udskriv det lille kort', () => udskriv('lille'), true), k('Udskriv det store kort', () => udskriv('stort'))),
    el('p', { class: 'sb-lille sb-forklaring' }, 'Udskrives i 100 % (faktisk størrelse). Det lille kort klippes ved de stiplede linjer. Bluff krydses af på siden Navne og bluff. Det store kort er to liggende A4-sider til holdturnering.'),
    el('h3', {}, 'Oversigtsark'),
    el('div', { class: 'sb-raekke' }, k('Udskriv oversigtsark', () => udskriv('ovs'))),
    el('h3', {}, 'Dokumentet med Bilag A'),
    el('div', { class: 'sb-raekke' },
      k('Udskriv eller gem som PDF', () => udskriv('dok')),
      k('Hent som Word', () => dokumentFil('doc')),
      k('Hent som HTML', () => dokumentFil('html')),
      k('Hent som Markdown', () => hentFil('Systemaftale.md', tilMarkdown(sys, rubrikker, valgData), 'text/markdown')),
      k('Hent som systemfil', () => hentFil('Systemaftale.json', JSON.stringify(sys, null, 1), 'application/json'))),
    el('h3', {}, 'Sletning'), el('button', { type: 'button', class: 'sb-knap', onclick: () => { if (confirm('Alt, der er udfyldt, slettes fra denne browser.')) { sys = tomtSystem(); gem(); besked = 'Alt er slettet.'; tegn(); } } }, 'Slet alt'));
}

// Forløbet i fire trin (SPEC-systembygger-forloeb.md). Hvert trin har en eller flere visninger.
const TRIN = [
  ['Start', [['start', 'Start', start]]],
  ['Udfyld', [['sider', 'Siderne', siderFane], ['guide', 'Guide', guide], ['moduler', 'Moduler', modulerFane]]],
  ['Tjek', [['aftalen', 'Dokument', aftalen], ['ovs', 'Oversigtsark', oversigtFane], ['kort', 'Systemkort', kortFane], ['alerter', 'Alerteringer', alerter]]],
  ['Gem og print', [['hent', 'Gem og print', hentOgGem]]]];
const sidst = {};
const trinNr = (id) => TRIN.findIndex(([, v]) => v.some((x) => x[0] === id));
function gaaTil(id, rul) {
  fane = id; sidst[trinNr(id)] = id; tegn();
  if (rul) rod.querySelector('.sb-trin').scrollIntoView({ block: 'start' });
  rod.querySelector(rul ? '.sb-trin [aria-current=step]' : '[aria-selected=true], [aria-current=step]')?.focus({ preventScroll: true });
}
const gaaTilTrin = (i, rul) => gaaTil(sidst[i] || TRIN[i][1][0][0], rul);

function trinLinje(nu) {
  return el('nav', { 'aria-label': 'Trin' }, el('ol', { class: 'sb-trin' }, TRIN.map(([navn], i) => el('li', { class: i < nu ? 'gjort' : i === nu ? 'nu' : '' },
    el('button', { type: 'button', 'aria-current': i === nu ? 'step' : null, onclick: () => gaaTilTrin(i) },
      el('span', { class: 'sb-nr', 'aria-hidden': 'true' }, i < nu ? '✓' : String(i + 1)), el('span', { class: 'sb-navn' }, navn))))));
}

function trinKnapper(nu) {
  return el('div', { class: 'sb-videre' },
    nu > 0 ? el('button', { type: 'button', class: 'sb-knap', onclick: () => gaaTilTrin(nu - 1, true) }, `← ${TRIN[nu - 1][0]}`) : null,
    nu < TRIN.length - 1 ? el('button', { type: 'button', class: 'sb-knap pri', onclick: () => gaaTilTrin(nu + 1, true) }, `Næste: ${TRIN[nu + 1][0]} →`) : null);
}

let statEl;
function stat() { if (!statEl) return; const ny = statuslinje(); statEl.replaceWith(ny); statEl = ny; }

function tegn() {
  // Statuslinjen og niveauet hører til det store kort.
  const stort = fane === 'guide' || fane === 'moduler';
  statEl = stort ? statuslinje() : null;
  const b = besked; besked = null;
  const nu = trinNr(fane);
  const visninger = TRIN[nu][1];
  const side = visninger.find((v) => v[0] === fane)[2]();
  const valg = visninger.length > 1 && fane !== 'sider' ? el('div', { class: 'sb-faner', role: 'tablist', 'aria-label': TRIN[nu][0] }, visninger.map(([id, t]) => el('button', { type: 'button', role: 'tab', 'aria-selected': String(id === fane), onclick: () => gaaTil(id) }, t))) : null;
  rod.replaceChildren(...[
    el('p', { class: 'eyebrow' }, 'Systembygger'),
    el('h1', {}, 'Jeres systemkort'),
    trinLinje(nu),
    statEl,
    valg,
    fane === 'guide' ? niveauValg() : null,
    b ? el('div', { class: 'sb-besked', role: 'status' }, b) : null,
    side,
    fane === 'start' || fane === 'sider' ? null : trinKnapper(nu)].filter(Boolean));
  rod.classList.toggle('sb-bred', fane === 'sider');
  if (fane === 'sider') visKort();
}

Promise.all([hent('data/rubrikker.json'), hent('data/moduler.json'), hent('data/valg.json'), ...SKABELONER.map(([id]) => hent(`data/skabeloner/${id}.json`))]).then(([r, m, v, ...sk]) => {
  rubrikker = r; moduler = m; valgData = v; skabeloner = Object.fromEntries(SKABELONER.map(([id], i) => [id, sk[i]]));
  laes(); skabelonFraAdressen(); tegn();
}).catch(() => { rod.replaceChildren(el('div', { class: 'sb-besked fejl' }, 'Siden kunne ikke hente sine data. Det kan prøves igen senere.')); });
