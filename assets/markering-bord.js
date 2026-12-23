// Bridgebordet til udspil og markering; bruges af markering.html og den blandede runde i traener.html.
// Kræver assets/lang.js (T og W).
const MarkBord = (() => {
  const SYM = { S: '♠', H: '♥', D: '♦', C: '♣' };
  const RN = T({ 14: 'E', 13: 'K', 12: 'D', 11: 'B' }, { 14: 'A', 13: 'K', 12: 'Q', 11: 'J' });
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const suitSpan = s => `<span class="su ${s === 'H' || s === 'D' ? 'su-h' : 'su-s'}">${SYM[s]}</span>`;
  const cardHtml = c => suitSpan(c[0]) + (RN[+c.slice(1)] || c.slice(1));
  // Fritekst fra puljen: escapes og farver kulørsymbolerne
  const suits = t => esc(t).replace(/[♠♥♦♣]/g, c => `<span class="su ${c === '♥' || c === '♦' ? 'su-h' : 'su-s'}">${c}</span>`);
  // En hånd som fire linjer ♠ ♥ ♦ ♣ (BridgeHand): honnører E K D B (på engelsk A K Q J), renonce som —. Spillede kort står gråtonet og overstreget.
  const handHtml = (h, played) => `<div class="bt-hand">${'SHDC'.split('').map(s =>
    `<div class="bt-line">${suitSpan(s)}<span class="bt-cards${h[s].length ? '' : ' is-void'}">${h[s].length
      ? h[s].map(r => `<span class="c${played.has(s + r) ? ' played' : ''}">${RN[r] || r}</span>`).join('') : '—'}</span></div>`).join('')}</div>`;
  const SEAT = { Nord: 'N', 'Øst': 'E', Syd: 'S', Vest: 'W' };
  const LETTER = T({ N: 'N', E: 'Ø', S: 'S', W: 'V' }, { N: 'N', E: 'E', S: 'S', W: 'W' });

  // Bridgebordet (BridgeTable): bordet og din hånd vises, makker og spilfører er skjult; ved hver plads står kortet i stikket
  function tableHtml(q){
    const partner = q.du === 'Øst' ? 'Vest' : 'Øst';
    const role = T({ Nord: 'bordet', Syd: 'spilfører', [q.du]: 'dig', [partner]: 'makker' },
                   { Nord: 'dummy', Syd: 'declarer', [q.du]: 'you', [partner]: 'partner' });
    const plays = {};
    q.stik.forEach(([p, c], i) => { plays[p] = { c, i: i + 1 }; });
    const played = new Set(q.spillet || []);
    const seat = p => {
      const hand = p === 'Nord' ? q.bordet : p === q.du ? q.haand : null;
      const pl = plays[p];
      let play = '';
      if (pl) play = `<span class="bt-play"><span class="ord">${pl.i}.</span><span class="bc${q.mode === 'laes' && p === partner ? ' part' : ''}">${cardHtml(pl.c)}</span></span>`;
      else if (q.mode === 'giv' && p === q.du) play = `<span class="bt-play"><span class="ord">${q.stik.length + 1}.</span><span class="bc ask">?</span></span>`;
      return `<div class="bt-seat bt-seat-${SEAT[p]}${p === q.du ? ' is-highlight' : ''}"><span class="bt-name">${W(p)} · ${role[p]}</span>${hand ? handHtml(hand, played) : ''}${play}</div>`;
    };
    const nr = (q.historik || []).length + 1;
    const letter = k => `<span class="bt-letter bt-letter-${k}">${LETTER[k]}</span>`;
    return `<div class="bt-grid">`
      + `<div class="bt-info">${T('Spilfører: Syd\nBordet: Nord', 'Declarer: South\nDummy: North')}</div>${seat('Nord')}<div></div>`
      + `${seat('Vest')}<div class="bt-compass" role="img" aria-label="${T('Bridgebord: Nord, Øst, Syd, Vest', 'Bridge table: North, East, South, West')}">${letter('N')}${letter('W')}${letter('E')}${letter('S')}</div>${seat('Øst')}`
      + `<div></div>${seat('Syd')}<div class="bt-notes">${suits(T('Kontrakt: ' + q.kontrakt + ' af Syd', 'Contract: ' + q.kontrakt + ' by South'))}\n${T(nr + '. stik', 'Trick ' + nr)}</div>`
      + `</div>`;
  }

  // De stik, der er spillet før stikket nu
  function historyHtml(q){
    const h = q.historik || [];
    if (!h.length) return '';
    const partner = q.du === 'Øst' ? 'Vest' : 'Øst';
    const who = p => p === q.du ? T('dig', 'you') : p === partner ? T('makker', 'partner') : p === 'Nord' ? T('bordet', 'dummy') : T('spilfører', 'declarer');
    return `<p class="lbl">${T('Tidligere stik', 'Previous tricks')}</p><ol class="hist">${h.map((t, i) =>
      `<li><span class="n">${T(`${i + 1}. stik`, `Trick ${i + 1}`)}</span>${t.kort.map(([p, c]) => `<span class="hc"><span class="hp">${W(p)}</span> ${cardHtml(c)}</span>`).join('')}`
      + `<span class="win">– ${W(t.vinder)} (${who(t.vinder)}) ${T('vinder', 'wins')}</span></li>`).join('')}</ol>`;
  }
  return { esc, suits, cardHtml, tableHtml, historyHtml };
})();
