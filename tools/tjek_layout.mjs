// Accepttest: trænerne og siderne uden for viden/ har ingen vandret scroll ved 320, 390, 768 og 1280 px på dansk og engelsk
// (viden/ tjekkes af tools/tjek_viden_320.mjs). Hver træner tegner og besvarer alle hænder i sin pulje (med hint,
// bonusspørgsmål og slutbillede), så en enkelt lang farve også fanges; de øvrige sider måles ved start og med alt foldet
// ud. Modspilsaftalernes og de øvrige siders knapper trykkes der ikke på. Kører ca. 30 min. Kræver Node 22+ og Chrome
// eller Edge.
//
//   node tools/tjek_layout.mjs                  alle trænere og sider fra arbejdsmappen
//   node tools/tjek_layout.mjs markeringer …    kun de nævnte trænere
//   node tools/tjek_layout.mjs --live           efter en udgivelse: www.kontraktbridge.dk/konventionstraener/
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROD = fileURLToPath(new URL('..', import.meta.url));
const LIVE = process.argv.includes('--live');
const SITE = 'https://www.kontraktbridge.dk/konventionstraener/';
const KUN = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const browser = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean).find((p) => existsSync(p));
if (!browser) {
  console.error('Fandt hverken Chrome eller Edge; sæt CHROME til stien.');
  process.exit(2);
}
const vent = (ms) => new Promise((r) => setTimeout(r, ms));

const TYPER = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8' };
/** Webserver for arbejdsmappen. */
async function webserver() {
  const s = createServer((req, res) => {
    let sti = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '');
    if (sti === '' || sti.endsWith('/')) sti += 'index.html';
    if (sti.split('/').includes('..')) { res.writeHead(403).end(); return; }
    let indhold;
    const fil = normalize(join(ROD, sti));
    if (fil.startsWith(normalize(ROD)) && existsSync(fil) && statSync(fil).isFile()) indhold = readFileSync(fil);
    if (!indhold) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'Content-Type': TYPER[extname(sti)] || 'application/octet-stream' }).end(indhold);
  });
  await new Promise((r) => s.listen(0, '127.0.0.1', r));
  return { s, url: `http://127.0.0.1:${s.address().port}/` };
}
// Arbejdsmappen eller, med --live, sitet.
const nu = LIVE ? { s: { close() {} }, url: SITE } : await webserver();
if (LIVE) console.log(`Siden nu: ${SITE} (GitHub Pages kan være op til 10 minutter om at vise den nye udgave)`);

const port = 9500 + Math.floor(Math.random() * 90);
const profil = mkdtempSync(join(tmpdir(), 'tjek-layout-'));
const proces = spawn(browser, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profil}`, '--no-first-run',
  '--hide-scrollbars', '--force-color-profile=srgb', '--font-render-hinting=none', 'about:blank'], { stdio: 'ignore' });

async function json(sti) {
  for (let i = 0; i < 50; i++) {
    try {
      const svar = await fetch(`http://127.0.0.1:${port}${sti}`);
      if (svar.ok) return await svar.json();
    } catch {}
    await vent(200);
  }
  throw new Error(`Browseren svarer ikke på ${sti}`);
}

// Én forbindelse til browseren; hver fane har sin egen session på den.
const forbindelse = new WebSocket((await json('/json/version')).webSocketDebuggerUrl);
await new Promise((r, x) => { forbindelse.onopen = r; forbindelse.onerror = x; });
let næste = 0;
const ventende = new Map();
forbindelse.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && ventende.has(d.id)) { ventende.get(d.id)(d); ventende.delete(d.id); } };
// Et svar, der udebliver, bliver en fejl i stedet for en test, der aldrig slutter.
const send = (method, params = {}, sessionId) => new Promise((r, x) => {
  const n = ++næste;
  const ur = setTimeout(() => { ventende.delete(n); x(new Error(`${method} svarede ikke inden for 60 s`)); }, 60000);
  ventende.set(n, (d) => { clearTimeout(ur); if (d.error) x(new Error(`${method}: ${d.error.message}`)); else r(d.result); });
  forbindelse.send(JSON.stringify(sessionId ? { id: n, method, params, sessionId } : { id: n, method, params }));
});

let fejl = 0;
let antal = 0;
const tjek = (ok, navn, detalje = '') => {
  antal++;
  if (!ok) fejl++;
  if (!ok) console.log(`FEJL ${navn}${detalje ? ` – ${detalje}` : ''}`);
};

// Alle elementer, også i shadow roots; det, der står i en beholder med egen scroll, stikker ikke siden ud.
const FÆLLES = `
  const alle = (rod) => [...rod.querySelectorAll('*')].flatMap((e) => e.shadowRoot ? [e, ...alle(e.shadowRoot)] : [e]);
  const forælder = (e) => e.parentElement ?? e.getRootNode().host ?? null;
  const navn = (e) => e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\\s+/).join('.') : '');`;
const MÅL = `(() => {${FÆLLES}
  const rod = document.documentElement;
  const cw = rod.clientWidth;
  const iScroll = (e) => { for (let a = forælder(e); a && a !== rod && a !== document.body; a = forælder(a)) if (getComputedStyle(a).overflowX !== 'visible') return true; return false; };
  const fund = [];
  for (const e of alle(document.body)) {
    if (!e.getClientRects().length || iScroll(e)) continue;
    const h = e.getBoundingClientRect().right;
    if (h > cw + 0.5) fund.push(navn(e) + ' +' + Math.round(h - cw));
    // Et led i brødkrummen er klippet af elementet selv (overflow: hidden med ...), så dets tekst stikker ikke siden ud.
    if (getComputedStyle(e).overflowX !== 'visible') continue;
    for (const n of e.childNodes) {
      if (n.nodeType !== 3 || !n.nodeValue.trim()) continue;
      const r = document.createRange(); r.selectNodeContents(n);
      let t = 0; for (const k of r.getClientRects()) t = Math.max(t, k.right);
      if (t > cw + 0.5) fund.push(navn(e) + ' tekst "' + n.nodeValue.trim().slice(0, 24) + '" +' + Math.round(t - cw));
    }
  }
  return { ud: rod.scrollWidth - cw, skjult: [getComputedStyle(rod).overflowX, getComputedStyle(document.body).overflowX].filter((o) => o !== 'visible'), fund: [...new Set(fund)].slice(0, 4) };
})()`;
const ÅBN = `(() => {${FÆLLES} for (const e of alle(document.body)) if (e.tagName === 'DETAILS') e.open = true; })()`;
const R = `document.getElementById('kk-app').shadowRoot`;

/** En fane i sin egen browserkontekst med tom localStorage; luk() kasserer konteksten. */
async function fane(bredde, højde = 800) {
  const { browserContextId } = await send('Target.createBrowserContext');
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId, newWindow: true });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (method, params) => send(method, params, sessionId);
  const kør = async (expression) => {
    const d = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (d.exceptionDetails) throw new Error(`${expression.slice(0, 80)}: ${d.exceptionDetails.exception?.description}`);
    return d.result?.value;
  };
  await s('Page.enable');
  await s('Emulation.setDeviceMetricsOverride', { width: bredde, height: højde, deviceScaleFactor: 1, mobile: bredde < 600 });
  await s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
  return {
    kør,
    send: s,
    async gå(url) {
      await s('Page.navigate', { url });
      for (let i = 0; i < 100; i++) { await vent(50); if ((await kør('document.readyState')) === 'complete') break; }
      await kør('document.fonts.ready.then(() => true)');
      await vent(150);
    },
    async kortKlar() {
      for (let i = 0; i < 200; i++) {
        if (await kør(`${R}.querySelectorAll('#sel option').length`)) return kør(`[...${R}.querySelectorAll('#sel option')].map((b) => b.value)`);
        await vent(50);
      }
      throw new Error('Kortene kom ikke frem');
    },
    async visKort(id, visning) {
      await kør(`(() => { const r = ${R}; const s = r.getElementById('sel'); s.value = ${JSON.stringify(id)}; s.dispatchEvent(new Event('change')); r.querySelector(${JSON.stringify(`.tabs button[data-v="${visning}"]`)}).click(); })()`);
      await vent(40);
    },
    // Hele siden i bidder, så lange sider ikke rammer browserens grænse for et skærmbillede.
    async billeder() {
      // Topbjælken, den lokale række og sidefoden er ændret med vilje (../SPEC-navigation-og-layout.md, del 2b) og
      // tæller ikke med; tjek_sidefod.mjs og Forsides tjek_topbjaelke.mjs tjekker dem.
      await kør(`document.head.insertAdjacentHTML('beforeend', '<style>#topbjaelke, #lokalraekke, #sidefod { display: none !important; }</style>')`);
      await kør('window.scrollTo(0, 0)');
      await vent(60);
      const h = await kør('Math.max(document.documentElement.scrollHeight, innerHeight)');
      const bidder = [];
      for (let y = 0; y < h; y += 6000) {
        const r = await s('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y, width: bredde, height: Math.min(6000, h - y), scale: 1 } });
        bidder.push(r.data);
      }
      return { h, bidder };
    },
    luk: () => send('Target.disposeBrowserContext', { browserContextId }).catch(() => {}),
  };
}


const BREDDER = [320, 390, 768, 1280];
const SIDER = ['', '404.html', 'multi-svar-traener.html', 'modspilsaftaler.html', 'makkeraftaler.html', 'mine-konventioner.html',
  'grundsystemer/', 'grundsystemer/forloeb.html', 'meldebord/', 'systembygger/'];
const data = JSON.parse(readFileSync(join(ROD, 'data/konventioner.json')));
const trænere = (Array.isArray(data) ? data : data.konventioner)
  .filter((k) => k.status === 'klar' && k.side !== 'modspilsaftaler.html' && (!KUN.length || KUN.includes(k.id)));

// Alle hænder i puljen tegnes og besvares i siden; den fulde måling tages kun, når siden er bredere end vinduet.
const ALLE = `(async () => {
  const fund = [];
  let hands = POOL.hands;
  if (typeof PROFILE !== 'undefined' && PROFILE) hands = hands.map((h) => resolveForProfile(h, PROFILE)).filter(Boolean);
  const alle = typeof buildQuestion === 'function' ? hands.map((h) => buildQuestion(h, POOL.situations[h.situation])) : hands;
  Q = alle.slice(0, 8);
  const mål = (fase, i) => {
    const d = document.documentElement;
    if (d.scrollWidth <= d.clientWidth || fund.length >= 3) return;
    fund.push({ fase, i, ...${MÅL} });
  };
  for (let i = 0; i < alle.length; i++) {
    Q[0] = alle[i]; idx = 0; results = []; render(); mål('opgaven', i);
    document.getElementById('hintBtn').click(); mål('hint', i);
    const knapper = [...document.querySelectorAll('#box button, #special button, #opts button')].filter((b) => !b.disabled);
    knapper.at(-1)?.click(); mål('svaret', i);
    document.querySelector('#bonusOpts button')?.click(); mål('bonus', i);
  }
  score = 8; Q = alle.slice(0, 8); renderDone(); mål('slutbilledet', 0);
  return { antal: alle.length, fund };
})()`;

/** Venter på, at udtrykket bliver sandt (puljen og listen hentes efter load). */
async function venteTil(s, udtryk, navn) {
  for (let i = 0; i < 200; i++) {
    if (await s.kør(udtryk)) return true;
    await vent(50);
  }
  tjek(false, navn, 'siden blev ikke klar');
  return false;
}
const uden = (m) => m.ud <= 0 && !m.fund.length;
const detalje = (m) => `${m.ud} px, ${m.fund.join(', ')}`;

try {
  for (const bredde of BREDDER) {
    for (const lang of ['da', 'en']) {
      for (const k of trænere) {
        const side = k.side || 'traener.html';
        const url = `${nu.url}${side}?k=${k.id}&lang=${lang}`;
        const navn = `${side}?k=${k.id} ved ${bredde} px på ${lang}`;
        const s = await fane(bredde);
        for (let v = 0; v < (k.varianter?.length ?? 1); v++) {
          await s.gå(url);
          if (k.varianter) {
            if (!(await venteTil(s, `document.querySelectorAll('#chooser button').length > ${v}`, navn))) continue;
            await s.kør(`document.querySelectorAll('#chooser button')[${v}].click()`);
          }
          if (!(await venteTil(s, `typeof Q !== 'undefined' && Q.length > 0`, navn))) continue;
          const start = await s.kør(MÅL);
          tjek(uden(start), navn, detalje(start));
          if (await s.kør(`!!document.querySelector('.kk-i')`)) {
            await s.kør(`document.querySelector('.kk-i').click()`);
            await s.kør(ÅBN);
            const i = await s.kør(MÅL);
            tjek(uden(i), `${navn} med ⓘ åben`, detalje(i));
          }
          const r = await s.kør(ALLE);
          tjek(r.antal > 0, `${navn}: puljen har hænder`);
          tjek(!r.fund.length, `${navn}: alle ${r.antal} hænder`, r.fund.map((f) => `hånd ${f.i}, ${f.fase}: ${detalje(f)}`).join('; '));
        }
        await s.luk();
      }
      for (const side of KUN.length ? [] : SIDER) {
        const s = await fane(bredde);
        await s.gå(`${nu.url}${side}?lang=${lang}`);
        await vent(500);
        const start = await s.kør(MÅL);
        tjek(uden(start), `${side || 'forsiden'} ved ${bredde} px på ${lang}`, detalje(start));
        await s.kør(ÅBN);
        await vent(100);
        const åben = await s.kør(MÅL);
        tjek(uden(åben), `${side || 'forsiden'} ved ${bredde} px på ${lang} med alt foldet ud`, detalje(åben));
        await s.luk();
      }
      console.log(`${bredde} px, ${lang}: færdig`);
    }
  }
} finally {
  forbindelse.close();
  await new Promise((r) => { proces.once('exit', r); proces.kill(); });
  nu.s.close();
  rmSync(profil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
console.log(fejl ? `${fejl} FEJL ud af ${antal} tjek` : `i orden: ${antal} tjek`);
process.exit(fejl ? 1 : 0);
