"""Accepttest for SPEC-sprog-og-ordbog.md i konventionstræneren.

Kør fra repoets rod:  python3 tools/tjek_sprog.py

Sidefodens kolonne Opslag, de fem rettelser, puljen ff-trial-bids i takt med dealer/ff_trial.py, fagordstesten og
ordlisten til sprogtjek. Selve stavekontrollen køres med hånden: python3 tools/sprogtjek.py.
"""
import importlib.util
import json
import pathlib
import re
import shutil
import subprocess
import sys
import unittest

ROD = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROD))


def modul(navn, sti):
    spec = importlib.util.spec_from_file_location(navn, ROD / sti)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


fagord = modul('tjek_fagord', 'tools/tjek_fagord.py')

# (forkert, rigtigt, filer med det rigtige) fra specens rettelsesliste
RETTELSER = [
    (r'\btrumffarv\b', 'Støtte til en ny trumffarve', ['dealer/ff_trial.py', 'pools/ff-trial-bids.json']),
    (r'\btrumfene\b', 'hvor gode trumferne er', ['data/kort/ff-ogust.json']),
    (r'\bespecielt\b', 'bekræft især', ['viden/2-over-1-makker2.html']),
    (r'\bhændertyper\b', 'håndtyper', ['viden/2-over-1-makker2.html']),
    (r'\binvitter\b', 'stopmeldinger fra invitationer', ['docs/kampen-om-kontrakten.md', 'viden/kampen-om-kontrakten.html']),
]

FODHARNESK = r'''
const src = require('fs').readFileSync('assets/footer.js', 'utf8');
const ud = {};
for (const lang of ['da', 'en']) {
  const el = { innerHTML: '', querySelectorAll: () => [] };
  const document = { getElementById: () => el, querySelector: () => null, currentScript: { getAttribute: () => 'assets/footer.js' },
                     head: { appendChild() {} }, createElement: () => ({}) };
  new Function('window', 'document', src)({ LANG: lang }, document);
  ud[lang] = el.innerHTML;
}
process.stdout.write(JSON.stringify(ud));
'''


class Sidefoden(unittest.TestCase):
    def test_kolonnen_opslag_efter_traenere_i_footer_js(self):
        js = (ROD / 'assets/footer.js').read_text(encoding='utf-8')
        self.assertIn("kolonne('opslag', 'Analyse og opslag', 'Analysis and reference',", js)
        self.assertIn("link('/ordbog/', 'Bridgeordbog', 'Bridge dictionary')", js)
        # Post Mortem og Analyse først under Analyse og opslag (SPEC-menu-efter-emne.md)
        self.assertRegex(js, r"kolonne\('opslag', 'Analyse og opslag', 'Analysis and reference',\s*link\('/postmortem/', 'Post Mortem', 'Post Mortem'\)\s*"
                             r"\+ link\('/fordelingstraeneren/#analyse', 'Farvebehandling – Analyse', 'Suit analysis'\)")
        # Scoring i bridge efter Bridgeordbog (SPEC-scoring.md, leverancetrin 4)
        self.assertRegex(js, r"link\('/ordbog/', 'Bridgeordbog', 'Bridge dictionary'\)\s*"
                             r"\+ link\('/scoring/', 'Scoring i bridge', 'Scoring in bridge'\)\)")

    @unittest.skipUnless(shutil.which('node'), 'kræver Node')
    def test_sidefoden_paa_dansk_og_engelsk(self):
        ud = json.loads(subprocess.run(['node', '-e', FODHARNESK], cwd=ROD, capture_output=True, check=True, text=True,
                                       encoding='utf-8').stdout)
        for lang, titel, link, scoring in (('da', 'Analyse og opslag', 'Bridgeordbog', 'Scoring i bridge'),
                                           ('en', 'Analysis and reference', 'Bridge dictionary', 'Scoring in bridge')):
            html = ud[lang]
            self.assertIn(f'id="sf-opslag">{titel}</h2>', html, lang)
            self.assertIn(f'<li><a href="/ordbog/">{link}</a></li><li><a href="/scoring/">{scoring}</a></li></ul>', html, lang)
            self.assertLess(html.index('sf-meldinger'), html.index('sf-opslag'), lang)
            self.assertEqual(html.count('/bridgelove/'), 1, lang)
            # Kolonnen Aftaler og notater udgår (SPEC-sidefod.md).
            self.assertNotIn('sf-aftaler', html, lang)


class Rettelserne(unittest.TestCase):
    def test_de_fem_ord_er_rettet(self):
        filer = [f for f in fagord.filer()
                 if not f.startswith(('_design/', 'SPEC-', 'docs/specs/')) and (ROD / f).exists()]
        for forkert, rigtigt, steder in RETTELSER:
            for f in filer:
                tekst = (ROD / f).read_text(encoding='utf-8', errors='ignore')
                self.assertIsNone(re.search(forkert, tekst), f'{f}: {forkert}')
            for f in steder:
                tekst = re.sub(r'\s+', ' ', (ROD / f).read_text(encoding='utf-8'))
                self.assertIn(rigtigt, tekst, f)


class Fagord(unittest.TestCase):
    def test_fagordstesten_bestaar(self):
        for f, tekst in fagord.dansk_tekst():
            self.assertEqual(fagord.fund(tekst), [], f)

    def test_fejler_hvis_man_skriver_kipning(self):
        self.assertEqual(fagord.fund('Spil en kipning mod damen.'), [('kipning', 'knibning')])
        self.assertTrue(fagord.fund(fagord.dansk_side("T('Tag en klørkipning', 'Take a finesse')")))
        self.assertEqual(fagord.fund('I snit giver det 9 stik.'), [])

    def test_knibning_som_navneord_og_toppe(self):
        # Franks valg 31. oktober 2026 (SPEC-sprog-kipning-toppe.md)
        for ord_ in ('kip', 'kippe', 'kippet', 'Kip', 'knibe', 'kniber', 'knibes'):
            self.assertEqual(fagord.fund(f'Man skal {ord_} mod damen.'), [(ord_, 'knibning (som navneord)')], ord_)
        for tekst in ('Fald eller knibning', 'Med 9 kort spil på fald.', 'fald = 53,1 %'):
            self.assertEqual([h for _, h in fagord.fund(tekst)], ['toppe farven'], tekst)
        self.assertEqual(fagord.fund('Knibning, knibningen og knibninger; toppe og toppes; damen falder; i givet fald.'), [])

    def test_frafald_kun_om_hold_up(self):
        # "frafald" og "falde fra" bruges kun om hold-up (Franks valg 31. oktober 2026)
        for f, tekst in fagord.dansk_tekst():
            for m in re.finditer(r'[^.!?]*\b(?:frafald\w*|falde(?:r)?\s+fra)\b[^.!?]*', tekst, re.I):
                self.assertRegex(m.group(0), r'(?i)hold-?up', f'{f}: {m.group(0).strip()[:100]}')

    def test_husets_ord_t1_til_t3(self):
        self.assertEqual(fagord.fund('12 HCP'), [('HCP', 'hp')])
        self.assertEqual(fagord.fund('Tre trumf og dobbeltton klør'), [('dobbeltton', 'doubleton')])
        self.assertEqual(fagord.fund('når fitten er fundet'), [('fitten', 'fittet')])
        self.assertEqual(fagord.fund('en fit i spar'), [('en fit', 'et fit')])
        self.assertEqual(fagord.fund('med en 8+ major-fit'), [('en 8+ major-fit', 'et fit')])
        self.assertEqual(fagord.fund('fittens farve'), [('fittens', 'fittet')])
        self.assertEqual(fagord.fund('12 hp, doubleton i klør, og fittet er fundet; et 4-3-fit'), [])

    def test_engelsk_tekst_taeller_ikke(self):
        side = '<td data-en="10+ HCP">10+ hp</td> T(`Din hånd: ${q.hp} hp`, `Your hand: ${q.hp} HCP`)'
        self.assertEqual(fagord.fund(fagord.dansk_side(side)), [])
        self.assertEqual(fagord.fund(fagord.dansk_json({'tekst': '10 hp', 'en': {'tekst': '10 HCP'}})), [])
        self.assertEqual(fagord.fund(fagord.dansk_python('tx("12 hp", "12 HCP")')), [])


class Ordlisten(unittest.TestCase):
    def test_ordlisten_har_bridgeordene(self):
        linjer = (ROD / 'tools/ordliste.txt').read_text(encoding='utf-8').splitlines()
        ord_ = {l.strip().lower() for l in linjer if l.strip() and not l.startswith('#')}
        for w in ('cuebid', 'sleminvit', 'Stayman', 'knibning'):
            self.assertIn(w.lower(), ord_)


if __name__ == '__main__':
    unittest.main()
