"""
Regelmotor til konventioner skrevet i Franks regelformat (YAML-lignende, dansk betingelsessprog).

    Brozel (Forsvar mod 1NT)
    beskrivelse: ...
    situationer:
      - id: indmeld_1nt
        forloeb: "1NT - ?"
        uden_for: ["hp <= 5", ...]          # håndtyper, konventionen bevidst ikke dækker
        forudsaetning: "hp >= 10"            # valgfri; hvad hånden allerede har vist
        regler:
          - melding: "Dobl"                  # den første regel, der passer, gælder
            betingelse: "hp >= 16"
            naeste: "advancer_efter_dobl"    # valgfri: situationen, meldingen fører til
            viser: "..."                     # valgfri tilføjelse til træneren (bonusspørgsmål)

Betingelsessproget: hp, sp, esser, konger, kontroller, tabere, spar/hjerter/ruder/kloer (længder), jævn, toppe(farve),
honnoerer(farve) (antal af E, K, D, B og 10), topfire(farve) (antal af E, K, D og B),
stop(farve), dobbelthold(farve) (E-K, E-D-B eller K-D-B), spild(farve) (konge, dame eller knægt i farven uden es), kontrol(farve) (1 = es/renonce, 2 = konge/singleton, 0 = ingen), trekontrol(farve) (1 = dame x x eller dobbeltton uden
bedre kontrol), noeglekort(farve) (esser plus konge i farven), trumftoppe(farve) (E, K og D i farven),
noeglekort_ekskl(trumf, farve) (esser uden for farven plus trumfkonge), har_dame(farve), "farve længere end farve",
situationens `trumf:` og `alfa:` som farvenavne, sammenligninger (>= <= == != > <), og / eller / ikke / enten og
parenteser. "og" binder stærkere end "eller"; "enten" er et fyldeord foran en parentes.

Modulet har ingen eksterne afhængigheder (som resten af dealer/), så formatet læses af en lille parser, der
kun forstår den delmængde af YAML, filerne bruger.
"""
import html
import math
import random
import re

from .core import SUITS, hp_of, lengths_of, sp_of

NAVN = {'spar': 'S', 'hjerter': 'H', 'ruder': 'D', 'kloer': 'C', 'klør': 'C'}
BALANCED = ([3, 3, 3, 4], [2, 3, 4, 4], [2, 3, 3, 5])


class RegelFejl(ValueError):
    pass


# --- Filformatet ------------------------------------------------------------------------------------------------

def _uden_kommentar(linje):
    ud, i, citat = [], 0, False
    for ch in linje:
        if ch == '"':
            citat = not citat
        if ch == '#' and not citat:
            break
        ud.append(ch)
    return ''.join(ud).rstrip()


def _skalar(v):
    v = v.strip()
    if len(v) >= 2 and v[0] == '"' and v[-1] == '"':
        return v[1:-1].replace('\\"', '"')
    if v in ('null', '~', ''):
        return None
    if re.fullmatch(r'-?\d+', v):
        return int(v)
    return v


def parse_yaml(tekst):
    """(titel, dict) for en fil i formatet ovenfor. Første linje uden nøgle er konventionens titel."""
    tekst = html.unescape(tekst)
    linjer = []
    for r in tekst.splitlines():
        s = _uden_kommentar(r)
        if s.strip():
            linjer.append((len(s) - len(s.lstrip(' ')), s.strip()))
    titel = None
    if linjer and not re.match(r'^[\w æøåÆØÅ-]+:(\s|$)', linjer[0][1]):
        titel = linjer.pop(0)[1]
    pos = 0

    def blok(indent):
        nonlocal pos
        if linjer[pos][1].startswith('- '):
            return liste(indent)
        return ordbog(indent)

    def ordbog(indent, start=None):
        nonlocal pos
        d = {}
        while True:
            if start is not None:
                ind, s = indent, start
                start = None
            else:
                if pos >= len(linjer) or linjer[pos][0] < indent:
                    return d
                ind, s = linjer[pos]
                if ind > indent or s.startswith('- '):
                    return d
                pos += 1
            m = re.match(r'^([\wæøåÆØÅ-]+):(?:\s+(.*))?$', s)
            if not m:
                raise RegelFejl(f'Kan ikke læse linjen: {s!r}')
            nøgle, værdi = m.group(1), m.group(2)
            if værdi is None or værdi == '':
                if pos < len(linjer) and (linjer[pos][0] > indent or (linjer[pos][0] == indent and linjer[pos][1].startswith('- '))):
                    d[nøgle] = blok(linjer[pos][0])
                else:
                    d[nøgle] = None
            else:
                d[nøgle] = _skalar(værdi)

    def liste(indent):
        nonlocal pos
        ud = []
        while pos < len(linjer) and linjer[pos][0] == indent and linjer[pos][1].startswith('- '):
            ind, s = linjer[pos]
            pos += 1
            rest = s[2:].strip()
            if re.match(r'^[\wæøåÆØÅ-]+:(\s|$)', rest):
                ud.append(ordbog(ind + 2, start=rest))
            else:
                ud.append(_skalar(rest))
        return ud

    return titel, (blok(linjer[0][0]) if linjer else {})


# --- Betingelsessproget -----------------------------------------------------------------------------------------

TOKEN = re.compile(r'\s*(>=|<=|==|!=|>|<|=|\(|\)|,|\d+|[A-Za-zæøåÆØÅ_]+)')
SAMMENLIGN = {'>=': lambda a, b: a >= b, '<=': lambda a, b: a <= b, '==': lambda a, b: a == b, '=': lambda a, b: a == b,
              '!=': lambda a, b: a != b, '>': lambda a, b: a > b, '<': lambda a, b: a < b}


class Haand:
    """Målene for en hånd { 'S': [..], ... } med valørerne 2–14."""
    def __init__(self, hand):
        self.hand = hand
        self.L = lengths_of(hand)
        self.hp = hp_of([r for s in SUITS for r in hand[s]])
        self.sp = sp_of(self.L, self.hp)
        self.esser = sum(1 for s in SUITS if 14 in hand[s])
        self.konger = sum(1 for s in SUITS if 13 in hand[s])
        self.kontroller = sum((2 if r == 14 else 1) for s in SUITS for r in hand[s] if r >= 13)
        self.jaevn = sorted(self.L.values()) in BALANCED
        # tabertælling: højst tre tabere pr. farve; esset, kongen (mindst to kort) og damen (mindst tre kort) tæller fra
        self.tabere = sum(min(len(hand[s]), 3) - (14 in hand[s]) - (13 in hand[s] and len(hand[s]) >= 2) - (12 in hand[s] and len(hand[s]) >= 3) for s in SUITS)

    def htp(self, trumf):
        """hp plus trumfpoint: 1 pr. doubleton, 2 pr. singleton og 3 pr. renonce i de andre farver (Nordisk Standard tæller dem, når der er støtte)."""
        return self.hp + sum(3 - n for f, n in self.L.items() if f != trumf and n < 3)

    def toppe(self, s, n=3):
        return sum(1 for r in self.hand[s] if r > 14 - n)

    def kontrol(self, s):
        """Den bedste kontrol i farven: 1 = 1. omgang (es eller renonce), 2 = 2. omgang (konge eller singleton), 0 = ingen."""
        k, n = self.hand[s], len(self.hand[s])
        if n == 0 or 14 in k:
            return 1
        if 13 in k or n == 1:
            return 2
        return 0

    def trekontrol(self, s):
        """1 hvis farven giver 3. omgangs kontrol (dame med mindst to små, eller dobbeltton), ellers 0. 1. og 2. omgangs kontrol
        tæller ikke med her; brug kontrol(farve) til dem."""
        k, n = self.hand[s], len(self.hand[s])
        return 1 if (n == 2 or (12 in k and n >= 3)) and not self.kontrol(s) else 0

    def noeglekort(self, trumf):
        """Antal esser (0–4) plus 1, hvis hånden har konge i trumffarven: trumf K tæller som det 5. es."""
        return self.esser + (1 if 13 in self.hand[trumf] else 0)

    def noeglekort_ekskl(self, trumf, ekskl):
        """Exclusion Blackwood: esser i de tre farver uden for `ekskl` plus 1 for konge i trumffarven (0-4)."""
        return sum(1 for f in SUITS if f != ekskl and 14 in self.hand[f]) + (1 if 13 in self.hand[trumf] else 0)

    def har_dame(self, s):
        return 12 in self.hand[s]

    def trumftoppe(self, trumf):
        """Antal af E, K og D i trumffarven (0–3)."""
        return self.toppe(trumf, 3)

    def spild(self, s):
        """Spildte honnører i makkers korte farve: konge, dame eller knægt i farven, men ikke esset."""
        k = self.hand[s]
        return 14 not in k and any(r >= 11 for r in k)

    def dobbelthold(self, s):
        """To sikre hold: E-K, E-D-B eller K-D-B."""
        k = set(self.hand[s])
        return {14, 13} <= k or {14, 12, 11} <= k or {13, 12, 11} <= k

    def stop(self, s):
        k, n = self.hand[s], len(self.hand[s])
        return 14 in k or (13 in k and n >= 2) or (12 in k and n >= 3) or (11 in k and n >= 4)


def _tokens(tekst):
    ud, i = [], 0
    tekst = tekst.strip()
    while i < len(tekst):
        m = TOKEN.match(tekst, i)
        if not m:
            raise RegelFejl(f'Ukendt tegn i betingelsen {tekst!r} ved {tekst[i:i+10]!r}')
        ud.append(m.group(1))
        i = m.end()
        while i < len(tekst) and tekst[i].isspace():
            i += 1
    return ud


class _Parser:
    def __init__(self, tekst, bind=None):
        """bind: valgfri {navn: farvebogstav} for navne, som situationen fastlægger (fx trumf og alfa i Trelde)."""
        self.bind = bind or {}
        self.tekst = tekst
        self.t = _tokens(tekst)
        self.i = 0

    def fejl(self, hvad):
        raise RegelFejl(f'{hvad} i betingelsen {self.tekst!r}')

    def se(self):
        return self.t[self.i] if self.i < len(self.t) else None

    def tag(self, forventet=None):
        tok = self.se()
        if tok is None or (forventet is not None and tok != forventet):
            self.fejl(f'Forventede {forventet!r}, fandt {tok!r}')
        self.i += 1
        return tok

    def parse(self):
        f = self.eller()
        if self.se() is not None:
            self.fejl(f'Uventet {self.se()!r}')
        return f

    def eller(self):
        led = [self.og()]
        while self.se() == 'eller':
            self.tag()
            led.append(self.og())
        return led[0] if len(led) == 1 else (lambda h: any(f(h) for f in led))

    def og(self):
        led = [self.ikke()]
        while self.se() == 'og':
            self.tag()
            led.append(self.ikke())
        return led[0] if len(led) == 1 else (lambda h: all(f(h) for f in led))

    def ikke(self):
        if self.se() == 'enten':
            self.tag()
            return self.ikke()
        if self.se() == 'ikke':
            self.tag()
            f = self.ikke()
            return lambda h: not f(h)
        return self.primaer()

    def farve(self, tok):
        if tok in self.bind:
            return self.bind[tok]
        if tok not in NAVN:
            self.fejl(f'Ukendt farve {tok!r}')
        return NAVN[tok]

    def tal(self):
        tok = self.tag()
        if not tok.isdigit():
            self.fejl(f'Forventede et tal, fandt {tok!r}')
        return int(tok)

    def sammenlign(self, hent):
        op = self.tag()
        if op not in SAMMENLIGN:
            self.fejl(f'Forventede en sammenligning, fandt {op!r}')
        n = self.tal()
        cmp = SAMMENLIGN[op]
        return lambda h: cmp(hent(h), n)

    def primaer(self):
        tok = self.tag()
        if tok == '(':
            f = self.eller()
            self.tag(')')
            return f
        if tok == 'jævn':
            return lambda h: h.jaevn
        if tok in ('hp', 'sp', 'esser', 'konger', 'kontroller', 'tabere'):
            return self.sammenlign(lambda h, a=tok: getattr(h, a))
        if tok in ('htpspar', 'htphjerter'):   # støtten gælder en anden farve end situationens trumf
            return self.sammenlign(lambda h, t={'htpspar': 'S', 'htphjerter': 'H'}[tok]: h.htp(t))
        if tok == 'htp':
            if 'trumf' not in self.bind:
                self.fejl('htp kræver, at situationen har en trumf')
            return self.sammenlign(lambda h, t=self.bind['trumf']: h.htp(t))
        if tok in ('toppe', 'stop', 'dobbelthold', 'spild'):
            self.tag('(')
            s = self.farve(self.tag())
            self.tag(')')
            if tok == 'dobbelthold':
                return lambda h: h.dobbelthold(s)
            if tok == 'stop':
                return lambda h: h.stop(s)
            if tok == 'spild':
                return lambda h: h.spild(s)
            return self.sammenlign(lambda h: h.toppe(s))
        if tok in ('honnoerer', 'topfire'):
            self.tag('(')
            s = self.farve(self.tag())
            self.tag(')')
            return self.sammenlign(lambda h, n={'honnoerer': 5, 'topfire': 4}[tok]: h.toppe(s, n))
        if tok == 'har_dame':
            self.tag('(')
            s = self.farve(self.tag())
            self.tag(')')
            return lambda h: h.har_dame(s)
        if tok == 'noeglekort_ekskl':
            self.tag('(')
            t = self.farve(self.tag())
            self.tag(',')
            e = self.farve(self.tag())
            self.tag(')')
            return self.sammenlign(lambda h: h.noeglekort_ekskl(t, e))
        if tok in ('kontrol', 'trekontrol', 'noeglekort', 'trumftoppe'):
            self.tag('(')
            s = self.farve(self.tag())
            self.tag(')')
            return self.sammenlign(lambda h, a=tok: getattr(h, a)(s))
        if tok in NAVN or tok in self.bind:
            a = self.farve(tok)
            if self.se() == 'længere':
                self.tag()
                self.tag('end')
                b = self.farve(self.tag())
                return lambda h: h.L[a] > h.L[b]
            return self.sammenlign(lambda h: h.L[a])
        self.fejl(f'Kender ikke {tok!r}')


def betingelse(tekst, bind=None):
    """Oversætter en betingelse til en funktion af en Haand. bind: valgfri {navn: farvebogstav} (se _Parser)."""
    return _Parser(tekst, bind).parse()


# --- Konventionen -----------------------------------------------------------------------------------------------

class Konvention:
    def __init__(self, tekst, roller=None, kaede=True, ejer_kaede=False):
        """roller: valgfri {situation: rolle}, når rollen ikke følger Brozels mønster (1NT først, Indmelder på 2. plads).
        kaede=False: situationerne er uafhængige hænder (hver situation er en ny hånd, kun forudsætningen afgør, om den kan stå dér).
        ejer_kaede=True: rollen er hånden (Åbner/Svarer), og kæden følges for alle roller, også Svarer, når samme hånd har meldt
        før i forløbet (fx svarers Stayman, åbners 2♦, svarers Smolen-spring)."""
        self.roller = roller or {}
        self.kaede = kaede
        self.ejer_kaede = ejer_kaede
        self.titel, rod = parse_yaml(tekst)
        if rod.get('konvention'):
            self.titel = rod['konvention']
        self.beskrivelse = rod.get('beskrivelse')
        self.situationer = {}
        self.raekkefoelge = []
        for s in rod.get('situationer') or []:
            sid = s['id']
            if sid in self.situationer:
                raise RegelFejl(f'Situationen {sid} findes to gange')
            # trumf: og alfa: (farvenavne) gør navnene trumf og alfa brugbare som farver i situationens betingelser
            bind = {n: NAVN[s[n]] for n in ('trumf', 'alfa') if s.get(n)}
            s['uden_for_f'] = [betingelse(c, bind) for c in (s.get('uden_for') or [])]
            s['forudsaetning_f'] = betingelse(s['forudsaetning'], bind) if s.get('forudsaetning') else None
            for r in s.get('regler') or []:
                r['f'] = betingelse(r['betingelse'], bind)
            self.situationer[sid] = s
            self.raekkefoelge.append(sid)

    def forloeb(self, sid):
        return [x.strip() for x in self.situationer[sid]['forloeb'].split(' - ')]

    def rolle(self, sid):
        """'Indmelder' (modstandernes 1NT lå først, og det er den første indmelders tur) eller 'Svarer'."""
        if sid in self.roller:
            return self.roller[sid]
        i = len(self.forloeb(sid)) - 1
        return 'Indmelder' if i % 4 == 1 else 'Svarer'

    def forgaengere(self, sid):
        """[(situation, regel)], der fører til sid via naeste."""
        return [(s['id'], r) for s in self.situationer.values() for r in s.get('regler') or [] if r.get('naeste') == sid]

    def manglende_mål(self):
        """naeste-henvisninger, der peger på en situation, der ikke findes."""
        return sorted({(s['id'], r['melding'], r['naeste']) for s in self.situationer.values() for r in s.get('regler') or []
                       if r.get('naeste') and r['naeste'] not in self.situationer})

    def uden_for(self, sid, h):
        return any(f(h) for f in self.situationer[sid]['uden_for_f'])

    def passer(self, sid, h):
        """Alle regler, der passer til hånden, i rækkefølge (tom liste = hul)."""
        return [r for r in self.situationer[sid].get('regler') or [] if r['f'](h)]

    def svar(self, sid, hand):
        """(melding, regel) for hånden i situationen; ('UDEN FOR', None) og ('HUL', None) ellers. Reglerne før
        sidste led i kæden afgøres ikke her – se naar_frem."""
        h = hand if isinstance(hand, Haand) else Haand(hand)
        s = self.situationer[sid]
        if self.uden_for(sid, h):
            return 'UDEN FOR', None
        if s['forudsaetning_f'] and not s['forudsaetning_f'](h):
            return 'UDEN FOR', None
        for r in s.get('regler') or []:
            if r['f'](h):
                return r['melding'], r
        return 'HUL', None

    def naar_frem(self, sid, hand):
        """Om en Indmelder-hånd kan stå i sid: samme hånd har valgt de meldinger, der fører dertil, og opfylder
        forudsætningen. Svarer-situationer nås uanset hånd (makker har meldt, ikke dig)."""
        h = hand if isinstance(hand, Haand) else Haand(hand)
        s = self.situationer[sid]
        if s['forudsaetning_f'] and not s['forudsaetning_f'](h):
            return False
        if not self.kaede:
            return True
        if self.ejer_kaede:
            return self._naar_frem_ejer(sid, h)
        if self.rolle(sid) == 'Svarer':
            return True
        fg = self.forgaengere(sid)
        if not fg:
            return True
        # Indmelderens hånd har valgt forgængerens regel to situationer oppe, hvis forgængeren er svarerens;
        # ellers er forgængeren en Indmelder-situation, og hånden skal have valgt dens regel.
        for pid, regel in fg:
            if self.rolle(pid) != 'Svarer':
                m, r = self.svar(pid, h)
                if r is regel and self.naar_frem(pid, h):
                    return True
            else:
                for oid, oregel in self.forgaengere(pid):
                    m, r = self.svar(oid, h)
                    if r is oregel and self.naar_frem(oid, h):
                        return True
        return False


    def _naar_frem_ejer(self, sid, h):
        """Kæden, når rollen er hånden: forgængeren er (næsten altid) makkers situation, så hånden skal have valgt reglen
        i situationen to skridt tilbage. Findes den ikke, har hånden ikke meldt før (kun 1NT og pas), og den kan stå her."""
        fg = self.forgaengere(sid)
        if not fg:
            return True
        for pid, regel in fg:
            if self.rolle(pid) == self.rolle(sid):
                kandidater = [(pid, regel)]
            else:
                kandidater = self.forgaengere(pid)
                if not kandidater:
                    return True
            for oid, oregel in kandidater:
                m, r = self.svar(oid, h)
                if r is oregel and self.naar_frem(oid, h):
                    return True
        return False


def laes(sti, **valg):
    with open(sti, encoding='utf-8') as f:
        return Konvention(f.read(), **valg)


# --- Hænder -----------------------------------------------------------------------------------------------------

def _former():
    ud = []
    for a in range(14):
        for b in range(14 - a):
            for c in range(14 - a - b):
                ud.append((a, b, c, 13 - a - b - c))
    return ud


FORMER = _former()  # alle 560 fordelinger

# Antallet af hænder med netop de længder: så ofte ses fordelingen ved bordet
VAEGT = {f: math.prod(math.comb(13, n) for n in f) for f in FORMER}


def traek_form(former=FORMER):
    """En fordeling blandt `former`, trukket med dens hyppighed ved bordet. Puljerne bruger den, så renoncer og lange farver
    ikke bliver for almindelige; det, konventionen kræver, ligger i `former` eller i kalderens filter."""
    return random.choices(former, weights=[VAEGT[f] for f in former])[0]


def traek_haand():
    """(hand, hp, sp) med en jævnt trukket fordeling og tilfældige kort. Med vilje jævnt: huljægeren skal også nå de sjældne fordelinger."""
    form = random.choice(FORMER)
    hand = {s: sorted(random.sample(range(2, 15), n), reverse=True) for s, n in zip(SUITS, form)}
    hp = hp_of([r for s in SUITS for r in hand[s]])
    return hand, hp, sp_of(lengths_of(hand), hp)


def traek_rigtig_haand():
    """(hand, hp, sp) fra et ægte tilfældigt spil (fordelingerne kommer så lige så ofte som ved bordet)."""
    kort = random.sample([(s, r) for s in SUITS for r in range(2, 15)], 13)
    hand = {s: sorted((r for x, r in kort if x == s), reverse=True) for s in SUITS}
    hp = hp_of([r for _, r in kort])
    return hand, hp, sp_of(lengths_of(hand), hp)


def huljaeger(k, sid, antal=200000, seed=1):
    """Tæller huller, overlap og døde regler over ægte tilfældige hænder (kun hænder, der kan stå i situationen).
    Giver { 'n', 'uden_for', 'andel_uden_for', 'huller': {fordeling: antal}, 'hul_i_alt', 'overlap', 'dækning': {regelnr: antal} }."""
    random.seed(seed)
    huller, overlap, daek, uf, n, hul_n = {}, 0, {}, 0, 0, 0
    s = k.situationer[sid]
    for _ in range(antal):
        hand, _, _ = traek_rigtig_haand()
        h = Haand(hand)
        if not k.naar_frem(sid, h):
            continue
        n += 1
        if k.uden_for(sid, h):
            uf += 1
            continue
        pas = k.passer(sid, h)
        if not pas:
            hul_n += 1
            nøgle = '-'.join(str(h.L[x]) for x in SUITS) + f' / hp {h.hp}'
            huller[nøgle] = huller.get(nøgle, 0) + 1
            continue
        if len(pas) > 1:
            overlap += 1
        i = s['regler'].index(pas[0])
        daek[i] = daek.get(i, 0) + 1
    return {'n': n, 'uden_for': uf, 'andel_uden_for': (uf / n if n else 0.0), 'huller': huller, 'hul_i_alt': hul_n, 'overlap': overlap, 'dækning': daek}


def _traek_form(form, hoej):
    """Kort i en given fordeling; med hoej trækkes høje kort tre gange så ofte (så også 17+ hp bliver almindeligt)."""
    hand = {}
    for s_, n_ in zip(SUITS, form):
        ranks = list(range(2, 15))
        v = [3 if r >= 11 else 1 for r in ranks] if hoej else [1] * 13
        valgt = []
        for _ in range(n_):
            i = random.choices(range(len(ranks)), weights=v)[0]
            valgt.append(ranks.pop(i))
            v.pop(i)
        hand[s_] = sorted(valgt, reverse=True)
    return hand


def huljaeger_fuld(k, sid, forsoeg=300, seed=1):
    """Huljæger over alle 560 fordelinger og alle pointtal, de kan få (én hånd pr. par, trukket med højst `forsoeg` forsøg pr. fordeling,
    halvdelen med flest høje kort). Fanger huller i sjældne fordelinger, som 200.000 tilfældige spil kan overse.
    Gælder regler, der kun afhænger af fordeling og hp; en regel med toppe() eller stop() prøves kun på de hænder, der er trukket.
    Giver { 'par', 'uden_for', 'huller': [(fordeling, hp)], 'overlap': [(fordeling, hp)] }."""
    tilstand = random.getstate()
    random.seed(seed)
    par, uf, huller, overlap = 0, 0, [], []
    set_ = set()
    for form in FORMER:
        for i in range(forsoeg):
            hand = _traek_form(form, i % 2 == 0)
            h = Haand(hand)
            nogle = (form, h.hp)
            if nogle in set_:
                continue
            set_.add(nogle)
            if not k.naar_frem(sid, h):
                continue
            par += 1
            if k.uden_for(sid, h):
                uf += 1
                continue
            pas = k.passer(sid, h)
            if not pas:
                huller.append(nogle)
            elif len(pas) > 1:
                overlap.append(nogle)
    random.setstate(tilstand)
    return {'par': par, 'uden_for': uf, 'huller': huller, 'overlap': overlap}
