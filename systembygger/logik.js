// Systembygger: status, niveau, konflikter, validering og eksport (SPEC-systembygger.md).
// ES-modul, der også kører i Node (tools/systembygger.test.mjs). Ingen adgang til siden eller lageret.

export const FORMAT = 'systembygger/1';
export const MAX_SVAR = 2000;
const NAVNEFELTER = ['spiller1', 'spiller2', 'turnering', 'division', 'holdnr'];

export function tomtSystem() {
  return { format: FORMAT, navne: { spiller1: 'Spiller 1', spiller2: 'Spiller 2' }, svar: {}, moduler: [] };
}

const udfyldt = (v) => typeof v === 'string' && v.trim() !== '';

/** Udfyldte og samlede rubrikker, procent, tal pr. niveau og de tomme rubrikker med de vigtigste først. */
export function status(system, rubrikker) {
  const niveauer = {};
  for (let n = 1; n <= 5; n++) niveauer[n] = { udfyldt: 0, i_alt: 0 };
  let u = 0;
  const mangler = [];
  rubrikker.forEach((r, i) => {
    const ok = udfyldt(system.svar[r.id]);
    niveauer[r.niveau].i_alt++;
    if (ok) { u++; niveauer[r.niveau].udfyldt++; } else mangler.push({ id: r.id, dbf: r.dbf, niveau: r.niveau, vigtig: r.vigtig ?? 9, raekke: i });
  });
  mangler.sort((a, b) => a.vigtig - b.vigtig || a.raekke - b.raekke);
  const i_alt = rubrikker.length;
  return { udfyldt: u, i_alt, pct: i_alt ? Math.round((100 * u) / i_alt) : 0, niveauer, mangler: mangler.map(({ id, dbf, niveau }) => ({ id, dbf, niveau })) };
}

/** Medianen af de valgte modulers niveau, afrundet op; advarsler for moduler mindst 3 trin over medianen. */
export function niveau(valgte, moduler) {
  const valgt = valgte.map((id) => moduler.find((m) => m.id === id)).filter(Boolean);
  if (!valgt.length) return { niveau: 0, advarsler: [] };
  const n = valgt.map((m) => m.niveau).sort((a, b) => a - b);
  const mid = n.length >> 1;
  const med = Math.ceil(n.length % 2 ? n[mid] : (n[mid - 1] + n[mid]) / 2);
  return { niveau: med, advarsler: valgt.filter((m) => m.niveau - med >= 3).map((m) => ({ id: m.id, titel: m.titel, niveau: m.niveau })) };
}

/** Moduler, der bruger samme plads. */
export function konflikter(valgte, moduler) {
  const pr = {};
  for (const id of valgte) {
    const m = moduler.find((x) => x.id === id);
    if (m) (pr[m.plads] ||= []).push(m.id);
  }
  return Object.entries(pr).filter(([, ids]) => ids.length > 1).map(([plads, ids]) => ({ plads, moduler: ids }));
}

/** Fejltekster for et system; tom liste, når det er gyldigt. Indholdet bruges kun som tekst. */
export function validerSystem(s, rubrikker, moduler) {
  const fejl = [];
  if (!s || typeof s !== 'object' || Array.isArray(s)) return ['Filen er ikke et system.'];
  if (s.format !== FORMAT) fejl.push('Ukendt format.');
  const ids = new Set(rubrikker.map((r) => r.id));
  if (!s.svar || typeof s.svar !== 'object' || Array.isArray(s.svar)) fejl.push('Svarene mangler.');
  else {
    for (const [k, v] of Object.entries(s.svar)) {
      if (!ids.has(k)) fejl.push(`Ukendt rubrik: ${k}.`);
      else if (typeof v !== 'string') fejl.push(`Svaret i ${k} er ikke tekst.`);
      else if (v.length > MAX_SVAR) fejl.push(`Svaret i ${k} er for langt.`);
    }
  }
  const mids = new Set(moduler.map((m) => m.id));
  if (!Array.isArray(s.moduler)) fejl.push('Modulerne mangler.');
  else for (const id of s.moduler) if (!mids.has(id)) fejl.push(`Ukendt modul: ${String(id).slice(0, 40)}.`);
  if (s.navne !== undefined) {
    if (!s.navne || typeof s.navne !== 'object') fejl.push('Navnene er ugyldige.');
    else for (const [k, v] of Object.entries(s.navne)) if (!NAVNEFELTER.includes(k) || typeof v !== 'string' || v.length > 100) fejl.push(`Ugyldigt navn: ${k}.`);
  }
  return fejl;
}

const md = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\r?\n/g, ' ');

/** Systemet som Markdown; al tekst gøres sikker, så der aldrig står rå HTML. */
export function tilMarkdown(system, rubrikker) {
  const n = system.navne || {};
  const ud = [`# Systemaftale: ${md(n.spiller1 || 'Spiller 1')} og ${md(n.spiller2 || 'Spiller 2')}`, ''];
  let gruppe = '';
  for (const r of rubrikker) {
    const v = system.svar[r.id];
    if (!udfyldt(v)) continue;
    if (r.gruppe !== gruppe) { gruppe = r.gruppe; ud.push(`## ${md(gruppe)}`, ''); }
    ud.push(`- **${md(r.dbf)}:** ${md(v.trim())}`);
  }
  return ud.join('\n') + '\n';
}

/** Rækkerne til Bilag A: modulernes alerteringer fra kortene. `kort` er en funktion fra kort-id til kortet. */
export function alerteringer(valgte, moduler, kort) {
  const ud = [];
  for (const id of valgte) {
    const m = moduler.find((x) => x.id === id);
    if (!m || !m.kort) continue;
    const k = kort(m.kort);
    if (k && k.alert) ud.push({ modul: m.id, titel: m.titel, alert: k.alert });
  }
  return ud;
}
