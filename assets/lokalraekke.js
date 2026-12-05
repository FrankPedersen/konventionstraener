/* Den lokale række lige under topbjælken: Konventionstrænerens egne punkter Træn, Viden og Mine makkeraftaler
   (../SPEC-navigation-og-layout.md, Topbjælken). Siden har et tomt <div id="lokalraekke"> efter topbjælken og henter
   dette script lige efter:
     data-aktiv="traen" | "viden" | "makker"   hvilket punkt der er det aktive
     data-traen="#traen"            adressen på Træn, når siden selv er forsiden
   Adresserne regnes relativt ud fra scriptets egen adresse som i footer.js. */
(function () {
  var el = document.getElementById('lokalraekke');
  var me = document.currentScript;
  if (!el || !me) return;
  var EN = window.LANG === 'en';
  function t(da, en) { return EN ? en : da; }
  var root = (me.getAttribute('src') || '').replace(/assets\/lokalraekke\.js.*$/, '');
  var aktiv = el.getAttribute('data-aktiv');

  var css = ''
    + '#lokalraekke{display:block;box-sizing:border-box;margin:0;padding:0;background:#fff;border-bottom:1px solid #e2e4e7;'
    + 'font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;font-size:14px;line-height:20px;font-weight:600;letter-spacing:normal;text-align:left}'
    + '#lokalraekke nav{display:flex;flex-wrap:wrap;align-items:center;gap:4px;box-sizing:border-box;width:100%;max-width:none;margin:0;padding:4px 8px}'
    + '#lokalraekke a{display:inline-flex;align-items:center;box-sizing:border-box;min-height:44px;margin:0;padding:0 14px;border-radius:9999px;'
    + 'color:#1a1a1a;font-weight:600;text-decoration:none;white-space:nowrap}'
    + '#lokalraekke a:hover{background:rgba(26,26,26,.06);color:#1a1a1a}'
    + '#lokalraekke a[aria-current="page"]{background:rgba(26,26,26,.1)}'
    + '#lokalraekke a:focus-visible{outline:2px solid #ff9f4a;outline-offset:-2px}'
    + '@media (max-width:599px){#lokalraekke nav{gap:2px;padding:4px}#lokalraekke a{padding:0 10px}}'
    + '@media print{#lokalraekke{display:none}}';
  var style = document.createElement('style');
  style.id = 'lokalraekke-stil';
  style.textContent = css;
  document.head.appendChild(style);

  var traen = el.getAttribute('data-traen') || (root || './') + '#traen';
  function punkt(id, href, da, en) {
    return '<a href="' + href + '"' + (aktiv === id ? ' aria-current="page"' : '') + '>' + t(da, en) + '</a>';
  }
  el.innerHTML = '<nav aria-label="' + t('Konventionstræner', 'Convention trainer') + '">'
    + punkt('traen', traen, 'Træn', 'Train')
    + punkt('viden', root + 'viden/', 'Viden', 'Reference')
    + punkt('makker', root + 'makkeraftaler.html', 'Mine makkeraftaler', 'My partnerships')
    + '</nav>';
})();
