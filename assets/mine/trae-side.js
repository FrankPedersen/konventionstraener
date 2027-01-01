// Mine konventioner: meldetræet og "Træn denne gren" på siden (docs/specs/SPEC-meldetrae.md). Træet selv udregnes i
// trae.js og opgaverne i byg.js; her tegnes de. Adressen er #k=<id>&v=trae eller #sys=<id>&v=trae, og under træningen
// desuden &t=<noden>, så Tilbage går til træet.
import { T, W, esc, suits, budHtml, meldingHtml, auctionHtml, forloebTekst, haandTekst, ledTekst, gruppeTekst, gaetRolle, konvLink,
  sysLink } from './side.js';
import { byggTrae, vej, grenSituationer, kendteGrupper, ukendtHaand, samletKrav, overstyringer, traenbar } from './trae.js';
import { lavGrenOpgaver } from './byg.js';

const SYM = { S: '♠', H: '♥', D: '♦', C: '♣' };
// ejer er "k:<id>" eller "sys:<id>"; skift af ejer nulstiller alt.
const t = { ejer: '', aabne: new Map(), valgt: null, rod: '', soeg: '', gren: null, fokus: null };

export const traeLink = (ejer, node) => `${ejer.system ? sysLink(ejer.id) : konvLink(ejer.id)}&v=trae${node === undefined ? '' : `&t=${encodeURIComponent(node)}`}`;

export function skifterHtml(ejer, trae) {
  const valg = (href, tekst, valgt) => `<a href="${href}"${valgt ? ' aria-current="page"' : ''}>${tekst}</a>`;
  return `<nav class="skift" aria-label="${T('Visning', 'View')}">${valg(ejer.system ? sysLink(ejer.id) : konvLink(ejer.id), T('Regler', 'Rules'), !trae)}${valg(traeLink(ejer), T('Meldetræ', 'Bidding tree'), trae)}</nav>`;
}

function nulstil(ejer) {
  const noegle = `${ejer.system ? 'sys' : 'k'}:${ejer.id}`;
  if (t.ejer !== noegle) Object.assign(t, { ejer: noegle, aabne: new Map(), valgt: null, rod: '', soeg: '', gren: null, fokus: null });
}

// ---------- tekster om en node ----------

const forloebKort = (noder) => noder.map((n) => (n.side === 'de' ? `(${budHtml(n.bud)})` : budHtml(n.bud))).join(' – ');

function rolle(node) {
  if (node.side === 'de') return T('Modparten', 'Opponents');
  const r = node.regler[0];
  if (r?.situation.rolle) return W(r.situation.rolle);
  const forloeb = vej(node).map((n) => [n.side === 'de' ? 'Modstander' : 'Dig', n.bud]);
  // Regnet bagfra: Dig og Makker skiftes, så den første af vores meldinger får navnet efter sin plads.
  const vores = forloeb.filter((p) => p[0] === 'Dig').length;
  let nr = 0;
  for (const p of forloeb) if (p[0] === 'Dig') p[0] = (vores - 1 - nr++) % 2 ? 'Makker' : 'Dig';
  return W(gaetRolle([...forloeb.slice(0, -1), [forloeb[forloeb.length - 1][0], '?']]));
}

/** Nodens tekst: den øverste regels "Viser", ellers forudsætningen for samme hånd længere nede, ellers intet. */
function viser(node) {
  const r = node.regler[0];
  if (r) return r.regel.viser ? suits(r.regel.viser) : `<span class="ingen">${T('(ingen tekst)', '(no text)')}</span>`;
  // Kun hos os: under en modpartsmelding melder makker, ikke samme hånd.
  for (const b of node.side === 'vi' ? node.born.values() : []) {
    const d = b.side === 'vi' && b.dele.find((x) => x.situation.forudsaetning);
    if (d) return `${suits(gruppeTekst(d.situation.forudsaetning))} ${T('(forudsætning)', '(prerequisite)')}`;
  }
  return `<span class="ingen">${node.side === 'de' ? T('Modpartens melding', 'Call by the opponents') : T('ikke beskrevet', 'not described')}</span>`;
}

const konvNavn = (k) => k.navn || k.id;

/** De konventioner, hvis regler på noden alle kommer fra en konvention, der er overstyret længere oppe. */
function arvetOverstyring(node) {
  const fra = new Set(node.regler.map((r) => r.konvention));
  if (!fra.size) return null;
  for (let n = node.forrige; n?.forrige; n = n.forrige) {
    const u = overstyringer(n).find((o) => [...fra].every((k) => k === o.taber));
    if (u) return u;
  }
  return null;
}

function maerker(node) {
  const ud = [];
  const o = overstyringer(node);
  for (const u of o) ud.push(T(`${konvNavn(u.taber)} overstyres af ${konvNavn(u.vinder)}`, `${konvNavn(u.taber)} is overridden by ${konvNavn(u.vinder)}`));
  const arv = o.length ? null : arvetOverstyring(node);
  if (arv) ud.push(T(`fra ${konvNavn(arv.taber)}, som overstyres af ${konvNavn(arv.vinder)}`, `from ${konvNavn(arv.taber)}, which is overridden by ${konvNavn(arv.vinder)}`));
  if (node.regler.length && node.regler.every((r) => r.regel.hvis == null)) ud.push(T('uden betingelser', 'no conditions'));
  if (node.regler[0]?.regel.kunstig && !node.born.size && !node.dele.length) ud.push(T('kunstig uden svar', 'artificial, no reply'));
  return ud;
}

// ---------- træet ----------

const erAaben = (node, dybde) => t.aabne.get(node.noegle) ?? dybde < 2;

function passer(node, q) {
  const tekst = `${node.bud} ${W(node.bud)} ${node.regler.map((r) => r.regel.viser ?? '').join(' ')}`.toLocaleLowerCase('da');
  return tekst.includes(q);
}

/** Noder, der passer til søgningen eller har en under sig, der gør. */
function fundne(node, q, ud = new Set()) {
  let fundet = node.forrige && passer(node, q);
  for (const b of node.born.values()) if (fundne(b, q, ud).has(b)) fundet = true;
  if (fundet) ud.add(node);
  return ud;
}

function nodeHtml(node, dybde, vis) {
  if (vis && !vis.has(node)) return '';
  const born = [...node.born.values()].filter((b) => !vis || vis.has(b));
  const aaben = born.length > 0 && (vis ? true : erAaben(node, dybde));
  const valgt = t.valgt === node.noegle;
  const m = maerker(node);
  const kunstig = node.regler[0]?.regel.kunstig;
  const fold = born.length ? `<button type="button" class="fold" data-handling="trae-fold" data-node="${esc(node.noegle)}" aria-expanded="${aaben}"${vis ? ' disabled' : ''} aria-label="${T('Fold grenen ud eller ind', 'Expand or collapse the branch')}">${aaben ? '▾' : '▸'}</button>` : '<span class="fold-tom"></span>';
  return `<li><div class="node${valgt ? ' valgt' : ''}">${fold}<button type="button" class="node-knap" data-handling="trae-vaelg" data-node="${esc(node.noegle)}" aria-pressed="${valgt}">${meldingHtml(node.bud, node.side === 'de' ? ' them' : kunstig ? ' alert' : '')}<span class="node-txt"><span>${viser(node)}</span><span class="node-sub">${esc(rolle(node))}${kunstig ? ` · ${T('alerteres', 'alerted')}` : ''}${m.map((x) => ` <span class="node-maerke">${suits(x)}</span>`).join('')}</span></span></button></div>${aaben ? `<ul class="trae">${born.map((b) => nodeHtml(b, dybde + 1, vis)).join('')}</ul>` : ''}</li>`;
}

function listeHtml(rod) {
  const q = t.soeg.trim().toLocaleLowerCase('da');
  const vis = q ? fundne(rod, q) : null;
  const start = rod.forrige ? [rod] : [...rod.born.values()];
  const html = start.map((n) => nodeHtml(n, 0, vis)).join('');
  if (html) return `<ul class="trae">${html}</ul>`;
  return `<p class="tom">${q ? T('Intet i træet passer til søgningen.', 'Nothing in the tree matches the search.') : T('Træet er tomt, til en situation har en regel.', 'The tree is empty until a situation has a rule.')}</p>`;
}

// ---------- detaljerne ----------

const kravTekst = (led) => suits(ledTekst(led.k, led.v)) + (led.arvet ? ` ${T('(arvet)', '(inherited)')}` : '');
const konfliktNavn = (k) => (SYM[k] ? T(`længden i ${SYM[k]}`, `the length of ${SYM[k]}`) : k === 'jaevn' ? T('håndtypen', 'the hand type') : k);

function kravHtml(x) {
  if (x.regel.hvis == null) return `<p class="res-note">${T('Betingelserne er ikke udfyldt.', 'The conditions are not filled in.')}</p>`;
  const { led, konflikt } = samletKrav([...kendteGrupper(x.konvention, x.situation), { gruppe: x.regel.hvis, arvet: false }]);
  return `<div class="t-krav">${led.length ? led.map((l) => `<span>${kravTekst(l)}</span>`).join('') : `<span>${T('alle hænder', 'all hands')}</span>`}</div>
    ${konflikt.length ? `<p class="besked fejl">${suits(T(`Kravene til ${konflikt.map(konfliktNavn).join(', ')} kan ikke holde på én gang.`, `The requirements for ${konflikt.map(konfliktNavn).join(', ')} cannot both hold.`))}</p>` : ''}`;
}

const editorLink = (d) => konvLink(d.konvention.id, d.situation.id);

function ikkeMedHtml(ikke, uden) {
  const ud = [];
  if (ikke) ud.push(ikke === 1 ? T('1 situation i grenen kan ikke trænes endnu.', '1 situation in the branch cannot be practised yet.') : T(`${ikke} situationer i grenen kan ikke trænes endnu.`, `${ikke} situations in the branch cannot be practised yet.`));
  if (uden) ud.push(uden === 1 ? T('1 regel uden betingelser er ikke med.', '1 rule without conditions is left out.') : T(`${uden} regler uden betingelser er ikke med.`, `${uden} rules without conditions are left out.`));
  return ud.length ? `<p class="res-note">${ud.join(' ')}</p>` : '';
}

/** Knappen, der træner grenen under noden, eller forklaringen på, hvorfor den ikke findes. */
function traenValg(ejer, node, { tekst, klasse }) {
  const { trae, ikke } = grenSituationer(node);
  if (trae.length) return `<a class="knap lille${klasse}" href="${traeLink(ejer, node.noegle)}" data-traen="${esc(node.noegle)}">${tekst}</a>`;
  const mangler = ikke.flatMap((n) => n.dele).find((d) => (d.situation.regler || []).some((r) => r.hvis == null));
  if (mangler) return `<a class="knap lille sekundaer" href="${editorLink(mangler)}" data-tilfoej-betingelser>${T('Tilføj betingelser i editoren for at træne denne gren', 'Add conditions in the editor to practise this branch')}</a>`;
  if (ikke.length) return `<p class="res-note">${T('Grenen har ingen situation med to forskellige meldinger at vælge imellem.', 'No situation in the branch has two different calls to choose between.')}</p>`;
  return '';
}

function detaljeHtml(ejer, node) {
  if (!node) return `<aside class="panel t-side tom-side"><p class="tom">${T('Et tryk på en melding viser betingelserne.', 'Selecting a call shows its conditions.')}</p></aside>`;
  const efter = vej(node).slice(0, -1);
  const { trae, ikke } = grenSituationer(node);
  const uden = trae.reduce((n, x) => n + traenbar(x).udenBetingelser, 0);
  const [foerste, ...andre] = node.regler;
  return `<aside class="panel t-side" id="detalje" role="region" aria-label="${T('Den valgte melding', 'The selected call')}" tabindex="-1">
    <div class="t-hoved"><p>${meldingHtml(node.bud)} <strong>${esc(rolle(node))}</strong>${efter.length ? ` ${T('efter', 'after')} ${forloebKort(efter)}` : ''}</p>
      <button type="button" class="rund" data-handling="trae-luk" aria-label="${T('Luk', 'Close')}">×</button></div>
    <p>${viser(node)}</p>
    ${foerste ? kravHtml(foerste) : ''}
    ${andre.map((x) => `<p class="res-note">${suits(T(`I ${konvNavn(x.konvention)}: ${x.regel.viser || '(ingen tekst)'} · ${gruppeTekst(x.regel.hvis) || 'ingen betingelser'}`, `In ${konvNavn(x.konvention)}: ${x.regel.viser || '(no text)'} · ${gruppeTekst(x.regel.hvis) || 'no conditions'}`))}</p>`).join('')}
    ${!trae.length && !ikke.length ? `<p class="res-note">${T('Grenen slutter her, så der er intet at træne under den.', 'The branch ends here, so there is nothing to practise below it.')}</p>` : ''}
    <div class="knapper">${traenValg(ejer, node, { tekst: T('Træn denne gren', 'Practise this branch'), klasse: '' })}
      ${foerste ? `<a class="knap lille sekundaer" href="${editorLink(foerste)}" data-regel-link="${esc(foerste.situation.id)}:${foerste.index}">${T('Ret reglen', 'Edit the rule')}</a>` : ''}
      ${node.born.size && t.rod !== node.noegle ? `<button type="button" class="knap lille tertiaer" data-handling="trae-rod" data-node="${esc(node.noegle)}">${T('Vis kun denne gren', 'Show only this branch')}</button>` : ''}</div>
    ${trae.length ? ikkeMedHtml(ikke.length, uden) : ''}
  </aside>`;
}

export function traeHtml(ejer, konventioner) {
  nulstil(ejer);
  t.gren = null;
  const { noder } = byggTrae(konventioner);
  if (!noder.has(t.rod)) t.rod = '';
  if (!noder.has(t.valgt)) t.valgt = null;
  const rod = noder.get(t.rod);
  const sti = rod.forrige ? `<p class="t-sti"><button type="button" class="linkknap" data-handling="trae-rod" data-node="">${T('Hele træet', 'The whole tree')}</button> <span>› ${forloebKort(vej(rod))}</span></p>` : '';
  return `<div class="t-grid${t.valgt != null ? ' har-valg' : ''}">
    <section class="panel" aria-label="${T('Meldetræ', 'Bidding tree')}">
      <div class="t-top"><input type="text" id="traeSoeg" value="${esc(t.soeg)}" aria-label="${T('Søg i træet', 'Search the tree')}" placeholder="${T('Søg melding eller tekst', 'Search call or text')}">
        ${traenValg(ejer, noder.get(''), { tekst: T('Træn hele træet', 'Practise the whole tree'), klasse: ' sekundaer' })}</div>
      ${sti}
      <div id="traeListe">${listeHtml(rod)}</div>
    </section>
    ${detaljeHtml(ejer, t.valgt != null ? noder.get(t.valgt) : null)}
  </div>`;
}

/** Søgningen tegner kun listen igen, så markøren bliver i feltet. */
export function traeSoeg(tekst, konventioner) {
  t.soeg = tekst;
  const el = document.getElementById('traeListe');
  if (el) { const { noder } = byggTrae(konventioner); el.innerHTML = listeHtml(noder.get(t.rod) ?? noder.get('')); }
}

// ---------- træningen ----------

function startGren(noder, noegle, hash) {
  const node = noder.get(noegle);
  const grupper = node ? grenSituationer(node).trae : [];
  const froe = (Date.now() ^ Math.floor(Math.random() * 2 ** 31)) >>> 0;
  const opgaver = lavGrenOpgaver(grupper.map((n) => n.dele), { froe });
  t.gren = { noegle, hash, grupper: grupper.map((n) => n.noegle), opgaver, nr: 0, svar: null, rigtige: [] };
}

function gruppeNavn(node) {
  const a = node.dele[0].situation.auction;
  return suits(forloebTekst(a));
}

export function grenHtml(ejer, konventioner, noegle) {
  nulstil(ejer);
  const { noder } = byggTrae(konventioner);
  // Nye opgaver, når reglerne er rettet, siden de sidste blev delt.
  const hash = JSON.stringify(konventioner);
  if (!t.gren || t.gren.noegle !== noegle || t.gren.hash !== hash) startGren(noder, noegle, hash);
  const g = t.gren;
  const node = noder.get(noegle);
  const navn = suits(konventioner.length === 1 && !ejer.system ? konvNavn(konventioner[0]) : ejer.navn);
  const titel = noegle ? T('Træn denne gren', 'Practise this branch') : T('Træn hele træet', 'Practise the whole tree');
  const hoved = `<div class="mk-hoved"><div class="mk-titel"><p class="eyebrow"><a href="${traeLink(ejer)}">${T('← Tilbage til meldetræet', '← Back to the bidding tree')}</a></p>
    <h1>${titel}</h1><p class="under">${navn}${node && noegle ? ` · ${T('grenen efter', 'the branch after')} ${forloebKort(vej(node))}` : ''}</p></div></div>`;
  const stop = `<a class="knap lille tertiaer" href="${traeLink(ejer)}">${T('Stop træningen', 'Stop practising')}</a>`;
  const ramme = (indhold) => `<div class="editor traen-vis">${hoved}<section class="panel traen" id="traen">${indhold}</section></div>`;
  if (!g.opgaver.length || !g.grupper.every((n) => noder.get(n)?.dele.length)) {
    return ramme(`<p class="besked fejl">${T('Der blev ikke fundet hænder, som reglerne giver en melding til.', 'No hands were found that the rules give a call.')}</p><div>${stop}</div>`);
  }
  if (g.nr >= g.opgaver.length) {
    const pr = g.grupper.map((n, i) => ({ n, i, af: g.opgaver.filter((o) => o.gruppe === i).length, ok: g.rigtige.filter((x) => x === i).length })).filter((x) => x.af);
    return ramme(`<p class="traen-score"><strong>${g.rigtige.length} ${T('af', 'of')} ${g.opgaver.length}</strong> ${T('rigtige', 'correct')}</p>
      <ul class="t-resultat">${pr.map((x) => `<li><span>${gruppeNavn(noder.get(x.n))}</span><span>${x.ok} ${T('af', 'of')} ${x.af}</span></li>`).join('')}</ul>
      <div class="knapper"><button type="button" class="knap lille" data-handling="gren-igen">${T('Træn igen', 'Practise again')}</button>${stop}</div>`);
  }
  const o = g.opgaver[g.nr];
  const her = noder.get(g.grupper[o.gruppe]);
  const a = o.situation.auction;
  const svaret = g.svar != null;
  const rigtigt = svaret && g.svar === o.svar;
  const ukendt = ukendtHaand(her.dele);
  const { udenBetingelser } = traenbar(her);
  const knapper = o.muligheder.map((b) => {
    const kl = svaret ? (b === o.svar ? ' rigtig' : b === g.svar ? ' forkert' : '') : '';
    return `<button type="button" class="svarknap${kl}" data-handling="gren-svar" data-bud="${esc(b)}"${svaret ? ' disabled' : ''}>${budHtml(b)}</button>`;
  }).join('');
  const krav = svaret ? samletKrav([...kendteGrupper(o.konvention, o.situation), { gruppe: o.hvis, arvet: false }]).led : [];
  const facit = svaret ? `<div class="besked${rigtigt ? '' : ' fejl'}" role="status"><p><strong>${rigtigt ? T('Rigtigt.', 'Correct.') : `${T('Din regel giver', 'Your rule gives')} ${budHtml(o.svar)}.`}</strong></p>
    <p>${budHtml(o.svar)} · ${suits(o.viser || T('(ingen tekst)', '(no text)'))} · ${krav.length ? krav.map(kravTekst).join(', ') : T('alle hænder', 'all hands')}${ejer.system ? ` · ${suits(konvNavn(o.konvention))}` : ''}</p></div>
    <div class="knapper"><button type="button" class="knap lille" data-handling="gren-videre">${g.nr + 1 >= g.opgaver.length ? T('Se resultatet', 'See the result') : T('Næste opgave', 'Next task')}</button>
      <button type="button" class="knap lille tertiaer" data-handling="gren-se" data-node="${esc(g.grupper[o.gruppe])}" data-bud="${esc(o.svar)}">${T('Se i træet', 'Show in the tree')}</button>${stop}</div>` : `<div>${stop}</div>`;
  return ramme(`<p class="res-note">${T('Opgave', 'Task')} ${g.nr + 1} ${T('af', 'of')} ${g.opgaver.length} · ${suits(W(o.situation.rolle || gaetRolle(a)))}</p>
    <div class="auction">${auctionHtml(a)}</div>
    ${ukendt ? `<div class="oplysning"><p>${suits(T(`Din tidligere melding (${ukendt}) har ingen betingelser i træet, så hånden er delt tilfældigt.`, `Your earlier call (${W(ukendt)}) has no conditions in the tree, so the hand is dealt at random.`))}</p><a href="${editorLink(her.dele[0])}">${T('Skriv en forudsætning', 'Write a prerequisite')}</a></div>` : ''}
    ${ikkeMedHtml(0, udenBetingelser)}
    <p class="opg-haand">${suits(haandTekst(o.haand))}</p>
    <div class="svarknapper">${knapper}</div>${facit}`);
}

// ---------- handlinger ----------

/** Et tryk i træet eller træningen. Giver sand, når det hører til her. tegn tegner siden igen, gaaTil skifter adresse. */
export function traeHandling(h, el, { ejer, tegn, gaaTil }) {
  const node = el.dataset.node;
  switch (h) {
    case 'trae-fold': t.aabne.set(node, el.getAttribute('aria-expanded') !== 'true'); tegn(); fokus(`.fold[data-node="${CSS.escape(node)}"]`); return true;
    case 'trae-vaelg': {
      t.valgt = t.valgt === node ? null : node;
      tegn();
      const valg = `.node-knap[data-node="${CSS.escape(node)}"]`;
      fokus(valg);
      // Skuffen på en smal skærm må ikke dække den valgte melding.
      if (t.valgt != null && window.innerWidth < 1000) document.querySelector(valg)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
      return true;
    }
    case 'trae-luk': {
      const sidst = t.valgt;
      t.valgt = null;
      tegn();
      if (sidst != null) fokus(`.node-knap[data-node="${CSS.escape(sidst)}"]`);
      return true;
    }
    case 'trae-rod': t.rod = node; t.valgt = null; if (node) t.aabne.set(node, true); tegn(); return true;
    case 'gren-svar': {
      const g = t.gren;
      if (!g || g.svar != null) return true;
      g.svar = el.dataset.bud;
      if (g.svar === g.opgaver[g.nr].svar) g.rigtige.push(g.opgaver[g.nr].gruppe);
      tegn();
      return true;
    }
    case 'gren-videre': if (t.gren) { t.gren.nr++; t.gren.svar = null; tegn(); } return true;
    case 'gren-igen': t.gren = null; tegn(); return true;
    case 'gren-se': {
      const bud = el.dataset.bud;
      const maal = `${node ? `${node}.` : ''}vi:${bud}`;
      let n = '';
      for (const del of maal.split(/\.(?=(?:vi|de):)/)) { n = n ? `${n}.${del}` : del; t.aabne.set(n, true); }
      t.aabne.set(maal, false);
      Object.assign(t, { rod: '', soeg: '', valgt: maal });
      gaaTil(traeLink(ejer));
      return true;
    }
    default: return false;
  }
}

function fokus(valg) {
  document.querySelector(valg)?.focus({ preventScroll: true });
}

export function traeEscape(tegn) {
  if (t.valgt == null || !document.getElementById('detalje')) return;
  traeHandling('trae-luk', { dataset: {} }, { tegn });
}
