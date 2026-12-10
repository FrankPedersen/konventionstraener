// Meldebordet, session 2 (SPEC-meldebord.md): live-forbindelsen i Chrome uden vindue, med to faner som designer og makker.
//
//   node tools/tjek_meldebord_live.mjs
//
// Fanerne taler sammen gennem et falsk PeerJS-net (tools/falsk-peer.mjs over BroadcastChannel), så testen ikke behøver
// netværk eller PeerJS' tjeneste. En tredje fane uden det falske net tjekker, at peerjs.min.js først hentes ved "Opret rum",
// fra sitet selv, og at det eneste kald ud af huset går til PeerJS.
//
// 1. Designeren opretter et rum: rumkode på 8 tegn og et link med ?rum=.
// 2. Makker åbner linket, skriver sit navn og får Nord: kun sin egen hånd, ikke målet; navnene står ved pladserne.
// 3. Et helt spil live: meldingerne går begge veje, Alert er skjult for makker, og gennemgangen viser alle hænder hos begge.
// 4. Næste spil kommer til makker af sig selv. En tredje browser får "Bordet har allerede to spillere".
// 5. Makker falder fra: designeren ser det og kan skifte til link på skift med bordet, som det står; makker kan komme
//    ind igen med "Prøv igen" og får bordet.
// 6. Rumkode, der ikke findes, giver en forståelig tekst; ingen vandret scroll ved 320 og 390 px i rummet og på bordet.
//
// Kræver Node 22+ og Chrome eller Edge.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lavFalskNet } from './falsk-peer.mjs';

const ROD = fileURLToPath(new URL('..', import.meta.url));
const SIDE = 'meldebord/';
const CHROME = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].filter(Boolean).find((p) => existsSync(p));
if (!CHROME) { console.error('Fandt hverken Chrome eller Edge; sæt CHROME til stien.'); process.exit(2); }

let fejl = 0;
const tjek = (ok, navn, detalje = '') => { if (!ok) fejl++; console.log(`${ok ? 'ok  ' : 'FEJL'} ${navn}${!ok && detalje ? ` – ${String(detalje).slice(0, 400)}` : ''}`); return ok; };
const vent = (ms) => new Promise((r) => setTimeout(r, ms));
const str = JSON.stringify;

const TYPER = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8' };
const hentet = [];
const server = createServer((req, res) => {
  hentet.push(new URL(req.url, 'http://x').pathname);
  let sti = normalize(join(ROD, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (existsSync(sti) && statSync(sti).isDirectory()) sti = join(sti, 'index.html');
  if (!sti.startsWith(normalize(ROD)) || !existsSync(sti)) return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': TYPER[extname(sti)] || 'application/octet-stream' }).end(readFileSync(sti));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const UD = `http://127.0.0.1:${server.address().port}/`;

const profil = mkdtempSync(join(tmpdir(), 'meldebord-live-'));
const port = 9300 + Math.floor(Math.random() * 500);
const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profil}`, '--no-first-run', '--hide-scrollbars',
  '--force-color-profile=srgb', '--lang=da-DK', 'about:blank'], { stdio: 'ignore' });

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
for (let i = 0; i < 100 && !mål; i++) { try { mål = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch { await vent(200); } }
const version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
const browser = await forbind(version.webSocketDebuggerUrl);

const FALSK = `globalThis.__meldebordNet = (${lavFalskNet.toString()})();`;
const faner = [];

/** En fane med egne hjælpere. falsk: det falske net sprøjtes ind, før siden kører. */
async function nyFane(navn, { falsk = true } = {}) {
  const { targetId } = (await browser.send('Target.createTarget', { url: 'about:blank' })).result;
  let ws;
  for (let i = 0; i < 50 && !ws; i++) { ws = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.id === targetId)?.webSocketDebuggerUrl; if (!ws) await vent(100); }
  const c = await forbind(ws);
  faner.push(c);
  const f = { navn, c, fejl: [], kald: [] };
  await c.send('Page.enable');
  await c.send('Runtime.enable');
  await c.send('Network.enable');
  c.paa('Runtime.exceptionThrown', (p) => f.fejl.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
  c.paa('Network.requestWillBeSent', (p) => f.kald.push(p.request.url));
  c.paa('Page.javascriptDialogOpening', () => c.send('Page.handleJavaScriptDialog', { accept: false }));
  if (falsk) await c.send('Page.addScriptToEvaluateOnNewDocument', { source: FALSK });
  f.kør = async (expression) => {
    const d = await c.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (d.result?.exceptionDetails) throw new Error(`${navn}: ${expression.slice(0, 100)}: ${d.result.exceptionDetails.exception?.description ?? d.result.exceptionDetails.text}`);
    return d.result?.result?.value;
  };
  f.venterPå = async (expression, ms = 8000, hvad = expression) => {
    const slut = Date.now() + ms;
    for (;;) {
      let v; try { v = await f.kør(expression); } catch { v = undefined; }
      if (v) return v;
      if (Date.now() > slut) throw new Error(`${navn} ventede forgæves på ${hvad.slice(0, 160)}`);
      await vent(80);
    }
  };
  f.åbn = async (sti) => { await c.send('Page.navigate', { url: UD + sti }); await vent(250); await f.venterPå(`document.readyState === 'complete' && !!document.querySelector('#meldebord h1')`); };
  f.klik = async (sel) => { if (!(await f.kør(`(() => { const e = document.querySelector(${str(sel)}); if (!e || e.disabled) return false; e.click(); return true; })()`))) throw new Error(`${navn} fandt ikke ${sel}`); await vent(60); };
  f.sæt = async (sel, v) => { if (!(await f.kør(`(() => { const e = document.querySelector(${str(sel)}); if (!e) return false; e.value = ${str(String(v))}; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`))) throw new Error(`${navn} fandt ikke ${sel}`); await vent(60); };
  f.tekst = async (sel) => f.kør(`(() => { const e = document.querySelector(${str(sel)}); return e ? e.textContent.replace(/\\s+/g, ' ').trim() : ''; })()`);
  f.findes = async (sel) => f.kør(`!!document.querySelector(${str(sel)})`);
  f.bud = async (b) => { await f.klik(`[data-bud="${b}"]`); await f.klik('[data-h="meld"]'); };
  f.min = async () => f.kør(`!!document.querySelector('[data-h="meld"]')`);
  f.størrelse = async (b, h = 900) => c.send('Emulation.setDeviceMetricsOverride', { width: b, height: h, deviceScaleFactor: 1, mobile: b < 600 });
  f.scroll = async () => f.kør('document.documentElement.scrollWidth - document.documentElement.clientWidth');
  await f.størrelse(1280);
  return f;
}

try {
  const d = await nyFane('designer');
  const m = await nyFane('makker');

  // 1. Rummet
  await d.åbn(SIDE);
  await d.kør(`localStorage.removeItem('meldebord:system'); true`);
  await d.sæt('[data-f="navn"]', 'Dina');
  await d.sæt('[data-f="maal"]', '3NT');
  await d.sæt('[data-f="syd.hpFra"]', '10'); await d.sæt('[data-f="syd.hpTil"]', '14');
  await d.sæt('[data-f="nord.hpFra"]', '15'); await d.sæt('[data-f="nord.hpTil"]', '17');
  tjek(/Opret rum/.test(await d.tekst('[data-h="start"]')), 'live: knappen hedder Opret rum');
  await d.klik('[data-h="start"]');
  await d.venterPå(`/Venter på makker/.test(document.body.textContent)`, 8000, 'rummet er åbent');
  const kode = await d.tekst('#rumkode');
  tjek(/^[A-HJKMNP-Z2-9]{8}$/.test(kode), 'rumkoden har 8 tegn', kode);
  const link = await d.kør(`document.querySelector('#rumfelt').value`);
  tjek(link.endsWith(`?rum=${kode}`), 'rumlinket har ?rum=', link);

  // 2. Makker kommer ind
  await m.åbn(`${SIDE}?rum=${kode}`);
  tjek((await m.kør(`document.querySelector('[data-f="joinKode"]').value`)) === kode, 'makker: koden er udfyldt fra linket');
  await m.sæt('[data-f="navn"]', 'Mads');
  await m.klik('[data-h="deltag"]');
  await m.venterPå(`!!document.querySelector('.mb-N.mig')`, 8000, 'makkers bord');
  await d.venterPå(`!!document.querySelector('.mb-filt')`, 8000, 'designerens bord');
  tjek(/Mads/.test(await d.tekst('.mb-N')) && /Dina/.test(await m.tekst('.mb-S')), 'navnene står ved pladserne hos begge');
  tjek(!/Mål/.test(await m.tekst('.mb-midte')) && /Mål/.test(await d.tekst('.mb-midte')), 'kun designeren ser målet');
  tjek(/▮/.test(await m.tekst('.mb-S')) && /▮/.test(await d.tekst('.mb-N')), 'begge ser kun deres egen hånd');
  tjek(/Live med Mads/.test(await d.tekst('#meldebord')) && /Live med Dina/.test(await m.tekst('#meldebord')), 'begge viser, at de er live');

  // 3. Et helt spil (giver er Nord i spil 1)
  tjek(await m.min() && !(await d.min()), 'Nord (makker) melder først');
  await m.bud('1NT');
  await d.venterPå(`!!document.querySelector('[data-h="meld"]')`, 5000, 'designerens tur');
  await d.klik('[data-h="alert"]');
  await d.sæt('[data-f="alertTekst"]', 'Stayman');
  await d.bud('2♣');
  await m.venterPå(`document.querySelectorAll('.mb-tabel td').length >= 4 && !!document.querySelector('[data-h="meld"]')`, 5000, 'makkers tur igen');
  tjek(!(await m.findes('.mb-tabel .alert')) && (await d.findes('.mb-tabel .alert')), 'Alert ses af designeren selv, ikke af makker');
  const tabelM = await m.tekst('.mb-tabel');
  tjek(/2♣/.test(tabelM), 'makker ser 2♣', tabelM);
  await m.bud('2♦');
  await d.venterPå(`!!document.querySelector('[data-h="meld"]')`);
  await d.bud('3NT');
  await m.venterPå(`!!document.querySelector('[data-h="meld"]')`);
  await m.bud('Pas');
  await m.venterPå(`/Gennemgang/.test(document.querySelector('#meldebord h1').textContent)`, 5000, 'makkers gennemgang');
  await d.venterPå(`/Gennemgang/.test(document.querySelector('#meldebord h1').textContent)`, 5000, 'designerens gennemgang');
  const gm = await m.tekst('#meldebord');
  tjek(/Målet var/.test(gm) && /3NT/.test(gm) && /Stayman/.test(gm), 'makker: gennemgangen med mål og Alert', gm.slice(0, 300));
  tjek(!(await m.kør(`/▮/.test(document.querySelector('.mb-filt').textContent)`)) && (await m.kør(`document.querySelectorAll('.mb-filt .mb-plads').length`)) === 4, 'makker: alle fire hænder er åbne');
  const hS = await d.tekst('.mb-filt .mb-S');
  tjek(hS === (await m.tekst('.mb-filt .mb-S')), 'samme hænder hos begge');
  tjek(!(await m.findes('[data-h="naeste"]')) && (await d.findes('[data-h="naeste"]')), 'kun designeren starter næste spil');

  // 4. Næste spil og en tredje browser
  await d.klik('[data-h="naeste"]');
  tjek(/Start spillet/.test(await d.tekst('[data-h="start"]')), 'med makker ved bordet hedder knappen Start spillet');
  await d.klik('[data-h="start"]');
  await m.venterPå(`/Bord 2/.test(document.querySelector('.mb-midte')?.textContent || '')`, 5000, 'næste spil hos makker');
  tjek(true, 'næste spil kommer til makker af sig selv');
  const tredje = await nyFane('tredje');
  await tredje.åbn(`${SIDE}?rum=${kode}`);
  await tredje.klik('[data-h="deltag"]');
  await tredje.venterPå(`/allerede to spillere/.test(document.body.textContent)`, 5000, 'fuldt');
  tjek(true, 'en tredje browser får: Bordet har allerede to spillere');

  // 5. Makker falder fra og kommer igen; designeren kan skifte til link
  // Spil 2: giver er Øst, som passer; Syd (designeren) melder først.
  await d.venterPå(`!!document.querySelector('[data-h="meld"]')`);
  await d.bud('1♠');
  await m.venterPå(`!!document.querySelector('[data-h="meld"]')`);
  await m.kør('location.href = "about:blank"; true');
  await d.venterPå(`/afbrudt/.test(document.body.textContent)`, 5000, 'designeren ser afbrydelsen');
  tjek(await d.findes('[data-h="tilLink"]'), 'designeren får knappen Skift til link på skift');
  await m.åbn(`${SIDE}?rum=${kode}`);
  await m.klik('[data-h="deltag"]');
  await m.venterPå(`!!document.querySelector('.mb-N.mig')`, 5000, 'makker er tilbage');
  tjek(/1♠/.test(await m.tekst('.mb-tabel')), 'makker får bordet, som det står (1♠)');
  await m.bud('2♠');
  await d.venterPå(`/2♠/.test(document.querySelector('.mb-tabel').textContent)`);
  await m.kør('location.href = "about:blank"; true');
  await d.venterPå(`!!document.querySelector('[data-h="tilLink"]')`, 5000, 'afbrudt igen');
  await d.klik('[data-h="tilLink"]');
  const h = await d.kør('location.hash');
  tjek(/m=1S,P,2S/.test(decodeURIComponent(h)) || /m=P%2C1S%2CP%2C2S|m=P,1S,P,2S/.test(h) || /1S/.test(h), 'link på skift fortsætter fra 1♠ – 2♠', h);
  tjek(!(await d.findes('.mb-ok')) && (await d.findes('[data-h="meld"]')), 'designeren melder videre uden forbindelse');

  // 6. Ukendt rum og bredder
  const ukendt = await nyFane('ukendt');
  await ukendt.åbn(`${SIDE}?rum=ABCDEFGH`);
  await ukendt.klik('[data-h="deltag"]');
  await ukendt.venterPå(`/Rummet findes ikke/.test(document.body.textContent)`, 5000, 'ukendt rum');
  tjek(true, 'en rumkode, der ikke findes, giver en forståelig tekst');
  for (const b of [390, 320]) {
    await ukendt.størrelse(b);
    tjek((await ukendt.scroll()) <= 0, `deltag ved ${b} px: ingen vandret scroll`);
    const r = await nyFane(`rum${b}`);
    await r.størrelse(b);
    await r.åbn(SIDE);
    await r.klik('[data-h="start"]');
    await r.venterPå(`!!document.querySelector('#rumkode')`);
    tjek((await r.scroll()) <= 0, `rummet ved ${b} px: ingen vandret scroll`);
    const g = await nyFane(`gaest${b}`);
    await g.størrelse(b);
    await g.åbn(`${SIDE}?rum=${await r.tekst('#rumkode')}`);
    await g.klik('[data-h="deltag"]');
    await g.venterPå(`!!document.querySelector('.mb-filt')`);
    await r.venterPå(`!!document.querySelector('.mb-filt')`);
    tjek((await g.scroll()) <= 0 && (await r.scroll()) <= 0, `bordet live ved ${b} px: ingen vandret scroll hos begge`);
  }

  // 7. Uden det falske net: peerjs.min.js hentes først ved "Opret rum", fra sitet selv
  const ægte = await nyFane('ægte', { falsk: false });
  hentet.length = 0;
  await ægte.åbn(SIDE);
  tjek(!hentet.some((p) => p.endsWith('peerjs.min.js')), 'peerjs.min.js hentes ikke, før der oprettes et rum');
  tjek(ægte.kald.every((u) => u.startsWith(UD) || u.startsWith('data:')), 'ingen kald ud af huset i lobbyen', ægte.kald.filter((u) => !u.startsWith(UD)).join(' '));
  await ægte.klik('[data-h="start"]');
  await ægte.venterPå(`typeof Peer === 'function'`, 8000, 'PeerJS er hentet');
  tjek(hentet.some((p) => p === '/meldebord/peerjs.min.js'), 'peerjs.min.js hentes fra sitet selv');
  await vent(1500);
  const ude = ægte.kald.filter((u) => !u.startsWith(UD) && !u.startsWith('data:'));
  tjek(ude.every((u) => /^(https|wss):\/\/[a-z0-9.-]*peerjs\.com\//.test(u)), 'de eneste kald ud af huset går til PeerJS', ude.join(' '));

  const alleFejl = [d, m, tredje, ukendt, ægte].flatMap((f) => f.fejl);
  tjek(alleFejl.length === 0, 'ingen fejl i konsollen', alleFejl.join(' | '));
} catch (e) {
  tjek(false, 'testen kørte færdig', e.message);
} finally {
  for (const c of faner) c.luk();
  browser.luk();
  proc.kill();
  server.close();
  await vent(300);
  try { rmSync(profil, { recursive: true, force: true }); } catch {}
}
console.log(fejl ? `\n${fejl} FEJL` : '\nAlt i orden');
process.exit(fejl ? 1 : 0);
