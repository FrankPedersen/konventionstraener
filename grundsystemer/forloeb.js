/* Meld hele forløbet: siden (docs/specs/SPEC-meld-hele-forloebet.md). Kræver lang.js, fejl.js og forloeb-logik.js. */
(function () {
  var F = window.Forloeb;
  var TRAENER = 'grundsystem-2-over-1';
  var SET = 'forloeb:set';
  var FARVER = ['♣', '♦', '♥', '♠', 'NT'];
  var RANG = T({ A: 'E', Q: 'D', J: 'B', T: '10' }, { A: 'A', Q: 'Q', J: 'J', T: '10' });
  var SAEDER = T({ N: 'Nord', E: 'Øst', S: 'Syd', W: 'Vest' }, { N: 'North', E: 'East', S: 'South', W: 'West' });
  var BOGSTAV = T({ N: 'N', E: 'Ø', S: 'S', W: 'V' }, { N: 'N', E: 'E', S: 'S', W: 'W' });

  var alle = [], fordelinger = 20;
  var spilliste = [], nr = 0, spil = null;
  var trin = 0, forsoeg = {}, gentag = false, rigtige = 0, ialt = 0, gemt = 0;

  var $ = function (id) { return document.getElementById(id); };
  function lager() { try { return window.localStorage; } catch (e) { return null; } }
  function el(tag, klasse, tekst) {
    var e = document.createElement(tag);
    if (klasse) e.className = klasse;
    if (tekst != null) farvet(e, tekst);
    return e;
  }
  /* Tekst med røde ♥ og ♦, uden innerHTML. */
  function farvet(e, tekst) {
    String(tekst).split(/([♠♥♦♣])/).forEach(function (del) {
      if (!del) return;
      if (/^[♠♥♦♣]$/.test(del)) {
        var s = document.createElement('span');
        s.className = 'su ' + (del === '♥' || del === '♦' ? 'su-h' : 'su-s');
        s.textContent = del;
        e.appendChild(s);
      } else e.appendChild(document.createTextNode(del));
    });
    return e;
  }
  function tom(e) { while (e.firstChild) e.removeChild(e.firstChild); return e; }
  function budTekst(b) { return b === 'Pas' ? T('pas', 'pass') : b; }
  function forkl(i) { var f = spil.forkl[i]; return f ? T(f.v, f.en) : ''; }

  function haandDele(pbn) {
    return pbn.split('.').map(function (f) { return f.split(''); });
  }
  function hp(pbn) {
    var p = { A: 4, K: 3, Q: 2, J: 1 };
    return pbn.split('').reduce(function (s, c) { return s + (p[c] || 0); }, 0);
  }
  function haand(pbn) {
    var h = el('div', 'bt-hand');
    haandDele(pbn).forEach(function (kort, f) {
      var linje = el('div', 'bt-line');
      linje.appendChild(el('span', '', '♠♥♦♣'[f]));
      linje.appendChild(el('span', 'bt-cards' + (kort.length ? '' : ' is-void'), kort.length ? kort.map(function (r) { return RANG[r] || r; }).join(' ') : '—'));
      h.appendChild(linje);
    });
    return h;
  }
  function egenHaand() { return spil.haender[2]; }

  /* ---------- runden ---------- */
  function startRunde(foerst) {
    var set = [];
    try { set = JSON.parse(lager().getItem(SET)) || []; } catch (e) {}
    spilliste = F.runde(alle, Array.isArray(set) ? set : [], Math.random);
    if (foerst) spilliste = [foerst].concat(spilliste.filter(function (s) { return s !== foerst; })).slice(0, F.PR_RUNDE);
    nr = 0; rigtige = 0; ialt = 0; gemt = 0;
    $('slutkort').hidden = true;
    startSpil(false);
  }
  function husk() {
    try {
      var set = JSON.parse(lager().getItem(SET)) || [];
      set = set.filter(function (id) { return id !== spil.id; }).concat(spil.id).slice(-1000);
      lager().setItem(SET, JSON.stringify(set));
    } catch (e) {}
  }
  function startSpil(igen) {
    spil = spilliste[nr];
    gentag = igen;
    trin = 0; forsoeg = {};
    husk();
    $('bord').hidden = false;
    $('facit').hidden = true;
    $('nr').textContent = T('Spil ' + (nr + 1) + ' af ' + spilliste.length, 'Board ' + (nr + 1) + ' of ' + spilliste.length)
      + (gentag ? T(' · hånden igen, tæller ikke med', ' · same hand again, not counted') : '');
    $('rolle').textContent = youAre(spil.rolle === 'aabner' ? 'Åbner' : 'Svarer');
    var h = tom($('haand'));
    h.appendChild(haand(egenHaand()));
    h.appendChild(el('p', 'hp', hp(egenHaand()) + T(' hp', ' HCP')));
    visValg();
  }

  /* ---------- meldeforløbet ---------- */
  /* Tabellen V N Ø S til og med meldingen før til; ? på brugerens plads, når spoerg. */
  function tabel(til, spoerg) {
    var t = el('table', 'auc');
    var hoved = el('tr');
    ['W', 'N', 'E', 'S'].forEach(function (p) { hoved.appendChild(el('th', '', BOGSTAV[p])); });
    var thead = el('thead'); thead.appendChild(hoved); t.appendChild(thead);
    var celler = [];
    var start = (F.giver(spil) + 1) % 4;                       // kolonnen: V = 0, N = 1, Ø = 2, S = 3
    for (var k = 0; k < start; k++) celler.push(el('td'));
    spil.meld.slice(0, til).forEach(function (b, i) {
      var egen = F.plads(spil, i) === 'S';
      var td = el('td', b === 'Pas' ? 'pas' : egen ? 'me' : '');
      if (forsoeg[i] && forsoeg[i] !== b) {
        var s = el('s', 'forsoeg', budTekst(forsoeg[i]));
        s.setAttribute('aria-label', T('Dit bud ' + budTekst(forsoeg[i]) + ' er rettet', 'Your call ' + budTekst(forsoeg[i]) + ' was corrected'));
        td.appendChild(s);
        td.appendChild(document.createTextNode(' '));
      }
      farvet(td, budTekst(b));
      celler.push(td);
    });
    if (spoerg) celler.push(el('td', 'ask', '?'));
    var krop = el('tbody'), tr;
    celler.forEach(function (c, i) {
      if (i % 4 === 0) { tr = el('tr'); krop.appendChild(tr); }
      tr.appendChild(c);
    });
    t.appendChild(krop);
    return t;
  }
  function visForloeb(til, spoerg) {
    tom($('forloeb')).appendChild(tabel(til, spoerg));
    var m = F.makkersSeneste(spil, til), p = tom($('makker'));
    p.hidden = !m;
    if (!m) return;
    p.appendChild(el('b', '', T('Makkers ' + budTekst(m.bud) + ': ', 'Partner’s ' + budTekst(m.bud) + ': ')));
    farvet(p, forkl(m.i) || T('ingen forklaring', 'no explanation'));
  }

  /* ---------- en melding ---------- */
  function visValg() {
    var i = F.valg(spil)[trin];
    visForloeb(i, true);
    $('spm').textContent = T('Hvad melder du?', 'What do you bid?');
    $('svar').className = 'svar';
    tom($('svar'));
    $('videre').hidden = true;
    var lavest = F.lavest(spil.meld.slice(0, i));
    var boks = tom($('boks'));
    for (var niveau = 1; niveau <= 7; niveau++) {
      if (niveau * 5 + 4 < lavest) continue;
      FARVER.forEach(function (f, j) {
        var bud = niveau + f;
        var b = el('button', 'cell', bud);
        b.type = 'button';
        b.dataset.bud = bud;
        b.disabled = niveau * 5 + j < lavest;
        if (!b.disabled) b.addEventListener('click', function () { vaelg(bud); });
        boks.appendChild(b);
      });
    }
    var pas = el('button', 'cell pas', T('Pas', 'Pass'));
    pas.type = 'button';
    pas.dataset.bud = 'Pas';
    pas.addEventListener('click', function () { vaelg('Pas'); });
    tom($('pasrk')).appendChild(pas);
  }

  function noter(f, ok) {
    if (gentag || f.ny || (f.g && !ok) || !window.Fejl) return null;
    var items = window.Fejl.laes(lager());
    var r = window.Fejl.svar(items, { k: TRAENER, s: f.s, c: spil.meld[F.valg(spil)[trin]] }, ok, false, Date.now());
    if (!r || !window.Fejl.gem(lager(), items)) return null;
    if (!ok) gemt++;
    return r;
  }

  function vaelg(bud) {
    var valgene = F.valg(spil), i = valgene[trin], rigtig = spil.meld[i], f = spil.forkl[i], ok = bud === rigtig;
    if (!$('videre').hidden) return;
    forsoeg[i] = bud;
    if (!gentag) { ialt++; if (ok) rigtige++; }
    var r = noter(f, ok);
    document.querySelectorAll('#boks .cell, #pasrk .cell').forEach(function (b) {
      b.disabled = true;
      if (b.dataset.bud === rigtig) b.classList.add('correct');
      else if (b.dataset.bud === bud) b.classList.add('incorrect');
    });
    var s = $('svar');
    s.className = 'svar show ' + (ok ? 'ok' : 'no');
    var overskrift = el('b');
    if (ok) farvet(overskrift, T('Rigtigt: ', 'Correct: ') + budTekst(rigtig));
    else {
      farvet(overskrift, T('Du meldte ', 'You bid '));
      overskrift.appendChild(el('s', '', budTekst(bud)));
      farvet(overskrift, T(' · systemet: ', ' · the system: ') + budTekst(rigtig));
    }
    s.appendChild(overskrift);
    s.appendChild(el('p', '', T(f.v, f.en)));
    (f.g || []).forEach(function (g) {
      s.appendChild(el('p', 'graense', T('Grænsehånd: med ét hp ' + (g[0] > 0 ? 'mere' : 'mindre') + ' meldes ' + budTekst(g[1]) + '.',
        'Borderline hand: with one HCP ' + (g[0] > 0 ? 'more' : 'less') + ' the call is ' + budTekst(g[1]) + '.')));
    });
    if (!ok && r) s.appendChild(el('p', 'gemt', T('Den ligger nu i Dine fejl og kommer igen i morgen.', 'It is now on your list of mistakes and comes back tomorrow.')));
    visForloeb(i + 1, false);
    var v = $('videre');
    v.hidden = false;
    v.textContent = trin < valgene.length - 1 ? T('Videre →', 'Continue →') : T('Se hele spillet →', 'See the whole board →');
  }

  /* ---------- hele spillet ---------- */
  function saede(p, i) {
    var s = el('div', 'bt-seat bt-seat-' + p + (p === 'S' ? ' is-highlight' : ''));
    var navn = el('span', 'bt-name', SAEDER[p] + (p === 'S' ? T(' · dig', ' · you') : p === 'N' ? T(' · makker', ' · partner') : ''));
    navn.appendChild(el('span', 'bt-hp', hp(spil.haender[i]) + T(' hp', ' HCP')));
    if (p === 'S') { s.appendChild(haand(spil.haender[i])); s.appendChild(navn); }
    else { s.appendChild(navn); s.appendChild(haand(spil.haender[i])); }
    return s;
  }
  function visFacit() {
    $('bord').hidden = true;
    $('facit').hidden = false;
    var g = tom($('bordet'));
    g.appendChild(el('div'));
    g.appendChild(saede('N', 0));
    g.appendChild(el('div'));
    g.appendChild(saede('W', 3));
    var kompas = el('div', 'bt-compass');
    kompas.setAttribute('role', 'img');
    kompas.setAttribute('aria-label', T('Bridgebord: Nord, Øst, Syd, Vest', 'Bridge table: North, East, South, West'));
    ['N', 'W', 'E', 'S'].forEach(function (p) { kompas.appendChild(el('span', 'bt-letter bt-letter-' + p, BOGSTAV[p])); });
    g.appendChild(kompas);
    g.appendChild(saede('E', 1));
    g.appendChild(el('div'));
    g.appendChild(saede('S', 2));
    g.appendChild(el('div'));
    tom($('helt')).appendChild(tabel(spil.meld.length, false));

    var valgene = F.valg(spil);
    var ok = valgene.filter(function (i) { return forsoeg[i] === spil.meld[i]; }).length;
    farvet(tom($('domMeld')), T(ok + ' af ' + valgene.length + ' efter systemet.', ok + ' of ' + valgene.length + ' according to the system.'));
    var k = spil.slut, dom = tom($('domKontrakt'));
    dom.appendChild(el('p', '', T(k.bud + ' spillet af ' + SAEDER[k.melder] + ' går hjem i ' + k.hjem + ' af ' + fordelinger + ' fordelinger af Øst og Vests kort. I dette giv er der ' + k.stik + ' stik.',
      k.bud + ' by ' + SAEDER[k.melder] + ' makes in ' + k.hjem + ' of ' + fordelinger + ' layouts of the East and West cards. On this deal there are ' + k.stik + ' tricks.')));
    if (k.bedre) dom.appendChild(el('p', '', T('I gennemsnit giver ' + k.bedre.bud + ' spillet af ' + SAEDER[k.bedre.melder] + ' flere point (hjem i ' + k.bedre.hjem + ' af ' + fordelinger + ').',
      'On average ' + k.bedre.bud + ' by ' + SAEDER[k.bedre.melder] + ' scores more (makes in ' + k.bedre.hjem + ' of ' + fordelinger + ').')));
    if (ok < valgene.length) dom.appendChild(el('p', '', T('Kontrakten er systemets, ikke din: undervejs meldte du noget andet.', 'The contract is the system’s, not yours: you bid something else along the way.')));
    $('igen').hidden = ok === valgene.length;
    $('naeste').textContent = nr === spilliste.length - 1 ? T('Se resultat →', 'See the result →') : T('Næste spil →', 'Next board →');
    window.scrollTo(0, 0);
  }

  function slut() {
    $('bord').hidden = true;
    $('facit').hidden = true;
    $('slutkort').hidden = false;
    $('score').textContent = rigtige + ' / ' + ialt;
    $('scoretekst').textContent = T('meldinger efter systemet', 'calls according to the system');
    $('fejllink').hidden = !gemt;
    window.scrollTo(0, 0);
  }

  $('videre').addEventListener('click', function () {
    if (trin < F.valg(spil).length - 1) { trin++; visValg(); } else visFacit();
  });
  $('igen').addEventListener('click', function () { window.scrollTo(0, 0); startSpil(true); });
  $('naeste').addEventListener('click', function () {
    if (nr === spilliste.length - 1) slut();
    else { nr++; window.scrollTo(0, 0); startSpil(false); }
  });
  $('ny').addEventListener('click', function () { startRunde(); });

  fetch('../data/forloeb-2-over-1.json').then(function (r) {
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }).then(function (data) {
    alle = data.spil;
    fordelinger = data.fordelinger;
    var id = Number(new URLSearchParams(location.search).get('spil'));
    startRunde(alle.filter(function (s) { return s.id === id; })[0]);
  }).catch(function () {
    $('fejl').hidden = false;
  });
})();
