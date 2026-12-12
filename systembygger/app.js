// Systembygger: siden (SPEC-systembygger.md). Al tekst sættes med textContent, aldrig som HTML.
import { status, niveau, konflikter, validerSystem, tilMarkdown, tomtSystem, alerteringer, MAX_SVAR } from './logik.js';

const NOEGLE = 'systembygger:v1';
const NIVEAUNAVN = { 1: 'Basis', 2: 'Let videregående', 3: 'Videregående', 4: 'Avanceret', 5: 'Ekspert' };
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
  for (const c of b.flat(Infinity)) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c));
  return e;
}

let rubrikker, moduler, skabeloner, sys, fane = 'start', gIndex = 0, vis = 5, besked = null;
const kortCache = {};

function gem() { try { localStorage.setItem(NOEGLE, JSON.stringify({ system: sys, vis })); } catch { /* lageret er slået fra */ } }
function laes() {
  try {
    const d = JSON.parse(localStorage.getItem(NOEGLE) || 'null');
    if (d && validerSystem(d.system, rubrikker, moduler).length === 0) { sys = d.system; vis = [1, 2, 3, 4, 5].includes(d.vis) ? d.vis : 5; return; }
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
  sys = JSON.parse(JSON.stringify(skabeloner[navn]));
  for (const id of sys.moduler) for (const [rid, t] of Object.entries(moduler.find((x) => x.id === id).tekst || {})) {
    const nu = (sys.svar[rid] || '').split('\n').filter(Boolean);
    if (!nu.includes(t)) sys.svar[rid] = [...nu, t].join('\n');
  }
  gem();
}

function statuslinje() {
  const s = status({ svar: sys.svar }, synlige());
  const n = niveau(sys.moduler, moduler);
  return el('div', { class: 'sb-status', role: 'region', 'aria-label': 'Status' },
    el('div', { class: 'sb-raekke' }, el('span', { class: 'sb-tal' }, `${s.udfyldt} af ${s.i_alt} rubrikker udfyldt (${s.pct} %)`),
      n.niveau ? el('span', {}, `Jeres niveau: ${n.niveau} (${NIVEAUNAVN[n.niveau]})`) : null),
    el('progress', { max: s.i_alt, value: s.udfyldt, 'aria-label': 'Udfyldte rubrikker' }),
    el('div', { class: 'sb-niv' }, [1, 2, 3, 4, 5].filter((k) => k <= vis && s.niveauer[k].i_alt).map((k) => el('span', {}, `${k} ${NIVEAUNAVN[k]}: ${s.niveauer[k].udfyldt}/${s.niveauer[k].i_alt}`))));
}

function visFilter() {
  return el('label', {}, 'Rubrikker til og med niveau ',
    el('select', { onchange: (e) => { vis = Number(e.target.value); gIndex = 0; gem(); tegn(); } },
      [1, 2, 3, 4, 5].map((k) => el('option', { value: k, selected: k === vis }, `${k} ${NIVEAUNAVN[k]}`))));
}

function start() {
  const navnefelt = (k, t) => el('label', {}, t, el('input', { type: 'text', maxlength: 100, value: (sys.navne || {})[k] || '', oninput: (e) => { (sys.navne ||= {})[k] = e.target.value; gem(); } }));
  return el('section', {},
    el('h2', {}, 'Start'),
    el('p', {}, 'Systembyggeren beskriver jeres system rubrik for rubrik. Rubrikkerne følger DBf’s store systemkort. Alt gemmes kun i denne browser; der er ingen login og ingen cookies.'),
    el('div', { class: 'sb-besked advar' }, 'Rigtige navne bør ikke stå her, hvis siden deles eller udskrives offentligt. Navnene nedenfor står kun i jeres egen fil.'),
    el('div', { class: 'sb-raekke' }, navnefelt('spiller1', 'Spiller 1 '), navnefelt('spiller2', 'Spiller 2 ')),
    el('h3', {}, 'Begynd med en skabelon'),
    el('div', { class: 'sb-raekke' },
      el('button', { type: 'button', class: 'sb-knap', onclick: () => { laesSkabelon('makker2'); besked = 'Skabelonen Makker 2 er indlæst.'; tegn(); } }, 'Makker 2'),
      el('button', { type: 'button', class: 'sb-knap', onclick: () => { if (Object.keys(sys.svar).length && !confirm('Alt, der er udfyldt nu, slettes.')) return; laesSkabelon('tomt'); besked = 'Tomt system.'; tegn(); } }, 'Tomt system')),
    el('p', { class: 'sb-lille sb-forklaring' }, 'Skabelonen vælger modulerne; svarene i rubrikkerne udfylder I selv.'),
    el('h3', {}, 'Niveau'), el('div', { class: 'sb-raekke' }, visFilter()));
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
    el('div', { class: 'sb-raekke' }, visFilter(), el('span', { class: 'sb-lille' }, `Rubrik ${gIndex + 1} af ${liste.length}`)),
    el('div', { class: 'sb-boks' },
      el('p', { class: 'sb-lille sb-forklaring' }, `${r.gruppe} · niveau ${r.niveau}`),
      el('h3', {}, r.dbf), el('p', { class: 'sb-forklaring' }, r.forklaring), ta,
      el('p', { class: 'sb-lille sb-forklaring' }, `Højst ${r.max} tegn. Rubrikken kan springes over.`)),
    el('div', { class: 'sb-guide-nav' },
      el('button', { type: 'button', class: 'sb-knap', disabled: gIndex === 0, onclick: () => flyt(-1) }, 'Forrige'),
      el('button', { type: 'button', class: 'sb-knap pri', disabled: gIndex === liste.length - 1, onclick: () => flyt(1) }, 'Næste'),
      el('button', { type: 'button', class: 'sb-knap', onclick: () => { const i = liste.findIndex((x, j) => j > gIndex && !(sys.svar[x.id] || '').trim()); if (i >= 0) { gIndex = i; tegn(); } } }, 'Næste tomme')));
}

function aftalen() {
  const s = status({ svar: sys.svar }, synlige());
  const ud = [el('h2', {}, 'Aftalen')];
  if (s.mangler.length) ud.push(el('div', { class: 'sb-besked advar' }, `Mangler: ${s.mangler.slice(0, 5).map((m) => m.dbf).join('; ')}${s.mangler.length > 5 ? ` og ${s.mangler.length - 5} flere` : ''}.`));
  else ud.push(el('div', { class: 'sb-besked' }, 'Alle rubrikker på dette niveau er udfyldt.'));
  ud.push(...tabel(true));
  return el('section', {}, ud);
}

function tabel(redigerbar) {
  const ud = [];
  let gruppe = null, tbody = null;
  for (const r of synlige()) {
    const v = (sys.svar[r.id] || '').trim();
    if (!v) continue;
    if (r.gruppe !== gruppe) {
      gruppe = r.gruppe;
      tbody = el('tbody');
      ud.push(el('h3', {}, gruppe), el('div', { class: 'sb-tw' }, el('table', { class: 'sb-kort' }, el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, 'Rubrik'), el('th', { scope: 'col' }, 'Aftale'))), tbody)));
    }
    tbody.append(el('tr', {}, el('td', { 'data-l': 'Rubrik' }, r.dbf), el('td', { 'data-l': 'Aftale' }, v.split('\n').flatMap((l, i) => (i ? [el('br'), l] : [l])))));
  }
  if (!ud.length) ud.push(el('p', { class: 'sb-forklaring' }, 'Ingen rubrikker er udfyldt endnu.'));
  return ud;
}

function alerter() {
  const sec = el('section', {}, el('h2', {}, 'Alerteringer'), el('p', {}, 'Bilag A: meldinger, der skal alerteres, samlet fra de valgte modulers kort.'));
  const ids = sys.moduler.filter((id) => moduler.find((m) => m.id === id).kort);
  Promise.all(ids.map((id) => { const k = moduler.find((m) => m.id === id).kort; return kortCache[k] ? 0 : hent(`../data/kort/${k}.json`).then((d) => { kortCache[k] = d; }).catch(() => { kortCache[k] = {}; }); })).then(() => {
    const rk = alerteringer(sys.moduler, moduler, (k) => kortCache[k]);
    sec.append(rk.length ? el('div', { class: 'sb-tw' }, el('table', {}, el('thead', {}, el('tr', {}, el('th', {}, 'Konvention'), el('th', {}, 'Alerteres'))),
      el('tbody', {}, rk.map((x) => el('tr', {}, el('td', {}, x.titel), el('td', {}, x.alert)))))) : el('p', { class: 'sb-forklaring' }, 'Ingen af de valgte moduler har en tekst om alertering.'));
  });
  return sec;
}

function hentFil(navn, tekst, type) {
  const a = el('a', { href: URL.createObjectURL(new Blob([tekst], { type: `${type};charset=utf-8` })), download: navn });
  document.body.append(a); a.click(); a.remove();
}
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function wordHtml() {
  let h = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>Systemaftale</title></head><body>';
  h += `<h1>Systemaftale: ${esc((sys.navne || {}).spiller1 || 'Spiller 1')} og ${esc((sys.navne || {}).spiller2 || 'Spiller 2')}</h1>`;
  let g = '';
  for (const r of rubrikker) {
    const v = (sys.svar[r.id] || '').trim();
    if (!v) continue;
    if (r.gruppe !== g) { if (g) h += '</table>'; g = r.gruppe; h += `<h2>${esc(g)}</h2><table border="1" cellpadding="4" style="border-collapse:collapse">`; }
    h += `<tr><td>${esc(r.dbf)}</td><td>${esc(v).replace(/\n/g, '<br>')}</td></tr>`;
  }
  return h + (g ? '</table>' : '') + '</body></html>';
}

function hentOgGem() {
  const fil = el('input', { type: 'file', accept: '.json,application/json', 'aria-label': 'Systemfil', onchange: async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (f.size > 500000) { besked = 'Filen er for stor.'; return tegn(); }
    try {
      const d = JSON.parse(await f.text());
      const fejl = validerSystem(d, rubrikker, moduler);
      if (fejl.length) { besked = `Filen kunne ikke bruges: ${fejl.slice(0, 3).join(' ')}`; return tegn(); }
      sys = d; gem(); besked = 'Systemet er indlæst.'; tegn();
    } catch { besked = 'Filen er ikke gyldig JSON.'; tegn(); }
  } });
  const k = (t, f, pri) => el('button', { type: 'button', class: 'sb-knap' + (pri ? ' pri' : ''), onclick: f }, t);
  return el('section', {},
    el('h2', {}, 'Hent og gem'),
    el('p', {}, 'Ændringerne gemmes automatisk i denne browser. En fil giver en kopi eller flytter systemet til en anden enhed.'),
    el('div', { class: 'sb-raekke' },
      k('Udskriv eller gem som PDF', () => { opdaterPrint(); window.print(); }, true),
      k('Hent som Word', () => hentFil('Systemaftale.doc', '﻿' + wordHtml(), 'application/msword')),
      k('Hent som Markdown', () => hentFil('Systemaftale.md', tilMarkdown(sys, rubrikker), 'text/markdown')),
      k('Hent som systemfil', () => hentFil('Systemaftale.json', JSON.stringify(sys, null, 1), 'application/json'))),
    el('h3', {}, 'Indlæs en systemfil'), el('p', { class: 'sb-lille sb-forklaring' }, 'Kun filer fra Systembyggeren. Filen læses som tekst og kontrolleres, før den bruges.'), fil,
    el('h3', {}, 'Sletning'), el('button', { type: 'button', class: 'sb-knap', onclick: () => { if (confirm('Alt, der er udfyldt, slettes fra denne browser.')) { sys = tomtSystem(); gem(); besked = 'Alt er slettet.'; tegn(); } } }, 'Slet alt'));
}

function opdaterPrint() {
  let p = document.getElementById('sb-print');
  if (!p) { p = el('div', { id: 'sb-print' }); rod.append(p); }
  p.replaceChildren(el('h1', {}, `Systemaftale: ${(sys.navne || {}).spiller1 || 'Spiller 1'} og ${(sys.navne || {}).spiller2 || 'Spiller 2'}`), ...tabel(false));
}

const FANER = [['start', 'Start', start], ['moduler', 'Moduler', modulerFane], ['guide', 'Guide', guide], ['aftalen', 'Aftalen', aftalen], ['alerter', 'Alerteringer', alerter], ['hent', 'Hent og gem', hentOgGem]];
let statEl;
function stat() { const ny = statuslinje(); statEl.replaceWith(ny); statEl = ny; }

function tegn() {
  statEl = statuslinje();
  const b = besked; besked = null;
  const side = FANER.find((f) => f[0] === fane)[2]();
  rod.replaceChildren(...[
    el('p', { class: 'eyebrow' }, 'Systembygger'),
    el('h1', {}, 'Jeres system, rubrik for rubrik'),
    statEl,
    el('div', { class: 'sb-faner', role: 'tablist', 'aria-label': 'Afsnit' }, FANER.map(([id, t]) => el('button', { type: 'button', role: 'tab', 'aria-selected': String(id === fane), onclick: () => { fane = id; tegn(); } }, t))),
    b ? el('div', { class: 'sb-besked', role: 'status' }, b) : null,
    side].filter(Boolean));
}

Promise.all([hent('data/rubrikker.json'), hent('data/moduler.json'), hent('data/skabeloner/makker2.json'), hent('data/skabeloner/tomt.json')]).then(([r, m, a, t]) => {
  rubrikker = r; moduler = m; skabeloner = { makker2: a, tomt: t };
  laes(); tegn();
}).catch(() => { rod.replaceChildren(el('div', { class: 'sb-besked fejl' }, 'Siden kunne ikke hente sine data. Det kan prøves igen senere.')); });
