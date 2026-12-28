// Accepttest for viden/saesonprogram.html (docs/specs/SPEC-saesonprogram.md): vandret scroll og trykflader ved 320, 390,
// 768 og 1280 px, indlæsning, fil, "Ny sæson" og udskrift på A4 med og uden baggrunde. Kræver Playwright (npm i -g playwright)
// og Chromium (CHROME sættes til stien).
//
//   node tools/tjek_saesonprogram.mjs                 arbejdsmappen
//   node tools/tjek_saesonprogram.mjs --live          www.kontraktbridge.dk
//   node tools/tjek_saesonprogram.mjs --billeder=dir  gemmer skærmbilleder og PDF'er
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TABEL, TOSPALTER } from './saesonprogram-eksempler.mjs';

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
const URL_SIDE = `${BASE}viden/saesonprogram.html`;

const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'], proxy: LIVE && process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined });
const fejlliste = [];
let antal = 0;
async function ny(bredde, hoejde = 900) {
  const ctx = await browser.newContext({ viewport: { width: bredde, height: hoejde }, acceptDownloads: true, ignoreHTTPSErrors: LIVE });
  const side = await ctx.newPage();
  side.on('pageerror', (e) => fejlliste.push(`${bredde}: ${e.message}`));
  side.on('response', (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) fejlliste.push(`${bredde}: ${r.status()} ${r.url()}`); });
  side.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) fejlliste.push(`${bredde}: ${m.text()}`); });
  side.on('dialog', (d) => { side.dialoger = [...(side.dialoger || []), d.message()]; d.accept(); });
  await side.goto(URL_SIDE, { waitUntil: 'networkidle' });
  return { ctx, side };
}
async function trin(navn, fn) {
  try { await fn(); antal++; console.log(`ok    ${navn}`); } catch (e) { fejlliste.push(`${navn}: ${e.message}`); console.log(`FEJL  ${navn}: ${e.message}`); }
}
async function fyld(side) {
  await side.fill('#titel', 'Onsdagsbridge 2026/27');
  await side.fill('#liste', TABEL);
  await side.click('#indsaet');
}
const vandret = (side) => side.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
/** Synlige kontroller under 44 px uden for topbjælke, brødkrumme og sidefod (de har egne tjek). */
const smaa = (side) => side.evaluate(() => [...document.querySelectorAll('main button, main input, main select, main textarea, main summary')]
  .map((e) => [e, e.matches('[type=radio],[type=checkbox]') ? e.closest('label') : e])
  .filter(([, m]) => m.getClientRects().length && (m.getBoundingClientRect().height < 43.5 || m.getBoundingClientRect().width < 43.5))
  .map(([e]) => e.id || e.textContent.trim().slice(0, 30)));
const sidetal = (pdf) => (pdf.toString('latin1').match(/\/Type\s*\/Page(?![s\w])/g) || []).length;

for (const bredde of [320, 390, 768, 1280]) {
  const { ctx, side } = await ny(bredde);
  await trin(`${bredde} px: tom side`, async () => {
    assert.equal(await vandret(side), 0, 'vandret scroll');
    assert.match(await side.textContent('#ark'), /når der er valgt første og sidste aften/);
    assert.ok(await side.isDisabled('#udskriv'));
    assert.equal(await side.locator('main .sp-primaer').count(), 1);
    if (UD) await side.screenshot({ path: `${UD}/tom-${bredde}.png`, fullPage: true });
  });
  await trin(`${bredde} px: liste`, async () => {
    await fyld(side);
    assert.match(await side.textContent('#indsaetsvar'), /lagt ind/);
    await side.check('#tomme');
    await side.click('[data-ferie=u42]');
    assert.equal(await vandret(side), 0, 'vandret scroll');
    assert.deepEqual(await smaa(side), []);
    if (UD) await side.screenshot({ path: `${UD}/liste-${bredde}.png`, fullPage: true });
    await side.check('#plac-linje');
    assert.equal(await vandret(side), 0, 'vandret scroll på linjen');
    assert.equal(await side.locator('#ark .sp-tal').count(), 0);
  });
  await trin(`${bredde} px: kalender`, async () => {
    await side.check('#vis-kalender');
    assert.equal(await vandret(side), 0, 'vandret scroll');
    assert.ok(await side.isHidden('#placering'));
    assert.ok(await side.locator('#ark .sp-mnd').count() >= 8);
    const prRaekke = await side.evaluate(() => { const m = [...document.querySelectorAll('.sp-kalside .sp-mnd')].slice(0, 5); return m.filter((x) => x.offsetTop === m[0].offsetTop).length; });
    if (bredde < 600) assert.equal(prRaekke, 1);
    assert.deepEqual(await smaa(side), []);
    if (UD) await side.screenshot({ path: `${UD}/kalender-${bredde}.png`, fullPage: true });
  });
  await ctx.close();
}

{
  const { ctx, side } = await ny(1280);
  const udskrift = async (navn, baggrund) => {
    await side.emulateMedia({ media: 'print' });
    const pdf = await side.pdf({ preferCSSPageSize: true, printBackground: baggrund });
    if (UD) writeFileSync(`${UD}/${navn}.pdf`, pdf);
    await side.emulateMedia({ media: null });
    return sidetal(pdf);
  };
  await fyld(side);
  await trin('liste på A4: onsdagsprogrammet på én side, med og uden baggrunde og på linjen', async () => {
    assert.equal(await udskrift('liste', true), 1);
    assert.equal(await udskrift('liste-uden-baggrund', false), 1);
    await side.check('#plac-linje');
    assert.equal(await udskrift('liste-paa-linjen', true), 1);
    await side.check('#plac-nederst');
  });
  await trin('kalender på A4 tværs: fem måneder pr. side, to sider', async () => {
    await side.check('#vis-kalender');
    assert.equal(await side.locator('.sp-kalside').count(), 2);
    assert.equal(await udskrift('kalender', true), 2);
    assert.equal(await udskrift('kalender-uden-baggrund', false), 2);
    await side.emulateMedia({ media: 'print' });
    await side.setViewportSize({ width: 1062, height: 740 });
    const spild = await side.evaluate(() => [...document.querySelectorAll('.sp-kalside')].map((s) => s.scrollHeight));
    assert.ok(spild.every((h) => h <= 733), `højder ${spild} (siden er 733 px)`);
    await side.setViewportSize({ width: 1280, height: 900 });
    await side.emulateMedia({ media: null });
  });
  await trin('afkortet tekst i kalenderen har altid et notetal', async () => {
    const lange = ['Juleafslutning med gløgg', 'Generalforsamling og spil', 'Parturnering med handicap', 'Sæsonstart og velkomst', 'Kort navn'];
    for (const [i, navn] of lange.entries()) await side.fill(`#a-2026-${['09-09', '09-16', '09-23', '09-30', '10-07'][i]}`, navn);
    await side.emulateMedia({ media: 'print' });
    await side.setViewportSize({ width: 1062, height: 740 });
    const uden = await side.evaluate(() => [...document.querySelectorAll('.sp-dag')].filter((r) => { const t = r.querySelector('.sp-t'); return t && t.scrollWidth > t.clientWidth && !r.querySelector('sup'); }).map((r) => r.textContent));
    assert.deepEqual(uden, []);
    await side.setViewportSize({ width: 1280, height: 900 });
    await side.emulateMedia({ media: null });
    await side.check('#vis-liste');
  });
  await trin('gem som fil, ny sæson og hent fil giver samme ark', async () => {
    const foer = await side.innerHTML('#ark');
    const [dl] = await Promise.all([side.waitForEvent('download'), side.click('#gemfil')]);
    const fil = readFileSync(await dl.path());
    await side.click('#nysaeson');
    assert.match(side.dialoger.at(-1), /tømmes/);
    assert.equal(await side.inputValue('#titel'), 'Onsdagsbridge 2026/27');
    assert.equal(await side.inputValue('#start'), '');
    assert.ok(await side.isDisabled('#udskriv'));
    await side.setInputFiles('#filvalg', { name: 'x.json', mimeType: 'application/json', buffer: fil });
    await side.waitForFunction(() => document.querySelector('#start').value);
    assert.equal(await side.innerHTML('#ark'), foer);
  });
  await trin('ødelagt fil afvises, og kladden ændres ikke', async () => {
    const foer = await side.innerHTML('#ark');
    await side.setInputFiles('#filvalg', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"type":"andet"}') });
    await side.waitForFunction(() => document.querySelector('#filfejl').textContent);
    assert.equal(await side.textContent('#filfejl'), 'Filen kan ikke læses som et sæsonprogram.');
    assert.equal(await side.innerHTML('#ark'), foer);
  });
  await trin('indsat markup vises som tekst', async () => {
    await side.fill('#andet-dato', '2026-10-03');
    await side.fill('#andet-navn', '<img src=x onerror=alert(1)>');
    await side.click('#andet-tilfoej');
    assert.equal(await side.locator('main img').count(), 0);
    assert.match(await side.textContent('#ark'), /<img src=x/);
  });
  await trin('kladden huskes efter genindlæsning', async () => {
    await side.reload({ waitUntil: 'networkidle' });
    assert.equal(await side.inputValue('#titel'), 'Onsdagsbridge 2026/27');
    assert.match(await side.textContent('#ark'), /<img src=x/);
  });
  await trin('to datokolonner og datoer uden for sæsonen', async () => {
    await side.click('#nysaeson');
    await side.selectOption('#ugedag', '0');
    await side.fill('#start', '2026-09-07');
    await side.fill('#slut', '2027-04-26');
    await side.fill('#liste', `${TOSPALTER}\n12. aug. 2026\tSommerbridge`);
    await side.click('#indsaet');
    assert.match(await side.textContent('#udenfor'), /uden for sæsonen/);
    await side.click('#udenfor button:has-text("Udelad")');
    assert.equal((await side.textContent('#udenfor')).trim(), '');
    await side.click('[data-ferie=paaske]');
    assert.match(await side.textContent('#lukkede'), /22\. mar.*29\. mar/);
  });
  await ctx.close();
}
await browser.close();
server.close();
if (fejlliste.length) { console.log(`\n${fejlliste.length} fejl:\n${fejlliste.join('\n')}`); process.exit(1); }
console.log(`\nAlt i orden: ${antal} tjek (${URL_SIDE}).`);
