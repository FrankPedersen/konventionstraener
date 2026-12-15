// Accepttest for de statiske kortsider (kort/<id>.html) og kortsitemappen. Siderne vises fra en lokal webserver i Chrome
// uden vindue, eller med --live fra www.kontraktbridge.dk/konventionstraener/.
//
//   node tools/tjek_seo_kort.mjs            tjekker alle kortsider (og at kort/ er bygget af python3 tools/byg_seo_kort.py --tjek)
//   node tools/tjek_seo_kort.mjs --live     efter en udgivelse: siderne på sitet
//   node tools/tjek_seo_kort.mjs --hurtig   kun hver tiende side i sammenligningen af tekst (til hurtige prøver)
//
// For hvert kort: (1) uden JavaScript står kortet som ren HTML med navnet som eneste h1, title, beskrivelse, canonical, JSON-LD
// og "Træn denne konvention →"; (2) med JavaScript er teksten i det tegnede kort den samme som i den statiske HTML, og den
// statiske del fjernes; (3) rullelisten skifter adresse, title, beskrivelse, canonical, JSON-LD og brødkrumme, og Tilbage
// vender tilbage; (4) viden/konventionskort.html#<id> sender videre til kort/<id>.html; (5) kort/sitemap.xml er gyldig og
// har alle kortsiderne.
// Kræver Node 22+, Python og Chrome eller Edge. Stien til browseren kan gives i CHROME.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROD = fileURLToPath(new URL('..', import.meta.url));
const LIVE = process.argv.includes('--live');
const HURTIG = process.argv.includes('--hurtig');
const SITE = 'https://www.kontraktbridge.dk/konventionstraener/';
const CHROME = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].filter(Boolean).find((p) => existsSync(p));
if (!CHROME) { console.error('Fandt hverken Chrome eller Edge; sæt CHROME til stien.'); process.exit(2); }

let fejl = 0;
const tjek = (ok, navn, detalje = '') => { if (!ok) { fejl++; console.log(`FEJL ${navn}${detalje ? ` – ${detalje}` : ''}`); } return ok; };
const ok = (navn) => console.log(`ok   ${navn}`);

const idx = JSON.parse(readFileSync(join(ROD, 'data/kort/index.json'), 'utf8'));
const KORT = idx.map((f) => JSON.parse(readFileSync(join(ROD, 'data/kort', f), 'utf8')));

if (!LIVE) {
  const r = spawnSync('python3', [join(ROD, 'tools/byg_seo_kort.py'), '--tjek'], { encoding: 'utf8' });
  tjek(r.status === 0, 'kort/ er bygget af den nuværende kilde', (r.stderr || r.stdout).trim());
  const b = spawnSync('python3', [join(ROD, 'tools/build_konventionskort.py')], { encoding: 'utf8', cwd: ROD });
  tjek(b.status === 0, 'viden/konventionskort.html kan bygges', b.stderr);
  const g = spawnSync('git', ['diff', '--quiet', '--', 'viden/konventionskort.html', 'assets/konventionskort-hint.js'], { cwd: ROD });
  if (g.status === 1) console.log('NB   build_konventionskort.py ændrede filerne i forhold til indekset (se git diff); bygget i arbejdsmappen er afgørende');
}

const TYPER = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8' };
const server = LIVE ? null : createServer((req, res) => {
  let u = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/konventionstraener\//, '/');
  let sti = normalize(join(ROD, u));
  if (existsSync(sti) && statSync(sti).isDirectory()) sti = join(sti, 'index.html');
  if (!sti.startsWith(normalize(ROD)) || !existsSync(sti)) return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': TYPER[extname(sti)] || 'application/octet-stream' }).end(readFileSync(sti));
});
if (server) await new Promise((k) => server.listen(0, '127.0.0.1', k));
const UD = LIVE ? SITE : `http://127.0.0.1:${server.address().port}/konventionstraener/`;

const vent = (ms) => new Promise((r) => setTimeout(r, ms));
const profil = mkdtempSync(join(tmpdir(), 'seokort-'));
const port = 9300 + Math.floor(Math.random() * 500);
const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profil}`, '--no-first-run', '--no-sandbox', '--lang=da-DK', 'about:blank'], { stdio: 'ignore' });
let targets;
for (let i = 0; i < 100 && !targets; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch { await vent(200); } }
const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((a, n) => { ws.onopen = a; ws.onerror = n; });
let nr = 0; const venter = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && venter.has(d.id)) { venter.get(d.id)(d); venter.delete(d.id); } };
const send = (method, params = {}) => new Promise((a) => { const n = ++nr; venter.set(n, a); ws.send(JSON.stringify({ id: n, method, params })); });
const kør = async (expression) => {
  const d = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (d.result?.exceptionDetails) throw new Error(`${expression.slice(0, 80)}: ${d.result.exceptionDetails.exception?.description}`);
  return d.result?.result?.value;
};
await send('Page.enable');
const åbn = async (side, js = true) => {
  await send('Emulation.setScriptExecutionDisabled', { value: !js });
  await send('Page.navigate', { url: UD + side });
  for (let i = 0; i < 100 && (await kør('document.readyState')) !== 'complete'; i++) await vent(100);
};
const normalt = `const n = (s) => s.replace(/\\s+/g, '');`;
const META = `(() => ({
  title: document.title, canonical: document.querySelector('link[rel="canonical"]')?.href,
  desc: document.querySelector('meta[name="description"]')?.content, side: document.getElementById('topbjaelke')?.dataset.side,
  ld: (() => { try { return JSON.parse(document.getElementById('kk-ld').textContent); } catch (e) { return null; } })(),
  krumme: document.querySelector('.tb-krumme [aria-current="page"]')?.textContent, url: location.pathname.split('/').slice(-2).join('/') }))()`;

try {
  // (1)+(2) alle kortsiderne
  const ider = KORT.map((k) => k.id);
  const titler = new Set();
  for (const [i, k] of KORT.entries()) {
    const side = `kort/${k.id}.html`;
    await åbn(side, false);
    const s = await kør(`(() => { ${normalt} const e = document.getElementById('kk-seo'); const m = ${META};
      return { m, finds: !!e, h1: e ? [...e.querySelectorAll('h1')].map((h) => n(h.textContent)) : [], traen: e?.querySelector('a.traen')?.getAttribute('href') ?? null,
        tekst: e ? n((e.querySelector('article') || e).textContent) : '', oversigt: document.querySelectorAll('.kk-oversigt a').length, kid: new RegExp('window\\\\.KK_ID="' + ${JSON.stringify(k.id)} + '"').test(document.documentElement.innerHTML), lang: document.documentElement.lang }; })()`);
    const h = `${side} uden JavaScript`;
    tjek(s.finds && s.h1.length === 1 && s.h1[0] === k.navn.replace(/\s+/g, ''), `${h}: kortet står som HTML med navnet som eneste h1`, JSON.stringify(s.h1));
    tjek(s.m.title === `${k.navn} – konventionskort | Kontraktbridge` && !titler.has(s.m.title), `${h}: unik title`, s.m.title);
    titler.add(s.m.title);
    tjek(s.m.desc && s.m.desc.length >= 50 && s.m.desc.length <= 160, `${h}: beskrivelse på 50–160 tegn`, `${s.m.desc?.length}`);
    tjek(s.m.canonical === `${'https://www.kontraktbridge.dk/konventionstraener/'}kort/${k.id}.html`, `${h}: canonical peger på siden selv`, s.m.canonical);
    tjek(s.m.ld?.['@graph']?.[0]?.['@type'] === 'Article' && s.m.ld['@graph'][1]['@type'] === 'BreadcrumbList' && !JSON.stringify(s.m.ld).includes('FAQPage'), `${h}: JSON-LD med Article og BreadcrumbList`);
    tjek(s.m.ld?.['@graph']?.[0]?.headline === k.navn && s.m.ld['@graph'][3 - 2].itemListElement.at(-1).item === s.m.canonical, `${h}: JSON-LD matcher kortet`);
    tjek(s.m.side === k.navn, `${h}: brødkrummens sidste led er kortets navn`, s.m.side);
    const forventet = String(k.id).startsWith('ms-') ? `modspilsaftaler.html?k=${k.id}` : k.traener?.url;
    tjek(forventet ? s.traen === (String(k.id).startsWith('ms-') ? `../modspilsaftaler.html?k=${encodeURIComponent(k.id)}` : '../' + forventet) : s.traen === null, `${h}: "Træn denne konvention →" ${forventet ? 'peger på træneren' : 'findes ikke (ingen træner)'}`, String(s.traen));
    tjek(s.oversigt === KORT.length, `${h}: oversigten har links til alle ${KORT.length} kort`, `${s.oversigt}`);
    tjek(s.kid === true && s.lang === 'da', `${h}: KK_ID og sprog`);
    const statisk = s.tekst.replace('Træn denne konvention →'.replace(/\s+/g, ''), '');
    if (!HURTIG || i % 10 === 0) {
      await åbn(side, true);
      let ud = null;
      for (let t = 0; t < 100 && ud === null; t++) { await vent(100); ud = await kør(`(() => { ${normalt}
        if (document.getElementById('kk-seo')) return null; const a = document.getElementById('kk-app').shadowRoot; const art = a.querySelector('#v-fuld article.kort');
        if (!art) return null; const c = art.cloneNode(true); c.querySelectorAll('.tophoejre, a.traen, .ms-note, .din').forEach((x) => x.remove());
        return { tekst: n(c.textContent), h1: a.querySelectorAll('h1').length }; })()`); }
      const h2 = `${side} med JavaScript`;
      if (tjek(ud, `${h2}: kortet tegnes, og den statiske del fjernes`)) {
        let udenTraen = statisk;
        if (String(k.id).startsWith('ms-')) {
          // Modspilskortene deler tabellen i "Din aftale" og "Andre varianter", når besøgende har en aftale; rækkerne er de samme,
          // men i anden rækkefølge og med ekstra overskrifter. Her sammenlignes tegnene uden de to overskrifter.
          const ens = (t) => [...t.replace(/Andrevarianter|KortViser|Dinaftale/g, '')].sort().join('');
          tjek(ens(ud.tekst) === ens(udenTraen), `${side} med JavaScript: samme tegn i det tegnede og det statiske modspilskort`);
          continue;
        }
        tjek(ud.tekst === udenTraen, `${h2}: teksten i det tegnede kort er den samme som i den statiske HTML`, ud.tekst === udenTraen ? '' : (() => { let j = 0; while (j < ud.tekst.length && ud.tekst[j] === udenTraen[j]) j++; return `første forskel ved ${j}: «${ud.tekst.slice(j - 20, j + 40)}» mod «${udenTraen.slice(j - 20, j + 40)}»`; })());
        tjek(ud.h1 === 1, `${h2}: præcis én h1`, `${ud.h1}`);
      }
    }
    if (i % 10 === 0) ok(`${i + 1} af ${KORT.length} kortsider tjekket`);
  }

  // Tekst mod JSON: hvert bud og hver forklaring i kortets meldinger står i den statiske HTML
  for (const k of KORT.filter((x, i) => i % 7 === 0)) {
    await åbn(`kort/${k.id}.html`, false);
    const t = await kør(`document.getElementById('kk-seo').innerText.replace(/\\s+/g, ' ')`);
    const mangler = (k.meldinger || []).filter((m) => m.bud && !t.includes(m.bud)).map((m) => m.bud);
    tjek(!mangler.length, `kort/${k.id}.html: alle bud i kortets meldinger står i den statiske HTML`, mangler.join(', '));
  }

  // (3) rullelisten
  await åbn('kort/revers.html');
  for (let t = 0; t < 50 && (await kør(`!!document.getElementById('kk-seo')`)); t++) await vent(100);
  const før = await kør(META);
  const skift = async (id) => { await kør(`(() => { const s = document.getElementById('kk-app').shadowRoot.getElementById('sel'); s.value = ${JSON.stringify(id)}; s.dispatchEvent(new Event('change')); })()`); await vent(300); return kør(META); };
  const efter = await skift('smolen');
  const smolen = KORT.find((k) => k.id === 'smolen');
  tjek(efter.url === 'kort/smolen.html' && efter.title.startsWith(smolen.navn) && efter.canonical.endsWith('/kort/smolen.html') && efter.ld['@graph'][0].headline === smolen.navn
    && efter.krumme === smolen.navn && efter.desc !== før.desc, 'rullelisten skifter adresse, title, beskrivelse, canonical, JSON-LD og brødkrumme', JSON.stringify(efter).slice(0, 300));
  await send('Page.navigate', { url: 'about:blank' });
  await åbn('kort/revers.html');
  for (let t = 0; t < 50 && (await kør(`!!document.getElementById('kk-seo')`)); t++) await vent(100);
  await skift('smolen');
  await kør('history.back()'); await vent(500);
  const tilbage = await kør(META);
  tjek(tilbage.url === 'kort/revers.html' && tilbage.title === før.title && tilbage.canonical === før.canonical && tilbage.ld['@graph'][0].headline === før.ld['@graph'][0].headline && tilbage.krumme === før.krumme,
    'Tilbage vender tilbage til kortet, med title, canonical, JSON-LD og brødkrumme', JSON.stringify(tilbage).slice(0, 300));

  // viden/konventionskort.html: rullelisten skifter adressen, og #id sender videre
  await åbn('viden/konventionskort.html');
  for (let t = 0; t < 50 && !(await kør(`!!document.getElementById('kk-app').shadowRoot.getElementById('sel')?.value`)); t++) await vent(100);
  const start = await kør(META);
  const efter2 = await skift('smolen');
  tjek(efter2.url === 'kort/smolen.html' && efter2.canonical.endsWith('/kort/smolen.html') && efter2.title.startsWith(smolen.navn), 'viden/konventionskort.html: rullelisten skifter til kortets rigtige adresse');
  await kør('history.back()'); await vent(500);
  const tilb2 = await kør(META);
  tjek(tilb2.url === 'viden/konventionskort.html' && tilb2.title === start.title && tilb2.canonical === start.canonical, 'viden/konventionskort.html: Tilbage genopretter sidens egen title og canonical', JSON.stringify([tilb2.url, tilb2.title, tilb2.canonical]));
  await send('Page.navigate', { url: 'about:blank' }); await vent(300);
  await åbn('viden/konventionskort.html#namyats'); await vent(1500);
  tjek((await kør('location.pathname')).endsWith('/kort/namyats.html'), 'viden/konventionskort.html#namyats sender videre til kort/namyats.html');

  // (5) sitemappen
  const xml = LIVE ? await (await fetch(UD + 'kort/sitemap.xml')).text() : readFileSync(join(ROD, 'kort/sitemap.xml'), 'utf8');
  const loc = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  tjek(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>') && /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/.test(xml) && xml.trim().endsWith('</urlset>'), 'kort/sitemap.xml: gyldig urlset');
  tjek(loc.length === KORT.length && new Set(loc).size === loc.length && loc.length <= 50000, `kort/sitemap.xml: ${KORT.length} unikke adresser`, `${loc.length}`);
  tjek(ider.every((id) => loc.includes(`https://www.kontraktbridge.dk/konventionstraener/kort/${id}.html`)), 'kort/sitemap.xml: alle kortsiderne er med, og kun dem');
  tjek(!/<(priority|changefreq)>/.test(xml), 'kort/sitemap.xml: ingen priority eller changefreq (Google ignorerer dem)');
  tjek([...xml.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].every((m) => /^\d{4}-\d{2}-\d{2}(T[\d:.]+(Z|[+-]\d{2}:\d{2}))?$/.test(m[1])), 'kort/sitemap.xml: lastmod i W3C-format');
} finally {
  ws.close(); proc.kill(); server?.close();
  try { rmSync(profil, { recursive: true, force: true }); } catch { /* Chrome kan holde filer et øjeblik */ }
}
console.log(fejl ? `\n${fejl} fejl` : '\nalt ok');
process.exit(fejl ? 1 : 0);
