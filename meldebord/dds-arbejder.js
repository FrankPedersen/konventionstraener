// Meldebordet: dobbeltdummy i en klassisk Web Worker (SPEC-meldebord-dom.md). wasm hentes først, når gennemgangen spørger.
/* global create_dds_module */
let klar = null;

function hent() {
  klar ??= (async () => {
    importScripts('dds/compiled.js');
    const [{ loesStik }, dds] = await Promise.all([
      import('./dom.js'),
      create_dds_module({ locateFile: (sti) => `dds/${sti}` }),
    ]);
    dds._dds_init();
    return (pbn, farve, melder) => loesStik(dds, pbn, farve, melder);
  })();
  return klar;
}

self.onmessage = async (e) => {
  const { id, pbn, farve, melder } = e.data;
  try {
    self.postMessage({ id, stik: (await hent())(pbn, farve, melder) });
  } catch {
    klar = null;
    self.postMessage({ id, fejl: true });
  }
};
