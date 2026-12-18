"""
2NT-feature-spørgsmål efter svag 2 (2♦, 2♥ og 2♠) – træner bygget af regelfilen dealer/regler/feature-ask.yaml på samme måde som
Kokish, Bergen og Omvendt Drury: modulet har ingen regler selv, dealer/regelmotor.py læser filen og finder de rigtige svar.
Ret reglerne i regelfilen og kør `python3 build_pools.py feature-ask`.

Meldeforløbet er uforstyrret (modstanderne passer). Rollen er hånden: Svarer (over svag 2) eller Åbner (efter 2NT).
Seks situationer (tre farver, to roller). Hænder uden en passende regel (huller) kommer ikke i puljen.
Hullerne findes med `python3 tools/tjek_feature_ask.py --huller`.
"""
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import rang, haand_streng

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'feature-ask.yaml')
PER_CALL = 7

K = R.laes(REGELFIL, roller={}, ejer_kaede=True)
for _sid in K.raekkefoelge:
    K.roller[_sid] = 'Åbner' if _sid.startswith('aabner') else 'Svarer'


def _draw(form, hoej):
    """Tilfældige kort i fordelingen; med hoej trækkes høje kort tre gange så ofte (så 17+ hp er almindeligt)."""
    hand = {}
    vaegte = [3 if r >= 11 else 1 for r in range(2, 15)]
    for s, n in zip(SUITS, form):
        ranks = list(range(2, 15))
        v = list(vaegte) if hoej else [1] * 13
        valgt = []
        for _ in range(n):
            r = random.choices(ranks, weights=v)[0]
            i = ranks.index(r)
            ranks.pop(i)
            v.pop(i)
            valgt.append(r)
        hand[s] = sorted(valgt, reverse=True)
    return hand


def _gyldig(sid, hand):
    h = R.Haand(hand)
    return K.naar_frem(sid, h) and not K.uden_for(sid, h)


_FORMER = {}


def former_for(sid):
    """Fordelinger, hvor mindst én hånd kan stå i situationen (beregnes én gang)."""
    if sid not in _FORMER:
        state = random.getstate()
        random.seed(11)
        ok = []
        for form in R.FORMER:
            if max(form) > 8:
                continue
            if any(_gyldig(sid, _draw(form, i % 2 == 0)) for i in range(40)):
                ok.append(form)
        random.setstate(state)
        _FORMER[sid] = ok
    return _FORMER[sid]


def sampler_for(sid):
    """Åbner: 12–21 hp i en fordeling, der passer til situationen. Svarer: 5–15 hp. Højst 40 forsøg pr. fordeling."""
    former = former_for(sid)

    def sampler():
        while True:
            form = random.choice(former)
            for i in range(40):
                hand = _draw(form, random.random() < 0.5)
                if _gyldig(sid, hand):
                    hp = R.Haand(hand).hp
                    return hand, hp, R.sp_of(R.lengths_of(hand), hp)
    return sampler


def regel_sampler(sid, melding):
    """Trækker en hånd, hvor reglen for meldingen er den, der passer."""
    regler = [r for r in K.situationer[sid]['regler'] if r['melding'] == melding]
    base = sampler_for(sid)

    def sampler():
        r = random.choice(regler)
        sidst = None
        for _ in range(4000):
            sidst = base()
            h = R.Haand(sidst[0])
            if K.svar(sid, h)[1] is r:
                return sidst
        return sidst
    return sampler


def forklaring(regel, hand, hp):
    fordeling = haand_streng(hand)
    c = regel['melding']
    da = f"{hp} hp og fordelingen {fordeling}: {c}. Meldingen viser: {regel['viser']}."
    en = f"{hp} HCP and the shape {fordeling}: {c}. The bid shows: {regel['viser_en']}."
    return tx(da, en)


def classify_for(sid):
    def classify(hand, hp):
        h = R.Haand(hand)
        if not K.naar_frem(sid, h):
            return None
        melding, regel = K.svar(sid, h)
        if regel is None:
            return None
        return melding, forklaring(regel, hand, hp)
    return classify


def auction(sid):
    """Uforstyrret meldeforløb med modstandernes pas. Rollerne tælles bagfra: det sidste pas er Modstander, og hver anden plads er Modstander."""
    toks = K.forloeb(sid)[:-1]
    n = len(toks)
    return [['Modstander' if (n - 1 - i) % 2 == 0 else ('Dig' if (n - i) % 4 == 0 else 'Makker'), t] for i, t in enumerate(toks)]


KANDIDATER = ['2♦', '2♥', '2♠', '2NT', '3♦', '3♥', '3♠', '3NT', '4♥', '4♠']


def calls(sid):
    """Meldeknapperne: reglernes meldinger, Pas og nærliggende bud, så der er mindst otte."""
    c = {r['melding'] for r in K.situationer[sid]['regler']}
    c.add('Pas')
    laveste = max(rang(c2) for _, c2 in auction(sid)) + 1
    for b in KANDIDATER:
        if len(c) >= 8:
            break
        if rang(b) >= laveste:
            c.add(b)
    c = {b for b in c if b == 'Pas' or rang(b) >= laveste}
    return sorted(c, key=lambda x: (0, 0) if x == 'Pas' else (1, rang(x)))


def _spoergsmaal(q, rigtig, forkerte, hvorfor):
    r = tx(*rigtig)
    return {"q": tx(*q), "correct": r, "options": [r] + [tx(*f) for f in forkerte], "why": tx(*hvorfor)}


def bonus(sid):
    """Svarer: hvad viser 2NT? Åbner: hvad viser en ny farve, 3 i farven og 3NT?"""
    if sid.startswith('svarer'):
        return _spoergsmaal(
            ("Hvad viser 2NT over makkers svage 2?", "What does 2NT over partner's weak two show?"),
            ("Udgangsinteresse (15+ hp): spørger, om åbner er minimum, og hvor hans feature er (alerteres)", "Game interest (15+ HCP): asks whether opener is a minimum and where his feature is (alerted)"),
            [("Naturligt og inviterende, 11–12 hp", "Natural and invitational, 11–12 HCP"), ("Spærrende med støtte", "Preemptive with support")],
            ("2NT er kunstigt: svarer spørger, om åbner kan lide sin hånd. Med en svag hånd og støtte spærrer svarer efter Loven: 3 i farven med 3 trumf, 4 med 4+.",
             "2NT is artificial: responder asks whether opener likes his hand. With a weak hand and support responder preempts by the Law: three of the suit with three trumps, four with four or more."))
    return _spoergsmaal(
        ("Hvad viser åbners nye farve på 3-trinnet efter 2NT?", "What does opener's new suit at the three level show after 2NT?"),
        ("Et ikke-minimum med en feature (es eller konge) i farven. Krav", "Not a minimum, with a feature (ace or king) in that suit. Forcing"),
        [("En ny farve at spille i (minimum)", "A new suit to play in (a minimum)"), ("En singleton eller renonce i farven", "A singleton or void in that suit")],
        ("Feature er et es eller en konge, aldrig en singleton eller renonce. Med et minimum melder åbner sin egen farve på 3-trinnet, og 3NT viser et ikke-minimum med en solid farve uden feature.",
         "A feature is an ace or a king, never a singleton or void. With a minimum opener rebids his own suit at the three level, and 3NT shows not a minimum with a solid suit and no feature."))


# Ingen døde regler: tools/tjek_omvendt_drury.py --huller kontrollerer det.
DOEDE = set()

SITUATIONS, CLASSIFIERS, SAMPLERS, PER = {}, {}, {}, {}
for sid in K.raekkefoelge:
    SITUATIONS[sid] = {"rolle": K.rolle(sid), "auction": auction(sid), "calls": calls(sid), "bonus": bonus(sid)}
    CLASSIFIERS[sid] = classify_for(sid)
    SAMPLERS[sid] = {m: regel_sampler(sid, m) for m in dict.fromkeys(r['melding'] for r in K.situationer[sid]['regler'])
                     if (sid, m) not in DOEDE}
    PER[sid] = PER_CALL


def export_pool(path):
    return build_pool(path, SITUATIONS, CLASSIFIERS, SAMPLERS, PER)
