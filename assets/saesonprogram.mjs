// Siden viden/saesonprogram.html. Al indtastet tekst sættes med textContent og value, aldrig som HTML.
import {
  UGEDAGE, MAANEDER, MAKS_BYTES, tomKladde, periodeFejl, spilledage, poster, former, nummerer, lukketNavn, uafklarede,
  helligdag, ugedag, isoUge, iso, erDato, erLukketTekst, kortDato, langDato, grundnavn, indsaet, tilfoejAnden, nySaeson, tilFil, fraFil,
  kalenderSider, forkort, PROFILER, foreslaa, somTekst,
} from './saesonprogram-kerne.mjs';

const NOEGLE = 'saesonprogram:v1';
const $ = (id) => document.getElementById(id);

function el(tag, attr = {}, ...boern) {
  const e = document.createElement(tag);
  for (const [n, v] of Object.entries(attr)) {
    if (v === null || v === undefined || v === false) continue;
    if (n === 'class') e.className = v;
    else if (n === 'value') e.value = v;
    else if (n.startsWith('on')) e.addEventListener(n.slice(2), v);
    else e.setAttribute(n, v === true ? '' : v);
  }
  e.append(...boern.filter((b) => b !== null && b !== undefined && b !== false));
  return e;
}
const idag = () => { const d = new Date(); return iso(d.getFullYear(), d.getMonth() + 1, d.getDate()); };

let k = tomKladde();
let venter = []; // indsatte datoer uden for sæsonen, som brugeren skal tage stilling til

/* ---------- gem og hent ---------- */
function laesGemt() {
  try {
    const t = localStorage.getItem(NOEGLE);
    const gemt = t && fraFil(t);
    if (gemt) k = gemt;
    else if (t) {
      localStorage.setItem(`${NOEGLE}:ulaest`, t); // overskrives ikke af den nye kladde
      $('gemfejl').textContent = 'Den gemte kladde kunne ikke læses.';
    }
  } catch { $('gemfejl').textContent = 'Kladden gemmes ikke i denne browser. Gem den som fil.'; }
}
function gem() {
  try { localStorage.setItem(NOEGLE, tilFil(k)); }
  catch { $('gemfejl').textContent = 'Kladden gemmes ikke i denne browser. Gem den som fil.'; }
}
const tomKladdeNu = () => tilFil(k) === tilFil(tomKladde());

/* ---------- felterne ---------- */
function visFelter() {
  $('titel').value = k.titel;
  $('ugedag').value = String(k.ugedag);
  $('start').value = k.start;
  $('slut').value = k.slut;
  for (const b of document.querySelectorAll('[data-ferie]')) b.setAttribute('aria-pressed', String(k.ferier[b.dataset.ferie]));
  $('vis-liste').checked = k.visning === 'liste';
  $('vis-kalender').checked = k.visning === 'kalender';
  $('plac-nederst').checked = k.placering === 'nederst';
  $('plac-linje').checked = k.placering === 'linje';
  $('tomme').checked = k.tomme;
  visDage();
}

/** Lukkede aftener, helligdage og en linje pr. spilleaften. Tegnes kun, når datoerne ændres. */
function visDage() {
  const fejl = periodeFejl(k);
  $('periodefejl').textContent = fejl === 'mangler' ? '' : fejl;
  const dage = spilledage(k);

  const lukkede = [...new Set([...dage.filter((d) => lukketNavn(k, d)), ...Object.keys(k.lukkede)])].sort();
  $('lukkede').replaceChildren(...lukkede.map((d) => el('li', {},
    el('span', {}, `${kortDato(d)} · ${lukketNavn(k, d) || k.lukkede[d] || 'Lukket'}`),
    el('button', {
      type: 'button', class: 'sp-tekstknap', 'aria-label': `Fjern lukket aften ${kortDato(d)}`,
      onclick: () => {
        delete k.lukkede[d];
        delete k.hellig[d];
        if (erLukketTekst(k.aftener[d])) { delete k.aftener[d]; delete k.beskrivelser[d]; }
        if (lukketNavn(k, d)) k.aabne[d] = true;
        aendret(true);
      },
    }, 'Fjern'))));

  $('helligdage').replaceChildren(...uafklarede(k).map((d) => el('div', { class: 'sp-besked' },
    el('p', {}, `${langDato(d)} er ${helligdag(d)}.`),
    el('div', { class: 'sp-valg' },
      el('button', { type: 'button', class: 'sp-knap', onclick: () => { k.hellig[d] = 'spil'; aendret(true); } }, 'Der spilles'),
      el('button', { type: 'button', class: 'sp-knap', onclick: () => { k.hellig[d] = 'lukket'; aendret(true); } }, 'Lukket')))));

  const aabne = dage.filter((d) => !lukketNavn(k, d));
  $('antal').textContent = dage.length ? `Spilleaftener (${aabne.length})` : 'Spilleaftener';
  $('aftener').replaceChildren(...aabne.map((d) => el('li', {},
    el('label', { for: `a-${d}` }, kortDato(d)),
    el('input', {
      id: `a-${d}`, type: 'text', maxlength: '200', value: k.aftener[d] || '',
      oninput: (e) => {
        if (e.target.value) k.aftener[d] = e.target.value;
        else delete k.aftener[d];
        delete k.beskrivelser[d]; // teksten fra listen hører til det gamle navn
        aendret(false);
      },
      onchange: () => { if (lukketNavn(k, d)) visDage(); },
    }))));

  $('andre').replaceChildren(...k.andre.map((a, i) => [a, i]).sort((x, y) => x[0].dato.localeCompare(y[0].dato)).map(([a, i]) => el('li', {},
    el('span', {}, `${kortDato(a.dato)} · ${a.navn}${a.sted ? ` (${a.sted})` : ''}`),
    el('button', { type: 'button', class: 'sp-tekstknap', 'aria-label': `Fjern ${a.navn} ${kortDato(a.dato)}`, onclick: () => { k.andre.splice(i, 1); aendret(true); } }, 'Fjern'))));
}

function visUdenfor() {
  $('udenfor').replaceChildren(...(venter.length ? [el('div', { class: 'sp-besked' },
    el('p', {}, `${venter.length} ${venter.length === 1 ? 'dato ligger' : 'datoer ligger'} uden for sæsonen: ${venter.map((p) => `${kortDato(p.dato)} ${p.dato.slice(0, 4)} ${p.navn}`).join(', ')}.`),
    el('div', { class: 'sp-valg' },
      el('button', { type: 'button', class: 'sp-knap', onclick: () => { venter.forEach((p) => tilfoejAnden(k, p)); venter = []; visUdenfor(); aendret(true); } }, 'Tag med som anden dato'),
      el('button', { type: 'button', class: 'sp-knap', onclick: () => { venter = []; visUdenfor(); } }, 'Udelad')))] : []));
}

/* ---------- forklaringerne ---------- */
function visForklaringer(liste) {
  const boks = $('forklaringer');
  if (boks.contains(document.activeElement)) return;
  const alle = former(liste, k.forklaringer);
  const { numre } = nummerer(alle);
  boks.replaceChildren(...(alle.length ? alle.map((f, i) => el('div', {},
    el('label', { for: `f-${i}` }, numre.has(f.noegle) ? `${numre.get(f.noegle)}. ${f.navn}` : f.navn),
    el('textarea', {
      id: `f-${i}`, rows: '3', maxlength: '600', value: f.tekst,
      oninput: (e) => { k.forklaringer[f.noegle] = e.target.value; gem(); visArk(); },
    }))) : [el('p', { class: 'small' }, 'Forklaringerne vises her, når der står turneringer ved datoerne.')]));
}

/* ---------- arket ---------- */
const overskrift = () => k.titel.trim() || 'Sæsonprogram';
const synlige = (liste) => liste.filter((p) => p.slags !== 'tom' || k.tomme);
const tal = (n) => el('span', { class: 'sp-tal' }, String(n));

function forklaringsliste(nummereret) {
  return el('ol', { class: 'sp-forkl' }, ...nummereret.map((f) => el('li', {}, tal(f.tal), el('span', {}, el('b', {}, `${f.navn}. `), f.tekst))));
}

function arkListe(liste, nr) {
  const paaLinjen = k.placering === 'linje';
  const vist = new Set();
  const krop = el('tbody');
  let aar = '';
  for (const p of synlige(liste)) {
    if (p.dato.slice(0, 4) !== aar) {
      aar = p.dato.slice(0, 4);
      krop.append(el('tr', { class: 'sp-aar' }, el('th', { colspan: paaLinjen ? '2' : '3', scope: 'colgroup' }, aar)));
    }
    const n = p.slags === 'luk' || p.slags === 'tom' ? undefined : nr.numre.get(grundnavn(p.navn).toLowerCase());
    const navn = el('td', {}, p.navn);
    if (paaLinjen && n && !vist.has(n)) { vist.add(n); navn.append(el('span', { class: 'sp-ilinje' }, ` · ${nr.liste[n - 1].tekst}`)); }
    krop.append(el('tr', { class: `sp-${p.slags}` },
      el('td', { class: 'sp-dato' }, kortDato(p.dato)), navn,
      paaLinjen ? null : el('td', { class: 'sp-mk' }, n ? tal(n) : '')));
  }
  return el('article', { class: 'sp-ark sp-listeark' },
    el('h2', {}, overskrift()),
    el('table', {},
      el('thead', {}, el('tr', {}, el('th', { scope: 'col', class: 'sp-dato' }, 'Dato'), el('th', { scope: 'col' }, 'Turnering'),
        paaLinjen ? null : el('th', { scope: 'col', class: 'sp-mk' }, el('span', { class: 'sr-only' }, 'Forklaring')))),
      krop),
    !paaLinjen && nr.liste.length ? el('div', {}, el('h3', {}, 'Turneringsformerne'), forklaringsliste(nr.liste)) : null);
}

/** Fylder teksten mere end rækken har plads til på A4 (en femtedel af 281 mm)? Så får rækken et notetal. */
const maaler = document.createElement('canvas').getContext('2d');
function forLang(tekst, fed, optaget) {
  maaler.font = `${fed ? 800 : 400} 11px Inter, system-ui, sans-serif`;
  return maaler.measureText(tekst).width > 160 - optaget;
}
const bogstav = (i) => (i < 26 ? String.fromCharCode(97 + i) : bogstav(Math.floor(i / 26) - 1) + bogstav(i % 26));

function arkKalender(liste, nr) {
  const efterDato = new Map();
  for (const p of synlige(liste)) efterDato.set(p.dato, [...(efterDato.get(p.dato) || []), p]);
  const sider = [];
  for (const mdr of kalenderSider(synlige(liste), k)) {
    const noter = [];
    const brugteTal = new Set();
    const aar = [...new Set(mdr.map((m) => m.aar))];
    const kolonner = mdr.map(({ aar: y, mnd }) => {
      const kol = el('div', { class: 'sp-mnd' }, el('h3', {}, aar.length > 1 ? `${MAANEDER[mnd - 1]} ${y}` : MAANEDER[mnd - 1]));
      for (let dag = 1; dag <= 31; dag++) {
        const d = iso(y, mnd, dag);
        if (!erDato(d)) { kol.append(el('div', { class: 'sp-dag', 'aria-hidden': 'true' })); continue; }
        const her = efterDato.get(d) || [];
        const wd = ugedag(d);
        const hellig = helligdag(d);
        const lukket = her.some((p) => p.slags === 'luk') && her.every((p) => p.slags === 'luk');
        const saer = her.some((p) => p.slags === 'saer');
        const klasser = ['sp-dag', (wd >= 5 || hellig) && 'sp-we', her.some((p) => p.slags === 'spil') && 'sp-spil', saer && 'sp-saer', lukket && 'sp-luk'].filter(Boolean).join(' ');
        const navne = her.map((p) => (p.slags === 'luk' ? `Lukket: ${forkort(p.navn).replace(/^lukket:?\s*/i, '') || 'ingen bridge'}` : p.navn)).filter(Boolean);
        const korte = her.map((p, i) => (p.slags === 'luk' ? navne[i] : forkort(p.navn))).filter(Boolean);
        let tekst = korte.join(' · ') || hellig;
        const numre = [...new Set(her.filter((p) => p.slags !== 'luk' && p.slags !== 'tom').map((p) => nr.numre.get(grundnavn(p.navn).toLowerCase())).filter(Boolean))];
        numre.forEach((n) => brugteTal.add(n));
        let note = '';
        const optaget = numre.length * 20 + (wd === 0 ? 18 : 0);
        if (korte.length > 1 || (tekst && forLang(`${saer ? '★ ' : ''}${tekst}`, her.some((p) => p.slags === 'spil'), optaget))) {
          note = bogstav(noter.length);
          noter.push({ note, tekst: `${kortDato(d)}: ${navne.join(' · ') || hellig}` });
        }
        const laeses = [saer && 'særlig dato', lukket && 'lukket'].filter(Boolean).join(', ');
        kol.append(el('div', { class: klasser },
          el('span', { class: 'sp-dt' }, `${UGEDAGE[wd].slice(0, 2)} ${dag}`),
          el('span', { class: 'sp-t', title: navne.join(' · ') || null }, tekst),
          laeses ? el('span', { class: 'sr-only' }, laeses) : null,
          note ? el('sup', {}, note) : null,
          ...numre.map(tal),
          wd === 0 ? el('i', {}, el('span', { class: 'sr-only' }, 'uge '), String(isoUge(d))) : null));
      }
      return kol;
    });
    const paaSiden = nr.liste.filter((f) => brugteTal.has(f.tal));
    const noteliste = noter.length ? el('p', { class: 'sp-noter' }, ...noter.flatMap((n) => [el('sup', {}, n.note), ` ${n.tekst}. `])) : null;
    const mange = noter.reduce((s, n) => s + n.tekst.length, 0) > 600;
    const top = () => el('header', {}, el('h2', {}, overskrift()), el('span', {}, aar.length > 1 ? `${aar[0]}/${String(aar[aar.length - 1]).slice(2)}` : String(aar[0])));
    sider.push(el('article', { class: 'sp-ark sp-kalside' }, top(),
      el('div', { class: 'sp-mdr' }, ...kolonner),
      paaSiden.length ? forklaringsliste(paaSiden) : null,
      mange ? null : noteliste,
      el('p', { class: 'sp-noegle' }, el('b', {}, 'Fed skrift: spilleaften'), ' · ', el('s', {}, 'On 14'), ' med skravering: lukket · ★ og ramme: særlig dato')));
    if (mange) sider.push(el('article', { class: 'sp-ark sp-kalside' }, top(), el('h3', {}, 'Noter til kalenderen'), noteliste));
  }
  return el('div', {}, ...sider);
}

function visArk() {
  const liste = poster(k);
  const klar = synlige(liste).length > 0;
  $('udskriv').disabled = !klar;
  const nr = nummerer(former(liste, k.forklaringer));
  $('placering').hidden = k.visning === 'kalender';
  // Papirets retning følger visningen.
  $('sidestil').textContent = k.visning === 'kalender' ? '@page{ size:A4 landscape; margin:8mm; }' : '@page{ size:A4 portrait; margin:10mm; }';
  $('ark').replaceChildren(!klar
    ? el('p', { class: 'sp-ark sp-tomtark' }, periodeFejl(k) && !k.andre.length
      ? 'Arket vises her, når der er valgt første og sidste aften.'
      : 'Arket vises her, når der står turneringer ved datoerne.')
    : k.visning === 'kalender' ? arkKalender(liste, nr) : arkListe(liste, nr));
  foelgMed();
}
/** På pc følger arket med ved rulning, når det hele kan være på skærmen. */
function foelgMed() {
  const hoejre = $('hoejre');
  hoejre.classList.toggle('sp-klaeber', window.innerWidth >= 1000 && hoejre.offsetHeight <= window.innerHeight);
}

function aendret(medDage) {
  gem();
  if (medDage) visDage();
  visForklaringer(poster(k));
  visArk();
}
function alt() { visFelter(); visUdenfor(); visForklaringer(poster(k)); visArk(); }

/* ---------- hændelser ---------- */
function start() {
  $('ugedag').replaceChildren(...UGEDAGE.map((n, i) => el('option', { value: String(i) }, n)));
  laesGemt();
  $('profil').replaceChildren(...Object.entries(PROFILER).map(([v, p]) => el('option', { value: v }, p.navn)));
  $('profil').value = 'blandet';
  $('foreslaa').addEventListener('click', () => {
    if (periodeFejl(k)) { $('forslagsvar').textContent = 'Første og sidste aften vælges først.'; return; }
    const r = foreslaa(k, $('profil').value);
    k = r.kladde;
    $('forslagsvar').textContent = r.antal ? `${r.antal} ${r.antal === 1 ? 'aften' : 'aftener'} er udfyldt med et forslag, der kan rettes.` : 'Der er ingen tomme aftener.';
    aendret(true);
  });
  $('kopier').addEventListener('click', async () => {
    const tekst = somTekst(k);
    try {
      await navigator.clipboard.writeText(tekst);
      $('kopisvar').textContent = 'Teksten er kopieret.';
      $('tekstud').hidden = true;
    } catch {
      $('tekstud').value = tekst;
      $('tekstud').hidden = false;
      $('tekstud').select();
      $('kopisvar').textContent = 'Teksten står nedenfor og kan kopieres.';
    }
  });
  $('titel').addEventListener('input', (e) => { k.titel = e.target.value; gem(); visArk(); });
  $('ugedag').addEventListener('change', (e) => { k.ugedag = +e.target.value; aendret(true); });
  for (const id of ['start', 'slut']) $(id).addEventListener('change', (e) => { k[id] = erDato(e.target.value) ? e.target.value : ''; aendret(true); });
  for (const b of document.querySelectorAll('[data-ferie]')) b.addEventListener('click', () => {
    const f = b.dataset.ferie;
    k.ferier[f] = !k.ferier[f];
    if (k.ferier[f]) k.aabne = {};
    b.setAttribute('aria-pressed', String(k.ferier[f]));
    aendret(true);
  });
  $('luk-tilfoej').addEventListener('click', () => {
    const d = $('luk-dato').value;
    if (!erDato(d)) { $('lukfejl').textContent = 'Dato mangler.'; return; }
    if (!spilledage(k).includes(d)) { $('lukfejl').textContent = 'Datoen er ikke en spilleaften i sæsonen.'; return; }
    $('lukfejl').textContent = '';
    k.lukkede[d] = $('luk-navn').value.trim();
    delete k.aabne[d];
    $('luk-dato').value = '';
    $('luk-navn').value = '';
    aendret(true);
  });
  $('andet-tilfoej').addEventListener('click', () => {
    const dato = $('andet-dato').value;
    const navn = $('andet-navn').value.trim();
    if (!erDato(dato) || !navn) { $('andetfejl').textContent = 'Dato og navn mangler.'; return; }
    $('andetfejl').textContent = '';
    tilfoejAnden(k, { dato, navn, sted: $('andet-sted').value.trim() });
    for (const id of ['andet-dato', 'andet-navn', 'andet-sted']) $(id).value = '';
    aendret(true);
  });
  $('indsaet').addEventListener('click', () => {
    const tekst = $('liste').value;
    if (!tekst.trim()) { $('indsaetsvar').textContent = 'Listen er tom.'; return; }
    const r = indsaet(k, tekst, idag());
    k = r.kladde;
    venter = r.udenfor;
    const svar = [`${r.antal} ${r.antal === 1 ? 'linje' : 'linjer'} er lagt ind.`];
    if (r.sat) svar.push(r.sat === 'alt' ? 'Sæsonen og den faste spilledag er sat efter listen.' : 'Sæsonens manglende dato er sat efter listen.');
    if (r.afkortet) svar.push('Meget lange tekster er afkortet.');
    if (r.andredage.length) svar.push(`${r.andredage.map(kortDato).join(', ')} er ikke en ${UGEDAGE[k.ugedag].toLowerCase()} og er lagt ind som anden dato.`);
    if (r.toAar.length) svar.push(`${r.toAar.map(kortDato).join(', ')}: datoen findes to gange i sæsonen, og den første er valgt.`);
    if (r.fejl.length) svar.push(`${r.fejl.length} ${r.fejl.length === 1 ? 'linje' : 'linjer'} kunne ikke læses: ${r.fejl.map((f) => `”${f}”`).join(', ')}.`);
    $('indsaetsvar').textContent = svar.join(' ');
    visFelter();
    visUdenfor();
    aendret(false);
  });
  for (const [id, felt, vaerdi] of [['vis-liste', 'visning', 'liste'], ['vis-kalender', 'visning', 'kalender'], ['plac-nederst', 'placering', 'nederst'], ['plac-linje', 'placering', 'linje']]) {
    $(id).addEventListener('change', () => { k[felt] = vaerdi; gem(); visArk(); });
  }
  $('tomme').addEventListener('change', (e) => { k.tomme = e.target.checked; gem(); visArk(); });
  $('udskriv').addEventListener('click', () => window.print());

  $('gemfil').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([tilFil(k)], { type: 'application/json' }));
    const a = el('a', { href: url, download: 'saesonprogram.json' });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  $('hentfil').addEventListener('click', () => $('filvalg').click());
  $('filvalg').addEventListener('change', async (e) => {
    const fil = e.target.files[0];
    e.target.value = '';
    if (!fil) return;
    const ny = fil.size <= MAKS_BYTES ? fraFil(await fil.text()) : null;
    if (!ny) { $('filfejl').textContent = 'Filen kan ikke læses som et sæsonprogram.'; return; }
    $('filfejl').textContent = '';
    if (!tomKladdeNu() && !window.confirm('Den nuværende kladde erstattes.')) return;
    k = ny;
    venter = [];
    gem();
    alt();
  });
  $('nysaeson').addEventListener('click', () => {
    if (!window.confirm('Den nuværende kladde tømmes. Gem den eventuelt som fil først.')) return;
    k = nySaeson(k);
    venter = [];
    $('liste').value = '';
    $('indsaetsvar').textContent = '';
    gem();
    alt();
  });
  window.addEventListener('resize', foelgMed);
  alt();
  document.fonts.ready.then(visArk); // tekstbredderne i kalenderen måles med sidens skrift
}
start();
