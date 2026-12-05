"""Accepttest for SPEC-mine-konventioner.md, punkt 1–7 og 9. Punkt 8 (siden i Chrome) køres med
node tools/tjek_mine_konventioner_side.mjs.

Kør fra repoets rod:  python3 tools/tjek_mine_konventioner.py

1. Formatet: data/mine-skabeloner/stayman.json og multi-2ru.json validerer, og de ti ugyldige filer
   tools/fixtures/mine/ugyldig-*.json afvises med netop deres kode (og en dansk og en engelsk fejltekst): én pr. fejltype
   (ugyldig-<kode>.json) og ugyldig-naeste-forloeb.json, hvor naeste peger på en situation, der findes, men hvis forløb
   ikke følger.
2. Evaluatoren mod puljerne: hver hånd i pools/stayman.json og i pools/multi-2ru.json (aabning og svar) får puljens
   correct.
3. Evaluatoren mod Python: 50.000 hænder med frøet 20261201 i hver af de fire situationer. Hvor klassifikatoren i
   dealer/stayman.py og dealer/multi_2ru.py giver en melding, giver skabelonen den samme; hvor den giver None, giver
   skabelonen "hul" eller "udenFor". Hænderne tjekkes også: 13 forskellige kort, samme frø giver samme hænder, og
   forudsætningen holder.
4. Huljægeren finder de kendte huller: Stayman-svarets huller er de ujævne hænder uden 4-farve i major inden for
   klassifikatorens grænser, og Multi-svarets er hænderne med to lige lange minorer, der begge opfylder 3♣/3♦-reglen.
   Andelene regnes i Python på de samme hænder. Multi-hullet er sjældent (ca. 0,01 %, omkring fem af 50.000 hænder), så
   det tjekkes også med konstruerede hænder.
5. Overlap og døde regler: tools/fixtures/mine/overlap.json giver de overlap og den døde regel (3NT), som Pythons egen
   optælling giver, med samme andele.
6. Systemet: tools/fixtures/mine/stayman-54.json (Stayman uden "uden for 5+ i major") og egen-transfer.json (som
   transferkortet) lægger svaret på 1NT sammen; en hånd med 5♠, 4♥ og 8+ hp passer til både 2♣ og 2♥, overlappet
   nævner begge konventioners navn, den øverste konvention vinder, og når rækkefølgen byttes om, vinder den anden.
   Skabelonen stayman.json med egen-transfer.json viser, at 5+ i major ikke længere er uden for.
7. Hulklasserne og ydelsen: den største hulklasse i Stayman-svaret og dens andel er som i Python, og 50.000 hænder i
   Multi-svaret tager under 2 s i Node.
9. Det eksisterende er uændret: tjek_konventionskort.py, tjek_fagord.py, tjek_bydeform.py, tjek_sprog.py og
   tjek_sidefod.mjs (med mine-konventioner.html i SIDER) er grønne, og pools/, dealer/, data/kort/ og traener.html er
   som i tagget v-foer-mine-konventioner.

Punkt 1–3 tjekker også skabelonerne med testens egen læsning af regelsproget (Python), så en fejl i skabelonerne kan
skelnes fra en fejl i JS. Punkt 4–7 regner uafhængigt i Python: punkt 4 og 7 ud fra klassifikatorernes grænser, punkt
5 og 6 med testens egen læsning af regelsproget.

Kontrakten med modulerne i assets/mine/ (ES-moduler, der også kører i Node; tools/tjek_mine_konventioner.mjs kalder
dem):
  format.js     valider(objekt) → liste med fejl { kode, da, en }; tom, når objektet er gyldigt. Gælder minekonv/1 (en
                konvention) og minsystem/1 (et system: { skabelon, id, navn, konventioner: [id, …] }). Koderne for
                specens ni fejltyper: skabelon, id, melding, ikke-hoejere, samme-melding, ukendt-led, graenser, naeste
                og uden-spoergsmaal. naeste er også fejl, når situationens forløb ikke er det forrige forløb, hvor "?" er
                erstattet af reglens melding, med Dig og Makker byttet om, en melding fra Modstander og en ny "?".
  regler.js     evaluer(situation, haand) → { udfald, bud, regel }. udfald er "forudsaetning" (forudsætningen holder
                ikke), "udenFor", "melding" (bud og regel = den første regel, der passer, og dens indeks) eller "hul".
                Uden for prøves før reglerne: en hånd, der er uden for, får ingen melding, selv om en regel passer.
                forudsaetning: null holder altid, udenFor: null rammer ingen hånd, og en regel med hvis: null passer
                ingen hånd (en konvention kopieret fra et kort giver 100 % huller).
  haender.js    delHaender({ froe, antal, forudsaetning, maksForsoeg = 1000000 }) → { haender, forsoeg, graenseNaaet }
                med mulberry32. En hånd er { S, H, D, C } med valørerne 2–14 som i puljerne.
  huljaeger.js  afproev(konvention, { froe, antal }) og afproevSystem(system, konventioner, { froe, antal }) →
                { froe, situationer: [resultat, …] }; begge må returnere et løfte. Hver situation deles med
                delHaender({ froe, antal, forudsaetning: situationens forudsaetning }). Resultatet pr. situation:
                  id, auction, antal (hænder), forsoeg, graenseNaaet,
                  daekning { melding, hul, udenFor } (andele af antal),
                  regler [{ konvention (id), bud, viser, andel, doed, tagesAf: [indeks på reglerne over den, der
                          tager dens hænder] }],
                  overlap [{ regler: [i, j] med i < j, vinder: i, andel, eksempel, konventioner: [navn i, navn j] }]
                          for hvert par regler, der begge passer til en hånd, som ikke er uden for,
                  hulklasser: højst fem { hp: [min, max eller null], moenster: "5-4-3-1", lange: { farve: længde for
                          farverne med 4+ kort }, tekst, andel, eksempel }, største først, og hulAndre: resten.
                Alle andele er af alle situationens hænder. I et system lægges situationer med samme auction sammen:
                reglerne står i systemets rækkefølge, situationen har konventioner: [id, …], hver konventions udenFor
                gælder kun dens egne regler, og en hånd uden melding, som er uden for i alle konventionerne, tæller
                under udenFor ("uden for dit system").
"""
import itertools
import json
import os
import pathlib
import random
import re
import subprocess
import sys
from collections import Counter

sys.stdout.reconfigure(encoding='utf-8')
ROD = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROD))

from dealer import multi_2ru as d_multi  # noqa: E402
from dealer import stayman as d_stayman  # noqa: E402

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from uden_bjaelke import uden_bjaelke  # noqa: E402

TAG = 'v-foer-mine-konventioner'
SKABELONER = ROD / 'data' / 'mine-skabeloner'
FIXTURES = ROD / 'tools' / 'fixtures' / 'mine'
MINE = ROD / 'assets' / 'mine'
MODULER = ('format.js', 'regler.js', 'haender.js', 'huljaeger.js')
FROE = 20261201
ANTAL = 50_000
MAKS = 1_000_000
TID_MS = 2000
KODER = ['skabelon', 'id', 'melding', 'ikke-hoejere', 'samme-melding', 'ukendt-led', 'graenser', 'naeste',
         'uden-spoergsmaal']
# (filnavn uden .json, den forventede kode): én fil pr. fejltype og en for naeste, hvis forløb ikke følger (punkt 7)
UGYLDIGE = [(f'ugyldig-{k}', k) for k in KODER] + [('ugyldig-naeste-forloeb', 'naeste')]
MAKKERBYT = {'Dig': 'Makker', 'Makker': 'Dig'}
SVAR_1NT = [['Makker', '1NT'], ['Modstander', 'Pas'], ['Dig', '?']]
FREDET = ['pools', 'dealer', 'data/kort', 'traener.html']

SUITS = ['S', 'H', 'D', 'C']
SYM = {'S': '♠', 'H': '♥', 'D': '♦', 'C': '♣'}
HP = {14: 4, 13: 3, 12: 2, 11: 1}
KORT_SP = {0: 5, 1: 3, 2: 1}
JAEVN = ([3, 3, 3, 4], [2, 3, 4, 4], [2, 3, 3, 5])  # 4-3-3-3, 4-4-3-2 og 5-3-3-2
HP_BAAND = [(0, 4), (5, 7), (8, 10), (11, 12), (13, 15), (16, 18), (19, None)]
TEGN = {14: 'E', 13: 'K', 12: 'D', 11: 'B', 10: 'T'}
VAERDI = {'E': 14, 'K': 13, 'D': 12, 'B': 11, 'T': 10}


class IkkeBygget(Exception):
    pass


def laes(sti):
    return json.loads(pathlib.Path(sti).read_text(encoding='utf-8'))


def stayman():
    return laes(SKABELONER / 'stayman.json')


def multi():
    return laes(SKABELONER / 'multi-2ru.json')


def sit(konvention, sid):
    return next(s for s in konvention['situationer'] if s['id'] == sid)


# ---------- Hænderne ----------

class Haand:
    """En hånd med de tal, regelsproget bruger."""
    __slots__ = ('h', 'L', 'hp', 'sp', 'esser', 'kontroller', 'jaevn')

    def __init__(self, h):
        self.h = h
        self.L = {f: len(h[f]) for f in SUITS}
        self.hp = sum(HP.get(r, 0) for f in SUITS for r in h[f])
        self.sp = self.hp + sum(KORT_SP.get(n, 0) for n in self.L.values())
        self.esser = sum(14 in h[f] for f in SUITS)
        self.kontroller = sum(2 * (14 in h[f]) + (13 in h[f]) for f in SUITS)
        self.jaevn = sorted(self.L.values()) in JAEVN


def fra_tekst(t):
    return {f: sorted((VAERDI.get(c) or int(c) for c in x), reverse=True) for f, x in zip(SUITS, t.split('.'))}


def til_tekst(h):
    return '.'.join(''.join(TEGN.get(v, str(v)) for v in sorted(h[f], reverse=True)) for f in SUITS)


def vis(h):
    return ' '.join(SYM[f] + (''.join(TEGN.get(v, str(v)) for v in sorted(h[f], reverse=True)) or '–') for f in SUITS)


def py_haender(froe, antal, filt=None, hp_graense=None):
    """Pythons egne tilfældige hænder (punkt 1–3's tjek af skabelonerne), uafhængigt af haender.js."""
    rng = random.Random(froe)
    daek = list(range(52))
    ud, forsoeg = [], 0
    while len(ud) < antal and forsoeg < MAKS:
        forsoeg += 1
        k = rng.sample(daek, 13)
        if hp_graense and not hp_graense[0] <= sum(HP.get(c % 13 + 2, 0) for c in k) <= hp_graense[1]:
            continue
        h = {f: [] for f in SUITS}
        for c in sorted(k, reverse=True):
            h[SUITS[c // 13]].append(c % 13 + 2)
        x = Haand(h)
        if filt is None or filt(x):
            ud.append(x)
    return ud


def toppe(x, f, af):
    return sum(1 for r in x.h[f] if r > 14 - af)


# ---------- Regelsproget, læst af testen selv ----------

def i_graense(v, g):
    lo, hi = g
    return (lo is None or v >= lo) and (hi is None or v <= hi)


KORTNAVN = {'E': 14, 'K': 13, 'D': 12, 'B': 11, 'T': 10, '10': 10}


def opfylder(g, x):
    for k, v in g.items():
        if k in ('hp', 'sp', 'esser', 'kontroller'):
            ok = i_graense(getattr(x, k), v)
        elif k in SUITS:
            ok = i_graense(x.L[k], v)
        elif k == 'jaevn':
            ok = x.jaevn == v
        elif k == 'honnoer':
            ok = all(KORTNAVN[c] in x.h[v['farve']] for c in v['kort'])
        elif k == 'toppe':
            ok = toppe(x, v['farve'], v['af']) >= v['min']
        elif k == 'stop':
            s = x.h[v['farve']]
            ok = 14 in s or (13 in s and len(s) >= 2) or (12 in s and len(s) >= 3) or (11 in s and len(s) >= 4)
        elif k == 'enAf':
            ok = any(i_graense(x.L[f], v['laengde']) for f in v['farver'])
        elif k == 'laengere':
            a, b = x.L[v['farve']], x.L[v['end']]
            ok = a > b or (bool(v.get('lige')) and a == b)
        elif k == 'enten':
            ok = any(opfylder(gg, x) for gg in v)
        elif k == 'ikke':
            ok = not opfylder(v, x)
        else:
            raise ValueError(f'ukendt led {k}')
        if not ok:
            return False
    return True


def uden_for(s, x):
    return s.get('udenFor') is not None and opfylder(s['udenFor'], x)


def passer(r, x):
    return r.get('hvis') is not None and opfylder(r['hvis'], x)


def py_evaluer(s, x):
    if s.get('forudsaetning') is not None and not opfylder(s['forudsaetning'], x):
        return ('forudsaetning', None)
    if uden_for(s, x):
        return ('udenFor', None)
    for r in s['regler']:
        if passer(r, x):
            return ('melding', r['bud'])
    return ('hul', None)


STRAIN = ['♣', '♦', '♥', '♠', 'NT']
LEDD = {'hp', 'sp', 'S', 'H', 'D', 'C', 'esser', 'kontroller', 'jaevn', 'honnoer', 'toppe', 'stop', 'enAf',
        'laengere', 'enten', 'ikke'}
GRAENSE_LEDD = {'hp', 'sp', 'S', 'H', 'D', 'C', 'esser', 'kontroller'}


def rang(bud):
    """(trin, benævnelse) for et lovligt farvebud, 'P' for pas, dobling og redobling, None for et ulovligt bud."""
    if bud in ('Pas', 'X', 'XX'):
        return 'P'
    m = re.fullmatch(r'([1-7])(♣|♦|♥|♠|NT)', bud or '')
    return (int(m.group(1)), STRAIN.index(m.group(2))) if m else None


def foelger(fra, bud, til):
    """naeste (Meldetræet): til er fra, hvor "?" er erstattet af bud, med Dig og Makker byttet om, efterfulgt af en
    melding fra Modstander og en ny "?"."""
    if not fra or len(til) != len(fra) + 2:
        return False
    byt = lambda p: MAKKERBYT.get(p, p)  # noqa: E731
    forventet = [[byt(p), m] for p, m in fra[:-1]] + [[byt(fra[-1][0]), bud]]
    return (list(map(list, til[:len(fra)])) == forventet and til[len(fra)][0] == 'Modstander'
            and rang(til[len(fra)][1]) is not None and list(til[-1]) == [fra[-1][0], '?'])


def tjek_gruppe(g, koder):
    if g is None:
        return
    if not isinstance(g, dict):
        koder.add('ukendt-led')
        return
    for k, v in g.items():
        if k not in LEDD:
            koder.add('ukendt-led')
        elif k in GRAENSE_LEDD and v[0] is not None and v[1] is not None and v[0] > v[1]:
            koder.add('graenser')
        elif k == 'enAf' and v['laengde'][0] is not None and v['laengde'][1] is not None and v['laengde'][0] > v['laengde'][1]:
            koder.add('graenser')
        elif k == 'enten':
            for gg in v:
                tjek_gruppe(gg, koder)
        elif k == 'ikke':
            tjek_gruppe(v, koder)


def py_valider(k):
    """Testens egen validering: koderne, en fil giver. Bruges til at tjekke fixtures og skabeloner."""
    koder = set()
    if k.get('skabelon') != 'minekonv/1':
        koder.add('skabelon')
    sids = [s.get('id') for s in k.get('situationer', [])]
    efter_id = {s.get('id'): s for s in k.get('situationer', [])}
    if not k.get('id') or not all(sids) or len(set(sids)) != len(sids):
        koder.add('id')
    for s in k.get('situationer', []):
        auc = s.get('auction') or []
        if not auc or auc[-1][1] != '?':
            koder.add('uden-spoergsmaal')
        sidste = None
        for _, m in (auc[:-1] if auc and auc[-1][1] == '?' else auc):
            r = rang(m)
            if r is None:
                koder.add('melding')
            elif r != 'P':
                if sidste and r <= sidste:
                    koder.add('ikke-hoejere')
                sidste = r
        set_ = set()
        for regel in s.get('regler', []):
            r = rang(regel.get('bud'))
            if r is None:
                koder.add('melding')
            elif r != 'P' and sidste and r <= sidste:
                koder.add('ikke-hoejere')
            if regel.get('bud') in set_:
                koder.add('samme-melding')
            set_.add(regel.get('bud'))
            tjek_gruppe(regel.get('hvis'), koder)
            n = regel.get('naeste')
            if n is not None and (n not in efter_id or not foelger(auc, regel.get('bud'), efter_id[n].get('auction') or [])):
                koder.add('naeste')
        tjek_gruppe(s.get('forudsaetning'), koder)
        tjek_gruppe(s.get('udenFor'), koder)
    return koder


# ---------- Pythons egen optælling (punkt 5–7) ----------

def hulklasse(x):
    baand = next(b for b in HP_BAAND if i_graense(x.hp, b))
    moenster = '-'.join(str(n) for n in sorted(x.L.values(), reverse=True))
    lange = tuple(sorted((f, n) for f, n in x.L.items() if n >= 4))
    return (baand, moenster, lange)


def js_hulklasse(k):
    return (tuple(k['hp']), k['moenster'], tuple(sorted(k['lange'].items())))


def analyse(dele, xs):
    """dele: [(navn, id, situation)] i systemets rækkefølge. Tæller som huljægeren efter kontrakten i toppen."""
    regler, start = [], []
    for navn, kid, s in dele:
        start.append(len(regler))
        regler += [(kid, navn, r) for r in s['regler']]
    n = len(xs)
    vinder = [0] * len(regler)
    taget = [Counter() for _ in regler]
    par = Counter()
    eksempel = {}
    mel = hul = uden = 0
    klasser = Counter()
    for x in xs:
        passede, uden_alle = [], True
        for d, (_, _, s) in enumerate(dele):
            if uden_for(s, x):
                continue
            uden_alle = False
            passede += [start[d] + i for i, r in enumerate(s['regler']) if passer(r, x)]
        if passede:
            mel += 1
            vinder[passede[0]] += 1
            for j in passede[1:]:
                taget[j][passede[0]] += 1
            for p in itertools.combinations(passede, 2):
                par[p] += 1
                eksempel.setdefault(p, x)
        elif uden_alle:
            uden += 1
        else:
            hul += 1
            klasser[hulklasse(x)] += 1
    return {
        'n': n, 'daekning': {'melding': mel / n, 'hul': hul / n, 'udenFor': uden / n},
        'regler': [{'konvention': kid, 'navn': navn, 'bud': r['bud'], 'andel': vinder[i] / n, 'doed': vinder[i] == 0,
                    'tagesAf': sorted(taget[i]) if vinder[i] == 0 else None} for i, (kid, navn, r) in enumerate(regler)],
        'overlap': {p: c / n for p, c in par.items()},
        'klasser': klasser,
    }


def ens(a, b):
    return isinstance(a, (int, float)) and abs(a - b) < 1e-9


def sammenlign(js, py, hvor):
    """Dækning, regler og overlap fra huljægeren mod Pythons optælling på de samme hænder."""
    fejl = []
    if js.get('antal') != py['n']:
        fejl.append(f'{hvor}: antal {js.get("antal")}, Python {py["n"]}')
    for k in ('melding', 'hul', 'udenFor'):
        if not ens(js['daekning'].get(k), py['daekning'][k]):
            fejl.append(f'{hvor}: daekning.{k} {js["daekning"].get(k)}, Python {py["daekning"][k]}')
    jr = js['regler']
    if [(r.get('konvention'), r['bud']) for r in jr] != [(r['konvention'], r['bud']) for r in py['regler']]:
        fejl.append(f'{hvor}: reglerne er {[(r.get("konvention"), r["bud"]) for r in jr]}, '
                    f'ventet {[(r["konvention"], r["bud"]) for r in py["regler"]]}')
        return fejl
    for i, (a, b) in enumerate(zip(jr, py['regler'])):
        if not ens(a.get('andel'), b['andel']):
            fejl.append(f'{hvor}: {b["bud"]} ({b["navn"]}) andel {a.get("andel")}, Python {b["andel"]}')
        if bool(a.get('doed')) != b['doed']:
            fejl.append(f'{hvor}: {b["bud"]} ({b["navn"]}) doed {a.get("doed")}, Python {b["doed"]}')
        if b['doed'] and sorted(a.get('tagesAf') or []) != b['tagesAf']:
            fejl.append(f'{hvor}: {b["bud"]} ({b["navn"]}) tagesAf {a.get("tagesAf")}, Python {b["tagesAf"]}')
    jo = {}
    for o in js.get('overlap', []):
        i, j = o['regler']
        jo[(i, j)] = o
        if o.get('vinder') != min(i, j):
            fejl.append(f'{hvor}: overlap {jr[i]["bud"]}/{jr[j]["bud"]} har vinder {o.get("vinder")}, ventet {min(i, j)}')
        navne = [py['regler'][i]['navn'], py['regler'][j]['navn']]
        if o.get('konventioner') != navne:
            fejl.append(f'{hvor}: overlap {jr[i]["bud"]}/{jr[j]["bud"]} nævner {o.get("konventioner")}, ventet {navne}')
        if (i, j) not in py['overlap']:
            fejl.append(f'{hvor}: overlap {jr[i]["bud"]}/{jr[j]["bud"]} findes ikke i Pythons optælling')
        elif not ens(o.get('andel'), py['overlap'][(i, j)]):
            fejl.append(f'{hvor}: overlap {jr[i]["bud"]}/{jr[j]["bud"]} andel {o.get("andel")}, '
                        f'Python {py["overlap"][(i, j)]}')
    for (i, j) in py['overlap']:
        if (i, j) not in jo:
            fejl.append(f'{hvor}: overlappet {py["regler"][i]["bud"]}/{py["regler"][j]["bud"]} mangler')
    return fejl


def tjek_eksempler(js, dele, hvor):
    """Hvert overlaps eksempel passer til begge regler."""
    regler = [(s, r) for _, _, s in dele for r in s['regler']]
    fejl = []
    for o in js.get('overlap', []):
        i, j = o['regler']
        e = o.get('eksempel')
        if not e:
            fejl.append(f'{hvor}: overlap {regler[i][1]["bud"]}/{regler[j][1]["bud"]} har intet eksempel')
            continue
        x = Haand(e)
        if not all(passer(r, x) and not uden_for(s, x) for s, r in (regler[i], regler[j])):
            fejl.append(f'{hvor}: eksemplet {vis(e)} passer ikke til både {regler[i][1]["bud"]} og {regler[j][1]["bud"]}')
    return fejl


# ---------- Node ----------

_cache = {}


def node(opgaver):
    mangler = [f for f in MODULER if not (MINE / f).exists()]
    if mangler:
        raise IkkeBygget(f'assets/mine/ mangler {", ".join(mangler)} (ikke bygget)')
    r = subprocess.run(['node', 'tools/tjek_mine_konventioner.mjs'], cwd=ROD, input=json.dumps(opgaver, ensure_ascii=False),
                       capture_output=True, text=True, encoding='utf-8')
    if r.returncode:
        raise RuntimeError('tools/tjek_mine_konventioner.mjs fejlede:\n' + r.stderr.strip()[-1500:])
    return json.loads(r.stdout)


def js_del(forudsaetning=None, froe=FROE, antal=ANTAL):
    noegle = ('del', json.dumps(forudsaetning), froe, antal)
    if noegle not in _cache:
        _cache[noegle] = node([{'op': 'del', 'froe': froe, 'antal': antal, 'forudsaetning': forudsaetning}])[0]
    return _cache[noegle]


def js_xs():
    """Huljægerens hænder for en situation uden forudsætning, som Haand."""
    if 'xs' not in _cache:
        _cache['xs'] = [Haand(fra_tekst(t)) for t in js_del()['haender']]
    return _cache['xs']


def js_afproev(konvention):
    noegle = ('afproev', konvention['id'])
    if noegle not in _cache:
        _cache[noegle] = node([{'op': 'afproev', 'konvention': konvention, 'froe': FROE, 'antal': ANTAL}])[0]
    return _cache[noegle]


def resultat(res, sid=None, auction=None):
    for s in res['situationer']:
        if (sid is not None and s.get('id') == sid) or (auction is not None and s.get('auction') == auction):
            return s
    raise KeyError(f'situationen {sid or auction} findes ikke i huljægerens resultat')


# ---------- Klassifikatorerne ----------

def klassifikatorer():
    return {('egen-stayman', 'svar'): d_stayman.classify_first, ('egen-stayman', 'aabner'): d_stayman.classify_opener,
            ('egen-multi-2ru', 'aabning'): d_multi.aabning, ('egen-multi-2ru', 'svar'): d_multi.svar}


def klassificer(fn, x):
    r = fn(x.h, x.hp)
    return r[0] if r else None


def forudsaetning_aabner(x):
    """Åbner har meldt 1NT: 15–17 hp og jævn (dealer/stayman.py, classify_opener)."""
    return 15 <= x.hp <= 17 and x.jaevn


def stayman_inden(x):
    """Klassifikatorens grænser for svaret på 1NT (første linje i classify_first)."""
    L = x.L
    return L['S'] <= 4 and L['H'] <= 4 and L['D'] <= 5 and L['C'] <= 5 and x.hp <= 15 and min(L.values()) > 0


def stayman_hul(x):
    return stayman_inden(x) and not x.jaevn and x.L['S'] < 4 and x.L['H'] < 4


def multi_minor(x, m):
    """3♣/3♦-reglen (EGEN_MINOR i dealer/multi_2ru.py): 6+ i minoren, 2 af de 3 øverste, 13+ hp, ikke 3+ i begge majorer."""
    return x.L[m] >= 6 and toppe(x, m, 3) >= 2 and x.hp >= 13 and not (x.L['H'] >= 3 and x.L['S'] >= 3)


def multi_hul(x):
    return x.L['C'] == x.L['D'] and multi_minor(x, 'C') and multi_minor(x, 'D')


# Konstruerede svarhænder efter Multi 2♦ omkring hullet (spar.hjerter.ruder.klør)
MULTI_KONSTRUEREDE = [
    ('7..EK5432.EK5432', None),       # 6-6 i minorerne, begge gode, 14 hp: hul
    ('E..EK5432.EKD432', None),       # det samme med 20 hp: hul, ikke 2NT
    ('..EK5432.EKD5432', '3♣'),       # 7 klør og 6 ruder, begge gode: den længste
    ('E..EK5432.KB5432', '3♦'),       # kun ruderne er gode
    ('7..EK5432.KD5432', '2♥'),       # begge gode, men 12 hp: resten
]


# ---------- Punkterne ----------

def punkt1(fejl):
    filer = {'skabelon stayman.json': stayman(), 'skabelon multi-2ru.json': multi(),
             'fixture overlap.json': laes(FIXTURES / 'overlap.json'),
             'fixture stayman-54.json': laes(FIXTURES / 'stayman-54.json'),
             'fixture egen-transfer.json': laes(FIXTURES / 'egen-transfer.json')}
    ugyldige = {fil: (kode, laes(FIXTURES / f'{fil}.json')) for fil, kode in UGYLDIGE}
    for navn, k in filer.items():
        if py_valider(k):
            fejl.append(f'{navn}: testens egen validering giver {sorted(py_valider(k))}')
    for fil, (kode, k) in ugyldige.items():
        if py_valider(k) != {kode}:
            fejl.append(f'{fil}.json: testens egen validering giver {sorted(py_valider(k))}, ventet [{kode!r}]')
    if sit(filer['skabelon stayman.json'], 'svar')['regler'][1].get('naeste') != 'aabner':
        fejl.append('stayman.json: 2♣ skal pege på åbners svar med naeste (Franks valg, punkt 7)')
    if {s['id'] for s in filer['skabelon stayman.json']['situationer']} != {'svar', 'aabner'}:
        fejl.append('stayman.json skal have situationerne svar og aabner')
    if {s['id'] for s in filer['skabelon multi-2ru.json']['situationer']} != {'aabning', 'svar'}:
        fejl.append('multi-2ru.json skal have situationerne aabning og svar')
    system = {'skabelon': 'minsystem/1', 'id': 'test-system', 'navn': 'Stayman og Transfer',
              'konventioner': ['egen-stayman-54', 'egen-transfer']}
    svar = node([{'op': 'valider', 'objekt': k} for k in [*filer.values(), system, *(k for _, k in ugyldige.values())]])
    for navn, s in zip([*filer, 'systemet'], svar):
        if s:
            fejl.append(f'{navn} afvises: {[e.get("kode") for e in s]}')
    for (fil, (kode, _)), s in zip(ugyldige.items(), svar[len(filer) + 1:]):
        koder = {e.get('kode') for e in s}
        if koder != {kode}:
            fejl.append(f'{fil}.json giver {sorted(map(str, koder)) or "ingen fejl"}, ventet [{kode!r}]')
        for e in s:
            if not (isinstance(e.get('da'), str) and e['da'].strip() and isinstance(e.get('en'), str) and e['en'].strip()
                    and e['da'] != e['en']):
                fejl.append(f'{fil}.json: fejlen {e} mangler en dansk og en engelsk tekst')
    return fejl


def punkt2(fejl):
    opgaver, steder = [], []
    for pulje, k, ids in (('stayman', stayman(), None), ('multi-2ru', multi(), {'aabning', 'svar'})):
        p = laes(ROD / 'pools' / f'{pulje}.json')
        efter_forloeb = {json.dumps(s['auction'][:-1], ensure_ascii=False): s for s in k['situationer']}
        for psid, ps in p['situations'].items():
            if ids and psid not in ids:
                continue
            s = efter_forloeb.get(json.dumps(ps['auction'], ensure_ascii=False))
            if s is None:
                fejl.append(f'pools/{pulje}.json {psid}: ingen situation i skabelonen har meldeforløbet {ps["auction"]}')
                continue
            haender = [h for h in p['hands'] if h['situation'] == psid]
            if not haender:
                fejl.append(f'pools/{pulje}.json {psid}: ingen hænder')
            for h in haender:
                u, b = py_evaluer(s, Haand(h['hand']))
                if (u, b) != ('melding', h['correct']):
                    fejl.append(f'skabelonen {k["id"]} {s["id"]}: {vis(h["hand"])} giver {b or u}, puljen {h["correct"]}')
            opgaver.append({'op': 'evaluer', 'konvention': k, 'situation': s['id'],
                            'haender': [til_tekst(h['hand']) for h in haender]})
            steder.append((k['id'], s['id'], haender))
    for (kid, sid, haender), svar in zip(steder, node(opgaver)):
        for h, (u, b, _) in zip(haender, svar):
            if (u, b) != ('melding', h['correct']):
                fejl.append(f'evaluer {kid} {sid}: {vis(h["hand"])} giver {b or u}, puljen {h["correct"]}')
    return fejl


def sammenlign_klassifikator(fn, xs, udfald, hvor):
    """udfald: [(udfald, bud)] for hænderne xs. Returnerer fejl (højst fem eksempler) og antal hænder."""
    fejl, n = [], 0
    for x, (u, b) in zip(xs, udfald):
        k = klassificer(fn, x)
        rigtig = (u == 'melding' and b == k) if k else u in ('hul', 'udenFor')
        if not rigtig:
            n += 1
            if n <= 5:
                fejl.append(f'{hvor}: {vis(x.h)} ({x.hp} hp) giver {b or u}, klassifikatoren {k}')
    if n > 5:
        fejl.append(f'{hvor}: … {n} hænder i alt')
    return fejl


def punkt3(fejl):
    kl = klassifikatorer()
    konv = {'egen-stayman': stayman(), 'egen-multi-2ru': multi()}
    # a) skabelonerne, læst af testen, på Pythons egne hænder
    alle = py_haender(FROE, ANTAL)
    aabner = py_haender(FROE, ANTAL, forudsaetning_aabner, (15, 17))
    for (kid, sid), fn in kl.items():
        xs = aabner if sid == 'aabner' else alle
        s = sit(konv[kid], sid)
        fejl += sammenlign_klassifikator(fn, xs, [py_evaluer(s, x) for x in xs], f'skabelonen {kid} {sid}')
    # b) hænderne fra haender.js
    d = js_del()
    hs = [fra_tekst(t) for t in d['haender']]
    if len(hs) != ANTAL or d['graenseNaaet'] or d['forsoeg'] != ANTAL:
        fejl.append(f'delHaender uden forudsætning: {len(hs)} hænder, {d["forsoeg"]} forsøg, graenseNaaet {d["graenseNaaet"]}')
    forkerte = [t for t, h in zip(d['haender'], hs)
                if sum(len(h[f]) for f in SUITS) != 13 or any(len(set(h[f])) != len(h[f]) or not set(h[f]) <= set(range(2, 15)) for f in SUITS)]
    if forkerte:
        fejl.append(f'delHaender: {len(forkerte)} hænder har ikke 13 forskellige kort, fx {forkerte[0]}')
    if len(set(d['haender'])) < ANTAL - 10:
        fejl.append(f'delHaender: kun {len(set(d["haender"]))} forskellige hænder')
    xs = js_xs()
    snit = sum(x.hp for x in xs) / max(len(xs), 1)
    if not 9.9 <= snit <= 10.1:
        fejl.append(f'delHaender: gennemsnittet er {snit:.3f} hp, ventet 10')
    hyppighed = Counter((f, v) for x in xs for f in SUITS for v in x.h[f])
    skaeve = [(f, v, c / len(xs)) for (f, v), c in hyppighed.items() if abs(c / len(xs) - 0.25) > 0.01]
    if len(hyppighed) != 52 or skaeve:
        fejl.append(f'delHaender: kortene er ikke ligeligt fordelt ({len(hyppighed)} kort, skæve: {skaeve[:3]})')
    a, b, c = node([{'op': 'del', 'froe': FROE, 'antal': 1000}, {'op': 'del', 'froe': FROE, 'antal': 1000},
                    {'op': 'del', 'froe': FROE + 1, 'antal': 1000}])
    if a['haender'] != b['haender']:
        fejl.append('delHaender: samme frø giver forskellige hænder')
    if a['haender'] == c['haender']:
        fejl.append('delHaender: frøet ændrer ikke hænderne')
    # c) evaluatoren på de fire situationer
    opgaver = [{'op': 'del_evaluer', 'konvention': konv[kid], 'situation': sid, 'froe': FROE, 'antal': ANTAL}
               for kid, sid in kl]
    for ((kid, sid), fn), r in zip(kl.items(), node(opgaver)):
        xs = [Haand(fra_tekst(t)) for t in r['haender']]
        hvor = f'evaluer {kid} {sid}'
        if len(xs) < ANTAL and not (r['graenseNaaet'] and r['forsoeg'] == MAKS):
            fejl.append(f'{hvor}: {len(xs)} hænder efter {r["forsoeg"]} forsøg uden at grænsen er nået')
        if len(xs) == ANTAL and r['graenseNaaet']:
            fejl.append(f'{hvor}: graenseNaaet, men alle {ANTAL} hænder er delt')
        if sid == 'aabner':
            uden = [x for x in xs if not forudsaetning_aabner(x)]
            if uden:
                fejl.append(f'{hvor}: {len(uden)} hænder opfylder ikke forudsætningen, fx {vis(uden[0].h)}')
        fejl += sammenlign_klassifikator(fn, xs, [(u, b) for u, b, _ in r['svar']], hvor)
    return fejl


def punkt4(fejl):
    xs = js_xs()
    n = len(xs)
    # Pythons tal ud fra klassifikatorernes grænser, tjekket mod klassifikatorerne
    s_hul = sum(map(stayman_hul, xs))
    s_uden = sum(not stayman_inden(x) for x in xs)
    m_hul = sum(map(multi_hul, xs))
    for x in xs:
        if (klassificer(d_stayman.classify_first, x) is None) != (stayman_hul(x) or not stayman_inden(x)):
            fejl.append(f'testens Stayman-grænser passer ikke med klassifikatoren: {vis(x.h)}')
            break
        if (klassificer(d_multi.svar, x) is None) != multi_hul(x):
            fejl.append(f'testens Multi-hul passer ikke med klassifikatoren: {vis(x.h)}')
            break
    for til, ventet in MULTI_KONSTRUEREDE:
        x = Haand(fra_tekst(til))
        if klassificer(d_multi.svar, x) != ventet or multi_hul(x) != (ventet is None):
            fejl.append(f'konstrueret Multi-hånd {til}: klassifikatoren giver {klassificer(d_multi.svar, x)}, ventet {ventet}')
    for kid, sid, hul, uden in (('egen-stayman', 'svar', s_hul, s_uden), ('egen-multi-2ru', 'svar', m_hul, 0)):
        konv = stayman() if kid == 'egen-stayman' else multi()
        res = js_afproev(konv)
        r = resultat(res, sid)
        hvor = f'huljægeren {kid} {sid}'
        if res.get('froe') != FROE or r.get('antal') != n or r.get('graenseNaaet'):
            fejl.append(f'{hvor}: froe {res.get("froe")}, antal {r.get("antal")}, graenseNaaet {r.get("graenseNaaet")}')
        for k, v in (('hul', hul / n), ('udenFor', uden / n), ('melding', 1 - (hul + uden) / n)):
            if not ens(r['daekning'].get(k), v):
                fejl.append(f'{hvor}: daekning.{k} {r["daekning"].get(k)}, Python {v} ({k})')
    # aabner: forudsætningen er snæver (ca. 4,9 % af hænderne), så grænsen på 1.000.000 forsøg kan nås
    d = js_del(sit(stayman(), 'aabner')['forudsaetning'])
    r = resultat(js_afproev(stayman()), 'aabner')
    if (r.get('antal'), r.get('forsoeg'), bool(r.get('graenseNaaet'))) != (len(d['haender']), d['forsoeg'], d['graenseNaaet']):
        fejl.append(f'huljægeren egen-stayman aabner: antal {r.get("antal")}, forsoeg {r.get("forsoeg")}, graenseNaaet '
                    f'{r.get("graenseNaaet")}; delHaender giver {len(d["haender"])}, {d["forsoeg"]}, {d["graenseNaaet"]}')
    # konstruerede hænder omkring Multi-hullet
    svar = node([{'op': 'evaluer', 'konvention': multi(), 'situation': 'svar', 'haender': [t for t, _ in MULTI_KONSTRUEREDE]}])[0]
    for (til, ventet), (u, b, _) in zip(MULTI_KONSTRUEREDE, svar):
        if (u, b) != (('hul', None) if ventet is None else ('melding', ventet)):
            fejl.append(f'evaluer egen-multi-2ru svar: {til} giver {b or u}, ventet {ventet or "hul"}')
    return fejl


def punkt5(fejl):
    k = laes(FIXTURES / 'overlap.json')
    s = k['situationer'][0]
    dele = [(k['navn'], k['id'], s)]
    py = analyse(dele, js_xs())
    doede = [i for i, r in enumerate(py['regler']) if r['doed']]
    if [py['regler'][i]['bud'] for i in doede] != ['3NT'] or not set(py['regler'][3]['tagesAf']) <= {0, 1, 2}:
        fejl.append(f'fixturen: Pythons døde regler er {[py["regler"][i]["bud"] for i in doede]}, ventet 3NT')
    if not {(0, 1), (0, 2), (1, 2)} <= set(py['overlap']):
        fejl.append(f'fixturen: Pythons overlap er {sorted(py["overlap"])}, ventet mindst 2♣/2♦, 2♣/2♥ og 2♦/2♥')
    r = resultat(js_afproev(k), s['id'])
    fejl += sammenlign(r, py, 'overlap.json')
    fejl += tjek_eksempler(r, dele, 'overlap.json')
    return fejl


# 5♠ og 4♥ med 12 hp (spar.hjerter.ruder.klør): Staymans 2♣ med 5-4 og Transfers 2♥
FEM_FIRE = 'KD432.E432.K2.32'


def punkt6(fejl):
    st, s54, tr = stayman(), laes(FIXTURES / 'stayman-54.json'), laes(FIXTURES / 'egen-transfer.json')
    xs = js_xs()
    s54_svar, tr_svar = sit(s54, 'svar'), sit(tr, 'svar')
    r2c = next(r for r in s54_svar['regler'] if r['bud'] == '2♣')
    r2h = next(r for r in tr_svar['regler'] if r['bud'] == '2♥')
    # fixturernes påstand i Python: 5♠, 4♥ og 8+ hp passer til både 2♣ og 2♥, når hånden ikke er uden for
    femfire = [x for x in xs if x.L['S'] == 5 and x.L['H'] == 4 and x.hp >= 8 and not uden_for(s54_svar, x)]
    for x in [Haand(fra_tekst(FEM_FIRE)), *femfire]:
        if not (passer(r2c, x) and passer(r2h, x) and not uden_for(s54_svar, x) and not uden_for(tr_svar, x)):
            fejl.append(f'fixturerne: {vis(x.h)} ({x.hp} hp) passer ikke til både 2♣ i {s54["navn"]} og 2♥ i {tr["navn"]}')
            break
    if not femfire:
        fejl.append('fixturerne: ingen af hænderne har 5♠, 4♥ og 8+ hp')

    def system(*ks):
        return {'skabelon': 'minsystem/1', 'id': 'test-system', 'navn': ' og '.join(k['navn'] for k in ks),
                'konventioner': [k['id'] for k in ks]}
    ordner = ([s54, tr], [tr, s54], [st, tr])
    svar = node([{'op': 'afproevSystem', 'system': system(*o), 'konventioner': [st, s54, tr], 'froe': FROE, 'antal': ANTAL}
                 for o in ordner])
    for orden, res in zip(ordner, svar):
        hvor = 'systemet ' + ' + '.join(k['navn'] for k in orden)
        dele = [(k['navn'], k['id'], sit(k, 'svar')) for k in orden]
        py = analyse(dele, xs)
        try:
            r = resultat(res, auction=SVAR_1NT)
        except KeyError as e:
            fejl.append(f'{hvor}: {e}')
            continue
        if r.get('konventioner') != [k['id'] for k in orden]:
            fejl.append(f'{hvor}: konventioner {r.get("konventioner")}, ventet {[k["id"] for k in orden]}')
        fejl += sammenlign(r, py, hvor)
        fejl += tjek_eksempler(r, dele, hvor)
        # åbners svar findes kun i Stayman-konventionen og står for sig
        stay = next(k for k in orden if k['id'] != tr['id'])
        try:
            ra = resultat(res, auction=sit(stay, 'aabner')['auction'])
            if ra.get('konventioner') != [stay['id']]:
                fejl.append(f'{hvor}: åbners svar har konventioner {ra.get("konventioner")}, ventet {[stay["id"]]}')
        except KeyError as e:
            fejl.append(f'{hvor}: {e}')
        if stay is st:
            # 5+ i major er dækket af Transfer, og det, der er uden for, er mindre end i Stayman alene
            major5 = [x for x in xs if x.L['H'] >= 5 or x.L['S'] >= 5]
            ikke_daekket = [x for x in major5 if not any(passer(rr, x) and not uden_for(s, x) for _, _, s in dele for rr in s['regler'])]
            if not major5 or ikke_daekket:
                fejl.append(f'{hvor}: {len(ikke_daekket)} af {len(major5)} hænder med 5+ i major har ingen melding i Python')
            alene = resultat(js_afproev(st), 'svar')['daekning'].get('udenFor')
            if not (isinstance(alene, (int, float)) and r['daekning'].get('udenFor', 1) < alene - len(major5) / len(xs) + 1e-9):
                fejl.append(f'{hvor}: uden for er {r["daekning"].get("udenFor")}, Stayman alene {alene}; 5+ i major er '
                            f'{len(major5) / len(xs)} af hænderne')
            continue
        # overlappet mellem 2♣ i Stayman med 5-4 og 2♥ i Transfer nævner begge og vindes af den øverste konvention
        idx = {(rr.get('konvention'), rr['bud']): i for i, rr in enumerate(r['regler'])}
        a, b = idx.get((s54['id'], '2♣')), idx.get((tr['id'], '2♥'))
        o = next((o for o in r.get('overlap', []) if a is not None and b is not None and sorted(o['regler']) == sorted([a, b])), None)
        if o is None:
            fejl.append(f'{hvor}: intet overlap mellem 2♣ i {s54["navn"]} og 2♥ i {tr["navn"]}')
            continue
        if sorted(o.get('konventioner') or []) != sorted([s54['navn'], tr['navn']]):
            fejl.append(f'{hvor}: overlappet 2♣/2♥ nævner {o.get("konventioner")}')
        ventet = a if orden[0] is s54 else b
        if o.get('vinder') != ventet:
            v = o.get('vinder')
            fejl.append(f'{hvor}: overlappet 2♣/2♥ vindes af {r["regler"][v]["bud"] if isinstance(v, int) else v}, '
                        f'ventet {r["regler"][ventet]["bud"]}')
        if not ens(o.get('andel'), sum(1 for x in xs if passer(r2c, x) and passer(r2h, x)
                                       and not uden_for(s54_svar, x) and not uden_for(tr_svar, x)) / len(xs)):
            fejl.append(f'{hvor}: overlappet 2♣/2♥ har andelen {o.get("andel")}')
    return fejl


def punkt7(fejl):
    xs = js_xs()
    n = len(xs)
    klasser = Counter(hulklasse(x) for x in xs if stayman_hul(x))
    r = resultat(js_afproev(stayman()), 'svar')
    kl = r.get('hulklasser') or []
    if not klasser:
        return fejl.append('Python finder ingen huller i Stayman-svaret')
    if not kl:
        return fejl.append('huljægeren giver ingen hulklasser i Stayman-svaret')
    stoerste = max(klasser.values())
    top = js_hulklasse(kl[0])
    if klasser.get(top) != stoerste or not ens(kl[0].get('andel'), stoerste / n):
        ventet = [k for k, c in klasser.items() if c == stoerste]
        fejl.append(f'den største hulklasse er {top} med {kl[0].get("andel")}, Python {ventet} med {stoerste / n}')
    if len(kl) > 5 or [k.get('andel') for k in kl] != sorted((k.get('andel') for k in kl), reverse=True):
        fejl.append(f'hulklasserne skal være højst fem, største først: {[k.get("andel") for k in kl]}')
    for k in kl:
        noegle = js_hulklasse(k)
        if not ens(k.get('andel'), klasser.get(noegle, 0) / n):
            fejl.append(f'hulklassen {noegle}: {k.get("andel")}, Python {klasser.get(noegle, 0) / n}')
        e = k.get('eksempel')
        if not e or hulklasse(Haand(e)) != noegle or not stayman_hul(Haand(e)):
            fejl.append(f'hulklassen {noegle}: eksemplet {e and vis(e)} er ikke et hul i klassen')
        if not (isinstance(k.get('tekst'), str) and k['tekst'].startswith(noegle[1])):
            fejl.append(f'hulklassen {noegle}: teksten {k.get("tekst")!r} begynder ikke med mønsteret')
    top5 = sorted(klasser.values(), reverse=True)[:5]
    if sorted(round(k.get('andel', 0) * n) for k in kl) != sorted(top5):
        fejl.append(f'hulklasserne er ikke de fem største: {[round(k.get("andel", 0) * n) for k in kl]}, Python {top5}')
    if not ens(sum(k.get('andel', 0) for k in kl) + (r.get('hulAndre') or 0), r['daekning'].get('hul')):
        fejl.append(f'hulklasserne og hulAndre giver ikke hullernes andel {r["daekning"].get("hul")}')
    m = multi()
    t = node([{'op': 'tid', 'konvention': {**m, 'situationer': [sit(m, 'svar')]}, 'froe': FROE, 'antal': ANTAL}])[0]
    print(f'   (Multi-svaret: {ANTAL} hænder på {t["ms"]:.0f} ms)')
    if t['antal'] != [ANTAL]:
        fejl.append(f'tidstagningen afprøvede {t["antal"]} hænder, ventet [{ANTAL}]')
    if t['ms'] >= TID_MS:
        fejl.append(f'{ANTAL} hænder i Multi-svaret tager {t["ms"]:.0f} ms, skal være under {TID_MS} ms')
    return fejl


def punkt9(fejl):
    env = {**os.environ, 'PYTHONIOENCODING': 'utf-8'}
    for args in (['tools/tjek_konventionskort.py'], ['tools/tjek_fagord.py'], ['tools/tjek_bydeform.py'],
                 ['tools/tjek_sprog.py']):
        r = subprocess.run([sys.executable, *args], cwd=ROD, capture_output=True, text=True, encoding='utf-8', env=env)
        if r.returncode:
            fejl.append(f'{args[0]} fejlede:\n' + (r.stdout + r.stderr).strip()[-800:])
    sider = re.search(r'const SIDER = \[(.*?)\];', (ROD / 'tools' / 'tjek_sidefod.mjs').read_text(encoding='utf-8'), re.S)
    if not sider or "'mine-konventioner.html'" not in sider.group(1):
        fejl.append('mine-konventioner.html står ikke i SIDER i tools/tjek_sidefod.mjs (ikke bygget)')
    r = subprocess.run(['node', 'tools/tjek_sidefod.mjs'], cwd=ROD, capture_output=True, text=True, encoding='utf-8')
    if r.returncode:
        fejl.append('tools/tjek_sidefod.mjs fejlede:\n' + (r.stdout + r.stderr).strip()[-800:])
    r = subprocess.run(['git', 'diff', '--name-only', TAG, '--', *FREDET], cwd=ROD, capture_output=True, text=True)
    u = subprocess.run(['git', 'ls-files', '--others', '--exclude-standard', '--', *FREDET], cwd=ROD, capture_output=True, text=True)
    if r.returncode:
        fejl.append(f'git diff mod {TAG} fejlede: {r.stderr.strip()}')
    aendret = r.stdout.split() + u.stdout.split()
    # traener.html har siden fået den fælles topbjælke og den lokale række; resten af siden er stadig fredet.
    if 'traener.html' in aendret:
        foer = subprocess.run(['git', 'show', f'{TAG}:traener.html'], cwd=ROD, capture_output=True, text=True, encoding='utf-8').stdout
        if uden_bjaelke((ROD / 'traener.html').read_text(encoding='utf-8')) == uden_bjaelke(foer):
            aendret.remove('traener.html')
    if aendret:
        fejl.append(f'ændret siden {TAG}: {", ".join(aendret)}')
    return fejl


PUNKTER = [
    (1, 'Formatet', punkt1),
    (2, 'Evaluatoren mod puljerne', punkt2),
    (3, 'Evaluatoren mod Python på tilfældige hænder', punkt3),
    (4, 'Huljægeren finder de kendte huller', punkt4),
    (5, 'Overlap og døde regler', punkt5),
    (6, 'Systemet', punkt6),
    (7, 'Hulklasserne og ydelsen', punkt7),
    (9, 'Det eksisterende er uændret', punkt9),
]


def main():
    vaelg = {int(a) for a in sys.argv[1:] if a.isdigit()}
    roede = []
    punkter = [p for p in PUNKTER if not vaelg or p[0] in vaelg]
    for nr, navn, fn in punkter:
        fejl = []
        try:
            fn(fejl)
        except IkkeBygget as e:
            fejl.append(str(e))
        except Exception as e:  # noqa: BLE001  et punkt, der ikke kan køres endnu, er rødt
            fejl.append(f'{type(e).__name__}: {e}')
        print(f'{nr}. {navn}: {"i orden" if not fejl else "RØD"}')
        for f in fejl[:20]:
            print(f'   - {f}')
        if len(fejl) > 20:
            print(f'   … og {len(fejl) - 20} fejl mere')
        if fejl:
            roede.append(nr)
    if roede:
        print(f'Mine konventioner: rød ({len(roede)} af {len(punkter)} punkter fejler: {", ".join(map(str, roede))}).')
        return 1
    print(f'Mine konventioner: i orden ({len(punkter)} af {len(punkter)} punkter).')
    return 0


if __name__ == '__main__':
    sys.exit(main())
