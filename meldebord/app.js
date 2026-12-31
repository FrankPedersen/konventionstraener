// Meldebordet: siden meldebord/index.html (SPEC-meldebord.md). Lobbyen, rummet, bordet, meldeboksen med Alert og
// gennemgangen. Tre måder at spille på: live mellem to browsere (forbindelse.js med PeerJS, session 2), link på skift (hele
// tilstanden i linkets #-del) og Øv alene. Teksterne står på dansk og engelsk som T(dansk, engelsk) efter assets/lang.js.
// Reglerne står i logik.js.
import {
  PLADSER, PLADS_NAVN, MAAL, lavBord, lovlige, slut, paaTur, medAutoPas, kontrakt, kontraktTekst, naaetMaal, pbn, lavLink, laesLink,
  indstillingerTilPbn, indstillingerFraPbn, facit, alertForslag, hpAf, moensterAf, giverForNr, zoneForNr, partner, fingeraftryk, konventionerIForloeb, haenderFraKort, anvendBud,
} from './logik.js';
import { Vaert, Gaest, lavRumkode, gyldigKode, renKode, renNavn, gaestTilstand } from './forbindelse.js';
import { dom, kunPas, andreFordelinger, ddsPbn, FORDELINGER } from './dom.js';

const G = globalThis;
const T = (da, en) => (G.LANG === 'en' ? en : da);
const W = (w) => (typeof G.W === 'function' ? G.W(w) : w);
const LAGER = 'mine-konventioner:v1';
const SYSTEM_VALG = 'meldebord:system';
const NAVN_LAGER = 'meldebord:navn';
const SYM = { S: '♠', H: '♥', D: '♦', C: '♣' };
const NAVN = (p) => W(PLADS_NAVN[p]);
const ZONE_TEKST = { None: ['Ingen', 'None'], NS: ['Nord–Syd', 'North–South'], EW: ['Øst–Vest', 'East–West'], All: ['Alle', 'Both'] };

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SU_KLASSE = { '♠': 'su-s', '♥': 'su-h', '♦': 'su-d', '♣': 'su-c' };
const sym = (s) => esc(s).replace(/[♠♥♦♣]/g, (c) => `<span class="su ${SU_KLASSE[c]}">${c}</span>`);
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
const hentNavn = () => { try { return G.localStorage.getItem(NAVN_LAGER) || ''; } catch { return ''; } };
const gemNavn = (v) => { try { G.localStorage.setItem(NAVN_LAGER, v); } catch { /* ingen lager */ } };

const tomRamme = () => ({ laengder: { S: '', H: '', D: '', C: '' }, hpFra: '', hpTil: '', jaevn: false, bud: '', gang: '1' });
const S = {
  vis: 'lobby', mode: 'live', besked: null, navn: hentNavn(), live: null, navne: {}, joinKode: '', venterSvar: false,
  form: { maal: 'fri', syd: tomRamme(), nord: tomRamme(), oest: tomRamme(), vest: tomRamme(), oevMaade: 'pas', nr: 1, giver: 'N', zone: 'None', system: hentValg(), start: '' },
  filBesked: null, t: null, dom: null, me: 'S', alene: false, valgt: null, alertAaben: false, alertTekst: '', kopieret: false,
};
S.form.giver = giverForNr(1);
S.form.zone = zoneForNr(1);

const root = () => G.document.getElementById('meldebord');

// Sitets konventioner (data/sitets-konventioner.json, bygget af tools/build_sitets_konventioner.py): et system, der
// virker uden opsætning. Valget hedder "site:<id>" ("site:alle" er dem alle) og står også i bordets hash, så makker
// og gennemgangen bruger det samme.
const SITE = 'site:';
let SITETS = [];
const siteKonv = (id) => (id === 'alle' ? SITETS : SITETS.filter((k) => k.id === id));
const siteNavn = (k) => T(k.navn, k.navn_en || k.navn);

function systemInfo(t = null) {
  const l = lager();
  const valg = t?.hash?.startsWith(SITE) ? t.hash : S.form.system;
  if (valg?.startsWith(SITE)) {
    const id = valg.slice(SITE.length);
    const konventioner = siteKonv(id);
    const navn = id === 'alle' ? T('Sitets konventioner', "The site's conventions") : konventioner[0] ? `${T('Sitets', 'Site')}: ${siteNavn(konventioner[0])}` : '';
    return { sys: konventioner.length ? { id: valg, navn } : null, konventioner, alle: l, hash: valg };
  }
  const sys = l.systemer.find((s) => s.id === S.form.system) || null;
  return { sys, konventioner: sys ? konventionerIForloeb(sys, l.konventioner) : [], alle: l, hash: sys ? fingeraftryk(sys, l.konventioner) : '' };
}

// ---------- live: PeerJS ----------

// PeerJS hentes først, når et rum oprettes eller åbnes, så Øv alene og link på skift ikke henter noget. Testene sætter
// globalThis.__meldebordNet til et falsk net (tools/falsk-peer.mjs).
let peerjsLoefte = null;
function hentPeerJs() {
  if (G.__meldebordNet || G.Peer) return Promise.resolve();
  if (!peerjsLoefte) {
    peerjsLoefte = new Promise((ok, nej) => {
      const el = G.document.createElement('script');
      el.src = 'peerjs.min.js';
      el.onload = ok;
      el.onerror = () => { peerjsLoefte = null; nej(new Error('peerjs')); };
      G.document.head.appendChild(el);
    });
  }
  return peerjsLoefte;
}
const net = (id) => (G.__meldebordNet ? G.__meldebordNet(id) : id ? new G.Peer(id, { debug: 0 }) : new G.Peer({ debug: 0 }));
const rumLink = (kode) => `${G.location.origin}${G.location.pathname}?rum=${kode}`;

function liveStatus(s, detalje) {
  if (!S.live) return;
  S.live.status = s;
  S.live.detalje = detalje || '';
  if (s === 'forbundet' && S.live.rolle === 'vaert') {
    S.navne = S.live.forbindelse.navne();
    if (S.vis === 'rum' && S.t) S.vis = slut(S.t.calls) ? 'gennem' : 'bord';
  }
  if (s === 'fejl' && S.live.rolle === 'vaert' && detalje === 'unavailable-id' && !S.live.forsoegt) {
    // Koden er i brug (meget usandsynligt): en ny kode, én gang.
    S.live.forbindelse.luk();
    S.live.forsoegt = true;
    S.live.kode = lavRumkode();
    S.live.forbindelse = lavVaert(S.live.kode).start();
  }
  render();
}

function lavVaert(kode) {
  return new Vaert({ net, kode, navn: S.navn, hent: () => S.t, saet: (t) => { S.t = t; S.vis = slut(t.calls) ? 'gennem' : 'bord'; render(); }, status: liveStatus });
}

async function aabnRum() {
  S.live = { rolle: 'vaert', kode: lavRumkode(), status: 'starter', detalje: '' };
  S.vis = 'rum';
  render();
  try { await hentPeerJs(); } catch { liveStatus('fejl', 'peerjs'); return; }
  S.live.forbindelse = lavVaert(S.live.kode).start();
}

function gaestBesked(d) {
  if (d.t === 'bord') {
    S.t = gaestTilstand(d);
    S.me = d.plads;
    S.navne = d.navne || {};
    S.valgt = null; S.alertAaben = false; S.alertTekst = '';
  } else if (S.t) {
    S.t = { ...S.t, calls: d.calls, alerts: d.alerts, ...(d.t === 'slut' ? { kort: d.kort, maal: d.maal } : {}) };
  }
  S.venterSvar = false;
  S.vis = S.t && slut(S.t.calls) ? 'gennem' : 'bord';
  render();
}

async function deltag() {
  const kode = renKode(S.joinKode);
  if (!gyldigKode(kode)) { S.live = { rolle: 'gaest', kode, status: 'fejl', detalje: 'kode' }; S.vis = 'deltag'; render(); return; }
  S.live?.forbindelse?.luk();
  S.live = { rolle: 'gaest', kode, status: 'forbinder', detalje: '' };
  S.vis = 'deltag';
  render();
  try { await hentPeerJs(); } catch { liveStatus('fejl', 'peerjs'); return; }
  S.live.forbindelse = new Gaest({ net, kode, navn: S.navn, hent: () => S.t, besked: gaestBesked, status: liveStatus }).start();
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
  const ramme = (r) => ({ laengder: r.laengder, hpFra: r.hpFra, hpTil: r.hpTil, jaevn: !!r.jaevn });
  const instruks = f.oevMaade === 'instruks' || f.oevMaade === 'auto';
  const b = lavBord({ froe: (G.crypto.getRandomValues(new Uint32Array(1))[0]) >>> 0, syd: ramme(f.syd), nord: ramme(f.nord),
    oest: instruks ? ramme(f.oest) : null, vest: instruks ? ramme(f.vest) : null });
  if (b.fejl) { S.besked = b.fejl; render(); return; }
  const { hash } = systemInfo();
  const oev = f.oevMaade === 'auto' ? { auto: true } : {};
  if (f.oevMaade === 'instruks') for (const [p, r] of [['E', f.oest], ['W', f.vest]]) if (r.bud) oev[p] = { bud: r.bud, gang: r.gang === '2' ? 2 : 1 };
  S.t = { kort: b.kort, giver: f.giver, nr: Number(f.nr) || 1, zone: f.zone, maal: f.maal, designer: 'S', calls: medAutoPas([], f.giver, oev, b.kort), alerts: {}, hash, oev };
  S.alene = S.mode === 'alene';
  S.me = 'S';
  S.besked = null;
  S.valgt = null;
  if (S.mode === 'live') {
    try { G.history.replaceState(null, '', G.location.pathname); } catch { /* ingen */ }
    if (S.live?.rolle === 'vaert' && S.live.forbindelse?.forbundet) {
      S.live.forbindelse.sendBord();
      S.vis = slut(S.t.calls) ? 'gennem' : 'bord';
      render();
    } else aabnRum();
    return;
  }
  S.live?.forbindelse?.luk();
  S.live = null;
  S.vis = slut(S.t.calls) ? 'gennem' : 'bord';
  gemLink();
  render();
}

function meld() {
  const t = S.t;
  if (!S.valgt || !lovlige(t.calls, t.giver).includes(S.valgt)) return;
  const alert = S.alertAaben ? S.alertTekst : '';
  const plads = S.alene ? paaTur(t.calls, t.giver) : S.me;
  if (S.live?.rolle === 'gaest') {
    if (!S.live.forbindelse?.forbundet) return;
    S.live.forbindelse.meld(S.valgt, alert.trim());
    S.venterSvar = true;
  } else {
    const ny = anvendBud(t, plads, S.valgt, alert);
    if (!ny) return;
    S.t = ny;
    if (S.live?.rolle === 'vaert') S.live.forbindelse?.sendTilstand();
    else gemLink();
    S.vis = slut(ny.calls) ? 'gennem' : 'bord';
  }
  S.valgt = null; S.alertAaben = false; S.alertTekst = ''; S.kopieret = false;
  render();
}

// ---------- tegning ----------

// Et felt med etiketten over, så felterne får samme bredde og flugter i gitteret (.mb-gitter).
const felt = (tekst, indhold) => `<label class="mb-felt"><span>${tekst}</span>${indhold}</label>`;

function felterHtml(navn, r) {
  const l = (f, sy) => `<label class="mb-felt mb-kulor"><span>${sym(sy)}</span><input class="n" data-f="${navn}.${f}" value="${esc(r.laengder[f])}" aria-label="${esc(SYM[f])} ${T('antal', 'count')}" inputmode="numeric" autocomplete="off"></label>`;
  return `<div class="mb-haand">${l('S', '♠')}${l('H', '♥')}${l('D', '♦')}${l('C', '♣')}
    <div class="mb-felt mb-hp"><span>hp</span><span class="mb-fratil"><input class="h" data-f="${navn}.hpFra" value="${esc(r.hpFra)}" inputmode="numeric" aria-label="hp ${T('fra', 'from')}"><span>–</span><input class="h" data-f="${navn}.hpTil" value="${esc(r.hpTil)}" inputmode="numeric" aria-label="hp ${T('til', 'to')}"></span></div>
    <label class="mb-jaevn"><input type="checkbox" data-f="${navn}.jaevn"${r.jaevn ? ' checked' : ''}> ${T('jævn', 'balanced')}</label></div>`;
}

const spillerHtml = (p, navn, r) => `<div class="mb-spiller"><b>${NAVN(p)}</b>${felterHtml(navn, r)}</div>`;

const INSTRUKS_BUD = ['X', ...[1, 2, 3, 4, 5, 6, 7].flatMap((n) => ['♣', '♦', '♥', '♠', 'NT'].map((f) => `${n}${f}`))];

function oevHtml() {
  const f = S.form;
  const valg = `<div class="mb-gitter"><label class="mb-felt"><span>${T('Øst og Vest', 'East and West')}</span><select data-f="oevMaade"><option value="pas"${f.oevMaade === 'pas' ? ' selected' : ''}>${T('Passer altid', 'Always pass')}</option><option value="instruks"${f.oevMaade === 'instruks' ? ' selected' : ''}>${T('Melder efter instruks', 'Bid by instruction')}</option><option value="auto"${f.oevMaade === 'auto' ? ' selected' : ''}>${T('Melder selv (naturligt)', 'Bid by themselves (natural)')}</option></select></label></div>`;
  if (f.oevMaade === 'auto') {
    return `${valg}${spillerHtml('E', 'oest', f.oest)}${spillerHtml('W', 'vest', f.vest)}
  <p class="small">${T('Øst og Vest åbner, melder ind og støtter efter et lille naturligt regelsæt: 1NT er 15–17 hp, åbning i major og indmeldinger lover en 5-farve, og dobling er oplysning. Hver af dem melder højst én gang; ellers passer de. Rammerne kan stå tomme.', 'East and West open, overcall and raise by a small natural rule set: 1NT is 15–17 hp, major openings and overcalls promise a five-card suit, and a double is for takeout. Each of them bids at most once; otherwise they pass. The frames can be left empty.')}</p>`;
  }
  if (f.oevMaade !== 'instruks') return `${valg}<p class="small">${T('Øst og Vest får tilfældige kort og passer.', 'East and West get random cards and pass.')}</p>`;
  const raekke = (navn, p) => {
    const r = f[navn];
    return `${spillerHtml(p, navn, r)}
    <div class="mb-gitter">${felt(`${NAVN(p)} ${T('melder', 'bids')}`, `<select data-f="${navn}.bud"><option value="">–</option>${INSTRUKS_BUD.map((b) => `<option value="${esc(b)}"${b === r.bud ? ' selected' : ''}>${b === 'X' ? T('Dobl', 'X') : esc(b)}</option>`).join('')}</select>`)}
    ${felt(T('På tur', 'To bid'), `<select data-f="${navn}.gang"><option value="1"${r.gang !== '2' ? ' selected' : ''}>${T('første gang', 'the first time')}</option><option value="2"${r.gang === '2' ? ' selected' : ''}>${T('anden gang', 'the second time')}</option></select>`)}</div>`;
  };
  return `${valg}${raekke('oest', 'E')}${raekke('vest', 'W')}
  <p class="small">${T('Meldingen kommer, når pladsen er på tur for første eller anden gang, hvis den er lovlig; ellers og resten af tiden passer pladsen. Makker ser kun meldingerne.', 'The call comes when the seat is to bid for the first or second time, if it is legal; otherwise, and the rest of the time, the seat passes. Your partner sees only the calls.')}</p>`;
}

function navnHtml() {
  return felt(T('Dit navn', 'Your name'), `<input data-f="navn" value="${esc(S.navn)}" size="12" maxlength="20" autocomplete="given-name">`);
}

const FEJL_TEKST = {
  'peer-unavailable': ['Rummet findes ikke, eller designeren har lukket det. Koden kan tjekkes, eller designeren kan oprette et nyt rum.', 'The room does not exist, or the designer has closed it. The code can be checked, or the designer can create a new room.'],
  kode: ['Rumkoden har 8 tegn (bogstaver og tal).', 'The room code has 8 characters (letters and digits).'],
  peerjs: ['Forbindelsen kunne ikke hentes (peerjs.min.js). I kan spille med link på skift i stedet.', 'The connection could not be loaded (peerjs.min.js). You can play with a link by turns instead.'],
  'browser-incompatible': ['Browseren kan ikke lave en direkte forbindelse. I kan spille med link på skift i stedet.', 'The browser cannot make a direct connection. You can play with a link by turns instead.'],
};
const fejlTekst = (d) => T(...(FEJL_TEKST[d] || ['Forbindelsen kunne ikke oprettes (netværket eller den gratis tjeneste svarer ikke). I kan spille med link på skift i stedet.', 'The connection could not be made (the network or the free service does not answer). You can play with a link by turns instead.']));

const PRIVAT = () => T('Forbindelsen går direkte mellem jeres to browsere. PeerJS’ gratis tjeneste formidler kun mødet, og kan browserne ikke nå hinanden direkte, sendes meldingerne gennem dens relæ. Kun navne, din makkers hånd og meldingerne sendes; intet gemmes.',
  'The connection goes directly between your two browsers. The free PeerJS service only arranges the meeting, and if the browsers cannot reach each other directly, the calls go through its relay. Only names, your partner’s hand and the calls are sent; nothing is stored.');

function rumHtml() {
  const l = S.live;
  const link = rumLink(l.kode);
  const status = l.status === 'fejl' ? `<p class="mb-besked fejl" role="status">${fejlTekst(l.detalje)}</p>`
    : `<p class="mb-besked" role="status">${l.status === 'venter' ? T('Rummet er åbent. Venter på makker …', 'The room is open. Waiting for your partner …') : T('Rummet åbnes …', 'Opening the room …')}</p>`;
  return `<h1>${T('Rummet', 'The room')}</h1>${status}
  <section class="mb-boks"><h2>${T('Rumkode', 'Room code')}: <span class="mb-kode" id="rumkode">${esc(l.kode)}</span></h2>
  <input class="bred mb-link" id="rumfelt" readonly value="${esc(link)}" aria-label="Link">
  <div class="mb-raekke"><button type="button" class="mb-knap pri" data-h="kopierRum">${S.kopieret ? T('Kopieret', 'Copied') : T('Kopiér link', 'Copy link')}</button>${G.navigator.share ? `<button type="button" class="mb-knap" data-h="delRum">${T('Del …', 'Share …')}</button>` : ''}</div>
  <p class="small">${T('Makker åbner linket (eller skriver koden på Meldebordet), skriver sit navn og får Nord.', 'Your partner opens the link (or types the code on the bidding table), enters a name and gets North.')}</p>
  <p class="small">${PRIVAT()}</p></section>
  <div class="mb-raekke">${l.status === 'fejl' ? `<button type="button" class="mb-knap pri" data-h="tilLink">${T('Spil med link på skift', 'Play with a link by turns')}</button>` : ''}<button type="button" class="mb-knap" data-h="ny">${T('Afbryd', 'Cancel')}</button></div>`;
}

function deltagHtml() {
  const l = S.live;
  let status = '';
  if (l?.status === 'forbinder' || (l?.status === 'forbundet' && !S.t)) status = `<p class="mb-besked" role="status">${T('Forbinder til bordet …', 'Connecting to the table …')}</p>`;
  else if (l?.status === 'fuldt') status = `<p class="mb-besked fejl" role="status">${T('Bordet har allerede to spillere.', 'The table already has two players.')}</p>`;
  else if (l?.status === 'afbrudt') status = `<p class="mb-besked fejl" role="status">${T('Forbindelsen blev afbrudt.', 'The connection was lost.')}</p>`;
  else if (l?.status === 'fejl') status = `<p class="mb-besked fejl" role="status">${fejlTekst(l.detalje)}</p>`;
  return `<h1>${T('Meldebordet', 'The bidding table')}</h1>
  <p class="deck">${T('Din makker har inviteret dig til et bord. Du sidder Nord og ser kun din egen hånd.', 'Your partner has invited you to a table. You sit North and see only your own hand.')}</p>${status}
  <section class="mb-boks"><div class="mb-gitter">${navnHtml()}${felt(T('Rumkode', 'Room code'), `<input data-f="joinKode" value="${esc(S.joinKode)}" size="10" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false">`)}</div>
  <div class="mb-handling"><button type="button" class="mb-knap pri" data-h="deltag"${l?.status === 'forbinder' ? ' disabled' : ''}>${l && l.status !== 'forbinder' ? T('Prøv igen', 'Try again') : T('Gå til bordet', 'Go to the table')}</button></div>
  <p class="small">${PRIVAT()}</p></section>`;
}

function lobbyHtml() {
  const f = S.form;
  const { alle } = systemInfo();
  const valgt = (v) => (v === f.system ? ' selected' : '');
  const sysValg = [`<option value="">${T('Intet system (kun hænder og forløb)', 'No system (hands and auction only)')}</option>`,
    SITETS.length ? `<optgroup label="${T('Sitets konventioner', "The site's conventions")}">${SITETS.map((k) => `<option value="${SITE}${esc(k.id)}"${valgt(SITE + k.id)}>${esc(siteNavn(k))}</option>`).join('')}<option value="${SITE}alle"${valgt(`${SITE}alle`)}>${T('Alle på én gang', 'All at once')}</option></optgroup>` : '',
    alle.systemer.length ? `<optgroup label="${T('Konventionsbygger (denne browser)', 'Convention builder (this browser)')}">${alle.systemer.map((s) => `<option value="${esc(s.id)}"${valgt(s.id)}>${esc(s.navn || s.id)}</option>`).join('')}</optgroup>` : ''].join('');
  const startK = SITETS.find((k) => k.id === f.start);
  const startFelt = SITETS.length ? felt(T('Konventionen som udgangspunkt', 'A convention as the starting point'), `<select data-f="start"><option value="">${T('Ingen (egne rammer)', 'None (own frames)')}</option>${SITETS.map((k) => `<option value="${esc(k.id)}"${k.id === f.start ? ' selected' : ''}>${esc(siteNavn(k))}</option>`).join('')}</select>`) : '';
  const startTekst = SITETS.length ? `<p class="small">${startK ? `${esc(T(startK.start.tekst[0], startK.start.tekst[1]))} ${T('Rammerne, giveren og systemet er udfyldt og kan rettes.', 'The frames, the dealer and the system are filled in and can be changed.')}` : T('En konvention udfylder rammerne, giveren og systemet, så hænderne passer til konventionens start.', "A convention fills in the frames, the dealer and the system, so the hands fit the start of the convention.")}</p>` : '';
  const fejl = { ramme: T('Rammerne kan ikke læses. Længder skrives som 3 (præcis), 3+ (mindst) eller 3- (højst), og de må højst give 13 kort.', 'The frames cannot be read. Write lengths as 3 (exactly), 3+ (at least) or 3- (at most), and they must not add up to more than 13 cards.'),
    snaever: T('Der blev ikke fundet hænder inden for rammerne. Rammerne er for snævre; udvid hp eller længderne.', 'No hands were found within the frames. The frames are too narrow; widen the hp or the lengths.'),
    uddeling: T('Linket kan ikke læses som et bord. Det er afkortet eller ændret.', 'The link cannot be read as a board. It is cut off or changed.'),
    felt: T('Linket mangler en oplysning eller har en ugyldig værdi.', 'The link lacks a detail or has an invalid value.'),
    melding: T('Meldingerne i linket er ikke lovlige.', 'The calls in the link are not legal.') }[S.besked];
  return `<h1>${T('Meldebordet', 'The bidding table')}</h1>
  <p class="deck">${T('Melding med makker ved et bord uden login. Den ene makker designer opgaven, og meldingerne sammenlignes bagefter med systemet.', 'Bidding with your partner at a table without a login. One partner designs the task, and the calls are compared with the system afterwards.')}</p>
  ${fejl ? `<p class="mb-besked fejl" role="status">${fejl}</p>` : ''}
  <section class="mb-boks"><h2>${T('Design opgaven', 'Design the task')}</h2>
  <div class="mb-gitter">${felt(T('Spiltilstand', 'Mode'), `<select data-f="mode"><option value="live"${S.mode === 'live' ? ' selected' : ''}>${T('Makkerpar, live (rumkode)', 'Partners, live (room code)')}</option><option value="link"${S.mode === 'link' ? ' selected' : ''}>${T('Makkerpar, link på skift', 'Partners, link by turns')}</option><option value="alene"${S.mode === 'alene' ? ' selected' : ''}>${T('Øv alene (begge pladser)', 'Practise alone (both seats)')}</option></select>`)}
  ${S.mode === 'live' ? navnHtml() : ''}
  ${startFelt}
  ${felt(T('Målet', 'The goal'), `<select data-f="maal">${MAAL.map((m) => `<option value="${esc(m)}"${m === f.maal ? ' selected' : ''}>${m === 'fri' ? T('Intet mål (fri)', 'No goal (free)') : m === 'delkontrakt' ? T('Delkontrakt (ingen udgang)', 'Part score (no game)') : esc(m)}</option>`).join('')}</select>`)}</div>
  ${startTekst}
  <p class="small">${T('Du designer og sidder Syd, spiller med og kender ikke hænderne: de trækkes tilfældigt inden for rammerne, og du ser kun din egen hånd. Makker sidder Nord og kender hverken rammer eller mål. Rammerne bør være brede.', 'You design and sit South, you play and do not know the hands: they are drawn at random within the frames, and you see only your own hand. Your partner sits North and knows neither frames nor goal. The frames should be wide.')}</p>
  <p class="small">${T('Længder: tal (3), mindst (3+) eller højst (3-); tomt felt er vilkårligt. hp er samlet for hånden.', 'Lengths: a number (3), at least (3+) or at most (3-); an empty field is any. hp is the total for the hand.')}</p>
  ${spillerHtml('S', 'syd', f.syd)}
  ${spillerHtml('N', 'nord', f.nord)}
  ${oevHtml()}
  <div class="mb-gitter tre">${felt(T('Bord nr.', 'Board'), `<input class="n" data-f="nr" value="${esc(f.nr)}" inputmode="numeric">`)}
  ${felt(T('Giver', 'Dealer'), `<select data-f="giver">${PLADSER.map((p) => `<option value="${p}"${p === f.giver ? ' selected' : ''}>${NAVN(p)}</option>`).join('')}</select>`)}
  ${felt(T('Zone', 'Vulnerability'), `<select data-f="zone">${Object.entries(ZONE_TEKST).map(([k, v]) => `<option value="${k}"${k === f.zone ? ' selected' : ''}>${T(v[0], v[1])}</option>`).join('')}</select>`)}</div>
  <div class="mb-gitter en">${felt(T('Systemet til facit', 'The system for the key'), `<select data-f="system">${sysValg}</select>`)}</div>
  <p class="small">${T('Sitets konventioner virker uden opsætning og er de samme for begge makkere. Et system fra', "The site's conventions work without setup and are the same for both partners. A system from")} <a href="../mine-konventioner.html">${T('Konventionsbygger', 'Convention builder')}</a> ${T('hentes fra denne browser. Systemet bruges kun til facit og forslag til Alert.', 'is taken from this browser. The system is used only for the key and for Alert suggestions.')}</p>
  <div class="mb-handling"><button type="button" class="mb-knap pri" data-h="start">${S.mode === 'live' && !S.live?.forbindelse?.forbundet ? T('Opret rum', 'Create a room') : T('Start spillet', 'Start the game')}</button></div>
  <div class="mb-filer"><button type="button" class="mb-knap" data-h="gemFil">${T('Gem som fil', 'Save as file')}</button><button type="button" class="mb-knap" data-h="hentFil">${T('Hent fra fil', 'Load from file')}</button></div>
  ${S.filBesked ? `<p class="mb-besked${S.filBesked.fejl ? ' fejl' : ''}" role="status">${esc(S.filBesked.tekst)}</p>` : ''}
  <p class="small">${T('Opgaven gemmes som en PBN-fil uden navn og kort. Rammer, mål og system står i Meldebordets egne felter, som andre bridgeprogrammer springer over.', 'The task is saved as a PBN file without name and cards. Frames, goal and system are stored in the bidding table’s own fields, which other bridge programs skip.')}</p></section>
  ${S.live?.rolle === 'vaert' && S.live.forbindelse?.forbundet ? `<p class="small mb-ok">${T('Makker er stadig ved bordet; næste spil sendes, når det startes.', 'Your partner is still at the table; the next board is sent when it starts.')}</p>` : ''}
  <section class="mb-boks"><h2>${T('Har du fået en rumkode?', 'Have you been given a room code?')}</h2>
  <div class="mb-gitter">${navnHtml()}${felt(T('Rumkode', 'Room code'), `<input data-f="joinKode" value="${esc(S.joinKode)}" size="10" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false">`)}
  </div><div class="mb-handling"><button type="button" class="mb-knap" data-h="deltag">${T('Gå til bordet', 'Go to the table')}</button></div></section>`;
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
  const navn = S.navne[p] ? ` · ${S.navne[p]}` : '';
  return `<div class="${kls} mb-${p}"><b>${NAVN(p)}${esc(navn)}${p === visning.mig ? ` (${T('dig', 'you')})` : ''}${esc(rolle)}</b>${ind}</div>`;
}

function forloebHtml(t, visAlle) {
  const gi = PLADSER.indexOf(t.giver);
  const celler = [];
  for (let i = 0; i < gi; i++) celler.push('<td></td>');
  // Kun meldinger, der ikke har været vist, kommer ind én ad gangen; en ny tegning gentager dem ikke.
  const set = S.vist?.nr === t.nr && S.vist.antal <= t.calls.length ? S.vist.antal : 0;
  S.vist = { nr: t.nr, antal: t.calls.length };
  t.calls.forEach((c, i) => {
    const p = PLADSER[(gi + i) % 4];
    const a = t.alerts[i] && (visAlle || p === S.me) ? `<span class="alert" title="${esc(t.alerts[i])}">*</span>` : '';
    celler.push(`<td${i >= set ? ` class="mb-ny" style="--k:${Math.min(i - set, 6)}"` : ''}>${budHtml(c)}${a}</td>`);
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
  const { konventioner } = systemInfo(S.t);
  let forslag = '';
  if (S.valgt && S.alertAaben && !S.alertTekst) {
    const f = alertForslag({ calls: t.calls, giver: t.giver, bud: S.valgt, konventioner });
    if (f && f.viser) forslag = `<button type="button" class="mb-knap" data-h="forslag" data-tekst="${esc(f.viser)}">${T('Forslag', 'Suggestion')} “${esc(f.viser)}”</button>`;
  }
  return `<div class="mb-raekke"><button type="button" class="mb-knap${S.alertAaben ? ' pri' : ''}" data-h="alert" aria-pressed="${S.alertAaben}">Alert</button>
    ${S.alertAaben ? `<input data-f="alertTekst" value="${esc(S.alertTekst)}" placeholder="${T('Forklaring, fx Stayman', 'Explanation, e.g. Stayman')}" size="18" maxlength="80">${forslag}` : ''}</div>
    <p class="small">${T('En Alert og dens forklaring ses kun af modstanderne under meldingerne og af alle bagefter.', 'An Alert and its explanation are seen only by the opponents during the auction and by everyone afterwards.')}</p>`;
}

/** Forbindelsens linje på bordet og i gennemgangen: live med makker, eller afbrudt med vejen videre. */
function liveHtml() {
  const l = S.live;
  if (!l) return '';
  const makker = S.navne[partner(S.me)];
  if (l.status === 'forbundet') return `<p class="small mb-ok" role="status">● ${T('Live', 'Live')}${makker ? ` ${T('med', 'with')} ${esc(makker)}` : ''} · ${T('rum', 'room')} ${esc(l.kode)}</p>`;
  if (l.rolle === 'vaert') {
    return `<div class="mb-besked fejl" role="status"><p>${l.status === 'fejl' ? fejlTekst(l.detalje) : T('Forbindelsen til makker er afbrudt. Makker kan åbne rumlinket igen og får bordet, som det står, eller I kan fortsætte med link på skift.', 'The connection to your partner is lost. Your partner can open the room link again and gets the table as it stands, or you can go on with a link by turns.')}</p>
      <div class="mb-raekke"><button type="button" class="mb-knap" data-h="kopierRum">${S.kopieret ? T('Kopieret', 'Copied') : T('Kopiér rumlinket', 'Copy the room link')}</button><button type="button" class="mb-knap pri" data-h="tilLink">${T('Skift til link på skift', 'Switch to a link by turns')}</button></div></div>`;
  }
  return `<div class="mb-besked fejl" role="status"><p>${l.status === 'fejl' ? fejlTekst(l.detalje) : T('Forbindelsen til bordet er afbrudt. Designeren kan også sende et link, så I fortsætter på skift.', 'The connection to the table is lost. The designer can also send a link so you go on by turns.')}</p>
    <div class="mb-raekke"><button type="button" class="mb-knap pri" data-h="deltag">${T('Prøv igen', 'Try again')}</button></div></div>`;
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
  const sendDel = !S.alene && !S.live && !minTur ? `<div class="mb-boks"><h3>${T('Linket til makker', 'The link for your partner')}</h3>
    <input class="bred mb-link" id="linkfelt" readonly value="${esc(link)}" aria-label="Link">
    <div class="mb-raekke"><button type="button" class="mb-knap pri" data-h="kopier">${S.kopieret ? T('Kopieret', 'Copied') : T('Kopiér link', 'Copy link')}</button>${G.navigator.share ? `<button type="button" class="mb-knap" data-h="del">${T('Del …', 'Share …')}</button>` : ''}</div>
    <p class="small">${T('Makker åbner linket, ser sin egen hånd og meldingerne og melder videre. Linket bærer selve uddelingen og meldingerne; intet sendes til en server.', 'Your partner opens the link, sees their own hand and the calls and bids on. The link carries the deal itself and the calls; nothing is sent to a server.')}</p></div>` : '';
  const kanMelde = S.valgt && !S.venterSvar && (S.live?.rolle !== 'gaest' || S.live.forbindelse?.forbundet);
  const tur_ = minTur
    ? `<div><h2>${T('Din melding', 'Your call')}${S.alene ? ` (${NAVN(tur)})` : ''}</h2>${boksHtml(t)}${alertHtml()}<div class="mb-raekke"><button type="button" class="mb-knap pri" data-h="meld"${kanMelde ? '' : ' disabled'}>${T('Meld', 'Bid')}</button>${S.venterSvar ? `<span class="small">${T('Sendt …', 'Sent …')}</span>` : ''}</div></div>`
    : `<div><h2>${T('Venter på makker', 'Waiting for your partner')}</h2><p>${T('Det er', 'It is')} ${NAVN(tur)}${T('s tur.', "'s turn.")}</p></div>`;
  return `<h1>${T('Meldebordet', 'The bidding table')}</h1>
  <div class="mb-filt" aria-label="${T('Bordet', 'The table')}">${PLADSER.map((p) => (p === 'E' || p === 'W') ? `<div class="mb-plads mb-${p}"><b>${NAVN(p)}${p === t.giver ? ` · ${T('giver', 'dealer')}` : ''}</b><span class="mb-tegn">${T('modstander', 'opponent')}</span></div>` : pladsHtml(p, t, visning)).join('')}<div class="mb-midte">${midte}</div></div>
  ${liveHtml()}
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

// ---------- dommen over kontrakten (SPEC-meldebord-dom.md) ----------

let arbejder = null;
let naesteSpg = 0;
const ventende = new Map();
function fejlAlle() {
  for (const p of ventende.values()) p.fejl(new Error('dds'));
  ventende.clear();
  arbejder?.terminate();
  arbejder = null;
}
/** Spilførerens stik fra DDS-arbejderen, som først startes her. */
function ddsStik(kort, farve, melder) {
  return new Promise((ok, fejl) => {
    if (!arbejder) {
      arbejder = new G.Worker('dds-arbejder.js');
      arbejder.onmessage = (e) => {
        const p = ventende.get(e.data.id);
        ventende.delete(e.data.id);
        if (e.data.fejl) p?.fejl(new Error('dds'));
        else p?.ok(e.data.stik);
      };
      arbejder.onerror = fejlAlle;
    }
    const id = ++naesteSpg;
    ventende.set(id, { ok, fejl });
    arbejder.postMessage({ id, pbn: ddsPbn(kort), farve, melder });
  });
}

const domNoegle = (t) => [ddsPbn(t.kort), t.giver, t.zone, t.calls.join(',')].join('|');

/** Regner dommen for bordet og derefter de andre fordelinger, og tegner kun dommens felt om undervejs. */
async function regnDom(t) {
  const noegle = domNoegle(t);
  const d = { noegle, dom: null, hjem: null, fejl: false };
  S.dom = d;
  const tegn = () => { const el = root().querySelector('#mb-dom'); if (el && S.dom === d && S.t && domNoegle(S.t) === noegle) el.innerHTML = domIndhold(S.t); };
  const stik = (...a) => (S.dom === d ? ddsStik(...a) : Promise.reject(new Error('forladt')));
  try {
    d.dom = await dom(t, stik);
    const { kontrakt: k, bedste: b } = d.dom;
    if (kunPas(t.calls, t.giver)) {
      const liste = [k, b.liste[0]].filter(Boolean);
      if (liste.length === 2 && k.niveau === b.liste[0].niveau && k.farve === b.liste[0].farve && k.melder === b.liste[0].melder) liste.pop();
      if (liste.length) d.hjem = { antal: 0, liste: liste.map((x) => ({ niveau: x.niveau, farve: x.farve, melder: x.melder, n: 0 })) };
    }
    tegn();
    if (!d.hjem) return;
    for (const kort of andreFordelinger(t.kort)) {
      for (const x of d.hjem.liste) if (await stik(kort, x.farve, x.melder) >= x.niveau + 6) x.n++;
      d.hjem.antal++;
      tegn();
    }
  } catch {
    if (S.dom !== d) return;
    d.fejl = true;
    tegn();
  }
}

const medFortegn = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
function stikTekst(niveau, stik) {
  const d = stik - niveau - 6;
  const ekstra = d > 0 ? ` (${d} ${T('overstik', d === 1 ? 'overtrick' : 'overtricks')})` : d < 0 ? ` (${-d} ${T('ned', 'down')})` : '';
  return `${stik} ${T('stik', 'tricks')}${ekstra}`;
}

function domIndhold(t) {
  const d = S.dom?.noegle === domNoegle(t) ? S.dom : null;
  if (d?.fejl && !d.dom) return `<p class="small">${T('Dommen kan ikke regnes i denne browser.', 'The verdict cannot be calculated in this browser.')}</p>`;
  if (!d?.dom) return `<p class="small" role="status">${T('Regner den bedste kontrakt …', 'Calculating the best contract …')}</p>`;
  const { kontrakt: k, stik, score, bedste: b, forskel } = d.dom;
  const vore = !k || k.melder === 'N' || k.melder === 'S';
  const dom1 = forskel > 0
    ? `<span class="mb-af">≠</span> ${T(`Der var ${forskel} point mere at hente.`, `There were ${forskel} more points to be had.`)}`
    : forskel < 0 ? `<span class="mb-ok">✓</span> ${T(`I fik ${-forskel} point mere, end den bedste udoblede kontrakt giver.`, `You got ${-forskel} points more than the best undoubled contract gives.`)}`
      : `<span class="mb-ok">✓</span> ${b.liste.length || score ? T('I fik den bedste score, der var at hente.', 'You got the best score there was to be had.') : T('Nord–Syd kunne ikke vinde nogen kontrakt, så pas var det bedste.', 'North–South could not make any contract, so passing was best.')}`;
  const faaet = !k ? `${T('Alle passede', 'All passed')}: 0.`
    : `${vore ? T('Jeres kontrakt', 'Your contract') : T('Øst–Vests kontrakt', 'East–West’s contract')}: <b>${sym(kontraktTekst(k))}</b> ${T('af', 'by')} ${NAVN(k.melder)}: ${stikTekst(k.niveau, stik)}, <b>${medFortegn(score)}</b>${vore ? '' : ` ${T('til jer', 'to you')}`}.`;
  const bedst = !b.liste.length ? T('Det bedste for Nord–Syd var at passe (0), for ingen kontrakt går hjem.', 'The best for North–South was to pass (0), as no contract makes.')
    : `${T('Det bedste for Nord–Syd', 'The best for North–South')}: ${b.liste.map((x) => `<b>${sym(`${x.niveau}${x.farve}`)}</b> ${T('af', 'by')} ${x.begge ? `${NAVN('N')} ${T('eller', 'or')} ${NAVN('S')}` : NAVN(x.melder)}: ${stikTekst(x.niveau, x.stik)}`).join(` ${T('eller', 'or')} `)}, <b>${medFortegn(b.score)}</b>.`;
  let andre = '';
  if (d.hjem?.antal) {
    const led = d.hjem.liste.map((x) => `<b>${sym(`${x.niveau}${x.farve}`)}</b> ${T('af', 'by')} ${NAVN(x.melder)} ${T('hjem i', 'in')} ${x.n}`).join(` ${T('og', 'and')} `);
    andre = `<p>${T(`I ${d.hjem.antal} andre fordelinger af Øst–Vests kort går ${led}.`, `In ${d.hjem.antal} other layouts of East–West’s cards, these make: ${led}.`)}${d.fejl || d.hjem.antal === FORDELINGER ? '' : ` <span class="small">${T('Regner videre …', 'Still calculating …')}</span>`}</p>`;
  } else if (d.hjem) andre = `<p class="small">${T('Prøver andre fordelinger af Øst–Vests kort …', 'Trying other layouts of East–West’s cards …')}</p>`;
  const videre = vore ? '' : ` ${T('Der ses ikke på, om I kunne have meldt videre.', 'It is not considered whether you could have bid on.')}`;
  return `<p><b>${dom1}</b></p><p>${faaet}</p><p>${bedst}</p>${andre}
    <p class="small">${T('Dobbeltdummy: alle hænder ses, og begge sider spiller perfekt. Ofringer er ikke regnet med.', 'Double dummy: all hands are seen and both sides play perfectly. Sacrifices are not counted.')}${videre}</p>`;
}

function gennemHtml() {
  const t = S.t;
  const haender = haenderFraKort(t.kort);
  const k = kontrakt(t.calls, t.giver);
  const nu = systemInfo(S.t);
  const maal = naaetMaal(t.maal, t.calls, t.giver);
  const kt = k ? `${sym(kontraktTekst(k))} ${T('af', 'by')} ${NAVN(k.melder)}` : T('Alle passede', 'All passed');
  const maalTekst = t.maal === 'delkontrakt' ? T('delkontrakt', 'part score') : sym(t.maal);
  const maalLinje = maal === 'fri' ? '' : `<div class="mb-opg">${T('Målet var', 'The goal was')} <b>${maalTekst}</b>. ${T('I endte i', 'You ended in')} <b>${kt}</b>. ${maal === 'ja' ? `<span class="mb-ok">${T('Målet blev nået.', 'The goal was reached.')}</span>` : `<span class="mb-af">${T('Målet blev ikke nået.', 'The goal was not reached.')}</span>`} ${T('Samlet hp for Nord–Syd', 'Combined hp for North–South')}: ${hpAf(haender.N) + hpAf(haender.S)}.</div>`;
  const fakta = facit({ haender, calls: t.calls, giver: t.giver, konventioner: nu.konventioner });
  const facitHtml = nu.sys
    ? `<h2>${T('Meldingerne mod systemet', 'The calls against the system')} (${esc(nu.sys.navn || nu.sys.id)})</h2><ul class="mb-facit">${fakta.map((x) => {
      const [tegn, kls, tekst] = STATUS[x.status];
      return `<li><span class="${kls}">${tegn}</span> ${NAVN(x.plads)} ${budHtml(x.bud)}${t.alerts[x.i] ? ` <i>(Alert: ${esc(t.alerts[x.i])})</i>` : ''}: ${tekst(x)}</li>`;
    }).join('')}</ul>${t.hash?.startsWith(SITE) ? `<p class="small">${T('Facit bygger på de samme regler som sitets trænere og er det samme for begge makkere.', "The key uses the same rules as the site's trainers and is the same for both partners.")}</p>` : t.hash ? `<p class="small">${t.hash === nu.hash ? T('I bruger samme system (fingeraftryk', 'You use the same system (fingerprint') : T('Makker brugte et andet system, eller det er ændret siden (fingeraftryk', 'Your partner used another system, or it has changed since (fingerprint')} ${esc(nu.hash)}).</p>` : ''}`
    : `<p class="small">${T('Et system vælges i opgaven, så meldingerne kan sammenlignes med det.', 'A system is chosen in the task, so the calls can be compared with it.')} <a href="../mine-konventioner.html">${T('Konventionsbygger', 'Convention builder')}</a>.</p>`;
  const alertListe = Object.entries(t.alerts).map(([i, tekst]) => `<li>${NAVN(PLADSER[(PLADSER.indexOf(t.giver) + Number(i)) % 4])} ${budHtml(t.calls[i])}: ${esc(tekst)}</li>`).join('');
  return `<h1>${T('Gennemgang', 'Review')}</h1>
  ${maalLinje || `<div class="mb-opg">${T('I endte i', 'You ended in')} <b>${kt}</b>.</div>`}
  <section class="mb-boks"><h2>${T('Dom over kontrakten', 'Verdict on the contract')}</h2><div id="mb-dom">${domIndhold(t)}</div></section>
  <div class="mb-filt">${['N', 'W', 'E', 'S'].map((p) => `<div class="mb-plads mb-${p}${p === 'S' ? ' mig' : ''}"><b>${NAVN(p)}</b>${haandHtml(haender[p])}<span class="mb-tegn">${hpAf(haender[p])} hp · ${moensterAf(haender[p])}</span></div>`).join('')}<div class="mb-midte">${T('Bord', 'Board')} ${t.nr}</div></div>
  <div class="mb-sider"><div><h2>${T('Meldeforløb', 'Auction')}</h2>${forloebHtml(t, true)}${alertListe ? `<ul class="small">${alertListe}</ul>` : ''}</div><div>${facitHtml}</div></div>
  ${liveHtml()}${S.live?.rolle === 'gaest' ? `<p class="small">${T('Designeren starter næste spil; det kommer af sig selv her.', 'The designer starts the next board; it arrives here by itself.')}</p>` : ''}
  <div class="mb-raekke">${S.live?.rolle === 'gaest' ? '' : `<button type="button" class="mb-knap pri" data-h="naeste">${T('Næste spil', 'Next board')}</button>`}<button type="button" class="mb-knap" data-h="kopierForloeb">${T('Kopiér meldeforløb', 'Copy auction')}</button><button type="button" class="mb-knap" data-h="pbn">${T('Eksportér PBN', 'Export PBN')}</button>${S.alene || S.live ? '' : `<button type="button" class="mb-knap" data-h="kopier">${S.kopieret ? T('Kopieret', 'Copied') : T('Kopiér link', 'Copy link')}</button>`}</div>`;
}

function render() {
  const el = root();
  if (!el) return;
  const vis = { lobby: lobbyHtml, rum: rumHtml, deltag: deltagHtml, bord: bordHtml, gennem: gennemHtml }[S.vis] || lobbyHtml;
  // Facit folder sig kun ud, når gennemgangen åbnes, ikke når den tegnes igen.
  const gennem = S.vis === 'gennem' && S.t ? S.t.nr : null;
  el.classList.toggle('mb-nyt', gennem !== null && gennem !== S.gennemVist);
  S.gennemVist = gennem;
  el.innerHTML = vis();
  if (S.vis === 'gennem' && S.t && S.dom?.noegle !== domNoegle(S.t)) regnDom(S.t);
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
    case 'start': S.filBesked = null; start(); return;
    case 'gemFil': gemSomFil(indstillingerTilPbn(S.form, S.mode), 'meldebord-opgave.pbn'); return;
    case 'hentFil': vaelgFil(); return;
    case 'meld': meld(); return;
    case 'alert': S.alertAaben = !S.alertAaben; render(); return;
    case 'forslag': S.alertTekst = el.dataset.tekst; render(); return;
    case 'kopier': kopier(linkTekst(), '#linkfelt'); return;
    case 'del': G.navigator.share({ title: T('Meldebordet', 'The bidding table'), url: linkTekst() }).catch(() => {}); return;
    case 'ny':
      S.live?.forbindelse?.luk(); S.live = null; S.navne = {}; S.venterSvar = false;
      S.vis = 'lobby'; S.t = null; S.besked = null; try { G.history.replaceState(null, '', G.location.pathname); } catch { /* ingen */ } render(); return;
    case 'deltag': deltag(); return;
    case 'kopierRum': kopier(rumLink(S.live.kode), '#rumfelt'); return;
    case 'delRum': G.navigator.share({ title: T('Meldebordet', 'The bidding table'), url: rumLink(S.live.kode) }).catch(() => {}); return;
    case 'tilLink':
      // Fald tilbage: værten har hele bordet og kan fortsætte med link på skift.
      S.live?.forbindelse?.luk(); S.live = null; S.mode = 'link'; S.kopieret = false;
      if (S.t) { S.vis = slut(S.t.calls) ? 'gennem' : 'bord'; gemLink(); } else S.vis = 'lobby';
      render(); return;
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
      gemSomFil(tekst, `meldebord-${t.nr}.pbn`);
      return;
    }
    default:
  }
}

function gemSomFil(tekst, navn) {
  const a = G.document.createElement('a');
  a.href = URL.createObjectURL(new Blob([tekst], { type: 'text/plain;charset=utf-8' }));
  a.download = navn;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function brugFil(tekst) {
  const r = indstillingerFraPbn(tekst);
  if (r.fejl) {
    S.filBesked = { fejl: true, tekst: r.fejl === 'ingen' ? T('Filen har ingen indstillinger fra Meldebordet.', 'The file has no settings from the bidding table.') : T('Filen har en ugyldig værdi, så intet er ændret.', 'The file has an invalid value, so nothing has changed.') };
    return;
  }
  const f = r.form;
  const kendt = !f.system || (f.system.startsWith(SITE) ? !SITETS.length || siteKonv(f.system.slice(SITE.length)).length > 0 : lager().systemer.some((s) => s.id === f.system));
  Object.assign(S.form, f, kendt ? {} : { system: '' });
  S.mode = r.tilstand;
  S.besked = null;
  gemValg(S.form.system);
  S.filBesked = { fejl: !kendt, tekst: kendt ? T('Indstillingerne er hentet fra filen.', 'The settings have been loaded from the file.')
    : T('Indstillingerne er hentet, men systemet findes ikke i denne browser. Et system vælges under "Systemet til facit".', 'The settings have been loaded, but the system is not in this browser. A system is chosen under "The system for the key".') };
}

function vaelgFil() {
  G.document.getElementById('mb-fil')?.remove();
  const ind = G.document.createElement('input');
  ind.type = 'file';
  ind.id = 'mb-fil';
  ind.hidden = true;
  ind.addEventListener('change', async () => {
    const fil = ind.files?.[0];
    ind.remove();
    if (!fil) return;
    brugFil(fil.size > 100000 ? '' : await fil.text());
    render();
  });
  G.document.body.appendChild(ind);
  ind.click();
}

/** Udfylder rammerne, giveren og systemet fra en af sitets konventioner (feltet start i data/sitets-konventioner.json). */
function brugStart(id) {
  S.form.start = id;
  const k = SITETS.find((x) => x.id === id);
  if (!k) return;
  const ramme = (r = {}) => ({
    laengder: Object.fromEntries(['S', 'H', 'D', 'C'].map((f) => [f, r[f] ?? ''])),
    hpFra: r.hp?.[0] ?? '', hpTil: r.hp?.[1] ?? '', jaevn: !!r.jaevn, bud: r.bud ?? '', gang: String(r.gang ?? 1),
  });
  S.form.syd = ramme(k.start.S);
  S.form.nord = ramme(k.start.N);
  S.form.oest = ramme(k.start.E);
  S.form.vest = ramme(k.start.W);
  S.form.oevMaade = k.start.E || k.start.W ? 'instruks' : 'pas';
  S.form.giver = k.start.giver;
  S.form.system = SITE + k.id;
  gemValg(S.form.system);
}

function saetFelt(sti, v) {
  if (sti === 'mode') { S.mode = v; return; }
  if (sti === 'alertTekst') { S.alertTekst = v; return; }
  if (sti === 'navn') { S.navn = renNavn(v); gemNavn(S.navn); return; }
  if (sti === 'joinKode') { S.joinKode = v; return; }
  const dele = sti.split('.');
  if (['syd', 'nord', 'oest', 'vest'].includes(dele[0])) {
    const r = S.form[dele[0]];
    if (['hpFra', 'hpTil', 'jaevn', 'bud', 'gang'].includes(dele[1])) r[dele[1]] = v; else r.laengder[dele[1]] = v;
    return;
  }
  if (sti === 'start') { brugStart(v); return; }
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
  el.addEventListener('input', (e) => { if (e.target.dataset.f && e.target.type !== 'checkbox') saetFelt(e.target.dataset.f, e.target.value); });
  el.addEventListener('change', (e) => {
    if (e.target.dataset.f && e.target.type === 'checkbox') { saetFelt(e.target.dataset.f, e.target.checked); return; }
    if (e.target.dataset.f && (e.target.tagName === 'SELECT' || e.target.dataset.f === 'nr')) { saetFelt(e.target.dataset.f, e.target.value); render(); } });
  // replaceState udløser ikke hashchange, så en ændring her er et nyt link, som er sat ind i adresselinjen.
  G.addEventListener('hashchange', () => { if (G.location.hash) { fraHash(); render(); } });
  // Lukkes fanen, får makker det at vide med det samme i stedet for efter WebRTC's egen tidsgrænse.
  G.addEventListener('pagehide', () => { S.live?.forbindelse?.luk(); });
}

if (typeof G.document !== 'undefined' && G.document.getElementById('meldebord')) {
  bind();
  const rum = renKode(new URLSearchParams(G.location.search).get('rum'));
  if (rum) { S.joinKode = rum; S.vis = 'deltag'; } else fraHash();
  render();
  // Sitets konventioner hentes bagefter; uden dem virker siden som før.
  G.fetch?.('../data/sitets-konventioner.json').then((r) => (r.ok ? r.json() : null)).then((d) => {
    if (!Array.isArray(d?.konventioner)) return;
    SITETS = d.konventioner;
    render();
  }).catch(() => {});
}
