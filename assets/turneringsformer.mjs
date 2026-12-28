// Siden viden/turneringsformer.html: turneringsformer med huskekort til udskrift. Fakta følger kilderne under KILDER;
// velkomst og tjekliste er skrevet til siden.
const KILDER = {
  ebu: ['Det engelske forbund: klubvejledning om skifter', 'https://www.ebu.co.uk/documents/cmh/Club%20Duplicate%20Pairs.pdf'],
  skema: ['Det engelske forbund: skemaoversigt', 'https://www.ebu.co.uk/documents/miscellaneous/suggested-movements.pdf'],
  indiv: ['Det engelske forbund: individuelle turneringer', 'https://www.ebu.co.uk/documents/cmh/Individuals.pdf'],
  proam: ['Det engelske forbund: Pro-Am', 'https://www.ebu.co.uk/documents/cmh/Pro-Am%20Events.pdf'],
  strat: ['Bridge Base: stratificerede parturneringer', 'https://help.bridgebase.com/hc/en-us/articles/32121357994903-What-s-the-difference-between-ACBL-stratified-pairs-and-flighted-pairs'],
  dbf: ['DBf’s turneringsbestemmelser', 'https://www.bridge.dk/lov/love17/n95.htm'],
  ordbog: ['Bridgeordbogen', '../../ordbog/'],
};

const ORDBOG = {
  'howell-skifte': 'Howell-skifte', 'mitchell-skifte': 'Mitchell-skifte', pilskifte: 'Pilskifte', 'hesitation-mitchell': 'Hesitation Mitchell',
  'skip-mitchell': 'Skip Mitchell', delebord: 'Delebord', relaebord: 'Relæbord', 'web-mitchell': 'Web Mitchell', schweizerturnering: 'Schweizerturnering',
  barometerturnering: 'Barometerturnering', 'butler-beregning': 'Butler-beregning', 'cross-imp': 'Cross-IMP', handicapturnering: 'Handicapturnering',
  'stratificeret-turnering': 'Stratificeret turnering', holdturnering: 'Holdturnering', 'pro-am-turnering': 'Pro-Am-turnering', enkeltmandsturnering: 'Enkeltmandsturnering',
};

export const GRUPPER = [['alle', 'Alle'], ['par', 'Par'], ['hold', 'Hold'], ['individuel', 'Individuel'], ['social', 'Social'], ['skifte', 'Skifter']];

const PAR_TJEK = ['Spilmapper og kort ligger på bordene.', 'Skiftekort eller bordkort ligger fremme.', 'Turneringsprogrammet har det rigtige antal par og den rigtige beregning.'];

export const FORMER = [
  { id: 'howell', navn: 'Howell-skifte', grupper: ['par', 'skifte'], kilder: ['ordbog', 'ebu'], ordbog: ['howell-skifte'],
    hvad: 'Parrene skifter både bord og retning, og alle par møder hinanden. Der kåres én samlet vinder.',
    hvornaar: 'Små turneringer, typisk 4–7 borde. Med mange par bliver det for langt.',
    pas: ['Kortene behøver ikke at være dublerede på forhånd; de kan blandes ved bordet og sendes rundt.'],
    velkomst: 'I aften spiller vi Howell. Efter hver runde skifter I både bord og retning, så følg kortet på bordet.' },
  { id: 'mitchell', navn: 'Mitchell-skifte', grupper: ['par', 'skifte'], kilder: ['ordbog', 'ebu'], ordbog: ['mitchell-skifte'],
    hvad: 'Nord-Syd bliver siddende. Øst-Vest går et bord op, og spillene går et bord ned.',
    hvornaar: 'Det mest brugte skifte i klubberne, når der er for mange par til et Howell.',
    pas: ['Der kåres en vinder i hver retning, fordi Nord-Syd og Øst-Vest ikke møder alle.', 'Par, der har brug for at blive siddende, placeres Nord-Syd.'],
    velkomst: 'I aften spiller vi Mitchell. Nord-Syd bliver siddende. Øst-Vest går et bord op, og spillene går et bord ned.' },
  { id: 'pilskifte', navn: 'Mitchell med pilskifte', grupper: ['par', 'skifte'], kilder: ['ebu'], ordbog: ['pilskifte'],
    hvad: 'I den sidste runde spiller Nord-Syd Øst-Vests kort og omvendt, så der kan kåres én samlet vinder.',
    hvornaar: 'Når klubben vil have én vinder i et Mitchell. Ved mere end 11 runder skiftes i de sidste to runder.',
    pas: ['Skiftet siges højt, før runden begynder.', 'Turneringsprogrammet skal vide, hvilke runder der er skiftet.'],
    velkomst: 'I aften kårer vi én vinder. I sidste runde drejer vi pilen, så Nord-Syd og Øst-Vest bytter kort.' },
  { id: 'hesitation', navn: 'Hesitation Mitchell', grupper: ['par', 'skifte'], kilder: ['ebu', 'skema'], ordbog: ['hesitation-mitchell'],
    hvad: 'Som Mitchell, men Øst-Vest ved det højeste bordnummer bliver en runde og sidder Nord-Syd, før de går til bord 1.',
    hvornaar: 'Når der skal en runde mere, end der er borde.',
    pas: ['Ved lige bordantal skal der deles spil.', 'Skiftekort fra turneringsprogrammet bør ligge ved det tøvende bord.'],
    velkomst: 'I aften spiller vi Hesitation Mitchell. Ved det sidste bord er der et ekstra stop, så følg skiftekortet dér.' },
  { id: 'skip', navn: 'Skip Mitchell', grupper: ['par', 'skifte'], kilder: ['skema'], ordbog: ['skip-mitchell'],
    hvad: 'Som Mitchell, men efter halvdelen af runderne springer Øst-Vest et bord over.',
    hvornaar: 'Ved lige bordantal. Der skal være mindst ét bord mere, end der spilles runder.',
    pas: ['Springet siges højt, når runden skiftes.'],
    velkomst: 'I aften spiller vi Skip Mitchell. Midtvejs springer Øst-Vest et bord over. Det siger vi til.' },
  { id: 'relae', navn: 'Delebord og relæ', grupper: ['par', 'skifte'], kilder: ['skema', 'ebu'], ordbog: ['delebord', 'relaebord'],
    hvad: 'To borde deler spil, og et sæt spil venter på et relæbord midtvejs.',
    hvornaar: 'Mitchell ved lige bordantal, fx 6, 8 eller 12 borde.',
    pas: ['Med kun to spil pr. runde er deling utilfredsstillende, medmindre der er to sæt spil.', 'Er der et halvt bord, kan det ofte lægges, så delingen undgås.'],
    velkomst: 'I aften deler to borde spil. Giv kortmapperne videre, så snart spillet er færdigt.' },
  { id: 'web', navn: 'Web Mitchell', grupper: ['par', 'skifte'], kilder: ['ebu'], ordbog: ['web-mitchell'],
    hvad: 'Et Mitchell til store felter, hvor spillene fordeles på kryds mellem bordene.',
    hvornaar: 'Fra omkring 14 borde. Det kræver to og nogle gange tre ens sæt dublerede spil.',
    pas: ['Uden dublerede spil kan det ikke afvikles.'],
    velkomst: 'I aften spiller vi Web Mitchell. Følg skiftekortet, og lad spillene blive, hvor kortet siger.' },
  { id: 'monrad', navn: 'Schweizer (Monrad)', grupper: ['par', 'hold'], kilder: ['ordbog', 'dbf'], ordbog: ['schweizerturnering'],
    hvad: 'Efter hver runde møder man et par eller hold med omtrent samme pointtal, så de bedste mødes til sidst.',
    hvornaar: 'Mange deltagere og få kampe.',
    pas: ['I parturnering kræver formen flere ens sæt spil.', 'Mellemresultaterne skal være klar, før næste runde kan lægges.'],
    velkomst: 'I aften spiller vi Monrad. Efter hver runde sættes der nye borde efter stillingen.' },
  { id: 'barometer', navn: 'Barometer', grupper: ['par'], kilder: ['ordbog'], ordbog: ['barometerturnering'],
    hvad: 'Alle borde spiller de samme spil samtidig, så stillingen kan vises efter hver runde.',
    hvornaar: 'Når stillingen skal kunne følges undervejs.',
    pas: ['Der skal lige så mange sæt spilmapper, som der er borde.', 'Alle borde skifter samtidig, så et langsomt bord forsinker alle.'],
    velkomst: 'I aften spiller vi barometer. Alle har de samme spil på samme tid, så tal dæmpet, til runden er slut.' },
  { id: 'butler', navn: 'Imp-beregning (Butler og cross-imp)', grupper: ['par'], kilder: ['ordbog', 'dbf'], ordbog: ['butler-beregning', 'cross-imp'],
    hvad: 'Resultaterne omregnes til imp i stedet for top og bund. Butler sammenligner med et gennemsnit, cross-imp med hvert af de andre resultater.',
    hvornaar: 'Når klubben vil have parturnering med holdturneringens taktik: udgang og slem tæller tungt, overstik lidt.',
    pas: ['Beregningen vælges i turneringsprogrammet, før turneringen begynder.'],
    velkomst: 'I aften regner vi i imp. Det vigtigste er at få kontrakten hjem eller sat; overstikkene betyder lidt.' },
  { id: 'handicap', navn: 'Handicapturnering', grupper: ['par', 'social'], kilder: ['ordbog'], ordbog: ['handicapturnering'],
    hvad: 'Resultatet justeres efter spillernes handicap, så par med forskellig styrke kan konkurrere. Handicappet er et tal for spillerens styrke, hvor lavt er godt.',
    hvornaar: 'Når nye og øvede spiller i samme række.',
    pas: ['Reglen for justeringen oplyses, før turneringen begynder.'],
    velkomst: 'I aften spiller vi med handicap, så alle har en chance for at vinde.' },
  { id: 'strat', navn: 'Stratificeret turnering', grupper: ['par', 'social'], kilder: ['strat'], ordbog: ['stratificeret-turnering'],
    hvad: 'Alle spiller i samme felt, men parrene inddeles i grupper A, B og C efter styrke. Et C-par kan også vinde i B og A.',
    hvornaar: 'Når klubben vil have ét felt og præmier på flere niveauer. Formen bruges af det amerikanske forbund.',
    pas: ['Inddelingen offentliggøres, før turneringen begynder.'],
    velkomst: 'I aften spiller alle samme turnering, og der er en stilling for hver af grupperne A, B og C.' },
  { id: 'hold', navn: 'Holdturnering', grupper: ['hold'], kilder: ['ordbog'], ordbog: ['holdturnering'],
    hvad: 'Der sammenlignes med et andet hold, og forskellen regnes i imp. Udgang og slem tæller tungt.',
    hvornaar: 'Fra to hold. Et hold har 4–6 spillere, og 4 spiller ad gangen.',
    pas: ['De to borde i en kamp spiller de samme spil, med holdets par i hver sin retning.'],
    velkomst: 'I aften spiller vi holdkamp. Holdets to par sidder i hver sin retning ved de to borde.' },
  { id: 'proam', navn: 'Pro-Am', grupper: ['par', 'social'], kilder: ['proam'], ordbog: ['pro-am-turnering'],
    hvad: 'Klubbens øvede spillere spiller sammen med de nye. Der trækkes lod om makkerne.',
    hvornaar: 'Når nye medlemmer skal ind i klubben. En enkelt aften med omkring 20–24 spil.',
    pas: ['Alle spiller et enkelt system, og de øvede lærer ikke makkeren nye konventioner.', 'Undervisning ved bordet venter, til makkeren beder om det.', 'To øvede bør ikke ende som makkere.'],
    velkomst: 'I aften er det Pro-Am. Hold systemet enkelt, og giv hinanden en god aften.' },
  { id: 'enkeltmand', navn: 'Enkeltmandsturnering', grupper: ['individuel', 'social'], kilder: ['indiv', 'dbf'], ordbog: ['enkeltmandsturnering'],
    hvad: 'Der er ingen faste par: man skifter makker undervejs.',
    hvornaar: 'Klubmesterskab eller julearrangement. Skiftet er enklest med 5, 7, 11 eller 13 borde.',
    pas: ['Alle spiller det samme enkle system.', 'DBf tillader ikke højkunstige systemer i enkeltmandsturneringer.'],
    velkomst: 'I aften skifter I makker undervejs. Vi spiller alle det samme enkle system.' },
];

export const tjekliste = (f) => (f.grupper.includes('individuel') ? ['Alle kender det fælles system.', 'Skiftekort ligger på bordene.', 'Spilmapper og kort ligger på bordene.'] : f.grupper.includes('hold') && f.id === 'hold' ? ['Holdene og kampene er slået op.', 'Spilmapper ligger ved begge borde.', 'Regnskabsblanketter eller Bridgemates er klar.'] : PAR_TJEK);

if (typeof document !== 'undefined') {
  const $ = (id) => document.getElementById(id);
  const el = (tag, attr = {}, ...boern) => {
    const e = document.createElement(tag);
    for (const [n, v] of Object.entries(attr)) e.setAttribute(n, v);
    e.append(...boern.filter(Boolean));
    return e;
  };
  const liste = (punkter) => el('ul', {}, ...punkter.map((p) => el('li', {}, p)));
  const kort = (f) => {
    const udskriv = el('button', { type: 'button', class: 'sp-knap', 'aria-label': `Udskriv huskekort: ${f.navn}` }, 'Udskriv huskekort');
    const art = el('article', { class: 'sp-kort tf-kort', id: f.id },
      el('h2', {}, f.navn),
      el('p', {}, f.hvad),
      el('p', {}, el('b', {}, 'Passer til: '), f.hvornaar),
      el('p', { class: 'small tf-ordbog' }, 'I ordbogen: ', ...f.ordbog.flatMap((id, i) => [i ? ' · ' : '', el('a', { href: `../../ordbog/#${id}` }, ORDBOG[id])])),
      el('details', {},
        el('summary', {}, 'Huskekort'),
        el('h3', {}, 'Velkomst'), el('p', {}, `”${f.velkomst}”`),
        el('h3', {}, 'Før start'), liste(tjekliste(f)),
        el('h3', {}, 'Pas på'), liste(f.pas),
        el('p', { class: 'small' }, 'Kilder: ', ...f.kilder.flatMap((k, i) => [i ? ' · ' : '', el('a', { href: KILDER[k][1], rel: 'noopener' }, KILDER[k][0])])),
        udskriv));
    udskriv.addEventListener('click', () => {
      art.classList.add('tf-udskriv');
      document.body.classList.add('tf-enkelt');
      window.print();
    });
    return art;
  };
  window.addEventListener('afterprint', () => {
    document.body.classList.remove('tf-enkelt');
    for (const a of document.querySelectorAll('.tf-udskriv')) a.classList.remove('tf-udskriv');
  });
  const vis = (gruppe) => {
    $('former').replaceChildren(...FORMER.filter((f) => gruppe === 'alle' || f.grupper.includes(gruppe)).map(kort));
    for (const b of $('filter').children) b.setAttribute('aria-pressed', String(b.dataset.gruppe === gruppe));
  };
  $('filter').replaceChildren(...GRUPPER.map(([id, navn]) => {
    const b = el('button', { type: 'button', class: 'sp-knap', 'data-gruppe': id }, navn);
    b.addEventListener('click', () => vis(id));
    return b;
  }));
  vis('alle');
  const maal = location.hash && $(location.hash.slice(1));
  if (maal && maal.classList.contains('tf-kort')) { maal.querySelector('details').open = true; maal.scrollIntoView(); }
}
