// Node-delen af tools/tjek_mine_konventioner.py (SPEC-mine-konventioner.md, accepttest 1–7). Kontrakten med
// modulerne i assets/mine/ står øverst i tjek_mine_konventioner.py. Læser en liste opgaver som JSON på stdin og
// skriver en liste svar som JSON på stdout. Hænderne sendes til og fra Python som tekst: "EK2.DB3.T98.7654"
// (spar.hjerter.ruder.klør, E K D B T for 14–10). Modulerne læses kun.
import { performance } from 'node:perf_hooks';

const MINE = new URL('../assets/mine/', import.meta.url);
const format = await import(new URL('format.js', MINE).href);
const regler = await import(new URL('regler.js', MINE).href);
const haender = await import(new URL('haender.js', MINE).href);
const huljaeger = await import(new URL('huljaeger.js', MINE).href);

const FARVER = ['S', 'H', 'D', 'C'];
const TEGN = { 14: 'E', 13: 'K', 12: 'D', 11: 'B', 10: 'T' };
const VAERDI = { E: 14, K: 13, D: 12, B: 11, T: 10 };

const tilTekst = (h) => FARVER.map((f) => [...h[f]].sort((a, b) => b - a).map((v) => TEGN[v] ?? String(v)).join('')).join('.');
const fraTekst = (s) => Object.fromEntries(s.split('.').map((x, i) => [FARVER[i], [...x].map((c) => VAERDI[c] ?? Number(c))]));

function situation(konvention, id) {
  const s = konvention.situationer.find((x) => x.id === id);
  if (!s) throw new Error(`situationen ${id} findes ikke i ${konvention.id}`);
  return s;
}

async function udfoer(o) {
  switch (o.op) {
    case 'valider':
      return format.valider(o.objekt);
    case 'evaluer': {
      const s = situation(o.konvention, o.situation);
      return o.haender.map((t) => {
        const r = regler.evaluer(s, fraTekst(t));
        return [r.udfald, r.bud ?? null, r.regel ?? null];
      });
    }
    case 'del': {
      const r = await haender.delHaender({ froe: o.froe, antal: o.antal, forudsaetning: o.forudsaetning ?? null });
      return { haender: r.haender.map(tilTekst), forsoeg: r.forsoeg, graenseNaaet: r.graenseNaaet };
    }
    case 'del_evaluer': {
      const s = situation(o.konvention, o.situation);
      const r = await haender.delHaender({ froe: o.froe, antal: o.antal, forudsaetning: s.forudsaetning ?? null });
      const svar = r.haender.map((h) => {
        const e = regler.evaluer(s, h);
        return [e.udfald, e.bud ?? null, e.regel ?? null];
      });
      return { haender: r.haender.map(tilTekst), forsoeg: r.forsoeg, graenseNaaet: r.graenseNaaet, svar };
    }
    case 'afproev':
      return huljaeger.afproev(o.konvention, { froe: o.froe, antal: o.antal });
    case 'afproevSystem':
      return huljaeger.afproevSystem(o.system, o.konventioner, { froe: o.froe, antal: o.antal });
    case 'tid': {
      const t0 = performance.now();
      const r = await huljaeger.afproev(o.konvention, { froe: o.froe, antal: o.antal });
      return { ms: performance.now() - t0, antal: r.situationer.map((x) => x.antal) };
    }
    default:
      throw new Error(`ukendt opgave ${o.op}`);
  }
}

let ind = '';
for await (const bid of process.stdin) ind += bid;
const ud = [];
for (const o of JSON.parse(ind)) ud.push(await udfoer(o));
process.stdout.write(JSON.stringify(ud));
