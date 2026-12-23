/* Gentag dine fejl (docs/specs/SPEC-gentag-fejl.md). Bruges af traener.html og forsiden.
   Der huskes opgavetypen (træner + situation + rigtigt svar), ikke hånden: gentagelsen viser en ny hånd af samme type.
   Forkert: igen om 1 dag. Rigtigt, når den er forfalden: igen om 3 dage, så om 7 dage, og tredje gang fjernes den.
   Alt ligger kun i browseren under nøglen fejl:v1. Kan der ikke gemmes, virker trænerne uden gentagelse. */
(function (root) {
  var NOEGLE = 'fejl:v1';
  var DAGE = { 1: 1, 2: 3, 3: 7 };   // dage til forfald i hver kasse
  var LOFT = 300;

  function to(n) { return (n < 10 ? '0' : '') + n; }
  // Den lokale dag; dagen skifter kl. 04, som i Fordelingstræneren
  function dag(nu, plus) {
    var d = new Date(nu - 4 * 3600000);
    d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + (plus || 0), 12);
    return d.getFullYear() + '-' + to(d.getMonth() + 1) + '-' + to(d.getDate());
  }
  function noegle(type) { return type.k + '|' + type.s + '|' + type.c; }
  function gyldig(p) {
    return !!p && typeof p.k === 'string' && typeof p.s === 'string' && typeof p.c === 'string' &&
      (p.box === 1 || p.box === 2 || p.box === 3) && /^\d{4}-\d\d-\d\d$/.test(p.due) && typeof p.t === 'number';
  }
  // Ulæselige data og ugyldige poster tæller som tomme
  function laes(lager) {
    var ud = {};
    try {
      var items = JSON.parse(lager.getItem(NOEGLE)).items;
      Object.keys(items).forEach(function (n) { if (gyldig(items[n])) ud[n] = items[n]; });
    } catch (e) {}
    return ud;
  }
  function gem(lager, items) {
    var n = Object.keys(items);
    if (n.length > LOFT) n.sort(function (a, b) { return items[a].t - items[b].t; }).slice(0, n.length - LOFT).forEach(function (x) { delete items[x]; });
    try { lager.setItem(NOEGLE, JSON.stringify({ v: 1, items: items })); return true; } catch (e) { return false; }
  }
  function glem(lager) { try { lager.removeItem(NOEGLE); } catch (e) {} }

  /* Ét svar. Returnerer, hvad der sker med typen:
     { status: 'igen', dage }  den kommer igen om så mange dage
     { status: 'ude' }         den er fjernet fra listen
     { status: 'hint' }        rigtigt med hjælp: den rykker ikke
     null                      intet ændret */
  function svar(items, type, ok, hint, nu, profiler) {
    var n = noegle(type), p = items[n], idag = dag(nu);
    if (!ok) {
      items[n] = { k: type.k, s: type.s, c: type.c, box: 1, due: dag(nu, DAGE[1]), t: nu };
      if (profiler) items[n].p = profiler;
      return { status: 'igen', dage: DAGE[1] };
    }
    if (!p || p.due > idag) return null;
    if (hint) return { status: 'hint' };
    if (p.box === 3) { delete items[n]; return { status: 'ude' }; }
    p.box += 1;
    p.due = dag(nu, DAGE[p.box]);
    return { status: 'igen', dage: DAGE[p.box] };
  }

  // Forfaldne typer, ældste forfald først. Med profil springes typer over, der ikke findes i den.
  function forfaldne(items, nu, profil) {
    var idag = dag(nu);
    return Object.keys(items).map(function (n) { return items[n]; })
      .filter(function (p) { return p.due <= idag && (!profil || !p.p || p.p.indexOf(profil) >= 0); })
      .sort(function (a, b) { return a.due < b.due ? -1 : a.due > b.due ? 1 : a.t - b.t; });
  }

  root.Fejl = { NOEGLE: NOEGLE, LOFT: LOFT, dag: dag, noegle: noegle, laes: laes, gem: gem, glem: glem, svar: svar, forfaldne: forfaldne };
})(typeof window !== 'undefined' ? window : module.exports);
