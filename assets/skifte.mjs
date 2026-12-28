// Siden viden/skiftevaelger.html.
import { TYPER, MIN_PAR, MAKS_PAR, bordeFor, forslag, ingenSkema, klokken, tilSalen } from './skifte-kerne.mjs';

const NOEGLE = 'skiftevaelger:v1';
const FELTER = ['par', 'minutter', 'pause', 'tempo', 'start'];
const $ = (id) => document.getElementById(id);
function el(tag, attr = {}, ...boern) {
  const e = document.createElement(tag);
  for (const [n, v] of Object.entries(attr)) e.setAttribute(n, v);
  e.append(...boern.filter(Boolean));
  return e;
}
const tal = (id, min, maks, ellers) => { const v = Number($(id).value); return $(id).value && v >= min && v <= maks ? v : ellers; };
const laes = () => ({ par: Math.round(tal('par', MIN_PAR, MAKS_PAR, 0)), minutter: tal('minutter', 30, 480, 0), pause: tal('pause', 0, 90, 0), tempo: tal('tempo', 5, 12, 0) });

function kort(f, par, nr) {
  const t = TYPER[f.type];
  const slut = klokken($('start').value, f.minutter);
  const linjer = [
    `${f.runder} runder à ${f.spil} spil = ${f.antal} spil${f.ibrug > f.antal ? ` (${f.ibrug} spil i brug)` : ''}.`,
    f.oversidder ? `Oversidder: et par, der sidder over, spiller ${f.spil} spil færre (${f.prPar}).` : '',
    `Varighed ${Math.floor(f.minutter / 60)} t. ${f.minutter % 60} min. med pause${slut ? `, slut ca. kl. ${slut}` : ''}.`,
    f.forkortet ? `Forkortet: de sidste ${f.fuldeRunder - f.runder} af ${f.fuldeRunder} runder udelades.` : '',
    (f.forkortet && t.forkortetKort) || t.kort,
    f.relae,
    t.vindere === 1 ? 'Én samlet vinder.' : `En vinder i hver retning. Én samlet vinder fås med pilskifte i ${f.pilskifte === 2 ? 'de sidste to runder' : 'sidste runde'}.`,
  ].filter(Boolean);
  return el('article', { class: 'sp-kort' },
    el('p', { class: 'eyebrow' }, nr === 0 ? 'Bedste bud' : 'Alternativ'),
    el('h2', {}, t.navn),
    ...linjer.map((l) => el('p', { class: 'sp-linjetekst' }, l)),
    nr === 0 ? el('p', { class: 'sp-besked' }, el('b', {}, 'Til salen: '), tilSalen(par, f)) : null);
}

let forrige = null;
function vis(aendret, gemForrige = true) {
  const v = laes();
  $('borde').textContent = v.par ? `${bordeFor(v.par)} borde${v.par % 2 ? ', med oversidder' : ''}` : `Antallet skal være mellem ${MIN_PAR} og ${MAKS_PAR} par.`;
  const liste = v.par && v.minutter && v.tempo ? forslag(v) : [];
  const tom = !v.par ? '' : !v.minutter || !v.tempo ? 'Tiden mangler eller ligger uden for felternes grænser (30-480 minutter, 5-12 minutter pr. spil).' : ingenSkema(v.par) || 'Ingen af skemaerne kan nås på den tid.';
  $('forslag').replaceChildren(...(liste.length ? liste.map((f, i) => kort(f, v.par, i)) : [el('p', { class: 'sp-kort' }, tom)]));
  if (aendret && forrige && liste.length) {
    const a = forrige.bud, b = liste[0];
    const samme = a && a.type === b.type && a.spil === b.spil && a.runder === b.runder;
    $('aendring').replaceChildren(el('p', { class: 'sp-besked' },
      `Før: ${forrige.par} par. Nu: ${v.par} par. ${samme ? `Skiftet er det samme (${TYPER[b.type].navn}).${a.oversidder === b.oversidder ? '' : b.oversidder ? ' Der er nu en oversidder.' : ' Oversidderen er væk.'}` : `Skift til ${TYPER[b.type].navn}: ${b.runder} runder à ${b.spil} spil.`}`));
  } else $('aendring').replaceChildren();
  if (liste.length && gemForrige) forrige = { par: v.par, bud: liste[0] }; // et halvt indtastet tal sletter ikke sammenligningen
  try { localStorage.setItem(NOEGLE, JSON.stringify(Object.fromEntries(FELTER.map((f) => [f, $(f).value])))); } catch { /* uden lager huskes valget ikke */ }
}

try {
  const g = JSON.parse(localStorage.getItem(NOEGLE) || '{}');
  for (const f of FELTER) if (typeof g?.[f] === 'string') $(f).value = g[f];
} catch { /* ulæseligt valg springes over */ }
for (const f of FELTER) $(f).addEventListener('input', () => vis(false, f !== 'par'));
$('par').addEventListener('change', () => vis(true));
for (const b of document.querySelectorAll('[data-par]')) b.addEventListener('click', () => {
  const skrevet = Math.round(Number($('par').value));
  const nu = skrevet ? Math.min(MAKS_PAR, Math.max(MIN_PAR, skrevet)) : 14;
  $('par').value = String(Math.min(MAKS_PAR, Math.max(MIN_PAR, nu + Number(b.dataset.par))));
  vis(true);
});
vis(false);
