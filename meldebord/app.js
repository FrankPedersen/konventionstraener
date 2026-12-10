// Meldebordet: siden meldebord/index.html (SPEC-meldebord.md). Lobbyen, bordet, meldeboksen med Alert og gennemgangen.
// Spillet er en tilstand i linkets #-del (kort, giver, meldinger): link på skift mellem makkerne uden server. Teksterne står
// på dansk og engelsk som T(dansk, engelsk) efter assets/lang.js. Reglerne står i logik.js.
import {
  PLADSER, PLADS_NAVN, MAAL, lavBord, lovlige, slut, paaTur, medAutoPas, kontrakt, kontraktTekst, naaetMaal, pbn, lavLink, laesLink,
  facit, alertForslag, hpAf, moensterAf, giverForNr, zoneForNr, partner, fingeraftryk, konventionerIForloeb, haenderFraKort,
} from './logik.js';

const G = globalThis;
const T = (da, en) => (G.LANG === 'en' ? en : da);
const W = (w) => (typeof G.W === 'function' ? G.W(w) : w);
const LAGER = 'mine-konventioner:v1';
const SYSTEM_VALG = 'meldebord:system';
const SYM = { S: '♠', H: '♥', D: '♦', C: '♣' };
const NAVN = (p) => W(PLADS_NAVN[p]);
const ZONE_TEKST = { None: ['Ingen', 'None'], NS: ['Nord–Syd', 'North–South'], EW: ['Øst–Vest', 'East–West'], All: ['Alle', 'Both'] };

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sym = (s) => esc(s).replace(/[♠♥♦♣]/g, (c) => `<span class="su ${c === '♥' || c === '♦' ? 'su-h' : 'su-s'}">${c}</span>`);
const kortNavn = (v) => ({ 14: T('E', 'A'), 13: 'K', 12: T('D', 'Q'), 11: T('B', 'J') }[v] ?? String(v));

function haandHtml(h, { lang = false } = {}) {
  return ['S', 'H', 'D', 'C'].map((f) => `${sym(SYM[f])} ${(h[f] || []).map(kortNavn).join(' ') || '—'}`).join(lang ? ' ' : '<br>');
}
const budHtml = (b) => (b === 'Pas' || b === 'X' || b === 'XX' ? esc(b === 'Pas' ? W('Pas') : b) : sym(b));

function lager() {
  try { const o = JSON.parse(G.localStorage.getItem(LAGER) || '{}'); return { konventioner: o.konventioner || [], systemer: o.systemer || [] }; } catch { return { konventioner: [], systemer: [] }; }
}
const hentValg = () => { try { return G.localStorage.getItem(SYSTEM_VALG) || ''; } catch { return ''; } };
const gemValg = (v) => { try { G.localStorage.setItem(SYSTEM_VALG, v); } catch { /* ingen lager */ } };

const tomRamme = () => ({ laengder: { S: '', H: '', D: '', C: '' }, hpFra: '', hpTil: '' });
const S = {
  vis: 'lobby', mode: 'link', besked: null,
  form: { maal: 'fri', syd: tomRamme(), nord: tomRamme(), nr: 1, giver: 'N', zone: 'None', system: hentValg() },
  t: null, me: 'S', alene: false, valgt: null, alertAaben: false, alertTekst: '', kopieret: false,
};
S.form.giver = giverForNr(1);
S.form.zone = zoneForNr(1);

const root = () => G.document.getElementById('meldebord');

function systemInfo() {
  const l = lager();
  const sys = l.systemer.find((s) => s.id === S.form.system) || null;
  return { sys, konventioner: sys ? konventionerIForloeb(sys, l.konventioner) : [], alle: l, hash: sys ? fingeraftryk(sys, l.konventioner) : '' };
}

// ---------- tilstand og link ----------

function gemLink() {
  if (!S.t) return;
  const h = lavLink({ ...S.t, melder: S.alene ? null : partner(S.me) });
  try { G.history.replaceState(null, '', `#${h}`); } catch { /* ingen historik */ }
}
const linkTekst = () => `${G.location.origin}${G.location.pathname}${G.location.hash}`;

function fraHash() {
  if (!G.location.hash) return false;
  const r = laesLink(G.location.hash);
  if (r.fejl) { S.vis = 'lobby'; S.besked = r.fejl; return true; }
  S.t = r.tilstand;
  S.me = r.tilstand.melder || partner(r.tilstand.designer);
  S.alene = false;
  S.besked = null;
  S.vis = slut(S.t.calls) ? 'gennem' : 'bord';
  return true;
}

function start() {
  const f = S.form;
  const ramme = (r) => ({ laengder: r.laengder, hpFra: r.hpFra, hpTil: r.hpTil });
  const b = lavBord({ froe: (G.crypto.getRandomValues(new Uint32Array(1))[0]) >>> 0, syd: ramme(f.syd), nord: ramme(f.nord) });
  if (b.fejl) { S.besked = b.fejl; render(); return; }
  const { hash } = systemInfo();
  S.t = { kort: b.kort, giver: f.giver, nr: Number(f.nr) || 1, zone: f.zone, maal: f.maal, designer: 'S', calls: medAutoPas([], f.giver), alerts: {}, hash };
  S.alene = S.mode === 'alene';
  S.me = 'S';
  S.besked = null;
  S.valgt = null;
  S.vis = slut(S.t.calls) ? 'gennem' : 'bord';
  gemLink();
  render();
}

function meld() {
  const t = S.t;
  if (!S.valgt || !lovlige(t.calls, t.giver).includes(S.valgt)) return;
  const i = t.calls.length;
  const alerts = { ...t.alerts };
  if (S.alertAaben && S.alertTekst.trim()) alerts[i] = S.alertTekst.trim().slice(0, 80);
  t.alerts = alerts;
  t.calls = medAutoPas([...t.calls, S.valgt], t.giver);
  S.valgt = null; S.alertAaben = false; S.alertTekst = ''; S.kopieret = false;
  S.vis = slut(t.calls) ? 'gennem' : 'bord';
  gemLink();
  render();
}

// ---------- tegning ----------

function brodkrumme() {
  return `<p class="eyebrow"><a href="../index.html">${T('Konventionstræner', 'Convention trainer')}</a> › <a href="../mine-konventioner.html">${T('Mine konventioner', 'My conventions')}</a> › ${T('Meldebordet', 'The bidding table')}</p>`;
}

function felterHtml(navn, r) {
  const l = (f, sy, cls = '') => `<label>${cls ? `<span class="r">${sy}</span>` : sy}<input class="n" data-f="${navn}.${f}" value="${esc(r.laengder[f])}" aria-label="${esc(SYM[f])} ${T('antal', 'count')}" inputmode="numeric" autocomplete="off"></label>`;
  return `${l('S', '♠')}${l('H', '♥', 'r')}${l('D', '♦', 'r')}${l('C', '♣')}
    <label>hp <input class="h" data-f="${navn}.hpFra" value="${esc(r.hpFra)}" inputmode="numeric" aria-label="hp ${T('fra', 'from')}"> – <input class="h" data-f="${navn}.hpTil" value="${esc(r.hpTil)}" inputmode="numeric" aria-label="hp ${T('til', 'to')}"></label>`;
}

function lobbyHtml() {
  const f = S.form;
  const { alle } = systemInfo();
  const sysValg = [`<option value="">${T('Intet system (kun hænder og forløb)', 'No system (hands and auction only)')}</option>`,
    ...alle.systemer.map((s) => `<option value="${esc(s.id)}"${s.id === f.system ? ' selected' : ''}>${esc(s.navn || s.id)}</option>`)].join('');
  const fejl = { ramme: T('Rammerne kan ikke læses. Længder skrives som 3 (præcis), 3+ (mindst) eller 3- (højst), og de må højst give 13 kort.', 'The frames cannot be read. Write lengths as 3 (exactly), 3+ (at least) or 3- (at most), and they must not add up to more than 13 cards.'),
    snaever: T('Der blev ikke fundet hænder inden for rammerne. Rammerne er for snævre; udvid hp eller længderne.', 'No hands were found within the frames. The frames are too narrow; widen the hp or the lengths.'),
    uddeling: T('Linket kan ikke læses som et bord. Det er afkortet eller ændret.', 'The link cannot be read as a board. It is cut off or changed.'),
    felt: T('Linket mangler en oplysning eller har en ugyldig værdi.', 'The link lacks a detail or has an invalid value.'),
    melding: T('Meldingerne i linket er ikke lovlige.', 'The calls in the link are not legal.') }[S.besked];
  return `${brodkrumme()}<h1>${T('Meldebordet', 'The bidding table')}</h1>
  <p class="deck">${T('Melding med makker ved et bord uden login. Den ene makker designer opgaven, og meldingerne sammenlignes bagefter med systemet.', 'Bidding with your partner at a table without a login. One partner designs the task, and the calls are compared with the system afterwards.')}</p>
  ${fejl ? `<p class="mb-besked fejl" role="status">${fejl}</p>` : ''}
  <section class="mb-boks"><h2>${T('Design opgaven', 'Design the task')}</h2>
  <div class="mb-raekke"><label>${T('Spiltilstand', 'Mode')} <select data-f="mode"><option value="link"${S.mode === 'link' ? ' selected' : ''}>${T('Makkerpar, link på skift', 'Partners, link by turns')}</option><option value="alene"${S.mode === 'alene' ? ' selected' : ''}>${T('Øv alene (begge pladser)', 'Practise alone (both seats)')}</option></select></label></div>
  <p class="small">${T('Du designer og sidder Syd, spiller med og kender ikke hænderne: de trækkes tilfældigt inden for rammerne, og du ser kun din egen hånd. Makker sidder Nord og kender hverken rammer eller mål. Rammerne bør være brede.', 'You design and sit South, you play and do not know the hands: they are drawn at random within the frames, and you see only your own hand. Your partner sits North and knows neither frames nor goal. The frames should be wide.')}</p>
  <div class="mb-raekke"><label>${T('Målet', 'The goal')} <select data-f="maal">${MAAL.map((m) => `<option value="${esc(m)}"${m === f.maal ? ' selected' : ''}>${m === 'fri' ? T('Intet mål (fri)', 'No goal (free)') : m === 'delkontrakt' ? T('Delkontrakt (ingen udgang)', 'Part score (no game)') : esc(m)}</option>`).join('')}</select></label></div>
  <p class="small">${T('Længder: tal (3), mindst (3+) eller højst (3-); tomt felt er vilkårligt. hp er samlet for hånden.', 'Lengths: a number (3), at least (3+) or at most (3-); an empty field is any. hp is the total for the hand.')}</p>
  <div class="mb-raekke"><b>${NAVN('S')}</b> ${felterHtml('syd', f.syd)}</div>
  <div class="mb-raekke"><b>${NAVN('N')}</b> ${felterHtml('nord', f.nord)}</div>
  <p class="small">${T('Øst og Vest får tilfældige kort og passer.', 'East and West get random cards and pass.')}</p>
  <div class="mb-raekke"><label>${T('Bord nr.', 'Board')} <input class="n" data-f="nr" value="${esc(f.nr)}" inputmode="numeric"></label>
  <label>${T('Giver', 'Dealer')} <select data-f="giver">${PLADSER.map((p) => `<option value="${p}"${p === f.giver ? ' selected' : ''}>${NAVN(p)}</option>`).join('')}</select></label>
  <label>${T('Zone', 'Vulnerability')} <select data-f="zone">${Object.entries(ZONE_TEKST).map(([k, v]) => `<option value="${k}"${k === f.zone ? ' selected' : ''}>${T(v[0], v[1])}</option>`).join('')}</select></label></div>
  <div class="mb-raekke"><label>${T('Dit system', 'Your system')} <select data-f="system">${sysValg}</select></label></div>
  <p class="small">${T('Systemet hentes fra', 'The system is taken from')} <a href="../mine-konventioner.html">${T('Mine konventioner', 'My conventions')}</a> ${T('i denne browser og bruges kun til facit og forslag til Alert.', 'in this browser and is used only for the key and for Alert suggestions.')}</p>
  <div class="mb-raekke"><button type="button" class="mb-knap pri" data-h="start">${T('Start spillet', 'Start the game')}</button></div></section>`;
}

function pladsHtml(p, t, visning) {
  const mig = visning.synlige.includes(p);
  const kls = ['mb-plads', mig ? 'mig' : '', !slut(t.calls) && paaTur(t.calls, t.giver) === p ? 'paaTur' : ''].filter(Boolean).join(' ');
  let ind;
  if (mig) {
    const h = haenderFraKort(t.kort)[p];
    ind = `${haandHtml(h)}<span class="mb-tegn">${hpAf(h)} hp · ${moensterAf(h)}</span>`;
  } else if (visning.skjult.includes(p)) ind = `<span class="mb-bag">▮▮▮▮▮▮▮▮▮▮▮▮▮</span>`;
  else ind = `<span class="mb-tegn">${T('passer', 'passes')}</span>`;
  const rolle = (p === t.giver ? ` · ${T('giver', 'dealer')}` : '') + (p === t.designer ? ` · ${T('designer', 'designer')}` : '');
  return `<div class="${kls} mb-${p}"><b>${NAVN(p)}${p === visning.mig ? ` (${T('dig', 'you')})` : ''}${esc(rolle)}</b>${ind}</div>`;
}

function forloebHtml(t, visAlle) {
  const gi = PLADSER.indexOf(t.giver);
  const celler = [];
  for (let i = 0; i < gi; i++) celler.push('<td></td>');
  t.calls.forEach((c, i) => {
    const p = PLADSER[(gi + i) % 4];
    const a = t.alerts[i] && (visAlle || p === S.me) ? `<span class="alert" title="${esc(t.alerts[i])}">*</span>` : '';
    celler.push(`<td>${budHtml(c)}${a}</td>`);
  });
  if (!slut(t.calls)) celler.push(`<td><b>?</b></td>`);
  const rk = [];
  for (let i = 0; i < celler.length; i += 4) rk.push(`<tr>${celler.slice(i, i + 4).join('')}</tr>`);
  return `<table class="mb-tabel"><tr>${PLADSER.map((p) => `<th>${NAVN(p)}</th>`).join('')}</tr>${rk.join('')}</table>`;
}

function boksHtml(t) {
  const lov = lovlige(t.calls, t.giver);
  const k = [];
  for (let n = 1; n <= 7; n++) for (const f of ['♣', '♦', '♥', '♠', 'NT']) {
    const b = `${n}${f}`;
    k.push(`<button type="button" data-bud="${b}"${lov.includes(b) ? '' : ' disabled'}${S.valgt === b ? ' class="valgt"' : ''}>${sym(b)}</button>`);
  }
  const sp = (b, kls, txt) => `<button type="button" class="${kls}${S.valgt === b ? ' valgt' : ''}" data-bud="${b}"${lov.includes(b) ? '' : ' disabled'}>${txt}</button>`;
  return `<div class="mb-kasse" role="group" aria-label="${T('Meldeboks', 'Bidding box')}">${k.join('')}${sp('Pas', 'pas', W('Pas'))}${sp('X', 'dobl', T('Dobl', 'X'))}${sp('XX', 'rd', T('RD', 'XX'))}</div>`;
}

function alertHtml() {
  const t = S.t;
  const { konventioner } = systemInfo();
  let forslag = '';
  if (S.valgt && S.alertAaben && !S.alertTekst) {
    const f = alertForslag({ calls: t.calls, giver: t.giver, bud: S.valgt, konventioner });
    if (f && f.viser) forslag = `<button type="button" class="mb-knap" data-h="forslag" data-tekst="${esc(f.viser)}">${T('Forslag', 'Suggestion')} “${esc(f.viser)}”</button>`;
  }
  return `<div class="mb-raekke"><button type="button" class="mb-knap${S.alertAaben ? ' pri' : ''}" data-h="alert" aria-pressed="${S.alertAaben}">Alert</button>
    ${S.alertAaben ? `<input data-f="alertTekst" value="${esc(S.alertTekst)}" placeholder="${T('Forklaring, fx Stayman', 'Explanation, e.g. Stayman')}" size="18" maxlength="80">${forslag}` : ''}</div>
    <p class="small">${T('En Alert og dens forklaring ses kun af modstanderne under meldingerne og af alle bagefter.', 'An Alert and its explanation are seen only by the opponents during the auction and by everyone afterwards.')}</p>`;
}

function bordHtml() {
  const t = S.t;
  const tur = paaTur(t.calls, t.giver);
  const mig = S.alene ? tur : S.me;
  const synlige = [mig];
  const skjult = PLADSER.filter((p) => !synlige.includes(p) && (p === 'N' || p === 'S'));
  const visning = { mig, synlige, skjult };
  const minTur = tur === mig;
  const erDesigner = mig === t.designer;
  const maalTekst = t.maal === 'fri' ? '' : t.maal === 'delkontrakt' ? T('delkontrakt', 'part score') : t.maal;
  const midte = `${T('Bord', 'Board')} ${t.nr}<br>${T('Zone', 'Vul.')}: ${T(ZONE_TEKST[t.zone][0], ZONE_TEKST[t.zone][1])}${erDesigner && maalTekst ? `<br>${T('Mål', 'Goal')}: <b>${sym(maalTekst)}</b>` : ''}`;
  const link = linkTekst();
  const sendDel = !S.alene && !minTur ? `<div class="mb-boks"><h3>${T('Linket til makker', 'The link for your partner')}</h3>
    <input class="bred mb-link" id="linkfelt" readonly value="${esc(link)}" aria-label="Link">
    <div class="mb-raekke"><button type="button" class="mb-knap pri" data-h="kopier">${S.kopieret ? T('Kopieret', 'Copied') : T('Kopiér link', 'Copy link')}</button>${G.navigator.share ? `<button type="button" class="mb-knap" data-h="del">${T('Del …', 'Share …')}</button>` : ''}</div>
    <p class="small">${T('Makker åbner linket, ser sin egen hånd og meldingerne og melder videre. Linket bærer selve uddelingen og meldingerne; intet sendes til en server.', 'Your partner opens the link, sees their own hand and the calls and bids on. The link carries the deal itself and the calls; nothing is sent to a server.')}</p></div>` : '';
  const tur_ = minTur
    ? `<div><h2>${T('Din melding', 'Your call')}${S.alene ? ` (${NAVN(tur)})` : ''}</h2>${boksHtml(t)}${alertHtml()}<div class="mb-raekke"><button type="button" class="mb-knap pri" data-h="meld"${S.valgt ? '' : ' disabled'}>${T('Meld', 'Bid')}</button></div></div>`
    : `<div><h2>${T('Venter på makker', 'Waiting for your partner')}</h2><p>${T('Det er', 'It is')} ${NAVN(tur)}${T('s tur.', "'s turn.")}</p></div>`;
  return `${brodkrumme()}<h1>${T('Meldebordet', 'The bidding table')}</h1>
  <div class="mb-filt" aria-label="${T('Bordet', 'The table')}">${PLADSER.map((p) => (p === 'E' || p === 'W') ? `<div class="mb-plads mb-${p}"><b>${NAVN(p)}${p === t.giver ? ` · ${T('giver', 'dealer')}` : ''}</b><span class="mb-tegn">${T('passer', 'passes')}</span></div>` : pladsHtml(p, t, visning)).join('')}<div class="mb-midte">${midte}</div></div>
  <div class="mb-sider"><div><h2>${T('Meldeforløb', 'Auction')}</h2>${forloebHtml(t, false)}</div>${tur_}</div>${sendDel}
  <div class="mb-raekke"><button type="button" class="mb-knap" data-h="ny">${T('Afbryd spillet', 'Abandon the game')}</button></div>`;
}

const STATUS = {
  ok: ['✓', 'mb-ok', (x) => T('følger systemet', 'follows the system') + (x.viser ? ` (${esc(x.viser)})` : '')],
  afviger: ['≠', 'mb-af', (x) => `${T('systemet siger', 'the system says')} ${budHtml(x.forventet)}${x.viser ? ` (${esc(x.viser)})` : ''}`],
  ingenRegel: ['?', 'mb-af', () => T('systemet har ingen regel for hånden her (et hul)', 'the system has no rule for the hand here (a gap)')],
  udenFor: ['–', '', () => T('hånden hører ikke til situationen i systemet', 'the hand is not part of the situation in the system')],
  ingenSituation: ['–', '', () => T('systemet siger intet om dette forløb', 'the system says nothing about this auction')],
};

function gennemHtml() {
  const t = S.t;
  const haender = haenderFraKort(t.kort);
  const k = kontrakt(t.calls, t.giver);
  const nu = systemInfo();
  const maal = naaetMaal(t.maal, t.calls, t.giver);
  const kt = k ? `${sym(kontraktTekst(k))} ${T('af', 'by')} ${NAVN(k.melder)}` : T('Alle passede', 'All passed');
  const maalTekst = t.maal === 'delkontrakt' ? T('delkontrakt', 'part score') : sym(t.maal);
  const maalLinje = maal === 'fri' ? '' : `<div class="mb-opg">${T('Målet var', 'The goal was')} <b>${maalTekst}</b>. ${T('I endte i', 'You ended in')} <b>${kt}</b>. ${maal === 'ja' ? `<span class="mb-ok">${T('Målet blev nået.', 'The goal was reached.')}</span>` : `<span class="mb-af">${T('Målet blev ikke nået.', 'The goal was not reached.')}</span>`} ${T('Samlet hp for Nord–Syd', 'Combined hp for North–South')}: ${hpAf(haender.N) + hpAf(haender.S)}.</div>`;
  const fakta = facit({ haender, calls: t.calls, giver: t.giver, konventioner: nu.konventioner });
  const facitHtml = nu.sys
    ? `<h2>${T('Meldingerne mod systemet', 'The calls against the system')} (${esc(nu.sys.navn || nu.sys.id)})</h2><ul class="mb-facit">${fakta.map((x) => {
      const [tegn, kls, tekst] = STATUS[x.status];
      return `<li><span class="${kls}">${tegn}</span> ${NAVN(x.plads)} ${budHtml(x.bud)}${t.alerts[x.i] ? ` <i>(Alert: ${esc(t.alerts[x.i])})</i>` : ''}: ${tekst(x)}</li>`;
    }).join('')}</ul>${t.hash ? `<p class="small">${t.hash === nu.hash ? T('I bruger samme system (fingeraftryk', 'You use the same system (fingerprint') : T('Makker brugte et andet system, eller det er ændret siden (fingeraftryk', 'Your partner used another system, or it has changed since (fingerprint')} ${esc(nu.hash)}).</p>` : ''}`
    : `<p class="small">${T('Et system vælges i opgaven, så meldingerne kan sammenlignes med det.', 'A system is chosen in the task, so the calls can be compared with it.')} <a href="../mine-konventioner.html">${T('Mine konventioner', 'My conventions')}</a>.</p>`;
  const alertListe = Object.entries(t.alerts).map(([i, tekst]) => `<li>${NAVN(PLADSER[(PLADSER.indexOf(t.giver) + Number(i)) % 4])} ${budHtml(t.calls[i])}: ${esc(tekst)}</li>`).join('');
  return `${brodkrumme()}<h1>${T('Gennemgang', 'Review')}</h1>
  ${maalLinje || `<div class="mb-opg">${T('I endte i', 'You ended in')} <b>${kt}</b>.</div>`}
  <div class="mb-filt">${['N', 'W', 'E', 'S'].map((p) => `<div class="mb-plads mb-${p}${p === 'S' ? ' mig' : ''}"><b>${NAVN(p)}</b>${haandHtml(haender[p])}<span class="mb-tegn">${hpAf(haender[p])} hp · ${moensterAf(haender[p])}</span></div>`).join('')}<div class="mb-midte">${T('Bord', 'Board')} ${t.nr}</div></div>
  <div class="mb-sider"><div><h2>${T('Meldeforløb', 'Auction')}</h2>${forloebHtml(t, true)}${alertListe ? `<ul class="small">${alertListe}</ul>` : ''}</div><div>${facitHtml}</div></div>
  <div class="mb-raekke"><button type="button" class="mb-knap pri" data-h="naeste">${T('Næste spil', 'Next board')}</button><button type="button" class="mb-knap" data-h="kopierForloeb">${T('Kopiér meldeforløb', 'Copy auction')}</button><button type="button" class="mb-knap" data-h="pbn">${T('Eksportér PBN', 'Export PBN')}</button>${S.alene ? '' : `<button type="button" class="mb-knap" data-h="kopier">${S.kopieret ? T('Kopieret', 'Copied') : T('Kopiér link', 'Copy link')}</button>`}</div>`;
}

function render() {
  const el = root();
  if (!el) return;
  el.innerHTML = S.vis === 'lobby' ? lobbyHtml() : S.vis === 'bord' ? bordHtml() : gennemHtml();
}

// ---------- handlinger ----------

async function kopier(tekst, felt) {
  try { await G.navigator.clipboard.writeText(tekst); S.kopieret = true; } catch { const f = felt && root().querySelector(felt); if (f) { f.focus(); f.select(); } }
  render();
}

function forloebTekst(t) {
  const gi = PLADSER.indexOf(t.giver);
  return t.calls.map((c, i) => `${PLADS_NAVN[PLADSER[(gi + i) % 4]]}: ${c}`).join('\n');
}

function handling(h, el) {
  const t = S.t;
  switch (h) {
    case 'start': start(); return;
    case 'meld': meld(); return;
    case 'alert': S.alertAaben = !S.alertAaben; render(); return;
    case 'forslag': S.alertTekst = el.dataset.tekst; render(); return;
    case 'kopier': kopier(linkTekst(), '#linkfelt'); return;
    case 'del': G.navigator.share({ title: T('Meldebordet', 'The bidding table'), url: linkTekst() }).catch(() => {}); return;
    case 'ny': S.vis = 'lobby'; S.t = null; S.besked = null; try { G.history.replaceState(null, '', G.location.pathname); } catch { /* ingen */ } render(); return;
    case 'naeste': {
      const nr = t.nr + 1;
      S.form.nr = nr; S.form.giver = giverForNr(nr); S.form.zone = zoneForNr(nr);
      S.vis = 'lobby'; S.t = null; S.besked = null;
      try { G.history.replaceState(null, '', G.location.pathname); } catch { /* ingen */ }
      render(); return;
    }
    case 'kopierForloeb': kopier(forloebTekst(t)); return;
    case 'pbn': {
      const tekst = pbn({ nr: t.nr, giver: t.giver, zone: t.zone, haender: haenderFraKort(t.kort), calls: t.calls, alerts: t.alerts, dato: new Date().toISOString().slice(0, 10).replace(/-/g, '.') });
      const a = G.document.createElement('a');
      a.href = URL.createObjectURL(new Blob([tekst], { type: 'text/plain;charset=utf-8' }));
      a.download = `meldebord-${t.nr}.pbn`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      return;
    }
    default:
  }
}

function saetFelt(sti, v) {
  if (sti === 'mode') { S.mode = v; return; }
  if (sti === 'alertTekst') { S.alertTekst = v; return; }
  const dele = sti.split('.');
  if (dele[0] === 'syd' || dele[0] === 'nord') {
    const r = S.form[dele[0]];
    if (dele[1] === 'hpFra' || dele[1] === 'hpTil') r[dele[1]] = v; else r.laengder[dele[1]] = v;
    return;
  }
  S.form[sti] = v;
  if (sti === 'system') gemValg(v);
  if (sti === 'nr') { const nr = Number(v); if (nr >= 1) { S.form.giver = giverForNr(nr); S.form.zone = zoneForNr(nr); } }
}

function bind() {
  const el = root();
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || !el.contains(b)) return;
    if (b.dataset.bud) { S.valgt = b.dataset.bud; render(); return; }
    if (b.dataset.h) handling(b.dataset.h, b);
  });
  el.addEventListener('input', (e) => { if (e.target.dataset.f) saetFelt(e.target.dataset.f, e.target.value); });
  el.addEventListener('change', (e) => { if (e.target.dataset.f && (e.target.tagName === 'SELECT' || e.target.dataset.f === 'nr')) { saetFelt(e.target.dataset.f, e.target.value); render(); } });
  // replaceState udløser ikke hashchange, så en ændring her er et nyt link, som er sat ind i adresselinjen.
  G.addEventListener('hashchange', () => { if (G.location.hash) { fraHash(); render(); } });
}

if (typeof G.document !== 'undefined' && G.document.getElementById('meldebord')) {
  bind();
  fraHash();
  render();
}
