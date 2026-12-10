"""Bygger data/sitets-konventioner.json: sitets konventioner med regler i Mine konventioners format (minekonv/1), så
Meldebordet kan give facit uden opsætning (docs/specs/SPEC-meldebord.md, trin 1).

Kilderne er regelfilerne i dealer/regler/ (Franks betingelsessprog, oversat her) og skabelonerne i data/mine-skabeloner/
(allerede minekonv/1). Meldeforløbene tages fra trænernes puljer i pools/, så de er de samme som i træneren. Et forløb
uden modstandernes meldinger (fx Gazzillis 1♥ – 1♠) får "Pas" fra modstanderne ind imellem, som ved bordet.

Kør:  python3 tools/build_sitets_konventioner.py      (tjek: node --test tools/sitets_konventioner.test.mjs)
Ret aldrig i data/sitets-konventioner.json direkte.
"""
import json
import os
import re
import sys

ROD = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROD)
from dealer import regelmotor as R  # noqa: E402

# (id, kilde, navn, navn på engelsk, start for Meldebordet). Start: giver og rammer, så hænderne passer til konventionens
# første situation; felterne er de samme som i lobbyen (tom = vilkårligt). E og W har en melding efter instruks (bud, gang).
KONVENTIONER = [
    ('stayman', 'skabelon', 'Stayman', 'Stayman',
     {'giver': 'N', 'N': {'hp': [15, 17], 'jaevn': True}, 'S': {'hp': [8, None]},
      'tekst': ['Nord åbner 1NT (15–17, jævn), og Syd har 8+ hp.', 'North opens 1NT (15–17, balanced), and South has 8+ hp.']}),
    ('texas', 'regelfil', 'Texas Transfer', 'Texas Transfer',
     {'giver': 'N', 'N': {'hp': [15, 17], 'jaevn': True}, 'S': {'hp': [10, 14], 'H': '6+'},
      'tekst': ['Nord åbner 1NT, og Syd har 10–14 hp og 6+ hjerter (spar virker også).',
                'North opens 1NT, and South has 10–14 hp and 6+ hearts (spades work too).']}),
    ('smolen', 'regelfil', 'Smolen', 'Smolen',
     {'giver': 'N', 'N': {'hp': [15, 17], 'jaevn': True}, 'S': {'hp': [10, None], 'S': '5', 'H': '4'},
      'tekst': ['Nord åbner 1NT, og Syd har 10+ hp med 5 spar og 4 hjerter.',
                'North opens 1NT, and South has 10+ hp with 5 spades and 4 hearts.']}),
    ('multi-2ru', 'skabelon', 'Multi 2♦', 'Multi 2♦',
     {'giver': 'N', 'N': {'hp': [6, 10], 'S': '6'}, 'S': {},
      'tekst': ['Nord har 6–10 hp og 6 spar til en svag 2-åbning.', 'North has 6–10 hp and 6 spades for a weak two opening.']}),
    ('ekren-2ru', 'regelfil', 'Ekren 2♦', 'Ekren 2♦',
     {'giver': 'N', 'N': {'hp': [6, 10], 'S': '4+', 'H': '4+'}, 'S': {},
      'tekst': ['Nord har begge majorer og 6–10 hp.', 'North has both majors and 6–10 hp.']}),
    ('gazzilli', 'regelfil', 'Gazzilli', 'Gazzilli',
     {'giver': 'N', 'N': {'hp': [11, 19], 'H': '5+'}, 'S': {'hp': [6, None], 'S': '4+', 'H': '2-'},
      'tekst': ['Nord åbner 1♥, og Syd svarer 1♠.', 'North opens 1♥, and South responds 1♠.']}),
    ('brozel', 'regelfil', 'Brozel (forsvar mod 1NT)', 'Brozel (defence against 1NT)',
     {'giver': 'E', 'E': {'hp': [15, 17], 'jaevn': True, 'bud': '1NT', 'gang': 1}, 'S': {'hp': [8, None]}, 'N': {},
      'tekst': ['Øst åbner 1NT (15–17, jævn), og Syd har 8+ hp og melder ind med Brozel.',
                'East opens 1NT (15–17, balanced), and South has 8+ hp and overcalls with Brozel.']}),
    ('okuneff', 'regelfil', 'Okuneff', 'Okuneff',
     {'giver': 'N', 'N': {'hp': [12, 17], 'C': '4+'}, 'E': {'hp': [8, 15], 'S': '5+', 'bud': '1♠', 'gang': 1},
      'S': {'hp': [11, None], 'S': '3-'},
      'tekst': ['Nord åbner 1♣, Øst melder 1♠, og Syd har 11+ hp og højst 3 spar.',
                'North opens 1♣, East overcalls 1♠, and South has 11+ hp and at most 3 spades.']}),
]

FARVE = {'S': 'S', 'H': 'H', 'D': 'D', 'C': 'C'}
GRAENSE = ('hp', 'sp', 'esser', 'kontroller', 'S', 'H', 'D', 'C')


# ---------- betingelsessproget som minekonv-grupper ----------

def _graense(op, n):
    return {'>=': [n, None], '>': [n + 1, None], '<=': [None, n], '<': [None, n - 1], '==': [n, n], '=': [n, n]}.get(op)


def _snit(a, b):
    lo = [x for x in (a[0], b[0]) if x is not None]
    hi = [x for x in (a[1], b[1]) if x is not None]
    return [max(lo) if lo else None, min(hi) if hi else None]


def og(grupper):
    """Alle grupperne på én gang som én gruppe. To grænser for samme mål bliver til én; ellers lægges et led, der
    allerede står i gruppen, ind bag ikke(ikke(...)) eller enten([...]), som begge betyder det samme som leddet selv."""
    ud = {}
    for g in grupper:
        for k, v in g.items():
            if k not in ud:
                ud[k] = v
            elif k in GRAENSE:
                ud[k] = _snit(ud[k], v)
            elif k != 'ikke':
                ud = {'ikke': {'ikke': ud}, k: v}
            else:
                ud = {'enten': [ud], k: v}
    return ud


class Oversaetter(R._Parser):
    """Samme grammatik som regelmotoren, men giver minekonv-grupper i stedet for funktioner."""

    def eller(self):
        led = [self.og()]
        while self.se() == 'eller':
            self.tag()
            led.append(self.og())
        return led[0] if len(led) == 1 else {'enten': led}

    def og(self):
        led = [self.ikke()]
        while self.se() == 'og':
            self.tag()
            led.append(self.ikke())
        return led[0] if len(led) == 1 else og(led)

    def ikke(self):
        if self.se() == 'enten':
            self.tag()
            return self.ikke()
        if self.se() == 'ikke':
            self.tag()
            return {'ikke': self.ikke()}
        return self.primaer()

    def sammenlign_led(self, navn):
        op = self.tag()
        n = self.tal()
        if op == '!=':
            return {'ikke': {navn: [n, n]}}
        g = _graense(op, n)
        if g is None:
            self.fejl(f'Forventede en sammenligning, fandt {op!r}')
        return {navn: g}

    def primaer(self):
        tok = self.tag()
        if tok == '(':
            g = self.eller()
            self.tag(')')
            return g
        if tok == 'jævn':
            return {'jaevn': True}
        if tok in ('hp', 'sp', 'esser', 'kontroller'):
            return self.sammenlign_led(tok)
        if tok in ('stop', 'toppe'):
            self.tag('(')
            s = self.farve(self.tag())
            self.tag(')')
            if tok == 'stop':
                return {'stop': {'farve': s}}
            op = self.tag()
            n = self.tal()
            mindst = lambda m: {'toppe': {'farve': s, 'af': 3, 'min': m}}  # noqa: E731
            if op in ('>=', '>'):
                return mindst(n if op == '>=' else n + 1)
            if op in ('<=', '<'):
                return {'ikke': mindst(n + 1 if op == '<=' else n)}
            if op in ('==', '='):
                return og([mindst(n), {'ikke': mindst(n + 1)}])
            return {'ikke': og([mindst(n), {'ikke': mindst(n + 1)}])}
        if tok in R.NAVN or tok in self.bind:
            a = self.farve(tok)
            if self.se() == 'længere':
                self.tag()
                self.tag('end')
                b = self.farve(self.tag())
                return {'laengere': {'farve': a, 'end': b}}
            return self.sammenlign_led(a)
        self.fejl(f'Kan ikke oversætte {tok!r} til Mine konventioner')


def oversaet(tekst):
    return Oversaetter(tekst).parse()


# ---------- kunstig ----------

def _kraever_laengde(g, farve):
    """Om gruppen (alle led på én gang) kræver mindst 4 kort i farven."""
    if farve in g and g[farve][0] is not None and g[farve][0] >= 4:
        return True
    if 'enten' in g and all(_kraever_laengde(x, farve) for x in g['enten']):
        return True
    if 'ikke' in g and 'ikke' in g['ikke']:
        return _kraever_laengde(g['ikke']['ikke'], farve)
    return False


KUNSTIG_ORD = re.compile(r'transfer|stayman|relæ|kunstig|gazzilli|ekren|smolen', re.I)


def kunstig(bud, hvis, viser, auction):
    """Om meldingen er kunstig (forslaget til Alert på Meldebordet). Et ord som transfer eller relæ i viser afgør det;
    en fuldført transfer er naturlig; ellers er en farve, egen side har meldt før, naturlig, og en ny farve kunstig, når reglen ikke kræver 4+ kort i den."""
    farve = {'♠': 'S', '♥': 'H', '♦': 'D', '♣': 'C'}.get(bud[-1:]) if bud[:1].isdigit() else None
    if not farve:
        return False
    if (viser or '').lower().startswith('fuldfører'):
        return False
    if KUNSTIG_ORD.search(viser or ''):
        return True
    if any(p in ('Dig', 'Makker') and m[1:] == bud[1:] for p, m in auction):
        return False
    return not _kraever_laengde(hvis or {}, farve)


# ---------- meldeforløbet ----------

def med_pas(auction):
    """Forløbet fra puljen med modstandernes Pas ind imellem, når modstanderne ikke står i det (fx Gazzilli)."""
    if any(p == 'Modstander' for p, _ in auction):
        return [list(x) for x in auction]
    ud = []
    for p, m in auction:
        ud += [[p, m], ['Modstander', 'Pas']]
    return ud


def fra_regelfil(id_, navn):
    with open(os.path.join(ROD, 'dealer', 'regler', f'{id_}.yaml'), encoding='utf-8') as f:
        _, rod = R.parse_yaml(f.read())
    with open(os.path.join(ROD, 'pools', f'{id_}.json'), encoding='utf-8') as f:
        pulje = json.load(f)['situations']
    situationer = []
    for s in rod['situationer']:
        p = pulje.get(s['id'])
        if p is None:
            raise SystemExit(f'{id_}: situationen {s["id"]} står ikke i pools/{id_}.json')
        uden = [oversaet(x) for x in s.get('uden_for') or []]
        auction = med_pas(p['auction'])
        regler = []
        for r in s.get('regler') or []:
            hvis = oversaet(r['betingelse'])
            r['melding'] = {'Dobl': 'X', 'Redobl': 'XX'}.get(r['melding'], r['melding'])
            regel = {'bud': r['melding'], 'viser': r.get('viser') or '', 'kunstig': kunstig(r['melding'], hvis, r.get('viser'), auction),
                     'naeste': r.get('naeste'), 'hvis': hvis}
            regler.append(regel)
        situationer.append({
            'id': s['id'], 'auction': auction + [['Dig', '?']], 'rolle': p.get('rolle'),
            'forudsaetning': oversaet(s['forudsaetning']) if s.get('forudsaetning') else None,
            'udenFor': (uden[0] if len(uden) == 1 else {'enten': uden}) if uden else None,
            'regler': regler,
        })
    noter = rod.get('beskrivelse') or ''
    return {'skabelon': 'minekonv/1', 'id': id_, 'navn': navn, 'noter': noter, 'kilde': {'regelfil': id_},
            'situationer': situationer}


def fra_skabelon(id_):
    fil = 'stayman' if id_ == 'stayman' else id_
    with open(os.path.join(ROD, 'data', 'mine-skabeloner', f'{fil}.json'), encoding='utf-8') as f:
        k = json.load(f)
    return {**k, 'id': id_, 'kilde': {'skabelon': fil}}


def byg():
    ud = []
    for id_, kilde, navn, navn_en, start in KONVENTIONER:
        k = fra_regelfil(id_, navn) if kilde == 'regelfil' else fra_skabelon(id_)
        k['navn'] = navn
        k['navn_en'] = navn_en
        k['start'] = start
        ud.append(k)
    return {'skabelon': 'sitets-konventioner/1', 'konventioner': ud}


if __name__ == '__main__':
    data = byg()
    sti = os.path.join(ROD, 'data', 'sitets-konventioner.json')
    with open(sti, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print(f'{len(data["konventioner"])} konventioner skrevet til data/sitets-konventioner.json')
