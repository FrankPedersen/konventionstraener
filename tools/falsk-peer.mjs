// Et falsk PeerJS-net til testene af Meldebordet (SPEC-meldebord.md, session 2): samme API som PeerJS (Peer: on, connect,
// destroy, reconnect; DataConnection: on, send, close, open), men beskederne går over BroadcastChannel, så to Peers i samme
// Node-proces eller i to faner i samme browser kan tale sammen uden netværk. lavFalskNet() giver fabrikken net(id?), som
// meldebord/forbindelse.js bruger. Funktionen er selvstændig, så tjek_meldebord_side.mjs kan sprøjte dens tekst ind i siden.
export function lavFalskNet(kanal = 'meldebord-falsknet') {
  const tilf = () => Math.random().toString(36).slice(2, 10);
  class Udsender {
    constructor() { this.l = {}; }
    on(n, f) { (this.l[n] = this.l[n] || []).push(f); return this; }
    emit(n, ...a) { for (const f of this.l[n] || []) f(...a); }
  }
  class Forbindelse extends Udsender {
    constructor(ejer, cid, andenId) { super(); Object.assign(this, { ejer, cid, peer: andenId, open: false }); }
    send(data) { if (this.open) this.ejer.post({ k: 'data', cid: this.cid, til: this.peer, data: JSON.parse(JSON.stringify(data)) }); }
    close() {
      if (!this.open && this.lukket) return;
      this.lukket = true;
      const varAaben = this.open;
      this.open = false;
      this.ejer.post({ k: 'luk', cid: this.cid, til: this.peer });
      delete this.ejer.conns[this.cid];
      if (varAaben) this.emit('close');
    }
  }
  class FalskPeer extends Udsender {
    constructor(id) {
      super();
      this.id = id || `p-${tilf()}`;
      this.conns = {};
      this.ch = new BroadcastChannel(kanal);
      this.ch.onmessage = (e) => this.modtag(e.data);
      this.optaget = false;
      this.post({ k: 'hvem', id: this.id });
      setTimeout(() => { if (this.doed) return; if (this.optaget) this.emit('error', { type: 'unavailable-id' }); else { this.klar = true; this.emit('open', this.id); } }, 60);
    }
    post(m) { if (!this.doed) this.ch.postMessage(m); }
    modtag(m) {
      if (this.doed) return;
      if (m.k === 'hvem' && m.id === this.id && this.klar) this.post({ k: 'optaget', id: m.id });
      else if (m.k === 'optaget' && m.id === this.id && !this.klar) this.optaget = true;
      else if (m.k === 'forbind' && m.til === this.id && this.klar) {
        const c = new Forbindelse(this, m.cid, m.fra);
        this.conns[m.cid] = c;
        this.emit('connection', c);
        c.open = true;
        this.post({ k: 'accept', cid: m.cid, til: m.fra });
        setTimeout(() => { if (this.conns[m.cid]) c.emit('open'); }, 0);
      } else if (m.til === this.id && this.conns[m.cid]) {
        const c = this.conns[m.cid];
        if (m.k === 'accept') { clearTimeout(c.vent); c.open = true; c.emit('open'); } else if (m.k === 'data') c.emit('data', m.data);
        else if (m.k === 'luk') { const varAaben = c.open; c.open = false; c.lukket = true; delete this.conns[m.cid]; if (varAaben) c.emit('close'); }
      }
    }
    connect(til) {
      const c = new Forbindelse(this, tilf(), til);
      this.conns[c.cid] = c;
      this.post({ k: 'forbind', fra: this.id, til, cid: c.cid });
      c.vent = setTimeout(() => { if (!c.open && this.conns[c.cid]) { delete this.conns[c.cid]; this.emit('error', { type: 'peer-unavailable' }); } }, 600);
      return c;
    }
    reconnect() {}
    destroy() {
      for (const c of Object.values(this.conns)) c.close();
      this.doed = true;
      try { this.ch.close(); } catch { /* ingen */ }
    }
  }
  return (id) => new FalskPeer(id);
}
