// Tegner kortsiderne som ren HTML med de samme visningsfunktioner som sidens og trænernes kort (tools/konventionskort.src.html,
// afsnittet fra "const KATEGORI" til "function vaelg("). Bruges af tools/byg_seo_kort.py og tools/build_konventionskort.py.
// Skriver JSON på stdout:  { kort: { <id>: { navn, title, beskrivelse, url, ld, html, traen } }, oversigt: "<html>", alle: [id…] }
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const HER = fileURLToPath(new URL('.', import.meta.url));
const ROD = join(HER, '..');
const src = readFileSync(join(HER, 'konventionskort.src.html'), 'utf8');
const script = /<script>\n([\s\S]*?)<\/script>/.exec(src)[1];
const visning = /\n(const KATEGORI = [\s\S]*?)\nfunction vaelg\(/.exec(script)[1];
if (/document\./.test(visning)) throw new Error('Visningsfunktionerne må ikke bruge document');

const idx = JSON.parse(readFileSync(join(ROD, 'data/kort/index.json'), 'utf8'));
const ALLE = idx.map((f) => JSON.parse(readFileSync(join(ROD, 'data/kort', f), 'utf8')));
const F = new Function('ALLE', `let MSD = null, MSV = null;\n${visning}\nreturn { fuld, seoMeta, jsonLd, trainerUrl, gruppe, GRUPPER, esc, kort, KORTSTI, setH: (h) => { H = h; } };`)(ALLE);

/* Kortsiderne har kortets navn som h1 (som siden selv, når KK_ID er sat). */
F.setH('h1');
const kort = {};
for (const k of ALLE) {
  const m = F.seoMeta(k);
  kort[k.id] = { navn: k.navn, title: m.title, beskrivelse: m.beskrivelse, url: m.url, ld: F.jsonLd(k), html: F.fuld(k), traen: F.trainerUrl(k) };
}
const oversigt = F.GRUPPER.map((g) => {
  const xs = ALLE.filter((k) => F.gruppe(k) === g);
  return xs.length ? `<section><h3>${F.esc(g)}</h3><ul>${xs.map((k) => `<li><a href="${F.KORTSTI}${encodeURIComponent(k.id)}.html">${F.kort(k.navn)}</a></li>`).join('')}</ul></section>` : '';
}).join('');
process.stdout.write(JSON.stringify({ kort, oversigt, alle: ALLE.map((k) => k.id) }));
