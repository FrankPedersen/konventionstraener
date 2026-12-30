/* ⓘ i trænerne: et tryk folder konventionskortets kompaktvisning ud under titlen (SPEC-konventionskort, Afklaret 5–9).
   Genereret af tools/build_konventionskort.py fra tools/konventionskort.src.html og tools/konventionskort-hint-shell.js – ret dér, ikke her.
   Brug: konventionskortHint(id, titel, efter) – knappen sættes i titel-elementet og kortet efter elementet efter.
   Findes der intet kort med det id i data/kort/index.json, sker der ingenting. */
(function () {
  var me = document.currentScript;
  var root = (me && me.getAttribute('src') || '').replace(/assets\/konventionskort-hint\.js.*$/, '');
  var t = function (da, en) { return typeof T === 'function' ? T(da, en) : da; };

  // Visningsfunktionerne fra tools/konventionskort.src.html (de samme som på viden/konventionskort.html)
const KATEGORI = { aabning:'Åbning', svar:'Svar', genmelding:'Genmelding', konkurrence:'Konkurrence', forsvar:'Forsvar', slem:'Slem', modspil:'Modspil' };
const ROLLE = { Modstander:'Modst.', Dig:'Dig', Makker:'Makker' };
const RANG = {14:'E',13:'K',12:'D',11:'B'};
const HP = {14:4,13:3,12:2,11:1};

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const kort = s => esc(s).replace(/♥|♦/g, m => `<span class="rd">${m}</span>`).replace(/♠|♣/g, m => `<span class="bk">${m}</span>`);

/* SEO: titel, beskrivelse og JSON-LD for et kort. Byggescriptet tools/byg_seo_kort.py (statiske sider under kort/) og
   siden selv, når kortet skiftes, bruger de samme funktioner, så de to ikke glider fra hinanden. */
const SIDE_URL = 'https://www.kontraktbridge.dk/konventionstraener/kort/';
const KORTSTI = '../kort/';
let H = 'h2';
const klip = (t, n) => { t = String(t || '').replace(/\s+/g, ' ').trim(); if (t.length <= n) return t; const u = t.slice(0, n - 1); return u.slice(0, Math.max(u.lastIndexOf(' '), 40)).replace(/[ ,;:–-]+$/, '') + '…'; };
function seoMeta(k){
  return { title: k.navn + ' – konventionskort | Kontraktbridge',
           beskrivelse: klip([k.undertitel, k.kortfortalt].filter(Boolean).join('. '), 155),
           url: SIDE_URL + encodeURIComponent(k.id) + '.html' };
}
function jsonLd(k){
  const m = seoMeta(k);
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': [
    { '@type': 'Article', headline: k.navn, description: m.beskrivelse, inLanguage: 'da', mainEntityOfPage: m.url, url: m.url,
      isPartOf: { '@type': 'WebSite', name: 'Kontraktbridge', url: 'https://www.kontraktbridge.dk/' } },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Kontraktbridge', item: 'https://www.kontraktbridge.dk/' },
      { '@type': 'ListItem', position: 2, name: 'Konventionstræner', item: 'https://www.kontraktbridge.dk/konventionstraener/' },
      { '@type': 'ListItem', position: 3, name: 'Konventionskortet', item: 'https://www.kontraktbridge.dk/konventionstraener/viden/konventionskort.html' },
      { '@type': 'ListItem', position: 4, name: k.navn, item: m.url } ] } ] });
}

function seq(auction){
  return `<div class="seq">${auction.map(([who, bid]) => {
    const cls = bid === '?' ? 'q' : who === 'Modstander' ? 'op' : 'os';
    const vis = who === 'Modstander' && bid !== 'Pas' ? `(${bid})` : bid;
    return `<div class="call ${cls}"><b>${kort(vis)}</b><small>${ROLLE[who] || esc(who)}</small></div>`;
  }).join('')}</div>`;
}

/* Modspil har sin egen farvenøgle; værdierne genbruger de samme seks farver. */
const FARVE = { kald:'gron', afvis:'rosa', antal:'bla', farvevalg:'gul', udspil:'brun' };
const kcls = n => 'k-' + (FARVE[n] || n || 'gra');

function tabel(rows, {styrke = true, krav = true, type = 'melding', forste, sidste = 'Viser'} = {}){
  const fs = rows.some(r => r.farve || r.sans);
  const harStyrke = !fs && styrke && rows.some(r => r.styrke);
  const n = fs || harStyrke ? 3 : 2;
  const h1 = forste || (type === 'modspil' ? 'Kort' : 'Melding');
  const head = fs ? `<th>${h1}</th><th>Mod farve</th><th>Mod sans</th>` : `<th>${h1}</th>${harStyrke ? '<th>Styrke</th>' : ''}<th>${sidste}</th>`;
  return `<div class="tw"><table><thead><tr>${head}</tr></thead><tbody>${
    rows.map(r => r.gruppe ? `<tr class="grp"><td colspan="${n}">${kort(r.gruppe)}${r.din ? '<span class="chip din">Din aftale</span>' : ''}</td></tr>` : `<tr><td class="bud ${kcls(r.noegle)}">${kort(r.bud ?? r.kort)}</td>${
      fs ? `<td>${kort(r.farve || '—')}</td><td>${kort(r.sans || '—')}</td>` :
      `${harStyrke ? `<td class="styrke">${kort(r.styrke || '—')}</td>` : ''}<td>${kort(r.viser)}${
      krav && r.krav ? `<span class="krav">${esc(r.krav)}</span>` : ''}</td>`}</tr>`).join('')
  }</tbody></table></div>`;
}

function hand(h, visHp = true){
  const order = [['S','♠','bk'],['H','♥','rd'],['D','♦','rd'],['C','♣','bk']];
  let hp = 0;
  const lines = order.map(([k, sym, c]) => {
    const cards = (h[k] || []).slice().sort((a,b) => b-a);
    cards.forEach(r => hp += HP[r] || 0);
    return `<div><span class="sym ${c}">${sym}</span><span>${cards.length ? cards.map(r => RANG[r] || r).join(' ') : '—'}</span></div>`;
  });
  return `<div class="hand">${lines.join('')}${visHp ? `<div class="hp">${hp} hp</div>` : ''}</div>`;
}

const SYM = { S:'♠', H:'♥', D:'♦', C:'♣' };
const kortkode = c => kort(SYM[c[0]] + (RANG[+c.slice(1)] || c.slice(1)));
function stikVis(stik){
  if (!stik?.length) return '';
  return `<div class="seq">${stik.map(([who, c]) => `<div class="call os"><b>${kortkode(c)}</b><small>${esc(who)}</small></div>`).join('')}</div>`;
}
function exMelding(e){
  return `<div class="ex">${seq(e.auction)}${hand(e.haand)}<div class="svar">Meld <b>${kort(e.svar)}</b></div><p>${kort(e.forklaring)}</p></div>`;
}
function exModspil(e){
  const udspil = !e.bordet && !e.stik?.length;
  const kast = e.stik?.length && e.stik[0][1][0] !== e.svar[0];
  const verbum = udspil ? 'Spil ud' : kast ? 'Kast' : e.stik?.length ? 'Læg' : 'Spil';
  return `<div class="ex"><p class="ctx">${kort(e.tekst)}</p><div class="haender">${
    e.bordet ? `<div><span class="lbl">Bordet</span>${hand(e.bordet, false)}</div>` : ''}<div><span class="lbl">Din hånd${e.du ? ' · ' + esc(e.du) : ''}</span>${hand(e.haand, false)}</div></div>${
    stikVis(e.stik)}<div class="svar">${verbum} <b>${kortkode(e.svar)}</b></div><p>${kort(e.forklaring)}</p></div>`;
}

const tom = t => `<p class="tom">${t}</p>`;

const NOEGLER = {
  melding: [['gron','Naturlig / støtte'],['bla','Kaptajn / rundekrav'],['gul','Specialaftale, alerteres'],['brun','Sans / jævn'],['rosa','Spærrende / advarsel'],['gra','Definition / pas']],
  modspil: [['kald','Kald / opmuntrende'],['afvis','Afvisning / advarsel'],['antal','Antal'],['farvevalg','Farvevalg'],['udspil','Udspilskort'],['gra','Definition / regel']],
};
const NOEGLE = NOEGLER.melding;
const TYPE = k => k.type === 'modspil' ? 'modspil' : 'melding';
const TITLER = {
  melding: { meldinger:'Meldingerne', fortsaettelser:'Fortsættelser', indmelding:'Ved modpartens indmelding' },
  modspil: { meldinger:'Kortene', fortsaettelser:'Makkers læsning', indmelding:'Forrang og undtagelser' },
};
function brugte(k){
  const s = new Set();
  const add = rows => (rows || []).forEach(r => { if (!r.gruppe) s.add(r.noegle || 'gra'); });
  add(k.meldinger); (k.fortsaettelser || []).forEach(f => add(f.meldinger)); add(k.indmelding);
  return s;
}
function forklaring(k, kun){
  const b = brugte(k);
  const t = TYPE(k);
  const liste = NOEGLER[t].filter(([n]) => !kun || b.has(n));
  return `<div class="forkl"><span class="forkl-t">${t === 'modspil' ? 'Farverne i tabellen' : 'Farverne i meldingen'}</span><ul class="legend">${
    liste.map(([n,t]) => `<li class="${kcls(n)}">${t}</li>`).join('')}</ul></div>`;
}

/* Modspilsaftalerne: kortet ms-<kategori> viser den valgte metode øverst som "Din aftale" og de andre under "Andre varianter". */
function msDel(k){
  const M = globalThis.Modspilsaftaler;
  if (!M || !MSD || !MSV || !String(k.id).startsWith('ms-')) return null;
  const v = M.valgtFor(MSD, k.id, MSV.metoder);
  if (!v || !v.metode) return null;
  const d = M.delKort(k.meldinger, v.metode.tekst);
  if (!d.valgt.length) return null;
  d.valgt = d.valgt.map((r, i) => i === 0 ? { ...r, din: true } : r);
  return d;
}
function msLinks(k){
  if (!String(k.id).startsWith('ms-')) return '';
  const p = MSD && MSV ? (MSD.profiler.find(x => x.id === MSV.profil) || { tekst: 'Egen' }).tekst : '';
  return `<div class="rel"><b class="lbl">Modspilsaftaler</b><a class="chip" href="/fordelingstraeneren/#modspil">Træn i Modspil</a><a class="chip" href="../modspilsaftaler.html?k=${esc(k.id)}">Quiz og indstilling</a></div>${
    p ? `<p class="ms-note">Din aftale følger profilen ${esc(p)}, som deles med Modspil.${MSV.note ? ' De gemte data fra Modspil kunne ikke læses, så Standard vises.' : ''}</p>` : ''}`;
}

/* De faste afsnit. Rækkefølge og numre er de samme for alle konventioner. */
const FASTE = { eksempler:'Eksempler', faldgruber:'Faldgruber' };
const afsnitTitel = (id, k) => TITLER[TYPE(k)][id] || FASTE[id];
const AFSNIT = [
  ['meldinger', k => !k.meldinger?.length ? tom('Ikke udfyldt') : forklaring(k, true) + (msDel(k) ? (d => tabel(d.valgt, {type:TYPE(k)}) +
      (d.andre.length ? `<p class="ms-andre"><b class="lbl">Andre varianter</b></p>${tabel(d.andre, {type:TYPE(k)})}` : ''))(msDel(k)) : tabel(k.meldinger, {type:TYPE(k)}))],
  ['fortsaettelser', k => k.fortsaettelser?.length ? `<div class="afs" style="gap:8px">${
      k.fortsaettelser.map((f, i) => `<details class="gren"${i === 0 ? ' open' : ''}><summary><span>${kort(f.titel)}</span></summary><div class="indhold">${
        f.auction ? seq(f.auction) : ''}${tabel(f.meldinger, {type:TYPE(k)})}${f.note ? `<p class="note">${kort(f.note)}</p>` : ''}</div></details>`).join('')}</div>`
    : tom('Ingen aftale endnu.')],
  ['indmelding', k => k.indmelding?.length ? tabel(k.indmelding.map(x => ({bud:x.situation, noegle:x.noegle, viser:x.regel})), {styrke:false, forste:'Situation', sidste:'Regel'})
    : tom('Ingen aftale endnu.')],
  ['eksempler', k => k.eksempler?.length ? `<div class="eks${TYPE(k) === 'modspil' ? ' ms' : ''}">${
      k.eksempler.map(TYPE(k) === 'modspil' ? exModspil : exMelding).join('')}</div>`
    : tom('Ingen eksempler endnu')],
  ['faldgruber', k => k.faldgruber?.length ? `<ul class="liste">${k.faldgruber.map(f => `<li>${kort(f)}</li>`).join('')}</ul>` : tom('Ingen noteret')],
];

function hoved(k, compact){
  return `<div class="head">
    <span class="eyebrow">${esc(KATEGORI[k.kategori] || k.kategori)}${k.type === 'modspil' && k.kategori !== 'modspil' ? ' · Modspil' : ''}</span>
    <${compact ? 'h2' : H}>${kort(k.navn)}</${compact ? 'h2' : H}>
    ${k.undertitel ? `<p class="sub">${kort(k.undertitel)}</p>` : ''}
    ${k.alert ? `<div class="chips"><span class="chip alert">Alerteres</span></div>` : ''}
  </div>`;
}

/* "#id" er et link til kortet med dets navn, "#id|tekst" et link med egen tekst; alt andet er tekst uden link. */
function links(liste, label, cls=''){
  if (!liste?.length) return '';
  return `<div class="rel ${cls}"><b class="lbl">${label}</b>${liste.map(r => {
    const [, id, tekst] = /^#([^|]+)(?:\|(.+))?$/.exec(r) || [];
    const m = id && ALLE.find(x => x.id === id);
    return m ? `<a class="chip lnk" data-k="${esc(m.id)}" href="${KORTSTI}${encodeURIComponent(m.id)}.html"><span>${kort(tekst || m.navn)}</span></a>` : `<span class="chip">${kort(r)}</span>`; }).join('')}</div>`;
}

/* Tabellerne på kortene ms-* får klassen ms. */
const msTw = (k, html) => String(k.id).startsWith('ms-') ? html.split('<div class="tw">').join('<div class="tw ms">') : html;
function fuld(k){
  return msTw(k, `<article class="kort">
    ${hoved(k)}
    ${links(k.forveksles, 'Ikke at forveksle med', 'forv')}
    <div class="sit">${k.situation.auction ? seq(k.situation.auction) : ''}<p>${kort(k.situation.tekst)}${k.alert ? ' ' + kort(k.alert) + '.' : ''}</p>${
      k.situation.gaelderFor ? `<p><b class="lbl">Gælder for</b> ${kort(k.situation.gaelderFor)}</p>` : ''}</div>
    <div class="intro"><p><b class="lbl">Formål</b> ${kort(k.formaal || '')}</p><p class="lead">${kort(k.kortfortalt)}</p></div>
    ${msLinks(k)}
    ${AFSNIT.map(([id, fn], i) => `<section class="afs" id="a-${id}"><header><span class="nr">${i+1}</span><h3>${afsnitTitel(id, k)}</h3></header>${fn(k)}</section>`).join('')}
    ${links(k.relaterede, 'Spiller sammen med')}
    <footer class="fod"><span>${k.kilde ? 'Kilde: ' + esc(k.kilde) : ''}</span><span>Træner: <code>${esc(k.traener?.url || '—')}</code></span></footer>
  </article>`);
}

function kompakt(k){
  return `<div class="ramme"><article class="kort kompakt">
    ${hoved(k, true)}
    ${k.situation.auction ? seq(k.situation.auction) : `<p style="margin:0;color:var(--body)">${kort(k.situation.tekst)}</p>`}
    <p style="margin:0;color:var(--body)">${kort(k.kortfortalt)}</p>
    ${tabel(k.meldinger, {krav:false, type:TYPE(k)})}
    ${forklaring({type:k.type, meldinger:k.meldinger}, true)}
    <a class="mere" href="#a-meldinger" data-goto="fuld">Hele konventionen</a>
  </article><p>Bruges som hint i træneren: kun hoved, situation, kort fortalt og afsnit 1. Alt kommer fra den samme fil.</p></div>`;
}

const FELTER = [
  ['skabelon','fast','Skabelonens version: konvention/3. Siden og tjekket afviser filer med ukendt version.'],
  ['type','fast','melding eller modspil. Styrer afsnitstitler, farvenøgle, tabelkolonner og eksemplernes form.'],
  ['id','fast','Kort nøgle uden mellemrum. Bruges i URL og filnavn.'],
  ['navn','fast','Konventionens navn.'],
  ['undertitel','valgfri','Én linje om hvornår den bruges.'],
  ['kategori','fast','aabning, svar, genmelding, konkurrence, forsvar, slem eller modspil.'],
  ['noegle','fast','Farvenøglen for konventionen som helhed, fra nøglen for kortets type.'],
  ['alert','valgfri','Tekst om alertering. Tomt = ingen alert.'],
  ['kilde','valgfri','Hvor beskrivelsen stammer fra.'],
  ['formaal','fast','Hvorfor konventionen findes. Én sætning.'],
  ['situation','fast','tekst og gaelderFor. Melding: også auction (som i træner-puljerne). Modspil: ingen auction; gaelderFor nævner situationerne (udspil, afkast osv.).'],
  ['kortfortalt','fast','Princippet i højst to sætninger. Det er det, kompaktvisningen viser.'],
  ['meldinger','afsnit 1','Melding: bud, noegle, styrke, viser, evt. krav. Modspil: kort, noegle og viser – eller farve og sans, når svaret afhænger af kontrakten. En række med kun gruppe laver en mellemoverskrift.'],
  ['fortsaettelser','afsnit 2','Grene med titel, meldinger og evt. note. Melding: også auction. Hedder "Makkers læsning" ved modspil.'],
  ['indmelding','afsnit 3','Rækker med situation, noegle og regel, efter bedste praksis. Hedder "Forrang og undtagelser" ved modspil.'],
  ['eksempler','afsnit 4','Melding: auction, haand, svar og forklaring. Modspil: kontrakt, trumf, du, bordet, haand, stik, tekst, svar (kortkode som S10) og forklaring – samme format som markeringstræneren.'],
  ['faldgruber','afsnit 5','Liste af korte sætninger.'],
  ['forveksles','valgfri','Konventioner med samme eller lignende navn. Vises øverst på kortet.'],
  ['relaterede','valgfri','Konventioner, den spiller sammen med. Bliver til links, når de har et kort.'],
  ['traener','valgfri','url og pool til den tilhørende træner.'],
];
function skabelon(){
  return `<article class="kort">
    <div class="head"><span class="eyebrow">Skabelon konvention/3</span><h2>Felterne</h2>
    <p class="sub">Alle fem afsnit vises altid, også når de er tomme. Et tomt afsnit står som "Ingen aftale endnu", så hullerne bliver synlige.</p></div>
    <div class="tw"><table class="felt"><thead><tr><th>Felt</th><th>Type</th><th>Indhold</th></tr></thead><tbody>${
      FELTER.map(([f,t,d]) => `<tr><td>${f}</td><td>${t}</td><td>${kort(d)}</td></tr>`).join('')}</tbody></table></div>
    <section class="afs"><header><h3>Farvenøglen for meldinger</h3></header>
      <ul class="legend">${NOEGLER.melding.map(([k,t]) => `<li class="${kcls(k)}"><b>${k}</b> ${t.toLowerCase()}</li>`).join('')}</ul></section>
    <section class="afs"><header><h3>Farvenøglen for modspil</h3></header>
      <ul class="legend">${NOEGLER.modspil.map(([k,t]) => `<li class="${kcls(k)}"><b>${k}</b> ${t.toLowerCase()}</li>`).join('')}</ul>
      <p class="tom" style="font-style:normal">På kortet vises kun de farver, konventionen bruger, lige over afsnit 1.</p>
      <p class="tom" style="font-style:normal">Den samme nøgle som i systemdokumenterne.</p></section>
    <section class="afs"><header><h3>Regler for ensretning</h3></header>
      <ul class="liste">
        <li>Tabellerne bærer beskrivelsen. Tekst bruges kun til det, en tabel ikke kan vise, og gentager aldrig tabellen.</li>
        <li>Formål og kort fortalt er højst én og to sætninger.</li>
        <li>Ingen fritekst-afsnit. Alt, der ikke passer i et af de fem afsnit, skal ind som fortsættelse eller faldgrube.</li>
        <li>Meldeforløb skrives altid som auction med roller (Modstander, Dig, Makker), aldrig som løs tekst.</li>
        <li>Modspilseksempler bruger markeringstrænerens format, så kort og træner kan dele hænder.</li>
        <li>Udspilsaftaler samles på ét kort, Udspil. Hver markeringsaftale med eget navn, fx Lavinthal, får sit eget kort.</li>
        <li>Styrke angives i hp eller sp med tankestreg, fx 10–16 hp.</li>
        <li>Kort skrives med E K D B 10. Spar og klør sort, hjerter og ruder rød.</li>
        <li>Tal, som kilden ikke angiver, skrives ikke ind. Feltet står tomt.</li>
        <li>Kortet er uafhængigt af makker. Hvem man spiller konventionen med, og om den er aftalt, hører ikke til her.</li>
      </ul></section>
  </article>`;
}

function trainerUrl(k){
  if (String(k.id).startsWith('ms-')) return '../modspilsaftaler.html?k=' + encodeURIComponent(k.id);
  return k.traener?.url ? '../' + k.traener.url : '';
}
const GRUPPER = ['Åbninger','Svar og genmeldinger','Forsvar og indmeldinger','Doblinger','Slem','Udspil og modspil','Grundsystemer'];
function gruppe(k){
  if (String(k.id).startsWith('grundsystem-')) return GRUPPER[6];
  if (/dobling/i.test(k.navn)) return GRUPPER[3];
  if (k.kategori === 'aabning') return GRUPPER[0];
  if (k.kategori === 'svar' || k.kategori === 'genmelding') return GRUPPER[1];
  if (k.kategori === 'slem') return GRUPPER[4];
  if (k.kategori === 'modspil') return GRUPPER[5];
  return GRUPPER[2];
}

  var CSS = `
/* Layout: én konvention = ét kort med faste, nummererede afsnit; samme rækkefølge i alle konventioner. */
:host{display:block;
  --canvas:var(--sg-canvas-soft); --card:#ffffff; --ink:#1c1c1b; --body:#55554f; --mute:#6b6a64; --line:#e3e2de;
  --accent:var(--sg-primary); --accent-ink:#8a4a10; --accent-soft:var(--sg-primary-pale);
  --red:#c62828; --black:#1c1c1b;
  --k-gron:#e2f1e5; --k-bla:#dde8f6; --k-gul:#fff0bd; --k-brun:#f0e3d2; --k-rosa:#fadbe5; --k-gra:#eceeed;
  --kb-gron:#5fae78; --kb-bla:#5f8fcf; --kb-gul:#d9ae2c; --kb-brun:#b0875c; --kb-rosa:#d27397; --kb-gra:#9aa39e;
  --display:"Manrope",system-ui,sans-serif; --sans:"Inter",system-ui,-apple-system,"Segoe UI",sans-serif;
  --r-xl:24px; --r-md:12px; --r-sm:8px;
}

*,*::before,*::after{box-sizing:border-box}
.kk-body{color:var(--ink);font:16px/1.6 var(--sans);padding:var(--sg-space-xl) 0 var(--sg-space-3xl)}
.wrap{max-width:52rem;margin:0 auto;display:grid;grid-template-columns:minmax(0,1fr);gap:var(--sg-space-xl)}
h1,h2,h3{font-family:var(--display);text-wrap:balance;margin:0;color:var(--ink)}
.s,.su{font-family:var(--sans)} .rd{color:var(--red)} .bk{color:var(--black)}
.rd,.bk{font-family:var(--sg-sym,inherit);font-variant-emoji:text}

/* top bar */
.top{display:flex;flex-wrap:wrap;gap:var(--sg-space-md);align-items:end;justify-content:space-between}
.top .h1{font-size:var(--sg-h1-size);line-height:var(--sg-h1-line);font-weight:800;letter-spacing:-.02em}
.top div.h1{font-family:var(--display);text-wrap:balance;color:var(--ink)}
.top p{margin:var(--sg-space-xxs) 0 0;color:var(--body);font-size:.92rem}
.bar{display:flex;gap:var(--sg-space-sm)}
.bar input,.bar select{font:500 .95rem var(--sans);height:44px;border:1px solid var(--line);border-radius:999px;background:var(--card);color:var(--ink);padding:0 var(--sg-space-lg);min-width:0}
.bar input{flex:1 1 55%}
.bar select{flex:1 1 45%;padding-right:var(--sg-space-md);text-overflow:ellipsis}
.bar :focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.hit{font-size:.85rem;color:var(--body);margin:calc(-1 * var(--sg-space-md)) var(--sg-space-xs) 0;min-height:1.4em}
.hit.ingen{color:var(--accent-ink)}
.tophoejre{position:absolute;top:14px;right:14px}
.tabs{display:flex;gap:var(--sg-space-xxs);background:var(--canvas);border:1px solid var(--line);border-radius:999px;padding:var(--sg-space-xs)}
.tabs button{font:600 .78rem var(--sans);border:0;background:none;color:var(--body);padding:var(--sg-space-xs) var(--sg-space-md);border-radius:999px;cursor:pointer;white-space:nowrap}
.tabs button[aria-selected="true"]{background:var(--ink);color:var(--card)}
.tabs button:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.kort.med-tabs{position:relative}
.kort.med-tabs > .head,.kort.med-tabs > .tophoejre + .head{padding-top:calc(var(--sg-space-2xl) + var(--sg-space-xs))}
.traen{justify-self:start;font-size:.9rem;font-weight:600;color:var(--accent-ink);text-decoration:none;border-bottom:1px solid transparent}
.traen:hover{border-bottom-color:currentColor}
.traen:focus-visible{outline:2px solid var(--accent);outline-offset:2px}

/* kort */
.kort{background:var(--card);border-radius:var(--r-xl);padding:clamp(var(--sg-space-lg),4vw,var(--sg-space-2xl));display:grid;gap:var(--sg-space-xl);min-width:0}
.head{display:grid;gap:var(--sg-space-sm)}
.eyebrow{font-size:.78rem;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--mute)}
.head h1,.head h2{font-size:clamp(2rem,6vw,2.8rem);font-weight:800;line-height:1;letter-spacing:-.03em}
.head .sub{color:var(--body);font-size:1.05rem;margin:0}
.chips{display:flex;flex-wrap:wrap;gap:var(--sg-space-sm)}
.chip{font-size:.78rem;font-weight:600;padding:var(--sg-space-xs) var(--sg-space-sm);border-radius:999px;border:1px solid var(--line);color:var(--body);white-space:nowrap}
.chip.aftalt{background:var(--k-gron);border-color:transparent;color:var(--ink)}
.chip.forslag{background:var(--accent-soft);border-color:var(--accent);color:var(--accent-ink)}
.chip.aaben{background:var(--k-rosa);border-color:transparent;color:var(--ink)}
.chip.alert{background:var(--k-gul);border-color:transparent;color:var(--ink)}

/* meldeforløb */
.seq{display:grid;grid-template-columns:repeat(4,max-content);gap:var(--sg-space-sm);align-items:start}
.call{display:grid;justify-items:center;gap:var(--sg-space-xxs);min-width:3.2rem}
.call b{font:700 1rem var(--sans);padding:var(--sg-space-xs) var(--sg-space-sm);border-radius:var(--r-sm);border:1px solid var(--line);min-width:3.2rem;text-align:center;font-variant-numeric:tabular-nums}
.call.os b{background:var(--canvas);border-color:transparent}
.call.op b{color:var(--mute)}
.call.q b{background:var(--accent);border-color:var(--accent);color:#1c1c1b}
.call small{font-size:.68rem;color:var(--mute);letter-spacing:.02em}
.sit{display:grid;gap:var(--sg-space-sm);padding:var(--sg-space-lg);border-radius:var(--r-md);background:var(--canvas)}
.sit p{margin:0;color:var(--body);font-size:.95rem}
.lead{font-size:1.12rem;line-height:1.55;margin:0;max-width:62ch}

/* afsnit */
.afs{display:grid;gap:var(--sg-space-md);min-width:0}
.afs > header{display:flex;gap:var(--sg-space-sm);align-items:baseline;border-bottom:1px solid var(--line);padding-bottom:var(--sg-space-sm)}
.afs .nr{font:700 .8rem var(--sans);color:var(--accent-ink);font-variant-numeric:tabular-nums}
.afs h3{font-size:1.2rem;font-weight:800;letter-spacing:-.01em}
.tom{color:var(--mute);font-style:italic;margin:0;font-size:.95rem}

/* tabel */
.tw{overflow-x:auto}
table{width:100%;border-collapse:collapse;font-size:.95rem}
th{text-align:left;font:600 .76rem var(--sans);letter-spacing:.05em;text-transform:uppercase;color:var(--mute);padding:0 var(--sg-space-md) var(--sg-space-sm);border-bottom:1px solid var(--line)}
td{padding:var(--sg-space-sm) var(--sg-space-md);border-bottom:1px solid var(--line);vertical-align:top}
td.bud{font-weight:700;white-space:nowrap;border-left:4px solid transparent;width:7.5rem}
td.styrke{white-space:nowrap;font-variant-numeric:tabular-nums;color:var(--body);width:7.5rem}
td .krav.fs{background:var(--accent-soft);color:var(--accent-ink);border:1px solid var(--accent)}
.afs .fs-chip{margin-left:auto;font-size:.74rem;font-weight:600;padding:1px var(--sg-space-sm);border-radius:999px;background:var(--accent-soft);color:var(--accent-ink);border:1px solid var(--accent)}
td .krav{display:inline-block;margin-left:var(--sg-space-sm);font-size:.74rem;font-weight:600;padding:1px var(--sg-space-sm);border-radius:999px;background:var(--canvas);color:var(--body)}
.k-gron{background:var(--k-gron);border-left-color:var(--kb-gron)!important}
.k-bla{background:var(--k-bla);border-left-color:var(--kb-bla)!important}
.k-gul{background:var(--k-gul);border-left-color:var(--kb-gul)!important}
.k-brun{background:var(--k-brun);border-left-color:var(--kb-brun)!important}
.k-rosa{background:var(--k-rosa);border-left-color:var(--kb-rosa)!important}
.k-gra{background:var(--k-gra);border-left-color:var(--kb-gra)!important}

/* fortsættelser */
details.gren{border:1px solid var(--line);border-radius:var(--r-md);min-width:0}
details.gren summary{cursor:pointer;padding:var(--sg-space-md) var(--sg-space-lg);font-weight:600;display:flex;gap:var(--sg-space-sm);align-items:center;justify-content:space-between;flex-wrap:wrap;list-style:none}
details.gren summary::-webkit-details-marker{display:none}
details.gren summary::after{content:"+";font:600 1.1rem var(--sans);color:var(--mute)}
details.gren[open] summary::after{content:"–"}
details.gren summary:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:var(--r-md)}
.gren .indhold{padding:0 var(--sg-space-lg) var(--sg-space-lg);display:grid;gap:var(--sg-space-md)}
.note{font-size:.9rem;color:var(--body);margin:0;padding-left:var(--sg-space-md);border-left:2px solid var(--line)}

/* eksempler */
.eks{display:grid;grid-template-columns:repeat(auto-fit,minmax(14rem,1fr));gap:var(--sg-space-md)}
.ex{border:1px solid var(--line);border-radius:var(--r-md);padding:var(--sg-space-lg);display:grid;gap:var(--sg-space-sm);align-content:start}
.hand{display:grid;gap:1px;font-variant-numeric:tabular-nums}
.hand div{display:flex;gap:var(--sg-space-sm)}
.hand .sym{width:1rem;text-align:center}
.hand .hp{font-size:.8rem;color:var(--mute);margin-top:var(--sg-space-xs)}
.svar{display:flex;gap:var(--sg-space-sm);align-items:center;font-size:.9rem;color:var(--body)}
.svar b{font-size:1rem;color:var(--ink);background:var(--accent-soft);padding:var(--sg-space-xxs) var(--sg-space-sm);border-radius:var(--r-sm)}
.ex p{margin:0;font-size:.9rem;color:var(--body)}
.eks.ms{grid-template-columns:repeat(auto-fit,minmax(17rem,1fr))}
.ex .ctx{color:var(--ink)}
.haender{display:flex;flex-wrap:wrap;gap:var(--sg-space-md) var(--sg-space-xl)}
.haender > div{display:grid;gap:var(--sg-space-xs)}

ul.liste{margin:0;padding-left:1.2rem;display:grid;gap:var(--sg-space-sm);max-width:62ch}
.fod{display:flex;flex-wrap:wrap;gap:var(--sg-space-sm) var(--sg-space-lg);justify-content:space-between;font-size:.85rem;color:var(--mute);border-top:1px solid var(--line);padding-top:var(--sg-space-lg)}
.fod code{font-size:.82rem}

/* kompakt */
.kompakt{max-width:26rem;width:100%;justify-self:center;padding:var(--sg-space-lg);gap:var(--sg-space-lg);border:1px solid var(--line)}
.kompakt .head h1,.kompakt .head h2{font-size:1.5rem}
.kompakt table{font-size:.9rem}
.kompakt td.bud{width:5.5rem}
.kompakt .mere{font-size:.85rem;color:var(--accent-ink);font-weight:600;text-decoration:none}
.ramme{display:grid;gap:var(--sg-space-sm);justify-items:center}
.ramme > p{margin:0;color:var(--mute);font-size:.88rem;text-align:center;max-width:44ch}

/* skabelon */
.felt td:first-child{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:.86rem;white-space:nowrap}
.felt td:nth-child(2){white-space:nowrap;color:var(--body)}
.legend{display:flex;flex-wrap:wrap;gap:var(--sg-space-sm);list-style:none;margin:0;padding:0}
.forkl{display:flex;flex-wrap:wrap;gap:var(--sg-space-sm);align-items:center}
.forkl-t{font-size:.76rem;font-weight:600;letter-spacing:.05em;text-transform:uppercase;color:var(--mute)}
tr.grp td{font-size:.76rem;font-weight:600;letter-spacing:.05em;text-transform:uppercase;color:var(--mute);padding-top:var(--sg-space-lg);border-bottom:1px solid var(--line)}
.lbl{font-size:.74rem;font-weight:600;letter-spacing:.05em;text-transform:uppercase;color:var(--mute);margin-right:var(--sg-space-sm)}
.intro{display:grid;gap:var(--sg-space-sm)}.intro p{margin:0}
.rel{display:flex;flex-wrap:wrap;gap:var(--sg-space-sm);align-items:center}
.rel.forv{margin-top:calc(-1 * var(--sg-space-md))}
.valg{display:flex;flex-wrap:wrap;gap:var(--sg-space-sm);margin-top:var(--sg-space-sm)}
button.chip{font-family:var(--sans);background:var(--card);cursor:pointer}
/* Modspilsaftalerne (SPEC-modspilsaftaler.md): den valgte variant og linkene til Modspil og quizzen */
a.chip{text-decoration:none;color:var(--ink);background:var(--card)}
a.chip:hover{border-color:var(--ink)}
a.chip.lnk{font-family:var(--sans)}
.chip.din{background:var(--accent-soft);border-color:var(--accent);color:var(--accent-ink);letter-spacing:0;text-transform:none;margin-left:var(--sg-space-sm)}
.ms-andre{margin:var(--sg-space-lg) 0 0}
/* Kortene ms-* har lange rækkenavne (fx "Makker spiller E ud; du har D 8 3"): de brækker, så tabellen ikke skal rulles. */
.tw.ms td.bud{white-space:normal;width:40%}
.ms-note{margin:0;font-size:.85rem;color:var(--body)}
button.chip[aria-pressed="true"]{background:var(--ink);color:var(--card);border-color:var(--ink)}
button.chip[aria-pressed="true"] .rd,button.chip[aria-pressed="true"] .bk{color:inherit}
button.chip:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
/* Trykflader mindst 44 px (husregel). */
a.chip,button.chip,.traen,.kompakt .mere{display:inline-flex;align-items:center;min-height:44px}
.tabs button{min-height:44px}
.legend li{color:var(--ink);font-size:.82rem;padding:var(--sg-space-xs) var(--sg-space-sm);border-radius:var(--r-sm);border-left:4px solid}
.prose{display:grid;gap:var(--sg-space-sm);max-width:64ch}
.prose p{margin:0;color:var(--body)}
@media (prefers-reduced-motion:no-preference){ .tabs button{transition:background .15s,color .15s} }
@media (max-width:520px){ td.styrke{white-space:normal} td.bud{width:auto} }
/* Chips brækker under 399 px: crowhurst-kortets chip "Crowhurst (checkback efter åbners 1NT-genmelding)" er 343 px bred
   (SPEC-crowhurst-390.md). En chip, der kan stå på én linje, er uændret. */
@media (max-width:398px){ .chip{white-space:normal} }
@media (max-width:389px){ .fod{overflow-wrap:anywhere} }
@media (max-width:519px){ .bar input,.bar select{flex:none} .bar{flex-direction:column} .tophoejre{left:14px;right:14px} .tabs{justify-content:space-between} .kort.med-tabs > .head,.kort.med-tabs > .tophoejre + .head{padding-top:calc(var(--sg-space-3xl) + var(--sg-space-lg))} }
@media (max-width:359px){ .tabs button{padding:var(--sg-space-xs) var(--sg-space-sm);font-size:.72rem} .head h1,.head h2{font-size:1.4rem} }
`;
  // Kortet står til venstre under titlen i stedet for centreret som på Viden, og uden noten under kortet
  var HINT_CSS = '.kk-body{padding:0}.ramme{justify-items:start}.ramme > p{display:none}.kompakt{justify-self:start;max-width:40rem}'
    + '.kk-sprog{margin:0 0 var(--sg-space-sm);font-size:.85rem;color:var(--mute)}';

  var style = document.createElement('style');
  style.textContent = '.kk-i{position:relative;display:inline-flex;align-items:center;justify-content:center;width:1.75rem;height:1.75rem;'
    + 'margin-left:.35em;padding:0;border:2px solid currentColor;border-radius:50%;background:transparent;color:var(--sg-body,#55554f);'
    + 'font:italic 700 1.05rem/1 Georgia,"Times New Roman",serif;vertical-align:middle;cursor:pointer}'
    + '.kk-i::before{content:"";position:absolute;inset:-10px}'
    + '.kk-i:hover{color:var(--sg-ink,#1c1c1b)}'
    + '.kk-i[aria-expanded="true"]{background:var(--sg-ink,#1c1c1b);border-color:var(--sg-ink,#1c1c1b);color:#fff}'
    + '.kk-i:focus-visible{outline:2px solid #ff9f4a;outline-offset:2px}'
    + '.kk-hint{margin:var(--sg-space-lg) 0 0}'
    + '@media print{.kk-i,.kk-hint{display:none}}';
  document.head.appendChild(style);

  function panel(k) {
    var ydre = document.createElement('div');
    ydre.className = 'kk-hint';
    ydre.id = 'kk-hint-' + k.id;
    ydre.hidden = true;
    var vaert = document.createElement('div');
    ydre.appendChild(vaert);
    var R = vaert.attachShadow({ mode: 'open' });
    R.innerHTML = '<style>' + CSS + HINT_CSS + '</style><div class="kk-body">'
      + (document.documentElement.lang === 'en' ? '<p class="kk-sprog">The convention card is in Danish.</p>' : '') + kompakt(k) + '</div>';
    var mere = R.querySelector('.mere');
    mere.removeAttribute('data-goto');
    mere.href = root + 'kort/' + encodeURIComponent(k.id) + '.html';
    mere.textContent = 'Hele konventionen →';
    return ydre;
  }

  window.konventionskortHint = function (id, titel, efter) {
    if (!id || !titel || !efter) return;
    fetch(root + 'data/kort/index.json').then(function (r) { return r.json(); })
      .then(function (idx) { return idx.indexOf(id + '.json') < 0 ? null : fetch(root + 'data/kort/' + id + '.json').then(function (r) { return r.json(); }); })
      .then(function (k) {
        if (!k) return;
        var ydre = panel(k);
        efter.insertAdjacentElement('afterend', ydre);
        var knap = document.createElement('button');
        knap.type = 'button';
        knap.className = 'kk-i';
        knap.setAttribute('aria-expanded', 'false');
        knap.setAttribute('aria-controls', ydre.id);
        knap.setAttribute('aria-label', t('Om konventionen', 'About the convention (in Danish)'));
        knap.title = knap.getAttribute('aria-label');
        knap.innerHTML = '<span aria-hidden="true">i</span>';
        knap.addEventListener('click', function () {
          var aaben = ydre.hidden;
          ydre.hidden = !aaben;
          knap.setAttribute('aria-expanded', String(aaben));
        });
        titel.appendChild(knap);
        // Variantvælgeren i traener.html skriver titlen om; så sættes knappen ind igen
        new MutationObserver(function () { if (!titel.contains(knap)) titel.appendChild(knap); }).observe(titel, { childList: true });
      })
      .catch(function () {});
  };
})();
