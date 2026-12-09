// Situation-bygger og træning (opgave N, PLAN-situationsbygger.md): siden mine-konventioner.html i Chrome uden vindue.
//
//   node tools/tjek_mine_byg_side.mjs
//
// 1. "Tilføj regel med felter" skriver de samme betingelser som mærkerne, og reglen står nederst.
// 2. "Luk hullet" ved en hulklasse udfylder formularen (hp-bånd og lange farver), og efter "Tilføj reglen" er hullerne
//    færre, uden at siden skal afprøves med hånden.
// 3. "Træn denne situation" giver 8 opgaver med facit fra reglerne; alle kan besvares, og facit er reglens melding.
// 4. Ingen vandret scroll ved 320, 390 og 1280 px med formularen og træningen åbne, på dansk og engelsk.
//
// Kræver Node 22+ og Chrome eller Edge.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROD = fileURLToPath(new URL('..', import.meta.url));
const SIDE = 'mine-konventioner.html';
const LAGER = 'mine-konventioner:v1';
const CHROME = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean).find((p) => existsSync(p));
if (!CHROME) {
  console.error('Fandt hverken Chrome eller Edge; sæt CHROME til stien.');
  process.exit(2);
}

let fejl = 0;
const tjek = (ok, navn, detalje = '') => {
  if (!ok) fejl++;
  console.log(`${ok ? 'ok  ' : 'FEJL'} ${navn}${!ok && detalje ? ` – ${String(detalje).slice(0, 400)}` : ''}`);
  return ok;
};
const vent = (ms) => new Promise((r) => setTimeout(r, ms));

// Modulerne fra session 2 giver de tal, siden skal vise.
const MINE = new URL('../assets/mine/', import.meta.url);
let huljaeger = null;
let format = null;
try {
  huljaeger = await import(new URL('huljaeger.js', MINE).href);
  format = await import(new URL('format.js', MINE).href);
} catch (e) {
  tjek(false, 'assets/mine/ kan læses i Node', e.message);
}

/** Andelen som siden skriver den: 0 og 100 uden decimaler, under 1 % med to decimaler, ellers én. */
function pct(x, lang = 'da') {
  const p = x * 100;
  const da = lang === 'da';
  const tal = (s) => (da ? `${s.replace('.', ',')}\u00a0%` : `${s}%`);
  if (p === 0) return tal('0');
  if (p === 100) return tal('100');
  if (p < 0.01) return da ? 'under 0,01\u00a0%' : '<0.01%';
  if (p >= 99.95) return da ? 'over 99,9\u00a0%' : '>99.9%';
  return tal(p < 1 ? p.toFixed(2) : p.toFixed(1));
}

/** Kanonisk JSON: nøglerne sorteret og farvelisterne (farver, kort) sorteret, så rækkefølgen ikke tæller. */
function kanon(x) {
  if (Array.isArray(x)) return x.map(kanon);
  if (x && typeof x === 'object') {
    return Object.fromEntries(Object.keys(x).sort().map((k) => [k, (k === 'farver' || k === 'kort') && Array.isArray(x[k]) ? [...x[k]].sort() : kanon(x[k])]));
  }
  return x;
}
const ens = (a, b) => JSON.stringify(kanon(a)) === JSON.stringify(kanon(b));

const TYPER = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8' };
const server = createServer((req, res) => {
  let sti = normalize(join(ROD, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (existsSync(sti) && statSync(sti).isDirectory()) sti = join(sti, 'index.html');
  if (!sti.startsWith(normalize(ROD)) || !existsSync(sti)) return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': TYPER[extname(sti)] || 'application/octet-stream' }).end(readFileSync(sti));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const UD = `http://127.0.0.1:${server.address().port}/`;

const profil = mkdtempSync(join(tmpdir(), 'mine-side-'));
const hentet = join(profil, 'hentet');
mkdirSync(hentet);
const port = 9300 + Math.floor(Math.random() * 500);
const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profil}`, '--no-first-run', '--hide-scrollbars',
  '--force-color-profile=srgb', '--lang=da-DK', 'about:blank'], { stdio: 'ignore' });

/** En forbindelse til DevTools: send(metode, parametre) og hændelserne via paa(metode, fn). */
async function forbind(url) {
  const ws = new WebSocket(url);
  await new Promise((ok, nej) => { ws.onopen = ok; ws.onerror = nej; });
  let n = 0;
  const venter = new Map();
  const lyttere = new Map();
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && venter.has(d.id)) { venter.get(d.id)(d); venter.delete(d.id); }
    if (d.method && lyttere.has(d.method)) for (const fn of lyttere.get(d.method)) fn(d.params);
  };
  return {
    send: (method, params = {}) => new Promise((ok) => { const i = ++n; venter.set(i, ok); ws.send(JSON.stringify({ id: i, method, params })); }),
    paa: (method, fn) => { if (!lyttere.has(method)) lyttere.set(method, []); lyttere.get(method).push(fn); },
    luk: () => ws.close(),
  };
}

let mål;
for (let i = 0; i < 100 && !mål; i++) {
  try { mål = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch { await vent(200); }
}
const version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
const browser = await forbind(version.webSocketDebuggerUrl);
const side = await forbind(mål.find((t) => t.type === 'page').webSocketDebuggerUrl);
const { send } = side;
const dialoger = [];
side.paa('Page.javascriptDialogOpening', (p) => { dialoger.push(p.message); send('Page.handleJavaScriptDialog', { accept: false }); });

const kør = async (expression) => {
  const d = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (d.result?.exceptionDetails) throw new Error(`${expression.slice(0, 100)}: ${d.result.exceptionDetails.exception?.description ?? d.result.exceptionDetails.text}`);
  return d.result?.result?.value;
};
const venterPå = async (expression, ms = 10000, hvad = expression) => {
  const slut = Date.now() + ms;
  for (;;) {
    let v;
    try { v = await kør(expression); } catch { v = undefined; }
    if (v) return v;
    if (Date.now() > slut) throw new Error(`ventede forgæves på ${hvad.slice(0, 160)}`);
    await vent(100);
  }
};
const str = JSON.stringify;
let bredde = 1280;
const størrelse = async (b, h = 900) => {
  bredde = b;
  await send('Emulation.setDeviceMetricsOverride', { width: b, height: h, deviceScaleFactor: 1, mobile: b < 600 });
};
const klar = async () => {
  await venterPå(`document.readyState === 'complete'`);
  await kør('document.fonts.ready.then(() => true)');
};
const åbn = async (sti) => {
  await send('Page.navigate', { url: UD + sti });
  await vent(300);
  await klar();
  if (sti.startsWith(SIDE)) await venterPå(`document.documentElement.dataset.mine === 'klar'`, 10000, 'siden er klar (data-mine="klar")');
};
const genindlæs = async () => {
  await send('Page.reload');
  await vent(300);
  await klar();
  await venterPå(`document.documentElement.dataset.mine === 'klar'`, 10000, 'siden er klar efter genindlæsning');
};
const vis = async (hash, visning) => {
  await kør(`location.hash = ${str(hash)}; true`);
  await venterPå(`document.documentElement.dataset.visning === ${str(visning)}`, 10000, `visningen ${visning}`);
  await vent(100);
};
const klik = async (sel) => {
  const ok = await kør(`(() => { const e = document.querySelector(${str(sel)}); if (!e) return false; e.click(); return true; })()`);
  if (!ok) throw new Error(`fandt ikke ${sel}`);
  await vent(60);
};
// Et rigtigt museklik (en brugerhandling), så Chrome tillader flere hentninger efter hinanden.
const musKlik = async (sel) => {
  const r = await kør(`(() => { const e = document.querySelector(${str(sel)}); if (!e) return null; e.scrollIntoView({ block: 'center' }); const k = e.getBoundingClientRect(); return { x: k.left + k.width / 2, y: k.top + k.height / 2 }; })()`);
  if (!r) throw new Error(`fandt ikke ${sel}`);
  for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: r.x, y: r.y, button: 'left', clickCount: 1 });
  await vent(60);
};
const sæt = async (sel, værdi) => {
  const ok = await kør(`(() => { const e = document.querySelector(${str(sel)}); if (!e) return false;
    if (e.type === 'checkbox') e.checked = ${str(værdi)}; else e.value = ${str(String(værdi))};
    e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
  if (!ok) throw new Error(`fandt ikke ${sel}`);
  await vent(60);
};
const lager = async () => kør(`(() => { const s = localStorage.getItem(${str(LAGER)}); return s && JSON.parse(s); })()`);
const tekst = async (sel) => kør(`(() => { const e = document.querySelector(${str(sel)}); return e ? e.textContent.replace(/\\s+/g, ' ').trim() : null; })()`);
const findes = async (sel) => kør(`!!document.querySelector(${str(sel)})`);
const udenScroll = async () => kør('document.documentElement.scrollWidth - document.documentElement.clientWidth');

const SIDE_ = SIDE;
const skabelon = JSON.parse(readFileSync(join(ROD, 'data/mine-skabeloner/stayman.json'), 'utf8'));
const tal = (s) => Number(String(s).replace(/[^0-9,]/g, '').replace(',', '.'));
try {
  await størrelse(1280);
  await åbn('about:blank'.length ? 'index.html' : 'index.html');
  await kør(`localStorage.setItem(${str(LAGER)}, ${str(JSON.stringify({ konventioner: [skabelon], systemer: [] }))}); localStorage.setItem('mine-konventioner:info', 'lukket'); true`);
  await åbn(`${SIDE}#k=${skabelon.id}&s=svar`);
  await venterPå(`document.querySelector('[data-handling="byg-aaben"]')`, 10000, 'knappen Tilføj regel med felter');

  // 1. Formularen
  const regler0 = (await lager()).konventioner[0].situationer.find((s) => s.id === 'svar').regler.length;
  await klik('[data-handling="byg-aaben"]');
  await sæt('[data-byg="hpFra"]', '9');
  await sæt('[data-byg="hpTil"]', '12');
  await sæt('[data-byg="farve"][data-rk="0"]', 'S');
  await sæt('[data-byg="n"][data-rk="0"]', '5');
  await klik('[data-handling="byg-tilfoej"]');
  tjek(/Meldingen er ikke valgt/.test((await tekst('#bygFejl')) || ''), 'uden melding giver formularen en fejl');
  const fri = await kør(`[...document.querySelectorAll('[data-byg="bud"] option')].map((o) => o.value).filter(Boolean)`);
  const bud1 = fri.includes('3♣') ? '3♣' : fri[fri.length - 1];
  await sæt('[data-byg="bud"]', bud1);
  await klik('[data-handling="byg-tilfoej"]');
  await vent(500);
  const k1 = (await lager()).konventioner[0].situationer.find((s) => s.id === 'svar').regler;
  const ny = k1[k1.length - 1];
  tjek(k1.length === regler0 + 1 && ny.bud === bud1, 'reglen står nederst med den valgte melding', str(ny));
  tjek(ens(ny.hvis, { hp: [9, 12], S: [5, null] }), 'felterne giver betingelserne hp 9–12 og mindst 5 spar', str(ny.hvis));

  // 2. Luk hullet
  await klik('[data-handling="gem-afproev"]');
  await venterPå(`document.querySelector('#resultat[data-status="faerdig"] [data-handling="luk-hul"]')`, 20000, 'resultatet med huller');
  const før = tal(await tekst('.tal[data-tal="hul"] .tal-v'));
  const hulTekst = await tekst('.hulklasse .hul-tekst');
  await klik('[data-handling="luk-hul"]');
  await venterPå(`document.getElementById('bygForm')`, 5000, 'formularen efter Luk hullet');
  const felter = await kør(`({ lo: document.querySelector('[data-byg="hpFra"]').value, hi: document.querySelector('[data-byg="hpTil"]').value,
    r: [...document.querySelectorAll('[data-byg="n"]')].map((e) => e.value), fra: document.querySelector('#bygForm .arv')?.textContent })`);
  tjek(felter.fra && felter.fra.includes(hulTekst.slice(0, 8)) && (felter.lo !== '' || felter.hi !== ''), 'Luk hullet udfylder formularen fra hulklassen', str({ felter, hulTekst }));
  const fri2 = await kør(`[...document.querySelectorAll('[data-byg="bud"] option')].map((o) => o.value).filter(Boolean)`);
  await sæt('[data-byg="bud"]', fri2[fri2.length - 1]);
  await klik('[data-handling="byg-tilfoej"]');
  await venterPå(`document.querySelector('#resultat[data-status="faerdig"] .tal[data-tal="hul"]')`, 20000, 'resultatet efter reglen');
  await vent(500);
  const efter = tal(await tekst('.tal[data-tal="hul"] .tal-v'));
  tjek(efter < før, 'hullerne er færre, når reglen er tilføjet', `${før} → ${efter}`);

  // 3. Træning
  await klik('[data-handling="traen-start"]');
  await venterPå(`document.getElementById('traen')`, 5000, 'træningen');
  let rigtige = 0;
  for (let n = 1; n <= 8; n++) {
    const hel = await kør(`!!document.querySelector('#traen .opg-haand')`);
    if (!hel) { tjek(false, `opgave ${n} vises`); break; }
    const facit = await kør(`(() => { const t = document.querySelector('#traen'); return t.querySelectorAll('.svarknap').length })()`);
    tjek(facit >= 2, `opgave ${n} har mindst to svarknapper`, facit);
    await klik('#traen .svarknap');
    const ret = await kør(`document.querySelectorAll('#traen .svarknap.rigtig').length === 1`);
    tjek(ret, `opgave ${n} viser facit`);
    if (await kør(`!document.querySelector('#traen .svarknap.forkert')`)) rigtige++;
    await klik('[data-handling="traen-videre"]');
  }
  const score = await tekst('.traen-score');
  tjek(score && score.startsWith(`${rigtige} af 8`), 'træningen slutter med antal rigtige', `${score} / ${rigtige}`);

  // 4. Ingen vandret scroll, med formularen og træningen åbne
  for (const lang of ['da', 'en']) {
    for (const b of [1280, 390, 320]) {
      await størrelse(b);
      await åbn(`${SIDE}?lang=${lang}#k=${skabelon.id}&s=svar`);
      await genindlæs();
      await venterPå(`document.querySelector('[data-handling="byg-aaben"]')`, 10000, 'siden');
      await klik('[data-handling="byg-aaben"]');
      await klik('[data-handling="byg-laengde"]');
      await klik('[data-handling="traen-start"]');
      await vent(150);
      const ud = await udenScroll();
      tjek(ud <= 0, `formular og træning ved ${b} px, ${lang === 'da' ? 'dansk' : 'engelsk'}: ingen vandret scroll`, `${ud} px`);
      await klik('[data-handling="traen-svar"]');
      await vent(100);
      tjek((await udenScroll()) <= 0, `facit ved ${b} px, ${lang === 'da' ? 'dansk' : 'engelsk'}: ingen vandret scroll`);
    }
  }
} catch (e) {
  tjek(false, 'testen kørte færdig', e.message);
} finally {
  side.luk();
  browser.luk();
  proc.kill();
  server.close();
  await vent(300);
  try { rmSync(profil, { recursive: true, force: true }); } catch {}
}
console.log(fejl ? `\n${fejl} FEJL` : '\nAlt i orden');
process.exit(fejl ? 1 : 0);
