// Systemvælgeren på Grundsystemer: ét panel ad gangen. Uden JavaScript står alle seks paneler under hinanden.
// Panelerne hedder system-<id>, så #<id> i adressen ikke ruller forbi vælgeren.
// Valget kommer fra #adressen og ellers fra sidste besøg (localStorage 'grundsystem').
(function () {
  var knapper = document.querySelectorAll('.valg button');
  var paneler = document.querySelectorAll('.panel');
  var findes = function (id) { return Array.prototype.some.call(paneler, function (p) { return p.id === 'system-' + id; }); };

  function vis(id) {
    knapper.forEach(function (k) { k.setAttribute('aria-pressed', String(k.dataset.system === id)); });
    paneler.forEach(function (p) { p.hidden = p.id !== 'system-' + id; });
    try { localStorage.setItem('grundsystem', id); } catch (e) {}
  }
  function fraAdressen() {
    var id = location.hash.slice(1);
    if (findes(id)) return id;
    try { id = localStorage.getItem('grundsystem'); } catch (e) {}
    return findes(id) ? id : knapper[0].dataset.system;
  }

  knapper.forEach(function (k) {
    k.addEventListener('click', function () {
      // replaceState: et nyt valg flytter ikke siden og fylder ikke i historikken
      history.replaceState(null, '', '#' + k.dataset.system);
      vis(k.dataset.system);
    });
  });
  window.addEventListener('hashchange', function () { vis(fraAdressen()); });
  document.querySelectorAll('.valgtekst, .valg').forEach(function (e) { e.hidden = false; });
  vis(fraAdressen());
})();
