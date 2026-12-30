// Det store systemkort (holdturnering): egen tegning med samme rubrikker og inddeling som DBf's store kort
// (SPEC-systembygger-dbf-stort.md). Uden DBf's logo og blanket. Koordinaterne skrives som målt på et billede
// i 90 dpi og regnes om til punkt. To A4-sider på tværs.
import { effektiveSvar, dbfNummer, valgLinjer } from './logik.js';

export const ARK = { b: 842, h: 595 };
const p = (v) => Math.round(v * 80) / 100;

// WBF-kortet har de samme rubrikker med engelske overskrifter (SPEC-systembygger-wbf.md).
const ENGELSK = {
  'DEFENSIVE OG KONKURRERENDE MELDINGER': 'DEFENSIVE AND COMPETITIVE BIDDING', 'Indmeldinger (stil; svar; 1/2-trækket; genåbning)': 'Overcalls (style; responses; 1/2 level; reopening)',
  'Indmelding 1UT (2./4. hånd; svar; genåbning)': '1NT overcall (2nd/4th live; responses; reopening)', 'Springindmeldinger (stil; svar; usædvanlig sans)': 'Jump overcalls (style; responses; unusual NT)', 'Genåbning:': 'Reopening:',
  'Cuebid med/uden spring (stil; svar; genåbning)': 'Direct & jump cue bids (style; responses; reopening)', 'Mod sans (stærk/svag; genåbning; passet hånd)': 'Vs NT (vs strong/weak; reopening; passed hand)',
  'Mod spærreåbning (dbl.; cuebids; spring; sans)': 'Vs preempts (doubles; cue bids; jumps; NT bids)', 'Mod kunstige stærke åbninger (dvs. 1♣ og 2♣)': 'Vs artificial strong openings (i.e. 1♣ or 2♣)', 'Efter modpartens oplysningsdobling': 'Over opponents’ takeout double',
  'UDSPIL & SIGNALER': 'LEADS AND SIGNALS', 'Åbningsudspil (stil)': 'Opening leads style', Udspil: 'Lead', 'Makkers farve': 'In partner’s suit', Farve: 'Suit', Sans: 'NT', 'Senere i spillet': 'Subseq.', 'Øvrigt:': 'Other:',
  'Udspil (hvad det udspillede kort typisk er fra)': 'Leads (what the card led is typically from; X = small card led)', 'Mod farve': 'Vs suit', 'Mod sans': 'Vs NT', Es: 'Ace', Konge: 'King', Dame: 'Queen', Bonde: 'Jack', Højt: 'Hi-x', Lavt: 'Lo-x',
  'Signaler i prioriteret orden (L; U; K; A; F)': 'Signals in order of priority', 'L=lige; U=ulige; K=kald; A=afvisning; F=farveskift': '', 'Makkers udspil': 'Partner’s lead', 'Modp. udspil': 'Declarer’s lead', Afkast: 'Discarding',
  'Signaler (beskrivelse; inkl. trumfsignaler)': 'Signals (including trumps)', DOBLINGER: 'DOUBLES', 'Oplysningsdobling (stil; svar; genåbning)': 'Takeout doubles (style; responses; reopening)', 'Specielle, kunstige og konkurrerende D/RD': 'Special, artificial & competitive doubles/redoubles',
  SYSTEM: 'SYSTEM SUMMARY', 'Grundsystem og generel stil': 'General approach and style', 'Meldinger, som kan kræve særligt forsvar': 'Special bids that may require defense', 'Åbent forsvar-aftaler:': 'Openings:', 'Andet:': 'Other:',
  'Specielle kravsituationer': 'Special forcing sequences', 'Vigtige oplysninger, der ikke passer ind i skemaet': 'Important notes that don’t fit elsewhere', Bluff: 'Psychics',
  'BESKRIVELSE AF ÅBNINGSMELDINGER': 'OPENING BID DESCRIPTIONS', Åbning: 'Opening', 'Kunstig?': 'Artificial', 'Min.': 'Min. no.', antal: 'of', kort: 'cards', 'Neg.': 'Neg.', 'dbl.': 'dbl.', indtil: 'thru',
  Beskrivelse: 'Description', Svar: 'Responses', 'Videre meldeforløb': 'Subsequent auction', 'Meldinger af': 'Passed hand', 'forhåndspasset hånd': 'bidding', SLEMKONVENTIONER: 'HIGH LEVEL BIDDING', '1UT': '1NT', '2UT': '2NT', '3UT': '3NT', '4UT': '4NT',
};
export const overskrifter = ENGELSK;

function side(en) {
  const s = { linjer: [], baand: [], tekster: [], celler: [] };
  const o = (t) => (en ? ENGELSK[t] ?? t : t);
  s.h = (x0, x1, y) => s.linjer.push([p(x0), p(y), p(x1), p(y)]);
  s.v = (x, y0, y1) => s.linjer.push([p(x), p(y0), p(x), p(y1)]);
  s.t = (x, y, tekst, a = {}) => s.tekster.push({ x: p(x), y: p(y), tekst: o(tekst), ...a });
  /** Overskrift på grå bjælke; stor = mørk bjælke med hvid tekst. */
  s.bar = (x0, x1, y0, y1, tekst, stor) => {
    s.baand.push({ x: p(x0), y: p(y0), b: p(x1 - x0), h: p(y1 - y0), farve: stor ? '#333' : '#e4e4e4' });
    s.t(stor ? (x0 + x1) / 2 : x0 + 4, y1 - 3.5, tekst, { fed: true, ...(stor ? { midt: true, hvid: true } : {}) });
    s.h(x0, x1, y0); s.h(x0, x1, y1);
  };
  s.celle = (navn, x0, x1, y0, y1, rubrikker, mere = {}) => s.celler.push({ navn, x: p(x0) + 0.9, y: p(y0) + 0.9, b: p(x1 - x0) - 1.8, h: p(y1 - y0) - 1.8, rubrikker, ...mere });
  return s;
}

/** Linjerne i et afsnit fra y0 til y1 med rækker pr. y i listen. */
const streger = (s, x0, x1, ys) => ys.forEach((y) => s.h(x0, x1, y));

function side1(en) {
  const s = side(en);
  const A = 28, B = 343, C = 681, E = 996, BUND = 684;
  for (const x of [A, B, C, E]) s.v(x, 40, BUND);
  s.h(A, E, 40); s.h(A, E, BUND);

  // Venstre spalte: forsvar og konkurrerende meldinger.
  s.bar(A, B, 40, 55, 'DEFENSIVE OG KONKURRERENDE MELDINGER', true);
  const venstre = [
    ['Indmeldinger (stil; svar; 1/2-trækket; genåbning)', 55, 74, 159, 'indmeldinger'],
    ['Indmelding 1UT (2./4. hånd; svar; genåbning)', 159, 173, 244, ['indmelding-1nt', 'indmelding-1nt-svar', 'indmelding-4haand']],
    ['Springindmeldinger (stil; svar; usædvanlig sans)', 244, 258, 300, ['springindmeldinger', 'minorspring']],
    ['Cuebid med/uden spring (stil; svar; genåbning)', 315, 329, 386, 'cuebid'],
    ['Mod sans (stærk/svag; genåbning; passet hånd)', 386, 400, 457, 'mod-sans'],
    ['Mod spærreåbning (dbl.; cuebids; spring; sans)', 457, 471, 542, ['mod-spaerreaabning', 'mod-spaer-34', 'mod-multi']],
    ['Mod kunstige stærke åbninger (dvs. 1♣ og 2♣)', 542, 556, 613, 'mod-kunstige'],
    ['Efter modpartens oplysningsdobling', 613, 627, 684, 'efter-od']];
  for (const [titel, y0, y1, y2, r] of venstre) {
    s.bar(A, B, y0, y1, titel);
    for (let y = y1 + 14.2; y < y2 - 5; y += 14.2) s.h(A, B, y);
    s.h(A, B, y2);
    s.celle(titel, A, B, y1, y2, [r].flat());
  }
  s.t(32, 311, 'Genåbning:');
  s.h(A, B, 315);

  // Midterste spalte: udspil, signaler og doblinger.
  s.bar(B, C, 40, 55, 'UDSPIL & SIGNALER', true);
  s.bar(B, C, 55, 74, 'Åbningsudspil (stil)');
  s.t(461, 85, 'Udspil'); s.t(565, 85, 'Makkers farve');
  // WBF-kortet har ikke linjen "Gennem spilfører"; den står dér under Other.
  const bund = en ? 130 : 145;
  streger(s, B, C, [88, 102, 116, 130, 145, 159]);
  s.v(456, 74, bund); s.v(561, 74, bund);
  [['Farve', 'farve', 88], ['Sans', 'sans', 102], ['Senere i spillet', 'senere', 116], ['Gennem spilfører', 'spilfoerer', 130]].slice(0, en ? 3 : 4).forEach(([n, k, y]) => {
    s.t(347, y + 11, n);
    s.celle(`Åbningsudspil ${n}`, 456, 561, y, y + 14, [`udspil-${k}`]);
    s.celle(`Makkers farve ${n}`, 561, C, y, y + 14, [`udspil-${k}-makker`]);
  });
  s.t(347, bund + 11, 'Øvrigt:'); s.celle('Udspil øvrigt', 385, C, bund, 159, [...(en ? ['udspil-spilfoerer', 'udspil-spilfoerer-makker'] : []), 'udspil-oevrigt', 'farveskift']);
  s.bar(B, C, 159, 173, 'Udspil (hvad det udspillede kort typisk er fra)');
  s.t(355, 184, 'Udspil'); s.t(438, 184, 'Mod farve'); s.t(580, 184, 'Mod sans');
  s.v(400, 173, 300); s.v(530, 173, 300);
  streger(s, B, C, [187]);
  ['es', 'konge', 'dame', 'bonde', 'tier', 'ni', 'hojt', 'lavt'].forEach((k, i) => {
    const y = [187, 201, 216, 230, 244, 258, 272, 286, 300][i], y1 = [201, 216, 230, 244, 258, 272, 286, 300][i];
    const n = ['Es', 'Konge', 'Dame', 'Bonde', '10', '9', 'Højt', 'Lavt'][i];
    s.h(B, C, y1); s.t(347, y1 - 3, n);
    s.celle(`Udspil ${n} mod farve`, 400, 530, y, y1, [`udkort-${k}-farve`]);
    s.celle(`Udspil ${n} mod sans`, 530, C, y, y1, [`udkort-${k}-sans`]);
  });
  s.bar(B, C, 300, 315, 'Signaler i prioriteret orden (L; U; K; A; F)');
  s.t(512, 326, 'L=lige; U=ulige; K=kald; A=afvisning; F=farveskift', { midt: true });
  s.t(408, 340, 'Makkers udspil'); s.t(513, 340, 'Modp. udspil'); s.t(620, 340, 'Afkast');
  streger(s, B, C, [329, 343, 357, 371, 386, 400, 414, 428]);
  for (const x of [400, 498, 595]) s.v(x, 329, 428);
  [['farve', 'Farve', [343, 357, 371, 386]], ['sans', 'Sans', [386, 400, 414, 428]]].forEach(([k, n, ys]) => {
    s.t(347, ys[0] + 11, n);
    for (let i = 0; i < 3; i++) {
      s.t(387, ys[i] + 11, String(i + 1));
      [['makker', 400, 498], ['modp', 498, 595], ['afkast', 595, C]].forEach(([kol, x0, x1]) =>
        s.celle(`Signal ${n} ${i + 1} ${kol}`, x0, x1, ys[i], ys[i + 1], [`sig-${k}-${i + 1}-${kol}`]));
    }
  });
  s.bar(B, C, 428, 443, 'Signaler (beskrivelse; inkl. trumfsignaler)');
  streger(s, B, C, [457, 471, 485, 499, 513]);
  s.celle('Signaler', B, C, 443, 513, ['sig-beskrivelse']);
  s.bar(B, C, 513, 527, 'DOBLINGER', true);
  s.bar(B, C, 527, 542, 'Oplysningsdobling (stil; svar; genåbning)');
  streger(s, B, C, [556, 570, 585, 599]);
  s.celle('Oplysningsdobling', B, C, 542, 599, ['oplysningsdobling']);
  s.bar(B, C, 599, 613, 'Specielle, kunstige og konkurrerende D/RD');
  streger(s, B, C, [627, 641, 656, 670]);
  s.celle('Specielle doblinger', B, C, 613, BUND, ['specielle-doblinger']);

  // Højre spalte: turnering, spillere og system.
  if (en) {
    s.t((C + E) / 2, 68, 'CONVENTION CARD', { fed: true, midt: true, str: 20 });
    s.t((C + E) / 2, 84, 'WBF format', { midt: true, str: 9 });
    streger(s, C, E, [92, 105, 118, 131, 145]); s.v(772, 92, 159);
    [['Category', 'kategori'], ['Country', 'land'], ['Event', 'turnering'], ['Players', 'navn1'], ['', 'navn2']].forEach(([n, k], i) => {
      const y = [92, 105, 118, 131, 145, 159];
      s.t(685, y[i] + 10.5, n); s.celle(k, 772, E, y[i], y[i + 1], [], { person: k });
    });
  } else {
  s.t((C + E) / 2, 72, 'SYSTEMKORT', { fed: true, midt: true, str: 24 });
  s.t((C + E) / 2, 92, 'til holdturnering', { fed: true, midt: true, str: 9 });
  streger(s, C, E, [102, 130, 159]);
  s.h(C, 914, 116); s.h(772, E, 145);
  s.v(772, 102, 159); s.v(914, 102, 130); s.v(818, 130, 159);
  s.t(685, 113, 'Turnering'); s.t(685, 127, 'Division/række'); s.t(685, 148, 'Medl.nr./navn');
  s.t(955, 113, 'Hold', { midt: true }); s.t(955, 126, 'nr.', { midt: true });
  s.celle('Turnering', 772, 914, 102, 116, [], { person: 'turnering' });
  s.celle('Division', 772, 914, 116, 130, [], { person: 'division' });
  s.celle('Holdnr.', 914, E, 130, 144, [], { person: 'holdnr' });
  s.celle('Spiller a', 772, 818 + 80, 130, 145, [], { person: 'spiller1' });
  s.celle('Spiller b', 772, 818 + 80, 145, 159, [], { person: 'spiller2' });
  }
  s.bar(C, E, 159, 173, 'SYSTEM', true);
  s.bar(C, E, 173, 187, 'Grundsystem og generel stil');
  for (let y = 201; y <= 300; y += 14.15) s.h(C, E, y);
  s.celle('Grundsystem', C, E, 187, 300, ['grundsystem']);
  s.bar(C, E, 300, 315, 'Meldinger, som kan kræve særligt forsvar');
  s.t(685, 326, 'Åbent forsvar-aftaler:', { fed: true });
  streger(s, C, E, [329, 343, 357, 371, 386]);
  s.celle('Åbent forsvar', C, E, 329, 386, ['aabent-forsvar']);
  s.t(685, 397, 'Andet:', { fed: true });
  for (let y = 400; y < 527; y += 14.1) s.h(C, E, y);
  s.celle('Andet forsvar', C, E, 400, 527, ['forsvar-andet']);
  s.bar(C, E, 527, 542, 'Specielle kravsituationer');
  streger(s, C, E, [556, 570, 585]);
  s.celle('Kravsituationer', C, E, 542, 585, ['kravsituationer']);
  s.bar(C, E, 585, 599, 'Vigtige oplysninger, der ikke passer ind i skemaet');
  streger(s, C, E, [613, 627, 641]);
  s.celle('Vigtige oplysninger', C, E, 599, 641, ['vigtige-oplysninger']);
  s.bar(C, E, 641, 656, 'Bluff');
  streger(s, C, E, [670]);
  s.celle('Bluff', C, E, 656, BUND, ['bluff-hyppighed', 'bluff-moenster']);
  return s;
}

// Åbningstabellen: [mærke, id, top, bund, antal linjer i tekstkolonnerne]
const AABN = [['1♣', '1c', 105, 176, 4], ['1♦', '1d', 176, 229, 3], ['1♥', '1h', 229, 265, 2], ['1♠', '1s', 265, 300, 2], ['1UT', '1nt', 300, 371, 4], ['2♣', '2c', 371, 407, 2], ['2♦', '2d', 407, 442, 2],
  ['2♥', '2h', 442, 460, 1], ['2♠', '2s', 460, 478, 1], ['2UT', '2nt', 478, 495, 1], ['3♣', '3c', 495, 513, 1], ['3♦', '3d', 513, 531, 1], ['3♥', '3h', 531, 548, 1], ['3♠', '3s', 548, 566, 1],
  ['3UT', '3nt', 566, 584, 1], ['4♣', '4c', 584, 601, 1], ['4♦', '4d', 601, 620, 1], ['4♥', '4h', 620, 638, 1], ['4♠', '4s', 638, 655, 1], ['4UT', '4nt', 655, 673, 1]];
const KOL = [['kunstig', 73, 129], ['min', 129, 174], ['negdbl', 174, 219], ['besk', 219, 414], ['svar', 414, 625], ['videre', 625, 838], ['forhaand', 838, 996]];

function side2(en) {
  const s = side(en);
  const A = 28, E = 996, SLEM = 625, SLEMTOP = 531;
  s.bar(A, E, 40, 58, 'BESKRIVELSE AF ÅBNINGSMELDINGER', true);
  s.h(A, E, 105); s.h(A, E, 673);
  s.v(A, 40, 673); s.v(E, 40, 673);
  for (const [, x0] of KOL) s.v(x0, 58, x0 <= SLEM ? 673 : SLEMTOP);
  [['Åbning', 50, 84], ['Kunstig?', 101, 84], ['Min.', 151, 72], ['antal', 151, 84], ['kort', 151, 96], ['Neg.', 196, 72], ['dbl.', 196, 84], ['indtil', 196, 96],
    ['Beskrivelse', 316, 84], ['Svar', 519, 84], ['Videre meldeforløb', 731, 84], ['Meldinger af', 917, 77], ['forhåndspasset hånd', 917, 90]]
    .forEach(([t, x, y]) => s.t(x, y, t, { midt: true }));
  for (const [m, id, y0, y1, n] of AABN) {
    const slem = y0 >= SLEMTOP;
    s.t(50, (y0 + y1) / 2 + 3, m, { midt: true });
    s.h(A, slem ? SLEM : E, y1);
    for (let i = 1; i < n; i++) s.h(219, E, y0 + ((y1 - y0) * i) / n);
    for (const [kol, x0, x1] of KOL) {
      if (slem && x0 >= SLEM) continue;
      // Svarene på 1♥ og 1♠ gælder begge; på WBF-kortet står de i ét felt over begge linjer.
      if (en && /^1[hs]$/.test(id) && x0 >= 414) {
        if (id === '1h') s.celle(`Åbning 1♥ og 1♠ ${kol}`, x0, x1, y0, 300, [`aab-1h-${kol}`, `aab-1s-${kol}`]);
        continue;
      }
      s.celle(`Åbning ${m} ${kol}`, x0, x1, y0, y1, [`aab-${id}-${kol}`]);
    }
  }
  s.bar(SLEM, E, SLEMTOP, 548, '');
  s.t((SLEM + E) / 2, 544, 'SLEMKONVENTIONER', { fed: true, midt: true });
  for (const y of [566, 584, 601, 620, 638, 655]) s.h(SLEM, E, y);
  s.celle('Slemkonventioner', SLEM, E, 548, 673, ['slemkonventioner']);
  return s;
}

const KORT = { E: 'A', D: 'Q', B: 'J' };
const HYPPIGHED = { aldrig: 'never', sjældent: 'rarely', ofte: 'often' };
/** En aftale på engelsk: udspilskort og bluff bogstav for bogstav, resten fra ordbogen. Egen tekst bliver stående og noteres i uoversat. */
export function tilEngelsk(t, rubrik, ordbog, uoversat = new Set()) {
  if (/^udkort-/.test(rubrik) && /^[EKDB109xX, ]+$/.test(t)) return t.replace(/[EDB]/g, (k) => KORT[k]);
  if (rubrik === 'bluff-hyppighed' && /^[ab] (aldrig|sjældent|ofte)(, b (aldrig|sjældent|ofte))?$/.test(t)) return t.replace(/aldrig|sjældent|ofte/g, (k) => HYPPIGHED[k]);
  // Nogle tekster betyder noget bestemt i én rubrik ("11–14 hp" i 4. hånd er en genåbning); de står i ordbogen med rubrikken foran.
  for (const n of [`${rubrik}: ${t}`, t]) if (Object.hasOwn(ordbog, n)) return ordbog[n];
  if (/\p{L}{2}/u.test(t.replace(/NT|\bhp\b/g, ''))) uoversat.add(t);
  return t.replace(/\bhp\b/g, ordbog.hp || 'hp');
}
const TEGN = { h: '♥', s: '♠' };

export const sider = (en) => [side1(en), side2(en)];

/** Teksten i hver celle på begge sider og de udfyldte rubrikker uden plads på kortet. */
export function storeTekster(system, valgData, rubrikker, ordbog) {
  const svar = effektiveSvar(system, valgData, rubrikker);
  const brugt = new Set();
  const uoversat = new Set();
  const oversat = ordbog ? (t, r) => tilEngelsk(t, r, ordbog, uoversat) : (t) => t;
  const linjer = ordbog ? valgLinjer(system, valgData) : [];
  // Spærreåbningerne besvares samlet ved 3♣ og 4♣; på WBF-kortet står svaret ved hver åbning.
  for (const [felt, til] of [['v10', ['3d', '3h', '3s']], ['v12', ['4d']]]) {
    const x = linjer.find((y) => y.felt.id === felt);
    if (!x) continue;
    const tekst = [...x.valgte.map((o) => o.kort), x.eget].filter(Boolean).join('; ');
    for (const a of til) if (!(a === '3s' && x.valgte.some((o) => o.ekstra?.['aab-3c-kunstig']))) svar[`aab-${a}-besk`] ||= tekst;
  }
  // Kunstige og tofarvede åbninger er de meldinger, som modstanderne kan få brug for et forsvar mod; den stærke 2♣ er det ikke.
  if (ordbog && !svar['aabent-forsvar']) svar['aabent-forsvar'] = AABN.filter(([, id]) => id !== '2c' && (svar[`aab-${id}-kunstig`]
    || linjer.some((x) => x.felt.maal === `aab-${id}-besk` && x.valgte.some((o) => o.type === 's'))) && svar[`aab-${id}-besk`])
    .map(([m, id]) => `${ENGELSK[m] || m} ${svar[`aab-${id}-besk`].split(/\n|; /).map((t) => t.trim()).filter(Boolean).map((t) => oversat(t, `aab-${id}-besk`)).join(', ')}`).join('; ');
  // Egen tekst i et felt over to åbninger får åbningen foran, når den kun står ved den ene.
  const egne = (r) => (system.svar?.[r] || '').split(/\n|; /).map((x) => x.trim());
  const medAabning = (t, r, c) => {
    const m = r.match(/^aab-1([hs])-/);
    if (!m || c.rubrikker.length < 2 || !egne(r).includes(t) || c.rubrikker.every((x) => egne(x).includes(t))) return '';
    return `1${TEGN[m[1]]}: `;
  };
  const ud = sider(!!ordbog).map((s) => ({
    ...s,
    celler: s.celler.map((c) => {
      for (const r of c.rubrikker) brugt.add(r);
      if (c.person) {
        const v = c.person.startsWith('spiller') ? [(system.navne || {})['navn' + c.person.slice(-1)], dbfNummer(system, c.person)].filter(Boolean).join(', ') : (system.navne || {})[c.person] || '';
        return { ...c, tekst: v };
      }
      const dele = c.rubrikker.flatMap((r) => (svar[r] || '').split(/\n|; /).map((t) => t.trim()).filter(Boolean).map((t) => (r === 'aabent-forsvar' && ordbog && !system.svar?.[r] ? t : medAabning(t, r, c) + oversat(t, r))));
      return { ...c, tekst: [...new Set(dele)].join('; ') };
    }),
  }));
  return { sider: ud, udenPlads: rubrikker.filter((r) => svar[r.id] && !brugt.has(r.id)).map((r) => r.dbf), uoversat: [...uoversat] };
}
