// Accepttest: sidefoden er ens på alle sider med afstande fra skalaen i docs/DESIGN.md. Under 1000 px er de fire grupper
// foldet sammen og åbnes med et tryk; fra 1000 px står de åbne som kolonner. Siderne vises fra en lokal webserver i Chrome uden vindue, eller med --live
// fra www.kontraktbridge.dk/konventionstraener/ (SPEC-tjek-live.md).
//
//   node tools/tjek_sidefod.mjs                    før fletning: tjekker siderne fra arbejdsmappen
//   node tools/tjek_sidefod.mjs --live             efter en udgivelse: tjekker siderne på sitet
//   node tools/tjek_sidefod.mjs --billeder=mappe   gemmer også sidefoden ved 1280 og 390 px (også med --live)
//
// Kræver Node 22+ og Chrome eller Edge.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROD = fileURLToPath(new URL('..', import.meta.url));
const BILLEDER = process.argv.find((a) => a.startsWith('--billeder='))?.slice('--billeder='.length);
const LIVE = process.argv.includes('--live');
const SITE = 'https://www.kontraktbridge.dk/konventionstraener/';
const SIDER = ['index.html', 'traener.html', 'multi-svar-traener.html', 'viden/index.html', 'grundsystemer/index.html', 'grundsystemer/forloeb.html', 'delkontrakten/index.html', 'makkeraftaler.html', 'modspilsaftaler.html', 'mine-konventioner.html', 'markering.html', 'meldebord/index.html', 'systembygger/index.html', 'viden/2-over-1.html'];
// Kortsiderne (kort/<id>.html, bygget af tools/byg_seo_kort.py) står på listen over sider og tjekkes med de andre.
const KORTSIDER = JSON.parse(readFileSync(join(ROD, 'tools', 'topbjaelke-sider.json'), 'utf8')).sider.filter((s) => s.genereret).map((s) => s.sti);
SIDER.push(...KORTSIDER);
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

const TYPER = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8' };
// Siderne: arbejdsmappen fra en lokal webserver eller, med --live, sitet.
const server = LIVE ? null : createServer((req, res) => {
  let sti = normalize(join(ROD, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (existsSync(sti) && statSync(sti).isDirectory()) sti = join(sti, 'index.html');
  if (!sti.startsWith(normalize(ROD)) || !existsSync(sti)) return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': TYPER[extname(sti)] || 'application/octet-stream' }).end(readFileSync(sti));
});
if (server) await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const UD = LIVE ? SITE : `http://127.0.0.1:${server.address().port}/`;
if (LIVE) console.log(`Siderne: ${SITE} (GitHub Pages kan være op til 10 minutter om at vise den nye udgave)`);

const vent = (ms) => new Promise((r) => setTimeout(r, ms));
let fejl = 0;
const tjek = (ok, navn, detalje = '') => {
  if (!ok) fejl++;
  console.log(`${ok ? 'ok  ' : 'FEJL'} ${navn}${!ok && detalje ? ` – ${detalje}` : ''}`);
};

const profil = mkdtempSync(join(tmpdir(), 'sidefod-'));
const port = 9300 + Math.floor(Math.random() * 500);
const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profil}`, '--no-first-run', '--hide-scrollbars', '--force-color-profile=srgb', '--lang=da-DK', 'about:blank'], { stdio: 'ignore' });
let targets;
for (let i = 0; i < 100 && !targets; i++) {
  try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch { await vent(200); }
}
const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((ok, nej) => { ws.onopen = ok; ws.onerror = nej; });
let id = 0;
const venter = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && venter.has(d.id)) { venter.get(d.id)(d); venter.delete(d.id); } };
const send = (method, params = {}) => new Promise((ok) => { const n = ++id; venter.set(n, ok); ws.send(JSON.stringify({ id: n, method, params })); });
const kør = async (expression) => {
  const d = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (d.result?.exceptionDetails) throw new Error(`${expression.slice(0, 80)}: ${d.result.exceptionDetails.exception?.description}`);
  return d.result?.result?.value;
};
await send('Page.enable');
const åbn = async (side, bredde, højde = 900) => {
  await send('Emulation.setDeviceMetricsOverride', { width: bredde, height: højde, deviceScaleFactor: 1, mobile: bredde < 600 });
  await send('Page.navigate', { url: UD + side });
  await vent(900);
  // Fra sitet kan en side være længere om at komme end de 900 ms, en side fra arbejdsmappen bruger.
  if (LIVE) for (let i = 0; i < 100 && (await kør('document.readyState')) !== 'complete'; i++) await vent(100);
  await kør('document.fonts.ready.then(() => true)');
};
const MÅL = `(() => {
  const f = document.querySelector('#sidefod .sf');
  const foldet = [...f.querySelectorAll('details')].map((d) => !d.open);
  const faner = [...f.querySelectorAll('summary')].map((s) => s.tabIndex);
  const lukket = Math.round(f.getBoundingClientRect().height);
  const greb = [...f.querySelectorAll('summary')].map((s) => Math.round(s.getBoundingClientRect().height));
  [...f.querySelectorAll('details')].forEach((d) => { d.open = true; });
  const t = (e) => e.textContent.replace(/\\s+/g, ' ').trim();
  const k = (e) => e.getBoundingClientRect();
  const cs = getComputedStyle(f);
  const logo = f.querySelector('.sf-logo');
  const links = [...f.querySelectorAll('nav a')];
  const knap = f.querySelector('a.sf-knap');
  const navn = f.querySelector('a.sf-navn');
  const titel = f.querySelector('h2');
  return {
    foldet, faner, greb, højde: lukket,
    kolonner: [...f.querySelectorAll('nav')].map((n) => ({ titel: t(n.querySelector('h2')), links: [...n.querySelectorAll('a')].map((a) => [t(a), a.getAttribute('href')]) })),
    polstring: [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft].join(' '),
    skrift: cs.fontSize + '/' + getComputedStyle(links[0]).lineHeight,
    hjørne: cs.borderTopLeftRadius,
    logo: [Math.round(k(logo).width), Math.round(k(logo).height)],
    rækker: links.map((a) => Math.round(k(a).height)),
    titel: getComputedStyle(titel).fontSize + '/' + getComputedStyle(titel).lineHeight,
    samme: Math.abs((k(knap).top + k(knap).height / 2) - (k(navn).top + k(navn).height / 2)) < 2,
    knapHøjde: Math.round(k(knap).height),
    knap: t(knap),
    legal: f.querySelector('.sf-legal').innerText.replace(/\\s+/g, ' ').trim(),
    ud: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    tekst: t(f),
  };
})()`;
// Den fælles liste fra data/topbjaelke.json (../SPEC-navigation-og-layout.md, Menuens og sidefodens indhold).
const FAELLES = JSON.parse(readFileSync(join(ROD, 'data', 'topbjaelke.json'), 'utf8'));
const KOLONNER = (lang) => [
  ...FAELLES.omraader.map((o) => ({ titel: o.navn[lang], links: FAELLES.traenere.filter((p) => p.omraade === o.id).map((p) => [p.navn[lang], p.href]) })),
  { titel: FAELLES.grupper.opslag.fod[lang], links: FAELLES.opslag.map((p) => [p.navn[lang], p.href]) },
];

try {
  for (const side of SIDER) {
    for (const bredde of [1280, 390]) {
      await åbn(side, bredde);
      const f = await kør(MÅL);
      const hvor = `${side} ved ${bredde} px`;
      tjek(JSON.stringify(f.kolonner) === JSON.stringify(KOLONNER('da')), `${hvor}: Trænere og Opslag i rigtig rækkefølge`, JSON.stringify(f.kolonner));
      tjek(f.skrift === '14px/20px' && f.titel === (bredde === 1280 ? '14px/20px' : '16px/24px') && f.hjørne === '24px', `${hvor}: tekst 14/20 px, titler ${bredde === 1280 ? '14/20' : '16/24'} px og hjørner 24 px`, JSON.stringify([f.skrift, f.titel, f.hjørne]));
      tjek(!/Aftaler og notater|Om mig\b(?! og kontakt)|Skriv til mig/.test(f.tekst), `${hvor}: Om mig, Kontakt og Aftaler og notater er væk`, f.tekst.slice(0, 120));
      if (bredde === 1280) {
        tjek(f.polstring === '24px 24px 24px 24px' && f.logo[0] === 32 && f.knapHøjde === 44, `${hvor}: polstring 24 px, logo 32 px og knappen 44 px`, JSON.stringify([f.polstring, f.logo, f.knapHøjde]));
        tjek(f.foldet.every((x) => !x) && f.faner.every((x) => x === -1), `${hvor}: grupperne står åbne og kan ikke foldes`, JSON.stringify([f.foldet, f.faner]));
        tjek(f.rækker.every((h) => h >= 44), `${hvor}: alle links har mindst 44 px rækkehøjde`, f.rækker.join());
      } else {
        tjek(f.polstring === '16px 16px 16px 16px' && f.logo[0] === 32, `${hvor}: polstring 16 px og logo 32 px`, JSON.stringify([f.polstring, f.logo]));
        tjek(f.samme && f.knapHøjde >= 44, `${hvor}: logo og knappen på én række, med en trykflade på 44 px`, JSON.stringify([f.samme, f.knapHøjde]));
        tjek(f.foldet.every((x) => x) && f.faner.every((x) => x === 0) && f.højde <= 356, `${hvor}: grupperne er foldet sammen, og sidefoden er højst 356 px`, JSON.stringify([f.foldet, f.faner, f.højde]));
        tjek(f.greb.every((h) => h >= 44) && f.rækker.every((h) => h >= 44), `${hvor}: grupper og links har mindst 44 px trykflade`, JSON.stringify([f.greb, f.rækker]));
      }
      tjek(f.legal === `© 2026–${new Date().getFullYear()} Frank Pedersen. Alle rettigheder forbeholdes` && f.knap === 'Om mig og kontakt', `${hvor}: ©-linjen og knappen`, JSON.stringify([f.legal, f.knap]));
      tjek(f.ud <= 0, `${hvor}: intet stikker ud`, `${f.ud} px`);
    }
    await åbn(side, 320, 700);
    const ud = await kør('document.documentElement.scrollWidth - document.documentElement.clientWidth');
    tjek(ud <= 0, `${side} ved 320 px: intet stikker ud`, `${ud} px`);
  }

  // Knappen står inden for sidefodens polstring ved de smalle bredder og på begge sprog; teksten må brække.
  // "Stikker ud" måles mod clientWidth: i mobilvisning vokser innerWidth med det, der stikker ud, så tjekket aldrig ville fejle.
  for (const [lang, sprog] of [['da', 'dansk'], ['en', 'engelsk']]) {
    for (const bredde of [390, 360, 320]) {
      await åbn(`index.html?lang=${lang}`, bredde);
      const ud = await kør(`(() => { const f = document.querySelector('#sidefod .sf'); const r = f.getBoundingClientRect().right - parseFloat(getComputedStyle(f).paddingRight); return Math.round(f.querySelector('a.sf-knap').getBoundingClientRect().right - r); })()`);
      tjek(ud <= 0, `Knappen ved ${bredde} px på ${sprog}: inden for polstringen`, `${ud} px`);
    }
  }

  // Engelsk.
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `${UD}index.html?lang=en` });
  await vent(900);
  if (LIVE) for (let i = 0; i < 100 && (await kør('document.readyState')) !== 'complete'; i++) await vent(100);
  const en = await kør(MÅL);
  tjek(JSON.stringify(en.kolonner) === JSON.stringify(KOLONNER('en')), 'Engelsk: kolonnerne', JSON.stringify(en.kolonner));
  tjek(/All rights reserved/.test(en.tekst) && en.knap === 'About me and contact', 'Engelsk: ©-linjen og knappen', en.tekst.slice(0, 120));

  // Skærmbillederne: kun sidefoden.
  if (BILLEDER) {
    mkdirSync(BILLEDER, { recursive: true });
    for (const [lang, navn] of [['da', ''], ['en', '-en']]) for (const bredde of [1280, 390]) {
      await åbn(`index.html?lang=${lang}`, bredde);
      const r = await kør(`(() => { const e = document.querySelector('#sidefod'); const k = e.getBoundingClientRect(); return { x: 0, y: k.top + scrollY - 16, width: innerWidth, height: k.height + 32, scale: 1 }; })()`);
      const b = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: r });
      writeFileSync(join(BILLEDER, `${bredde}-konventionstraener-sidefod${navn}.png`), Buffer.from(b.result.data, 'base64'));
    }
  }
} catch (e) {
  tjek(false, 'testen kørte færdig', e.message);
} finally {
  proc.kill();
  server?.close();
  try { rmSync(profil, { recursive: true, force: true }); } catch {}
}
console.log(fejl ? `\n${fejl} FEJL` : '\nAlt i orden');
process.exit(fejl ? 1 : 0);
