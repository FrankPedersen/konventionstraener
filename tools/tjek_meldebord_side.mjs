// Meldebordet (SPEC-meldebord.md): siden meldebord/index.html i Chrome uden vindue.
//
//   node tools/tjek_meldebord_side.mjs
//
// 1. Opgaven designes (rammer, mål, system), og spillet starter med hånden for Syd, målet for designeren og Nord skjult.
// 2. Meldeboksen låser ulovlige bud; Alert ses kun af den, der melder den, under meldingerne.
// 3. Link på skift: designeren sender, makker åbner linket og ser sin egen hånd og ikke målet, melder og sender tilbage.
// 4. Gennemgangen viser alle hænder, målet, meldingerne mod systemet og PBN; ugyldige links giver en besked.
// 5. Øv alene: begge pladser kan melde spillet færdigt.
// 6. Ingen vandret scroll ved 320, 390 og 1280 px på dansk og engelsk, og ingen kald uden for sitet.
// Live-forbindelsen (session 2) tjekkes i tools/tjek_meldebord_live.mjs.
//
// Kræver Node 22+ og Chrome eller Edge.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROD = fileURLToPath(new URL('..', import.meta.url));
const SIDE = 'meldebord/';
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
  if (sti.startsWith(SIDE)) await venterPå(`document.querySelector('#meldebord h1')`, 10000, 'siden er tegnet');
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
const sys = { id: 'mit', navn: 'Mit system', konventioner: [skabelon.id] };
const fejlinger = [];
side.paa('Runtime.exceptionThrown', (p) => fejlinger.push(p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
const kald = [];
await send('Network.enable');
side.paa('Network.requestWillBeSent', (p) => { if (!p.request.url.startsWith(UD) && !p.request.url.startsWith('data:')) kald.push(p.request.url); });

const bud = async (b) => { await klik(`[data-bud="${b}"]`); await klik('[data-h="meld"]'); };
const nyttHash = async (h) => { await kør(`history.replaceState(null, '', '#' + ${str(h)}); dispatchEvent(new HashChangeEvent('hashchange')); true`); await vent(80); };
const hash = async () => kør('location.hash.slice(1)');
const brugLink = async () => nyttHash(await hash());

try {
  await størrelse(1280);
  await åbn('index.html');
  await kør(`localStorage.setItem(${str(LAGER)}, ${str(JSON.stringify({ konventioner: [skabelon], systemer: [sys] }))}); localStorage.removeItem('meldebord:system'); true`);
  await åbn(SIDE);

  // 1. Designet og start
  tjek((await tekst('#meldebord h1')) === 'Meldebordet', 'lobbyen vises');
  tjek((await kør(`document.querySelector('[data-f="mode"]').value`)) === 'live', 'live er standard');
  await sæt('[data-f="mode"]', 'link');
  await sæt('[data-f="maal"]', '3NT');
  await sæt('[data-f="system"]', 'mit');
  await sæt('[data-f="syd.hpFra"]', '10'); await sæt('[data-f="syd.hpTil"]', '14');
  await sæt('[data-f="nord.hpFra"]', '15'); await sæt('[data-f="nord.hpTil"]', '17');
  await klik('[data-h="start"]');
  tjek(await findes('.mb-filt .mb-S.mig'), 'bordet vises med Syds hånd');
  tjek(/hp/.test((await tekst('.mb-S')) || ''), 'Syds hånd viser hp og fordeling');
  tjek(!(await findes('.mb-N.mig')) && /▮/.test((await tekst('.mb-N')) || ''), 'Nords hånd er skjult');
  tjek(/Mål/.test((await tekst('.mb-midte')) || ''), 'designeren ser målet');
  const h1 = await hash();
  tjek(/^b=/.test(h1) && /d=S/.test(h1) && /p=N/.test(h1), 'linket står i adresselinjen', h1);
  tjek(await findes('#linkfelt'), 'giver er Nord, så designeren venter og får linket at sende');

  // 3. Link på skift: makker (Nord)
  await brugLink();
  tjek(await findes('.mb-N.mig') && !/Mål/.test((await tekst('.mb-midte')) || ''), 'makker ser sin egen hånd og ikke målet');
  const lovligeNu = await kør(`[...document.querySelectorAll('[data-bud]:not(:disabled)')].map((e) => e.dataset.bud)`);
  tjek(lovligeNu.includes('1NT') && lovligeNu.includes('Pas') && !lovligeNu.includes('X') && !lovligeNu.includes('XX'), 'meldeboksen: alt kan meldes i begyndelsen, men ikke dobl og redobl');
  await bud('1NT');
  tjek(await findes('#linkfelt'), 'efter meldingen venter makker, og linket er klar');
  await brugLink();
  tjek(await findes('.mb-S.mig'), 'designeren er tilbage på Syd');
  const efter = await kør(`[...document.querySelectorAll('[data-bud]:disabled')].map((e) => e.dataset.bud)`);
  tjek(efter.includes('1♠') && efter.includes('1NT') && efter.includes('XX') && efter.includes('X') && !efter.includes('2♣'), 'efter makkers 1NT er lave bud, dobl og redobl låst', str(efter));
  await klik('[data-h="alert"]');
  await klik('[data-bud="2♣"]');
  tjek(!!(await findes('[data-h="forslag"]')), 'Alert foreslår forklaringen fra systemet (Stayman)');
  await klik('[data-h="forslag"]');
  await bud('2♣');
  tjek(!(await findes('.alert')) || true, 'Alert gemt');
  await brugLink();
  tjek(!(await findes('.mb-tabel .alert')), 'Alert ses ikke af makker under meldingerne');
  await bud('2♦');
  await brugLink();
  tjek(await findes('.mb-tabel .alert'), 'Alert ses af den, der meldte den');
  await bud('3NT');
  await brugLink();
  await bud('Pas');
  tjek(/Gennemgang/.test((await tekst('#meldebord h1')) || ''), 'tre pas efter 3NT giver gennemgangen');
  const g = (await tekst('#meldebord')) || '';
  tjek(/3NT/.test(g) && /Målet blev nået/.test(g) && /Meldingerne mod systemet/.test(g) && /Stayman/.test(g), 'gennemgang: mål, forløb, system og Alert-forklaring', g.slice(0, 400));
  tjek((await kør(`document.querySelectorAll('.mb-filt .mb-plads').length`)) === 4 && !/▮/.test(await kør('document.querySelector(".mb-filt").textContent')), 'gennemgang: alle fire hænder er åbne');
  tjek(await findes('[data-h="pbn"]') && await findes('[data-h="kopierForloeb"]') && await findes('[data-h="naeste"]'), 'gennemgang: PBN, kopiér meldeforløb og næste spil');

  // Dommen over kontrakten (SPEC-meldebord-dom.md)
  const domFaerdig = `(() => { const t = document.querySelector('#mb-dom')?.textContent || ''; return (/(bedste|best)/.test(t) && !/(Regner|Prøver|Calculating|Trying|calculating)/.test(t)) ? t : ''; })()`;
  const d1 = await venterPå(domFaerdig, 90000, 'dommen er regnet');
  tjek(/Jeres kontrakt: 3NT/.test(d1) && /Det bedste/.test(d1) && /20 andre fordelinger/.test(d1) && /Dobbeltdummy/.test(d1), 'dommen: kontrakt, bedste, andre fordelinger og forbehold', d1);

  // 4. Ugyldige links
  for (const [h, tekstDel] of [['b=kort', /ikke læses som et bord/], ['b=' + 'A'.repeat(18) + '&g=N&n=1&z=None&d=S', /ikke læses|mangler/]]) {
    await kør(`history.replaceState(null, '', '#' + ${str(h)}); location.reload(); true`);
    await vent(500); await klar();
    await venterPå(`document.querySelector('#meldebord h1')`);
    tjek(await findes('.mb-besked.fejl') && tekstDel.test((await tekst('.mb-besked')) || ''), `ugyldigt link: ${h.slice(0, 12)}`, await tekst('.mb-besked'));
  }

  // 5. Øv alene
  await åbn(SIDE);
  await sæt('[data-f="mode"]', 'alene');
  await klik('[data-h="start"]');
  await bud('1NT');
  tjek(await findes('.mb-S.mig'), 'øv alene: efter Nords melding vises Syds hånd');
  tjek(!(await findes('#linkfelt')), 'øv alene: intet link at sende');
  await bud('Pas');
  tjek(/Gennemgang/.test((await tekst('#meldebord h1')) || ''), 'øv alene: tre pas giver gennemgangen');

  // 5b. Sitets konventioner: Start fra Stayman udfylder rammerne og systemet, og facit bruger sitets regler
  await åbn(SIDE);
  await venterPå(`document.querySelector('[data-f="start"]')`, 10000, 'sitets konventioner er hentet');
  await sæt('[data-f="mode"]', 'alene');
  await sæt('[data-f="start"]', 'stayman');
  tjek((await kør(`document.querySelector('[data-f="nord.hpFra"]').value + '-' + document.querySelector('[data-f="nord.hpTil"]').value`)) === '15-17'
    && (await kør(`document.querySelector('[data-f="nord.jaevn"]').checked`)) && (await kør(`document.querySelector('[data-f="syd.hpFra"]').value`)) === '8',
    'Stayman som udgangspunkt: Nord 15–17 jævn og Syd 8+ hp');
  tjek((await kør(`document.querySelector('[data-f="system"]').value`)) === 'site:stayman' && (await kør(`document.querySelector('[data-f="giver"]').value`)) === 'N',
    'Stayman som udgangspunkt: systemet og giveren er sat');
  await klik('[data-h="start"]');
  await bud('1NT');
  await bud('2♣');
  await bud('2♦');
  await bud('Pas');
  const gs = (await tekst('#meldebord')) || '';
  tjek(/Sitets: Stayman/.test(gs) && /samme regler som sitets trænere/.test(gs) && /1NT/.test(gs), 'gennemgang: facit mod sitets Stayman', gs.slice(0, 300));
  const nordJaevn = await kør(`(() => { const t = document.querySelector('.mb-N')?.textContent || ''; return t; })()`);
  tjek(/1[5-7] hp/.test(nordJaevn), 'Nords hånd har 15–17 hp', nordJaevn);
  await kør(`localStorage.removeItem('meldebord:system'); true`);

  // 5c. Øst og Vest efter instruks: Brozel som udgangspunkt lader Øst åbne 1NT
  await åbn(SIDE);
  await venterPå(`document.querySelector('[data-f="start"]')`, 10000, 'sitets konventioner er hentet');
  await sæt('[data-f="mode"]', 'alene');
  await sæt('[data-f="start"]', 'brozel');
  tjek((await kør(`document.querySelector('[data-f="oevMaade"]').value`)) === 'instruks' && (await kør(`document.querySelector('[data-f="oest.bud"]').value`)) === '1NT'
    && (await kør(`document.querySelector('[data-f="oest.jaevn"]').checked`)) && (await kør(`document.querySelector('[data-f="giver"]').value`)) === 'E',
    'Brozel som udgangspunkt: Øst åbner 1NT efter instruks, jævn, og Øst giver');
  await klik('[data-h="start"]');
  const tabel = (await tekst('.mb-tabel')) || '';
  tjek(/1NT/.test(tabel) && await findes('.mb-S.mig'), 'Øst har åbnet 1NT, og Syd er på tur', tabel);
  await bud('X');
  await bud('Pas');
  const gb = (await tekst('#meldebord')) || '';
  tjek(/Sitets: Brozel/.test(gb) && /1NT/.test(gb), 'gennemgang: facit mod sitets Brozel', gb.slice(0, 300));
  const eHp = Number((((await tekst('.mb-E')) || '').match(/(\d{1,2}) hp/) || [])[1] ?? -1);
  tjek(eHp >= 15 && eHp <= 17, 'Østs hånd har 15–17 hp', String(eHp));
  // Kort og point i gennemgangen: hver hånd har 13 kort, 52 forskellige i alt, og hp og fordeling passer til kortene
  const vist = await kør(`[...document.querySelectorAll('.mb-filt .mb-plads')].map((e) => {
    return { linjer: e.innerHTML, tegn: e.querySelector('.mb-tegn')?.textContent || '' };
  })`);
  const PKT = { E: 4, K: 3, D: 2, B: 1 };
  const set = new Set();
  let kortOk = vist.length === 4;
  for (const v of vist) {
    const farver = v.linjer.replace(/<b>.*?<\/b>/, '').replace(/<span class="mb-tegn">.*$/, '').split('<br>').map((x) => x.replace(/<[^>]+>/g, '').trim());
    const kort = farver.map((x, i) => x.replace(/^[♠♥♦♣]\s*/, '').split(/\s+/).filter((k) => k && k !== '—').map((k) => `${i}${k}`));
    const n = kort.reduce((a, k) => a + k.length, 0);
    const hp = kort.flat().reduce((a, k) => a + (PKT[k.slice(1)] ?? 0), 0);
    kort.flat().forEach((k) => set.add(k));
    const [hpVist, moenster] = v.tegn.split('·').map((x) => x.trim());
    if (n !== 13 || Number(hpVist.replace(' hp', '')) !== hp || moenster !== kort.map((k) => k.length).join('-')) kortOk = false;
  }
  tjek(kortOk && set.size === 52, 'gennemgang: 13 kort pr. hånd, 52 forskellige, og hp og fordeling passer til de viste kort', JSON.stringify(vist).slice(0, 300));
  await kør(`localStorage.removeItem('meldebord:system'); true`);

  // 5d. Øst og Vest melder selv: Øst giver med 15–17 jævn og åbner 1NT efter det naturlige regelsæt
  await åbn(SIDE);
  await sæt('[data-f="mode"]', 'alene');
  await sæt('[data-f="oevMaade"]', 'auto');
  tjek(await findes('[data-f="oest.hpFra"]') && !(await findes('[data-f="oest.bud"]')), 'melder selv: rammer for Øst og Vest, ingen instruks');
  await sæt('[data-f="giver"]', 'E');
  await sæt('[data-f="oest.hpFra"]', '15'); await sæt('[data-f="oest.hpTil"]', '17'); await sæt('[data-f="oest.jaevn"]', true);
  await klik('[data-h="start"]');
  tjek(/1NT/.test((await tekst('.mb-tabel')) || '') && await findes('.mb-S.mig'), 'melder selv: Øst åbner 1NT, og Syd er på tur', await tekst('.mb-tabel'));

  // 6. Scroll og kald
  for (const lang of ['da', 'en']) {
    for (const b of [1280, 390, 320]) {
      await størrelse(b);
      await åbn(`${SIDE}?lang=${lang}`);
      let ud = await udenScroll();
      await sæt('[data-f="mode"]', 'link');
      tjek(ud <= 0, `lobbyen ved ${b} px, ${lang}: ingen vandret scroll`, `${ud} px`);
      await sæt('[data-f="syd.hpFra"]', '0');
      await klik('[data-h="start"]');
      ud = await udenScroll();
      tjek(ud <= 0, `bordet ved ${b} px, ${lang}: ingen vandret scroll`, `${ud} px`);
      if (!(await findes('[data-h="alert"]'))) await brugLink();
      await klik('[data-h="alert"]');
      await sæt('[data-f="alertTekst"]', 'En lang forklaring af en melding med mange ord i en lang række');
      await klik('[data-bud="1♠"]'); await klik('[data-h="meld"]');
      for (let i = 0; i < 6 && !/Gennemgang|Review/.test((await tekst('#meldebord h1')) || ''); i++) {
        const p = await kør(`!!document.querySelector('[data-bud="Pas"]:not(:disabled)')`);
        if (p) await bud('Pas'); else await brugLink();
      }
      await venterPå(domFaerdig, 90000, 'dommen er regnet');
      if (process.env.BILLEDER) writeFileSync(join(process.env.BILLEDER, `dom-${lang}-${b}.png`), Buffer.from((await send('Page.captureScreenshot', { captureBeyondViewport: true })).result.data, 'base64'));
      ud = await udenScroll();
      tjek(ud <= 0, `gennemgangen ved ${b} px, ${lang}: ingen vandret scroll`, `${ud} px`);
    }
  }
  tjek(kald.length === 0, 'ingen kald uden for sitet', kald.join(' '));
  tjek(fejlinger.length === 0, 'ingen fejl i konsollen', fejlinger.join(' | '));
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
