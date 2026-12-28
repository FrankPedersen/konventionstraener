// Accepttest for viden/skiftevaelger.html og viden/turneringsformer.html (docs/specs/SPEC-turneringsvaerktoej.md):
// vandret scroll og trykflader ved 320, 390, 768 og 1280 px, afbudsknapper og huskekort på A4. Kræver Playwright
// (npm i -g playwright) og Chromium (CHROME sættes til stien). --live tjekker www.kontraktbridge.dk, --billeder=dir gemmer.
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FORMER } from '../assets/turneringsformer.mjs';

const { chromium } = createRequire(`${execSync('npm root -g').toString().trim()}/x.js`)('playwright');
const ROD = fileURLToPath(new URL('..', import.meta.url));
const LIVE = process.argv.includes('--live');
const UD = process.argv.find((a) => a.startsWith('--billeder='))?.slice(11);
if (UD) mkdirSync(UD, { recursive: true });
const TYPER = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png' };
const server = createServer((req, res) => {
  const sti = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '');
  const fil = normalize(join(ROD, sti));
  if (!fil.startsWith(normalize(ROD)) || !existsSync(fil) || !statSync(fil).isFile()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'Content-Type': TYPER[extname(fil)] || 'application/octet-stream' }).end(readFileSync(fil));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = LIVE ? 'https://www.kontraktbridge.dk/konventionstraener/' : `http://127.0.0.1:${server.address().port}/`;
const URL_SKIFTE = `${BASE}viden/skiftevaelger.html`;
const URL_FORMER = `${BASE}viden/turneringsformer.html`;

const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'], proxy: LIVE && process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined });
const fejlliste = [];
let antal = 0;
async function ny(bredde, adresse, hoejde = 900) {
  const ctx = await browser.newContext({ viewport: { width: bredde, height: hoejde }, acceptDownloads: true, ignoreHTTPSErrors: LIVE });
  const side = await ctx.newPage();
  side.on('pageerror', (e) => fejlliste.push(`${bredde}: ${e.message}`));
  side.on('response', (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) fejlliste.push(`${bredde}: ${r.status()} ${r.url()}`); });
  side.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) fejlliste.push(`${bredde}: ${m.text()}`); });
  side.on('dialog', (d) => { side.dialoger = [...(side.dialoger || []), d.message()]; d.accept(); });
  await side.goto(adresse, { waitUntil: 'networkidle' });
  return { ctx, side };
}
async function trin(navn, fn) {
  try { await fn(); antal++; console.log(`ok    ${navn}`); } catch (e) { fejlliste.push(`${navn}: ${e.message}`); console.log(`FEJL  ${navn}: ${e.message}`); }
}
const vandret = (side) => side.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const smaa = (side) => side.evaluate(() => [...document.querySelectorAll('main button, main input, main select, main summary, main a')]
  .filter((m) => m.getClientRects().length && !m.closest('p.small:not(.tf-kort p)') && (m.getBoundingClientRect().height < 43.5 || m.getBoundingClientRect().width < 43.5))
  .map((e) => e.id || e.textContent.trim().slice(0, 30)));
const sidetal = (pdf) => (pdf.toString('latin1').match(/\/Type\s*\/Page(?![s\w])/g) || []).length;

for (const bredde of [320, 390, 768, 1280]) {
  const a = await ny(bredde, URL_SKIFTE);
  await trin(`${bredde} px: hvilket skifte`, async () => {
    assert.match(await a.side.textContent('#forslag'), /Bedste bud/);
    assert.equal(await vandret(a.side), 0, 'vandret scroll');
    assert.deepEqual(await smaa(a.side), []);
    await a.side.click('button[data-par="-1"]');
    assert.match(await a.side.textContent('#borde'), /7 borde, med oversidder/);
    assert.match(await a.side.textContent('#aendring'), /Før: 14 par\. Nu: 13 par/);
    assert.equal(await vandret(a.side), 0);
    if (UD) await a.side.screenshot({ path: `${UD}/skifte-${bredde}.png`, fullPage: true });
    await a.side.fill('#par', '14');
    await a.side.locator('#par').blur();
    await a.side.locator('#par').press('Backspace');
    await a.side.locator('#par').press('3');
    await a.side.locator('#par').blur();
    assert.match(await a.side.textContent('#aendring'), /Før: 14 par\. Nu: 13 par/);
    await a.side.fill('#par', '4');
    assert.match(await a.side.textContent('#forslag'), /holdkamp/);
    await a.side.fill('#par', '12');
    await a.side.fill('#minutter', '60');
    assert.match(await a.side.textContent('#forslag'), /kan nås/);
  });
  await a.ctx.close();
  const b = await ny(bredde, URL_FORMER);
  await trin(`${bredde} px: turneringsformer`, async () => {
    assert.equal(await b.side.locator('.tf-kort').count(), FORMER.length);
    const ids = await b.side.locator('.tf-ordbog a').evaluateAll((l) => l.map((x) => x.hash.slice(1)));
    assert.ok(ids.length >= FORMER.length);
    for (const d of await b.side.locator('.tf-kort summary').all()) await d.click();
    assert.equal(await vandret(b.side), 0, 'vandret scroll');
    assert.deepEqual(await smaa(b.side), []);
    if (UD) await b.side.screenshot({ path: `${UD}/former-${bredde}.png`, fullPage: true });
    await b.side.click('button[data-gruppe=individuel]');
    assert.equal(await b.side.locator('.tf-kort').count(), 1);
    assert.equal(await b.side.getAttribute('button[data-gruppe=individuel]', 'aria-pressed'), 'true');
  });
  await b.ctx.close();
}
{
  const { ctx, side } = await ny(1280, URL_FORMER);
  await trin('hvert huskekort fylder én A4-side', async () => {
    for (const f of FORMER) {
      await side.evaluate((id) => {
        window.print = () => {};
        const art = document.getElementById(id);
        art.querySelector('details').open = true;
        art.querySelector('button').click();
      }, f.id);
      await side.emulateMedia({ media: 'print' });
      assert.equal(await side.locator('.tf-kort:visible').count(), 1, f.id);
      const pdf = await side.pdf({ preferCSSPageSize: true, format: 'A4' });
      if (UD && f.id === 'mitchell') writeFileSync(`${UD}/huskekort.pdf`, pdf);
      assert.equal(sidetal(pdf), 1, f.id);
      await side.emulateMedia({ media: null });
      await side.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    }
  });
  await ctx.close();
}
await browser.close();
server.close();
if (fejlliste.length) { console.log(`\n${fejlliste.length} fejl:\n${fejlliste.join('\n')}`); process.exit(1); }
console.log(`\nAlt i orden: ${antal} tjek (${BASE}viden/).`);
