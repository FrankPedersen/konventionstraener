// Systemkortene: tegning af det lille og det store kort (SPEC-systembygger-dbf-lille.md og -stort.md) og hjælpefunktionen el.
// Al tekst sættes med textContent. Kortet tegnes uden for skærmen, tilpasses og gives videre til visning eller udskrift.
import { BLUFF } from './logik.js';
import { ARK, KORT_AFSTAND, R, Y, UDSPIL, felter, kortTekster } from './dbf.js';
import { ARK as STORT, storeTekster } from './dbf-stort.js';

export function el(tag, a = {}, ...b) {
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
export const roede = (t) => String(t).split(/([♥♦]+)/).filter(Boolean).map((d) => {
  if (!/^[♥♦]/.test(d)) return document.createTextNode(d);
  const s = document.createElement('span');
  s.className = 'sb-rod';
  s.textContent = d;
  return s;
});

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
function tegning(sys) {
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
function arket(tekster, sys) {
  const ark = el('div', { class: 'sb-ark' }, tegning(sys));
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
  const skriv = (c, t) => c.firstChild.replaceChildren(...roede(t));
  const bred = (c) => c.firstChild.getBoundingClientRect().width > c.clientWidth - 1;
  for (const c of linjer) c.firstChild.style.whiteSpace = 'nowrap';
  for (let s = 7.5; s >= 6; s -= 0.25) {
    let i = 0;
    for (const c of linjer) {
      c.style.fontSize = s + 'pt';
      let tekst = '';
      while (i < dele.length) {
        skriv(c, tekst ? `${tekst}; ${dele[i]}` : dele[i]);
        if (bred(c)) break;
        tekst = c.firstChild.textContent; i++;
      }
      skriv(c, tekst);
    }
    if (i === dele.length) return;
  }
  const [foerste, ...resten] = linjer;
  foerste.style.height = foerste.hel.h + 'pt';
  foerste.firstChild.style.whiteSpace = 'normal';
  skriv(foerste, dele.join('; '));
  delete foerste.dataset.gruppe;
  for (const c of resten) c.remove();
}

/** Gør skriften mindre, til teksten er i sin celle. Giver navnene på de celler, hvor den ikke kan være. */
function tilpas(ark) {
  const forLange = new Set();
  const grupper = new Map();
  for (const c of ark.querySelectorAll('.sb-celle[data-gruppe]')) grupper.set(c.dataset.gruppe, [...(grupper.get(c.dataset.gruppe) || []), c]);
  for (const linjer of grupper.values()) fordel(linjer);
  const luft = ark.classList.contains('sb-liggende') ? 0 : 1;
  for (const c of ark.querySelectorAll('.sb-celle:not([data-gruppe])')) {
    let s = 7.5;
    // Teksten står midt i cellen, så dens egen højde måles; scrollHeight ser ikke det, der stikker ud foroven.
    const over = () => c.firstChild.offsetHeight > c.clientHeight + luft || c.scrollWidth > c.clientWidth + 1;
    c.style.fontSize = s + 'pt';
    while (over() && s > 4.5) c.style.fontSize = (s -= 0.25) + 'pt';
    if (over()) forLange.add(c.dataset.navn);
  }
  return [...forLange];
}

/** Kortets ark ('lille': ét A4-ark, 'stort' og 'wbf': to liggende) tegnet uden for skærmen og tilpasset til visning eller udskrift. Kun 'wbf' bruger ordbogen (data/engelsk.json). */
export async function lavArk(hvilket, sys, valgData, rubrikker, ordbog) {
  await document.fonts.ready;
  const stort = hvilket === 'lille' ? null : storeTekster(sys, valgData, rubrikker, hvilket === 'wbf' ? ordbog : null);
  const tekster = stort || kortTekster(sys, valgData, rubrikker);
  const ark = stort ? stort.sider.map(storSide) : [arket(tekster, sys)];
  const forLange = new Set();
  for (const a of ark) {
    const skjult = el('div', { class: 'sb-maal' }, a);
    document.body.append(skjult);
    for (const n of tilpas(a)) forLange.add(n);
    skjult.remove();
  }
  return { ark, forLange: [...forLange], udenPlads: tekster.udenPlads, uoversat: tekster.uoversat || [] };
}

/** Viser arket skaleret til sidens bredde. */
export function visArk(boks, ark) {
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
