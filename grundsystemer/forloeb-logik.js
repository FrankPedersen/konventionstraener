/* Meld hele forløbet: reglerne uden DOM (docs/specs/SPEC-meld-hele-forloebet.md). Bruges af forloeb.js og tools/forloeb.test.mjs.
   Et spil har meld (alle meldinger fra giveren), forkl (forklaring pr. melding; null for Øst og Vest) og rolle.
   Brugeren er altid Syd: som åbner er Syd giver, som svarer er Nord giver. */
(function (root) {
  var PLADSER = ['N', 'E', 'S', 'W'];
  var FARVER = ['♣', '♦', '♥', '♠', 'NT'];
  var PR_RUNDE = 8;

  function giver(spil) { return spil.rolle === 'aabner' ? 2 : 0; }
  function plads(spil, i) { return PLADSER[(giver(spil) + i) % 4]; }
  /* De meldinger, brugeren selv skal vælge: Syds med en forklaring. Åbningen står der allerede,
     og de afsluttende passer har ingen forklaring. */
  function valg(spil) {
    var ud = [];
    spil.meld.forEach(function (b, i) { if (i > 0 && spil.forkl[i] && plads(spil, i) === 'S') ud.push(i); });
    return ud;
  }
  function vaerdi(b) { return b === 'Pas' ? 0 : Number(b[0]) * 5 + FARVER.indexOf(b.slice(1)); }
  /* Laveste lovlige bud efter meldingerne (Øst og Vest passer, så kun Pas og højere bud findes). */
  function lavest(meld) { return meld.reduce(function (m, b) { return Math.max(m, vaerdi(b)); }, 0) + 1; }
  /* Makkers seneste melding før meldingen nr. i: { i, bud } eller null. */
  function makkersSeneste(spil, i) {
    for (var j = i - 1; j >= 0; j--) if (plads(spil, j) === 'N') return { i: j, bud: spil.meld[j] };
    return null;
  }
  /* En runde: lige mange spil i hver rolle, først dem, der ikke er set. rnd() giver et tal fra 0 til 1. */
  function runde(alle, set, rnd, antal) {
    var n = antal || PR_RUNDE;
    function bland(a) {
      for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
      return a;
    }
    var brugt = {};
    set.forEach(function (id) { brugt[id] = true; });
    var ud = [];
    ['svarer', 'aabner'].forEach(function (rolle) {
      var egne = alle.filter(function (s) { return s.rolle === rolle; });
      var nye = bland(egne.filter(function (s) { return !brugt[s.id]; }));
      var gamle = bland(egne.filter(function (s) { return brugt[s.id]; }));
      ud = ud.concat(nye.concat(gamle).slice(0, n / 2));
    });
    return bland(ud);
  }

  var api = { PR_RUNDE: PR_RUNDE, giver: giver, plads: plads, valg: valg, vaerdi: vaerdi, lavest: lavest, makkersSeneste: makkersSeneste, runde: runde };
  root.Forloeb = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
