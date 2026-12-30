"""
Regelfilernes betingelser som almindelige sætninger: "hp <= 15 og kloer >= 3" bliver til "højst 15 hp og mindst 3 klør".

Forklaringerne i trænerne, der bygges af en regelfil (Brozel, Gazzilli, Okuneff, svar på 1NT), bruger teksten, når reglen ikke
har sin egen `viser`. Kender modulet ikke et ord i betingelsen, fejler det, så regelkode aldrig når ud på siden.
"""
from .regelmotor import RegelFejl, _tokens

FARVE = {'spar': ('spar', 'spade'), 'hjerter': ('hjerter', 'heart'), 'ruder': ('ruder', 'diamond'), 'kloer': ('klør', 'club'),
         'klør': ('klør', 'club')}
OG, ELLER = (' og ', ' and '), (' eller ', ' or ')


class _Trae:
    """Betingelsen som et træ: ('og'|'eller', [led]), ('ikke', led), ('tal', hvad, op, n), ('flere', a, b), ('har', hvad, farve)."""
    def __init__(self, tekst):
        self.tekst, self.t, self.i = tekst, _tokens(tekst), 0

    def fejl(self):
        raise RegelFejl(f'Mangler ord for {" ".join(self.t[self.i:])!r} i betingelsen {self.tekst!r}')

    def se(self):
        return self.t[self.i] if self.i < len(self.t) else None

    def tag(self, *forventet):
        if self.se() is None or (forventet and self.se() not in forventet):
            self.fejl()
        self.i += 1
        return self.t[self.i - 1]

    def parse(self):
        t = self.kaede('eller')
        if self.se() is not None:
            self.fejl()
        return t

    def kaede(self, ord_):
        led = []
        while True:
            x = self.kaede('og') if ord_ == 'eller' else self.led()
            led += x[1] if x[0] == ord_ else [x]
            if self.se() != ord_:
                return led[0] if len(led) == 1 else (ord_, led)
            self.tag()

    def led(self):
        tok = self.se()
        if tok in ('enten', 'ikke'):
            self.tag()
            return self.led() if tok == 'enten' else ('ikke', self.led())
        if tok == '(':
            self.tag()
            t = self.kaede('eller')
            self.tag(')')
            return t
        if tok == 'jævn':
            self.tag()
            return ('jævn',)
        if tok in ('stop', 'dobbelthold', 'toppe'):
            self.tag()
            self.tag('(')
            f = self.tag(*FARVE)
            self.tag(')')
            return self.tal(('toppe', f)) if tok == 'toppe' else ('har', tok, f)
        if tok == 'hp':
            self.tag()
            return self.tal('hp')
        f = self.tag(*FARVE)
        if self.se() == 'længere':
            self.tag()
            self.tag('end')
            return ('flere', f, self.tag(*FARVE))
        return self.tal(f)

    def tal(self, hvad):
        op = self.tag('>=', '<=', '==', '=')
        if not (self.se() or '').isdigit():
            self.fejl()
        return ('tal', hvad, '==' if op == '=' else op, int(self.tag()))


def _farve(f, i, n=2):
    return FARVE[f][i] + ('s' if i and n != 1 else '')


def _liste(led, i, ord_=OG):
    return led[0] if len(led) == 1 else ', '.join(led[:-1]) + ord_[i] + led[-1]


def _antal(op, n, i):
    tal = ('ét', 'one')[i] if n == 1 else str(n)
    return {'>=': ('mindst ', 'at least '), '<=': ('højst ', 'at most '), '==': ('præcis ', 'exactly ')}[op][i] + tal


def _led(t, i):
    art = t[0]
    if art == 'jævn':
        return ('en jævn hånd', 'a balanced hand')[i]
    if art == 'flere':
        return (f'flere {_farve(t[1], 0)} end {_farve(t[2], 0)}', f'more {_farve(t[1], 1)} than {_farve(t[2], 1)}')[i]
    if art == 'ikke' and t[1][0] == 'flere':
        return ('ikke ', 'not ')[i] + _led(t[1], i)
    if art == 'tal':
        _, hvad, op, n = t
        if hvad == 'hp':
            return f'{_antal(op, n, i)} {("hp", "HCP")[i]}'
        if isinstance(hvad, tuple):
            if (op, n) != ('>=', 2):
                raise RegelFejl(f'Mangler ord for {t!r}')
            return (f'mindst to af de tre øverste honnører i {_farve(hvad[1], 0)}', f'at least two of the top three honours in {_farve(hvad[1], 1)}')[i]
        if n == 0 and op in ('==', '<='):
            return ('ingen ', 'no ')[i] + _farve(hvad, i)
        return f'{_antal(op, n, i)} {_farve(hvad, i, n)}'
    if art == 'og':
        return _og(t[1], i)
    if art == 'eller':
        led = t[1]
        # samme krav til flere farver: "mindst 4 kort i ruder eller klør"
        if all(x[0] == 'tal' and x[1] in FARVE and x[2:] == led[0][2:] for x in led):
            return _antal(*led[0][2:], i) + (' kort i ', ' cards in ')[i] + _liste([_farve(x[1], i) for x in led], i, ELLER)
        return ('enten ', 'either ')[i] + (',' + ELLER[i]).join(_led(x, i) for x in led)
    raise RegelFejl(f'Mangler ord for {t!r}')


def _og(led, i):
    ud, hold, brugt = [], {}, set()
    graenser = {x[2]: x[3] for x in led if x[:2] == ('tal', 'hp')}
    for x in led:
        if x[:2] == ('tal', 'hp') and {'>=', '<='} <= set(graenser):   # 16–17 hp
            if 'hp' not in brugt:
                ud.append(f"{graenser['>=']}–{graenser['<=']} {('hp', 'HCP')[i]}")
            brugt.add('hp')
        elif x[0] == 'har':   # hold i spar og ruder
            if x[1] not in hold:
                hold[x[1]] = len(ud)
                ud.append([x[1]])
            ud[hold[x[1]]].append(_farve(x[2], i))
        else:
            ud.append(_led(x, i))
    navn = {'stop': ('hold i ', 'a stopper in '), 'dobbelthold': ('dobbelthold i ', 'a double stopper in ')}
    return _liste([navn[x[0]][i] + _liste(x[1:], i) if isinstance(x, list) else x for x in ud], i)


def krav(betingelse):
    """(dansk, engelsk) for en betingelse fra en regelfil."""
    t = _Trae(betingelse).parse()
    led = t if t[0] in ('og', 'eller') else ('og', [t])
    return _led(led, 0), _led(led, 1)


def saetning(melding, betingelse):
    """Sætningen i forklaringen: "2♥ vælges med højst 15 hp og mindst 3 klør." (dansk, engelsk)."""
    da, en = krav(betingelse)
    return f'{melding} vælges med {da}.', f"{'Pass' if melding == 'Pas' else melding} is chosen with {en}."
