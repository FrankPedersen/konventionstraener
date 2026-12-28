"""Bygger de statiske kortsider kort/<id>.html og kort/sitemap.xml (SEO: hver konvention får sin egen adresse).

Kør fra repoets rod, efter python3 tools/build_konventionskort.py:
    python3 tools/byg_seo_kort.py            skriver kort/*.html, kort/sitemap.xml og kortenes poster i tools/topbjaelke-sider.json
    python3 tools/byg_seo_kort.py --tjek     skriver intet og fejler, hvis filerne ikke er, som de ville blive bygget nu
    python3 tools/byg_seo_kort.py --lastmod  tager <lastmod> med i sitemappen fra kortets sidste ændring i git (kræver et
                                             fuldt klon; uden tilvalget står der ingen lastmod, fordi Google kun bruger
                                             en lastmod, der er pålidelig)

Siden er viden/konventionskort.html med kortets titel, beskrivelse, canonical, JSON-LD (Article og BreadcrumbList; ikke
FAQPage, som Google ikke længere viser) og hele kortet som ren HTML i #kk-seo. Siden fjerner #kk-seo, når kortet er tegnet.
Titel, beskrivelse og JSON-LD kommer fra de samme funktioner som siden bruger, når kortet skiftes (seoMeta og jsonLd i
tools/konventionskort.src.html). Ret aldrig i kort/*.html direkte.
"""
import html, json, pathlib, re, subprocess, sys

HER = pathlib.Path(__file__).resolve().parent
ROD = HER.parent
DEL = 'konventionstraener/kort/'
SITE = 'https://www.kontraktbridge.dk/'
MAERKE = 'genereret'


def laes_kort():
    r = subprocess.run(['node', str(HER / 'kort_html.mjs')], check=True, capture_output=True, text=True, encoding='utf-8')
    return json.loads(r.stdout)


def attr(t):
    return html.escape(t, quote=True)


def side(skabelon, id, k):
    s = skabelon
    def sub(mønster, ny, antal=1):
        nonlocal s
        s, n = re.subn(mønster, lambda m: ny, s, count=antal, flags=re.S)
        assert n == 1, (id, mønster)
    # Siden fra skabelonen har selv og:-tags og billedet (konventionskort-shell.html); kortet skriver dem forfra
    s = re.sub(r'<meta (?:property="og:[^"]*"|name="twitter:[^"]*") content="[^"]*">\n', '', s)
    sub(r'<title>.*?</title>', f'<title>{html.escape(k["title"], quote=False)}</title>')
    sub(r'<link rel="canonical" href="[^"]*">', f'<link rel="canonical" href="{attr(k["url"])}">')
    sub(r'<meta name="description" content="[^"]*">',
        f'<meta name="description" content="{attr(k["beskrivelse"])}">\n'
        f'<meta property="og:type" content="article">\n<meta property="og:locale" content="da_DK">\n'
        f'<meta property="og:site_name" content="Kontraktbridge">\n'
        f'<meta property="og:title" content="{attr(k["title"])}">\n'
        f'<meta property="og:description" content="{attr(k["beskrivelse"])}">\n'
        f'<meta property="og:url" content="{attr(k["url"])}">\n'
        f'<meta property="og:image" content="https://www.kontraktbridge.dk/assets/og-kontraktbridge.png">\n'
        f'<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n'
        f'<meta property="og:image:alt" content="7NT-logoet og teksten Kontraktbridge: gratis bridgetræning">\n'
        f'<meta name="twitter:card" content="summary_large_image">\n'
        f'<script type="application/ld+json" id="kk-ld">{k["ld"].replace("</", "<\\/")}</script>')
    # Brødkrummen: Kontraktbridge / Konventionstræner / kortets navn (kortene findes kun på dansk, så ingen sprogknap)
    sub(r'data-side="Konventionskortet" data-side-en="Convention cards" data-sprog', f'data-side="{attr(k["navn"])}"')
    sub(r'<!-- Genereret af tools/build_konventionskort.py[^>]*-->', '<!-- Genereret af tools/byg_seo_kort.py (siden fra tools/konventionskort.src.html) – ret i kilden, ikke her. -->')
    traen = (f'<p><a class="traen" href="{attr(k["traen"])}">Træn denne konvention →</a></p>' if k['traen'] else '')
    seo = (f'<script>window.KK_ID={json.dumps(id)};</script>\n<div class="wrap"><div id="kk-seo" class="kk-seo">'
           f'<p><a href="../viden/konventionskort.html">← Alle konventionskort</a></p>{k["html"]}{traen}</div></div>')
    sub(r'<!--SEO-->', seo)
    return s


def lastmod(id):
    r = subprocess.run(['git', 'log', '-1', '--format=%cs', '--', f'data/kort/{id}.json'], cwd=ROD, capture_output=True, text=True)
    return r.stdout.strip()


def sitemap(alle, med_lastmod):
    ud = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for id in alle:
        lm = lastmod(id) if med_lastmod else ''
        ud.append(f'  <url><loc>{SITE}{DEL}{html.escape(id)}.html</loc>' + (f'<lastmod>{lm}</lastmod>' if lm else '') + '</url>')
    ud.append('</urlset>')
    return '\n'.join(ud) + '\n'


def sider_json(alle, kort):
    fil = HER / 'topbjaelke-sider.json'
    d = json.loads(fil.read_text(encoding='utf-8'))
    d['sider'] = [x for x in d['sider'] if not x.get(MAERKE)] + [
        {'sti': f'kort/{id}.html', 'sektion': 'konventionstraener', 'engelsk': False, 'gruppe': 'traenere',
         'punkt': 'konventionstraener', 'under': True, 'side': {'da': kort[id]['navn']}, MAERKE: True} for id in alle]
    # Samme linjeformat som resten af filen: én side pr. linje
    rod = {k: v for k, v in d.items() if k != 'sider'}
    ud = '{\n' + ''.join(f'  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False)},\n' for k, v in rod.items())
    ud += '  "sider": [\n' + ',\n'.join('    ' + json.dumps(x, ensure_ascii=False) for x in d['sider']) + '\n  ]\n}\n'
    return fil, ud


def med_csp(html_tekst, sti):
    # Content-Security-Policy og referrer som meta-tags (docs/specs/SPEC-sikkerhed-csp.md), samme regler som tools/csp.mjs
    r = subprocess.run(['node', str(HER / 'csp.mjs'), '--stdin', sti], input=html_tekst, check=True, capture_output=True, text=True, encoding='utf-8')
    return r.stdout


def main():
    tjek = '--tjek' in sys.argv
    if tjek:  # viden/konventionskort.html, som kortsiderne bygges af, skal selv svare til kilden
        subprocess.run([sys.executable, str(ROD / 'tools' / 'build_konventionskort.py'), '--tjek'], check=True)
    data = laes_kort()
    kort, alle = data['kort'], data['alle']
    skabelon = (ROD / 'viden' / 'konventionskort.html').read_text(encoding='utf-8')
    assert '<!--SEO-->' not in skabelon, 'viden/konventionskort.html skal bygges først (python3 tools/build_konventionskort.py)'
    # Skabelonen har ikke <!--SEO-->-mærket mere; sæt det ind igen foran oversigten
    # Overskriften i den lyse DOM er oversigtssidens h1; på kortsiderne er kortets navn eneste h1, og pladsen i shadow DOM viser teksten selv
    assert '<h1 slot="h1">Konventionskortet</h1>' in skabelon
    skabelon = skabelon.replace('<h1 slot="h1">Konventionskortet</h1>', '')
    skabelon = skabelon.replace('<nav class="kk-oversigt"', '<!--SEO-->\n<nav class="kk-oversigt"', 1)
    maal = {ROD / 'kort' / f'{id}.html': med_csp(side(skabelon, id, kort[id]), f'kort/{id}.html') for id in alle}
    maal[ROD / 'kort' / 'sitemap.xml'] = sitemap(alle, '--lastmod' in sys.argv)
    fil, ud = sider_json(alle, kort)
    maal[fil] = ud
    if tjek:
        daarligt = [str(f.relative_to(ROD)) for f, t in maal.items() if not f.exists() or f.read_text(encoding='utf-8') != t]
        ekstra = [f.name for f in (ROD / 'kort').glob('*.html') if f not in maal] if (ROD / 'kort').exists() else []
        if daarligt or ekstra:
            sys.exit('Ikke bygget nu: ' + ', '.join((daarligt + ['(ekstra) ' + e for e in ekstra])[:10]) + ' – kør python3 tools/byg_seo_kort.py')
        print(f'kortsiderne er, som de ville blive bygget nu ({len(alle)} sider)')
        return
    (ROD / 'kort').mkdir(exist_ok=True)
    for f in (ROD / 'kort').glob('*.html'):
        if f not in maal:
            f.unlink()
    for f, t in maal.items():
        f.write_text(t, encoding='utf-8', newline='\n')
    print(f'Bygget {len(alle)} kortsider i kort/, kort/sitemap.xml og poster i tools/topbjaelke-sider.json')


main()
