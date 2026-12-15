// Accepttest 8 i SPEC-mine-konventioner.md: siden mine-konventioner.html i Chrome uden vindue, fra en lokal webserver
// som de andre .mjs-tjek. Testen bruger en ny browserprofil, så localStorage er tomt ved første besøg.
//
//   node tools/tjek_mine_konventioner_side.mjs
//
// 1. Info-boksen er åben ved første besøg og lukket efter en genindlæsning, når den er lukket (Franks valg 13).
// 2. Kortet på index.html og linket på makkeraftaler.html fører til siden (Franks valg 12).
// 3. "Kopiér fra konventionskort" med stayman giver kortets situationer (situation og fortsaettelser) og meldinger
//    (bud og viser), uden betingelser.
// 4. Betingelserne sættes på med mærkerne (+ hp, + længde, + én af farverne, + jævn), "Uden for" og forudsætningen, og
//    "Gem og afprøv" viser huljægerens resultat: tallene er dem, assets/mine/huljaeger.js giver i Node for den gemte
//    konvention. Siden låses ikke undervejs (ingen opgave over 200 ms), og layoutet er som mock-up'en (Franks valg 14).
// 5. En genindlæsning beholder konventionen.
// 6. "Gem som fil" og "Hent fra fil" giver samme JSON; samme id igen spørger, og "Erstat" giver det samme.
// 7. Et system med fixtures stayman-54.json og egen-transfer.json kan oprettes og afprøves; tallene og overlappene er
//    afproevSystem's, og når rækkefølgen byttes om, vinder den anden konvention.
// 8. Ingen vandret scroll ved 320, 390 og 1280 px, åben og lukket, på dansk og engelsk (oversigten, editoren med
//    resultatet og systemet).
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

/** Hent fra fil: filen lægges i sidens <input type="file" id="hentFil">. */
async function hentFil(sti) {
  const { result: { root } } = await send('DOM.getDocument', { depth: 0 });
  const { result } = await send('DOM.querySelector', { nodeId: root.nodeId, selector: '#hentFil' });
  if (!result?.nodeId) throw new Error('fandt ikke #hentFil');
  await send('DOM.setFileInputFiles', { files: [sti], nodeId: result.nodeId });
  await vent(400);
}

/** Gem som fil: knappen klikkes, og filen læses fra hentemappen. */
async function gemFil(sel, navn) {
  for (const f of readdirSync(hentet)) rmSync(join(hentet, f), { force: true });
  await musKlik(sel);
  const fil = join(hentet, navn);
  for (let i = 0; i < 100; i++) {
    if (existsSync(fil) && !readdirSync(hentet).some((f) => f.endsWith('.crdownload'))) {
      await vent(100);
      return readFileSync(fil, 'utf8');
    }
    await vent(100);
  }
  throw new Error(`${navn} blev ikke hentet (filer: ${readdirSync(hentet).join(', ') || 'ingen'})`);
}

/** Åbner regel j i den viste situation, hvis den er lukket. */
async function åbnRegel(j) {
  const r = `.regel[data-regel="${j}"]`;
  if ((await kør(`document.querySelector(${str(`${r} .regel-aaben`)})?.getAttribute('aria-expanded')`)) !== 'true') await klik(`${r} .regel-aaben`);
  await venterPå(`!!document.querySelector(${str(`${r} .led-knapper[data-niveau="1"]`)})`, 3000, `regel ${j} åben`);
}

/** Tilføjer et led med en knap og udfylder formularen: felter er [vælger i .led-form, værdi]. */
async function led(omraade, niveau, navn, felter) {
  await klik(`${omraade} .led-knapper[data-niveau="${niveau}"] button[data-led="${navn}"]`);
  await venterPå(`!!document.querySelector(${str(`${omraade} .led-form`)})`, 3000, `formularen til ${navn}`);
  for (const [felt, v] of felter) await sæt(`${omraade} .led-form ${felt}`, v);
}

/** Resultatet af huljægeren i siden, når det er færdigt. */
async function ventResultat(ms = 60000) {
  await venterPå(`document.querySelector('#resultat')?.dataset.status === 'faerdig'`, ms, 'huljægerens resultat');
}

/** Sammenligner én situations resultat i siden med resultatet fra Node. */
async function sammenlignResultat(omraade, r, hvor, lang = 'da') {
  const tal = await kør(`(() => { const o = document.querySelector(${str(omraade)}); if (!o) return null;
    const v = (s) => o.querySelector(s)?.textContent.replace(/\\s+/g, ' ').trim() ?? null;
    return { melding: v('.tal[data-tal="melding"] .tal-v'), hul: v('.tal[data-tal="hul"] .tal-v'), udenFor: v('.tal[data-tal="udenFor"] .tal-v'),
      antal: v('.res-antal'), regler: [...o.querySelectorAll('.fordeling-rk')].map((e) => [Number(e.dataset.regel), e.querySelector('.pct')?.textContent.trim()]),
      hul0: v('.hulklasse[data-i="0"] .hul-tekst'),
      overlap: [...o.querySelectorAll('.overlap')].map((e) => ({ par: e.dataset.par, vinder: e.querySelector('.overlap-vinder')?.textContent.trim(),
        taber: e.querySelector('.overlap-taber')?.textContent.trim(), pct: e.querySelector('.pct')?.textContent.trim() })) }; })()`);
  if (!tjek(tal !== null, `${hvor}: resultatet vises`, omraade)) return;
  const ned = (s) => s?.replace(/\u00a0/g, ' ');
  const nbsp = (x) => ned(pct(x, lang));
  tjek(ned(tal.melding) === nbsp(r.daekning.melding) && ned(tal.hul) === nbsp(r.daekning.hul) && ned(tal.udenFor) === nbsp(r.daekning.udenFor),
    `${hvor}: dækningen er huljægerens`, str({ side: [tal.melding, tal.hul, tal.udenFor], node: [pct(r.daekning.melding, lang), pct(r.daekning.hul, lang), pct(r.daekning.udenFor, lang)] }));
  const antal = r.antal.toLocaleString(lang === 'da' ? 'da-DK' : 'en-GB');
  tjek(tal.antal?.includes(antal), `${hvor}: antallet af hænder (${antal})`, tal.antal);
  const ventet = r.regler.map((x, i) => [i, nbsp(x.andel)]);
  tjek(str(tal.regler.map(([i, p]) => [i, ned(p)])) === str(ventet), `${hvor}: hænder pr. regel`, str({ side: tal.regler, node: ventet }));
  if (r.hulklasser.length) {
    const t = lang === 'da' ? r.hulklasser[0].tekst : r.hulklasser[0].tekstEn;
    tjek(tal.hul0 === t, `${hvor}: den største hulklasse`, str({ side: tal.hul0, node: t }));
  }
  const synlige = r.overlap.filter((o) => !o.bevidst);
  const ventOverlap = synlige.map((o) => ({ par: `${o.regler[0]}-${o.regler[1]}`, pct: nbsp(o.andel) }));
  tjek(str(tal.overlap.map((o) => ({ par: o.par, pct: ned(o.pct) }))) === str(ventOverlap), `${hvor}: overlappene`, str({ side: tal.overlap, node: ventOverlap }));
  return tal;
}

try {
  await send('Page.enable');
  await send('DOM.enable');
  await send('Runtime.enable');
  await browser.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: hentet, eventsEnabled: true });
  await størrelse(1280);

  // 1. Info-boksen ved første besøg.
  await åbn(SIDE);
  tjek(await tekst('h1') === 'Konventionsbygger', 'Siden hedder Konventionsbygger', await tekst('h1'));
  tjek(await kør(`!!document.querySelector('.eyebrow a[href="index.html"]') && document.querySelector('.eyebrow').textContent.includes('Konventionstræner') && document.querySelector('.eyebrow').textContent.includes('Konventionsbygger')`),
    'Brødkrummen er Konventionstræner › Konventionsbygger', await tekst('.eyebrow'));
  tjek(await kør(`document.querySelector('details#info')?.open === true`), 'Info-boksen er åben ved første besøg');
  tjek(await kør(`document.querySelector('details#info li') !== null && document.querySelectorAll('details#info ol > li').length === 5`), 'Info-boksen har fem punkter');
  await klik('details#info > summary');
  tjek(await kør(`document.querySelector('details#info').open === false`), 'Info-boksen kan lukkes');
  await vent(200);
  await genindlæs();
  tjek(await kør(`document.querySelector('details#info')?.open === false`), 'Info-boksen er lukket efter en genindlæsning, når den er lukket');

  // 2. Indgangen.
  for (const [fra, hvad] of [['index.html', 'Kortet på forsiden'], ['makkeraftaler.html', 'Linket på Mine makkeraftaler']]) {
    await åbn(fra);
    const ok = await kør(`!!document.querySelector('a[href="${SIDE}"]')`);
    if (tjek(ok, `${hvad} findes (a[href="${SIDE}"])`)) {
      await klik(`a[href="${SIDE}"]`);
      await vent(300);
      await klar();
      await venterPå(`document.documentElement.dataset.mine === 'klar'`, 10000, 'siden efter klikket');
      tjek(await kør(`location.pathname.endsWith('/${SIDE}')`) && await tekst('h1') === 'Konventionsbygger', `${hvad} fører til siden`, await kør('location.href'));
    }
  }
  await åbn('index.html');
  tjek(await kør(`(() => { const a = document.querySelector('a[href="${SIDE}"]'); return !!a && a.textContent.includes('Konventionsbygger') && a.getBoundingClientRect().height > 60; })()`),
    'Forsiden har et kort (ikke kun et link) til Konventionsbygger');

  // 3. Kopiér fra konventionskort: stayman.
  await åbn(SIDE);
  await klik('#kopierKort');
  await venterPå(`!!document.querySelector('#kortValg option[value="stayman"]')`, 15000, 'konventionskortene i #kortValg');
  await sæt('#kortValg', 'stayman');
  await klik('#kortKopier');
  await venterPå(`document.documentElement.dataset.visning === 'konvention'`, 10000, 'editoren efter kopien');
  const kort = JSON.parse(readFileSync(join(ROD, 'data/kort/stayman.json'), 'utf8'));
  const kortSit = [{ auction: kort.situation.auction, meldinger: kort.meldinger }, ...kort.fortsaettelser];
  let st = await lager();
  const k0 = st?.konventioner?.[0];
  tjek(st?.konventioner?.length === 1 && k0?.kilde?.kort === 'stayman' && k0?.skabelon === 'minekonv/1', 'Kopien er gemt med kilde.kort = stayman', str(st)?.slice(0, 200));
  tjek(k0 && str(k0.situationer.map((s) => s.auction)) === str(kortSit.map((s) => s.auction)), 'Kopien har kortets situationer (situation og fortsaettelser)', str(k0?.situationer.map((s) => s.auction)));
  tjek(k0 && str(k0.situationer.map((s) => s.regler.map((r) => [r.bud, r.viser]))) === str(kortSit.map((s) => s.meldinger.map((m) => [m.bud, m.viser]))),
    'Kopien har kortets meldinger med bud og viser', str(k0?.situationer.map((s) => s.regler.map((r) => r.bud))));
  tjek(k0 && k0.situationer.every((s) => s.regler.every((r) => r.hvis == null)), 'Reglerne har ingen betingelser');
  tjek(k0 && format && format.valider(k0).length === 0, 'Kopien validerer', str(k0 && format?.valider(k0)));
  const sid = k0.situationer.map((s) => s.id);
  tjek(await kør(`document.querySelectorAll('a.sit[data-sit]').length`) === 2, 'Editoren viser de to situationer');
  tjek(str(await kør(`[...document.querySelectorAll('.regel .regel-bud')].map((e) => e.textContent.trim())`)) === str(kort.meldinger.map((m) => m.bud)),
    'Editoren viser meldingerne i den første situation');
  tjek(await kør(`!!document.querySelector('details#infoEditor') && document.querySelector('details#infoEditor').open === false`), 'Editorens info-boks er lukket fra start');
  tjek(await kør(`document.querySelectorAll('.regel .betingelse.mangler').length`) === 4, 'Regler uden betingelser står som "mangler betingelser"');

  // 4. Betingelser med mærkerne og Gem og afprøv.
  const r0 = '.regel[data-regel="0"]';
  const r1 = '.regel[data-regel="1"]';
  const r2 = '.regel[data-regel="2"]';
  const r3 = '.regel[data-regel="3"]';
  await åbnRegel(0);
  await led(r0, 1, 'hp', [['[data-felt="min"]', ''], ['[data-felt="max"]', 7]]);
  await åbnRegel(1);
  await led(r1, 1, 'hp', [['[data-felt="min"]', 8], ['[data-felt="max"]', '']]);
  await led(r1, 1, 'enAf', [['input[data-farve="S"]', true], ['input[data-farve="H"]', true], ['input[data-farve="D"]', false], ['input[data-farve="C"]', false], ['[data-felt="min"]', 4], ['[data-felt="max"]', 4]]);
  await åbnRegel(2);
  await led(r2, 1, 'hp', [['[data-felt="min"]', 8], ['[data-felt="max"]', 9]]);
  await led(r2, 1, 'jaevn', [['[data-felt="jaevn"]', 'true']]);
  await åbnRegel(3);
  await led(r3, 1, 'hp', [['[data-felt="min"]', 10], ['[data-felt="max"]', 15]]);
  await led(r3, 1, 'jaevn', [['[data-felt="jaevn"]', 'true']]);
  const uf = '[data-del="udenfor"]';
  await klik(`${uf} [data-handling="ny-alt"]`);
  await led(uf, 2, 'laengde', [['[data-felt="farve"]', 'S'], ['[data-felt="min"]', 5], ['[data-felt="max"]', '']]);
  await klik(`${uf} [data-handling="ny-alt"]`);
  await led(uf, 2, 'laengde', [['[data-felt="farve"]', 'H'], ['[data-felt="min"]', 5], ['[data-felt="max"]', '']]);
  // Åbners svar: forudsætningen og reglerne som skabelonen.
  await klik(`a.sit[data-sit="${sid[1]}"]`);
  await venterPå(`!!document.querySelector('[data-situation="${sid[1]}"]')`, 5000, 'den anden situation');
  const fu = '[data-del="forudsaetning"]';
  await klik(`${fu} [data-handling="vis-led"]`);
  await led(fu, 1, 'hp', [['[data-felt="min"]', 15], ['[data-felt="max"]', 17]]);
  await led(fu, 1, 'jaevn', [['[data-felt="jaevn"]', 'true']]);
  await åbnRegel(0);
  await led(r0, 1, 'laengde', [['[data-felt="farve"]', 'H'], ['[data-felt="min"]', ''], ['[data-felt="max"]', 3]]);
  await led(r0, 1, 'laengde', [['[data-felt="farve"]', 'S'], ['[data-felt="min"]', ''], ['[data-felt="max"]', 3]]);
  await åbnRegel(1);
  await led(r1, 1, 'laengde', [['[data-felt="farve"]', 'H'], ['[data-felt="min"]', 4], ['[data-felt="max"]', '']]);
  await åbnRegel(2);
  await led(r2, 1, 'laengde', [['[data-felt="farve"]', 'S'], ['[data-felt="min"]', 4], ['[data-felt="max"]', '']]);
  await led(r2, 1, 'laengde', [['[data-felt="farve"]', 'H'], ['[data-felt="min"]', ''], ['[data-felt="max"]', 3]]);
  tjek(await kør(`[...document.querySelectorAll('.regel')].every((e) => !e.textContent.includes('%'))`), 'Ingen procenter i editoren (Franks valg 14)');
  await klik(`a.sit[data-sit="${sid[0]}"]`);
  await venterPå(`!!document.querySelector('[data-situation="${sid[0]}"]')`, 5000, 'den første situation');

  // Lange opgaver (over 50 ms) måles, mens huljægeren arbejder.
  await kør(`window.__lange = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lange.push(Math.round(e.duration)); }).observe({ type: 'longtask', buffered: false }); true`);
  await klik('#gemAfproev');
  await ventResultat();
  const lange = await kør('window.__lange');
  tjek(Math.max(0, ...lange) < 200, 'Huljægeren låser ikke siden (ingen opgave over 200 ms)', str(lange));
  st = await lager();
  const k1 = st.konventioner[0];
  const [sv, ab] = k1.situationer;
  tjek(ens(sv.regler.map((r) => r.hvis), [{ hp: [null, 7] }, { hp: [8, null], enAf: { farver: ['H', 'S'], laengde: [4, 4] } }, { hp: [8, 9], jaevn: true }, { hp: [10, 15], jaevn: true }]),
    'Betingelserne i svaret er gemt', str(sv.regler.map((r) => r.hvis)));
  tjek(ens(sv.udenFor, { enten: [{ S: [5, null] }, { H: [5, null] }] }), '"Uden for" i svaret er gemt', str(sv.udenFor));
  tjek(ens(ab.forudsaetning, { hp: [15, 17], jaevn: true }), 'Forudsætningen i åbners svar er gemt', str(ab.forudsaetning));
  tjek(ens(ab.regler.map((r) => r.hvis), [{ H: [null, 3], S: [null, 3] }, { H: [4, null] }, { S: [4, null], H: [null, 3] }]), 'Betingelserne i åbners svar er gemt', str(ab.regler.map((r) => r.hvis)));
  if (huljaeger) {
    const res = await huljaeger.afproev(k1);
    for (const r of res.situationer) {
      await kør(`(() => { const d = document.querySelector('.res-sit[data-sit="${r.id}"]'); if (d && d.tagName === 'DETAILS') d.open = true; return true; })()`);
      await sammenlignResultat(`.res-sit[data-sit="${r.id}"]`, r, `Gem og afprøv, ${r.id}`);
    }
    const ab2 = res.situationer[1];
    tjek(ab2.graenseNaaet && (await tekst(`.res-sit[data-sit="${ab2.id}"] .res-antal`))?.includes('snæver'), 'Åbners svar siger, at forudsætningen er snæver', await tekst(`.res-sit[data-sit="${ab2.id}"] .res-antal`));
  }
  // Layoutet som mock-up'en: situationerne til venstre (over editoren på en smal skærm) og resultatet under editoren.
  const lay = async () => kør(`(() => { const k = (s) => document.querySelector(s)?.getBoundingClientRect(); const l = k('.sit-liste'), e = k('.sit-ret'), r = k('#resultat');
    return l && e && r ? { venstre: l.right <= e.left + 1 && l.top < e.bottom, over: l.bottom <= e.top + 1, under: r.top >= e.bottom - 1 } : null; })()`);
  let l = await lay();
  tjek(l?.venstre && l?.under, 'Ved 1280 px står situationerne til venstre og resultatet under editoren', str(l));
  await størrelse(390);
  await vent(200);
  l = await lay();
  tjek(l?.over && l?.under, 'Ved 390 px står situationerne over editoren og resultatet under den', str(l));
  await størrelse(1280);

  // 5. Genindlæsning.
  const før = await kør(`localStorage.getItem(${str(LAGER)})`);
  await genindlæs();
  tjek(await kør(`localStorage.getItem(${str(LAGER)})`) === før, 'En genindlæsning beholder konventionen i lageret');
  tjek(await kør(`document.documentElement.dataset.visning`) === 'konvention' && await tekst('h1') === k1.navn, 'En genindlæsning viser den samme konvention', await tekst('h1'));
  tjek(await kør(`[...document.querySelectorAll('.regel[data-regel="1"] .betingelse')].some((e) => e.textContent.includes('8+ hp'))`), 'Betingelserne står som mærker efter genindlæsningen', await tekst('.regel[data-regel="1"]'));

  // 6. Gem som fil og Hent fra fil.
  await vis('', 'oversigt');
  const fil1 = await gemFil('#gemFil', 'mine-konventioner.json');
  st = await lager();
  tjek(ens(JSON.parse(fil1), st), 'Gem som fil giver lagerets JSON', fil1.slice(0, 200));
  const filSti = join(profil, 'gemt.json');
  writeFileSync(filSti, fil1);
  await kør(`localStorage.removeItem(${str(LAGER)}); true`);
  await genindlæs();
  tjek(await kør(`document.querySelectorAll('a.mk-kort[data-konvention]').length`) === 0, 'Oversigten er tom uden lager');
  await hentFil(filSti);
  await venterPå(`document.querySelectorAll('a.mk-kort[data-konvention]').length === 1`, 5000, 'konventionen efter Hent fra fil');
  tjek(ens(await lager(), JSON.parse(fil1)), 'Hent fra fil giver samme JSON');
  await hentFil(filSti);
  const spurgt = await venterPå(`document.querySelector('dialog#spoerg')?.open === true`, 5000, 'spørgsmålet ved samme id').catch(() => false);
  tjek(spurgt, 'Hent fra fil spørger ved samme id');
  if (spurgt) await klik('dialog#spoerg [data-svar="erstat"]');
  await vent(300);
  tjek(ens(await lager(), JSON.parse(fil1)), '"Erstat" giver samme JSON');
  const fil2 = await gemFil('#gemFil', 'mine-konventioner.json');
  tjek(fil2 === fil1, 'Gem som fil igen giver samme JSON');
  tjek(dialoger.length === 0, 'Siden bruger ingen browserdialoger (alert/confirm)', str(dialoger));

  // 7. Et system.
  for (const f of ['stayman-54.json', 'egen-transfer.json']) await hentFil(join(ROD, 'tools/fixtures/mine', f));
  await venterPå(`document.querySelectorAll('a.mk-kort[data-konvention]').length === 3`, 5000, 'de to fixtures efter Hent fra fil');
  await klik('#nytSystem');
  await venterPå(`document.documentElement.dataset.visning === 'system'`, 5000, 'systemet');
  for (const id of ['egen-stayman-54', 'egen-transfer']) {
    await sæt('#tilfoejKonvention', id);
    await klik('#tilfoejKonventionKnap');
  }
  st = await lager();
  const sys = st.systemer?.[0];
  tjek(sys?.skabelon === 'minsystem/1' && str(sys?.konventioner) === str(['egen-stayman-54', 'egen-transfer']), 'Systemet er gemt med de to konventioner i rækkefølge', str(sys));
  tjek(sys && format && format.valider(sys).length === 0, 'Systemet validerer');
  const afprøvSystem = async (hvor) => {
    await klik('#afproevSystem');
    await ventResultat();
    st = await lager();
    const s = st.systemer[0];
    const res = await huljaeger.afproevSystem(s, st.konventioner);
    const i = res.situationer.findIndex((r) => str(r.auction) === str([['Makker', '1NT'], ['Modstander', 'Pas'], ['Dig', '?']]));
    const r = res.situationer[i];
    await kør(`(() => { const d = document.querySelector('.res-sit[data-gruppe="${i}"]'); if (d && d.tagName === 'DETAILS') d.open = true; return true; })()`);
    const tal = await sammenlignResultat(`.res-sit[data-gruppe="${i}"]`, r, hvor);
    const o = r.overlap.find((x) => ens([...x.bud].sort(), ['2♣', '2♥'].sort()));
    const vist = tal?.overlap.find((x) => x.par === `${o.regler[0]}-${o.regler[1]}`);
    return { o, vist, s };
  };
  if (huljaeger) {
    let { o, vist } = await afprøvSystem('Afprøv systemet');
    tjek(o && vist && vist.vinder.includes(o.konventioner[0]) && vist.taber.includes(o.konventioner[1]) && o.konventioner[0] === 'Stayman med 5-4',
      'Overlappet 2♣/2♥ nævner begge konventioner, og den øverste vinder', str({ o: o && { bud: o.bud, konventioner: o.konventioner }, vist }));
    await klik('.sys-konv[data-i="0"] [data-handling="flyt-ned"]');
    st = await lager();
    tjek(str(st.systemer[0].konventioner) === str(['egen-transfer', 'egen-stayman-54']), 'Rækkefølgen kan byttes om', str(st.systemer[0].konventioner));
    ({ o, vist } = await afprøvSystem('Afprøv systemet med rækkefølgen byttet om'));
    tjek(o && vist && o.konventioner[0] === 'Transfer' && vist.vinder.includes('Transfer'), 'Med rækkefølgen byttet om vinder den anden konvention', str({ o: o && o.konventioner, vist }));
  }
  const sysId = sys?.id;

  // 8. Ingen vandret scroll: først lukket (som siden åbner, med resultatet), derefter med alt åbent: info-boksene og
  // resultaterne foldet ud, valgene på oversigten, en regel med en betingelse og meldeboksen i editoren.
  const foldUd = async (åben) => kør(`(() => { document.querySelectorAll('details').forEach((d) => { d.open = ${åben}; }); return true; })()`);
  for (const lang of ['da', 'en']) {
    const visninger = [['oversigt', ''], ['konvention', `#k=${encodeURIComponent(k1.id)}&s=${encodeURIComponent(sid[0])}`], ['system', `#sys=${encodeURIComponent(sysId)}`]];
    for (const [navn, hash] of visninger) {
      await størrelse(1280);
      await åbn(`${SIDE}?lang=${lang}${hash}`);
      if (lang === 'en' && navn === 'oversigt') tjek(await tekst('h1') === 'Convention builder', 'Engelsk: siden hedder Convention builder', await tekst('h1'));
      if (navn === 'konvention') {
        await klik('#gemAfproev');
        await ventResultat();
      }
      if (navn === 'system') {
        await klik('#afproevSystem');
        await ventResultat();
      }
      for (const åben of [false, true]) {
        await foldUd(åben);
        if (åben && navn === 'oversigt') {
          await klik('#kopierKort');
          await venterPå(`!!document.querySelector('#kortValg option[value="stayman"]')`, 15000, 'konventionskortene');
          await klik('#kopierSkabelon');
        }
        if (åben && navn === 'konvention') {
          await åbnRegel(1);
          await klik('.regel[data-regel="1"] .betingelse[data-led="enAf"]');
          await klik('[data-handling="ret-forloeb"]');
          await foldUd(true);
          tjek(await kør(`document.querySelectorAll('.regel .regel, .regel .knapper .regel').length === 0 && document.querySelectorAll('.regler > .regel').length === document.querySelectorAll('.regel').length`),
            `Editoren med en åben regel: reglerne står ved siden af hinanden, ikke inden i hinanden (${lang})`);
        }
        for (const b of [1280, 390, 320]) {
          await størrelse(b, 800);
          await vent(150);
          const ud = await udenScroll();
          const hvem = ud > 0 ? await kør(`(() => { const w = document.documentElement.clientWidth; return [...document.querySelectorAll('body *')]
            .filter((e) => e.getBoundingClientRect().right > w + 0.5).slice(-4).map((e) => \`\${e.tagName.toLowerCase()}.\${e.className} "\${(e.textContent || '').trim().slice(0, 30)}"\`).join(' | '); })()`) : '';
          tjek(ud <= 0, `${navn} ved ${b} px, ${åben ? 'åben' : 'lukket'}, ${lang === 'da' ? 'dansk' : 'engelsk'}: ingen vandret scroll`, `${ud} px: ${hvem}`);
          if (navn === 'system') {
            // Listen "Konventioner i rækkefølge": navnet brækker kun mellem ordene, og knapperne står under navnet.
            const liste = await kør(`(() => [...document.querySelectorAll('.sys-konv')].map((r) => {
              const n = r.querySelector('.navn'); const nb = n.getBoundingClientRect();
              const ord = [];
              const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
              for (let x = w.nextNode(); x; x = w.nextNode()) {
                for (const m of x.data.matchAll(/\\S+/g)) { const g = document.createRange(); g.setStart(x, m.index); g.setEnd(x, m.index + m[0].length); if (g.getClientRects().length > 1) ord.push(m[0]); }
              }
              const knapper = [...r.querySelectorAll('.sys-knapper .rund')].map((k) => k.getBoundingClientRect());
              return { navn: n.textContent.trim(), ord, underNavn: knapper.length === 3 && knapper.every((k) => k.top >= nb.bottom - 1), ens: new Set(knapper.map((k) => Math.round(k.top))).size === 1 };
            }))()`);
            tjek(liste.length >= 2 && liste.every((x) => x.ord.length === 0), `system ved ${b} px, ${lang === 'da' ? 'dansk' : 'engelsk'}: navnene i listen brækker ikke midt i et ord`, str(liste.filter((x) => x.ord.length)));
            tjek(liste.every((x) => x.underNavn && x.ens), `system ved ${b} px, ${lang === 'da' ? 'dansk' : 'engelsk'}: knapperne står på en linje under navnet`, str(liste));
          }
        }
      }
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
