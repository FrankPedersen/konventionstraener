// Meldebordet: live-forbindelsen mellem to browsere (SPEC-meldebord.md, session 2). Værten (designeren, Syd) holder hele
// bordet og sender gæsten (Nord) kun hans egen hånd; resten kommer, når meldingerne er slut. Forbindelsen går direkte mellem
// browserne med WebRTC; PeerJS' gratis signalserver formidler kun mødet. Ingen DOM: net er en fabrik, der laver en Peer
// (PeerJS i browseren, et falsk net i testene). ES-modul, der også kører i Node.
import { PLADSER, slut, lovlige, paaTur, anvendBud, synligeAlerts } from './logik.js';

export const PROTOKOL = 1;
export const PREFIKS = 'kontraktbridge-meldebord-';
// Uden 0/O, 1/I/L, så koden kan læses op og skrives af: 31 tegn, 8 pladser ≈ 8,5·10^11 koder.
const ALFABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const NAVN_LAENGDE = 20;

/** En tilfældig rumkode på 8 tegn (afvisning, så alle tegn er lige sandsynlige). */
export function lavRumkode(tilfaeldig = (n) => globalThis.crypto.getRandomValues(new Uint8Array(n))) {
  let kode = '';
  while (kode.length < 8) {
    for (const b of tilfaeldig(16)) if (b < 248 && kode.length < 8) kode += ALFABET[b % 31];
  }
  return kode;
}
export const gyldigKode = (k) => typeof k === 'string' && /^[A-HJKMNP-Z2-9]{8}$/.test(k);
export const renKode = (k) => String(k ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export const renNavn = (n) => String(n ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, NAVN_LAENGDE);

const erKort = (k) => Array.isArray(k) && k.length === 13 && k.every((x) => Number.isInteger(x) && x >= 0 && x < 52) && new Set(k).size === 13;
const erAlerts = (a, n) => a && typeof a === 'object' && !Array.isArray(a)
  && Object.entries(a).every(([i, v]) => /^\d+$/.test(i) && Number(i) < n && typeof v === 'string' && v.length <= 80);
function erForloeb(calls, giver) {
  if (!Array.isArray(calls)) return false;
  const c = [];
  for (const b of calls) {
    if (typeof b !== 'string' || slut(c) || !lovlige(c, giver).includes(b)) return false;
    c.push(b);
  }
  return true;
}

// ---------- beskederne ----------

/** Bordet, som gæsten på pladsen må se det: kun hans egen hånd, ikke målet. */
export function bordBesked(t, plads, navne = {}) {
  return { t: 'bord', v: PROTOKOL, plads, kort: [...t.kort[plads]], giver: t.giver, nr: t.nr, zone: t.zone, designer: t.designer,
    calls: [...t.calls], alerts: synligeAlerts(t, plads), hash: t.hash || '', navne: { ...navne } };
}
export const tilstandBesked = (t, plads) => ({ t: 'tilstand', calls: [...t.calls], alerts: synligeAlerts(t, plads) });
export const slutBesked = (t) => ({ t: 'slut', kort: Object.fromEntries(PLADSER.map((p) => [p, [...t.kort[p]]])), maal: t.maal,
  calls: [...t.calls], alerts: { ...t.alerts } });

/** Kontrollerer en besked fra værten, før gæsten bruger den (den kommer fra en anden browser). Giver true/false. */
export function gyldigFraVaert(d, nu = null) {
  if (!d || typeof d !== 'object') return false;
  if (d.t === 'bord') {
    return d.v === PROTOKOL && PLADSER.includes(d.plads) && erKort(d.kort) && PLADSER.includes(d.giver) && Number.isInteger(d.nr) && d.nr >= 1
      && ['None', 'NS', 'EW', 'All'].includes(d.zone) && PLADSER.includes(d.designer) && erForloeb(d.calls, d.giver)
      && erAlerts(d.alerts, d.calls.length) && typeof d.hash === 'string' && d.hash.length <= 16;
  }
  if (!nu) return d.t === 'fuldt';
  if (d.t === 'tilstand') return erForloeb(d.calls, nu.giver) && erAlerts(d.alerts, d.calls.length);
  if (d.t === 'slut') {
    return d.kort && PLADSER.every((p) => erKort(d.kort[p])) && new Set(PLADSER.flatMap((p) => d.kort[p])).size === 52
      && erForloeb(d.calls, nu.giver) && slut(d.calls) && erAlerts(d.alerts, d.calls.length)
      && (d.maal === 'fri' || d.maal === 'delkontrakt' || /^[1-7](♣|♦|♥|♠|NT)$/.test(d.maal));
  }
  return d.t === 'fuldt';
}

// ---------- værten ----------

/** Værten: åbner rummet med koden, tager imod én gæst og afgør hans meldinger mod reglerne.
 *  hent(): bordets tilstand nu (eller null); saet(t): den nye tilstand efter gæstens melding; status(s, detalje). */
export class Vaert {
  constructor({ net, kode, gaestPlads = 'N', navn = '', hent, saet, status }) {
    Object.assign(this, { net, kode, gaestPlads, navn: renNavn(navn), hent, saet, statusFn: status, conn: null, gaestNavn: '' });
  }

  start() {
    this.peer = this.net(PREFIKS + this.kode);
    this.peer.on('open', () => this.statusFn('venter'));
    this.peer.on('connection', (c) => this.#ny(c));
    this.peer.on('disconnected', () => { try { this.peer.reconnect(); } catch { /* ingen */ } });
    this.peer.on('error', (e) => this.statusFn('fejl', e?.type || 'ukendt'));
    return this;
  }

  get forbundet() { return !!(this.conn && this.conn.open); }

  #ny(c) {
    if (this.forbundet) {
      c.on('open', () => { c.send({ t: 'fuldt' }); setTimeout(() => c.close(), 200); });
      return;
    }
    this.conn = c;
    c.on('data', (d) => { if (this.conn === c) this.#data(d); });
    c.on('close', () => { if (this.conn === c) { this.conn = null; this.statusFn('afbrudt'); } });
    c.on('error', () => {});
  }

  #data(d) {
    if (!d || typeof d !== 'object') return;
    if (d.t === 'hej' && d.v === PROTOKOL) {
      this.gaestNavn = renNavn(d.navn);
      this.statusFn('forbundet');
      this.sendBord();
    } else if (d.t === 'bud') {
      const t = this.hent();
      if (!t) return;
      const ny = typeof d.bud === 'string' ? anvendBud(t, this.gaestPlads, d.bud, typeof d.alert === 'string' ? d.alert : '') : null;
      if (!ny) { this.sendTilstand(); return; }
      this.saet(ny);
      this.sendTilstand();
    }
  }

  navne() { return { [this.gaestPlads]: this.gaestNavn, [PLADSER[(PLADSER.indexOf(this.gaestPlads) + 2) % 4]]: this.navn }; }

  sendBord() {
    const t = this.hent();
    if (!t || !this.forbundet) return;
    this.conn.send(bordBesked(t, this.gaestPlads, this.navne()));
    if (slut(t.calls)) this.conn.send(slutBesked(t));
  }

  /** Efter hver melding (værtens egen eller gæstens): tilstanden, og ved slut hele bordet. */
  sendTilstand() {
    const t = this.hent();
    if (!t || !this.forbundet) return;
    this.conn.send(slut(t.calls) ? slutBesked(t) : tilstandBesked(t, this.gaestPlads));
  }

  luk() { try { this.peer?.destroy(); } catch { /* ingen */ } this.conn = null; }
}

// ---------- gæsten ----------

/** Gæsten: forbinder til rummet med koden. besked(d) får kun beskeder, der er kontrolleret med gyldigFraVaert. */
export class Gaest {
  constructor({ net, kode, navn = '', hent, besked, status }) {
    Object.assign(this, { net, kode, navn: renNavn(navn), hent, beskedFn: besked, statusFn: status, conn: null });
  }

  start() {
    this.peer = this.net();
    this.peer.on('open', () => {
      const c = this.peer.connect(PREFIKS + this.kode, { reliable: true });
      this.conn = c;
      c.on('open', () => { this.statusFn('forbundet'); c.send({ t: 'hej', v: PROTOKOL, navn: this.navn }); });
      c.on('data', (d) => {
        if (!gyldigFraVaert(d, d?.t === 'bord' ? null : this.hent())) return;
        if (d.t === 'fuldt') this.statusFn('fuldt');
        else this.beskedFn(d);
      });
      c.on('close', () => { if (this.conn === c) this.statusFn('afbrudt'); });
      c.on('error', () => {});
    });
    this.peer.on('error', (e) => this.statusFn('fejl', e?.type || 'ukendt'));
    return this;
  }

  get forbundet() { return !!(this.conn && this.conn.open); }

  meld(bud, alert = '') { if (this.forbundet) this.conn.send({ t: 'bud', bud, alert: String(alert).slice(0, 80) }); }

  luk() { const c = this.conn; this.conn = null; try { c?.close(); } catch { /* ingen */ } try { this.peer?.destroy(); } catch { /* ingen */ } }
}

/** Gæstens tilstand ud fra bord-beskeden: hans egen hånd og tomme hænder for de andre, til slut-beskeden kommer. */
export function gaestTilstand(d) {
  const kort = { N: [], E: [], S: [], W: [] };
  kort[d.plads] = [...d.kort];
  return { kort, giver: d.giver, nr: d.nr, zone: d.zone, maal: 'fri', designer: d.designer, calls: [...d.calls], alerts: { ...d.alerts }, hash: d.hash };
}

export { paaTur };
