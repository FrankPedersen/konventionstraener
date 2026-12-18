"""
Grundsystem Center-system (Sven Gerlith): åbningsvalget som 1. hånd og svarers melding over 1♥ og 1♠ – træner bygget af regelfilen
dealer/regler/grundsystem-center-system.yaml på samme måde som Benjamin og Grundsystem 2 over 1. Ret reglerne i regelfilen og kør
`python3 build_pools.py grundsystem-center-system`.

Meldeforløbet er uforstyrret. Tre situationer. Hænder uden en passende regel (huller) kommer ikke i puljen.
"""
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import rang, haand_streng

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'grundsystem-center-system.yaml')
PER_CALL = 7

K = R.laes(REGELFIL, roller={}, ejer_kaede=True)
for _sid in K.raekkefoelge:
    K.roller[_sid] = 'Åbner' if _sid == 'aabning' else 'Svarer'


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


def calls(sid):
    """Meldeknapperne: reglernes meldinger, Pas og nærliggende bud."""
    c = {r['melding'] for r in K.situationer[sid]['regler']} | {'Pas'}
    ekstra = ['1♣', '1♦', '1♥', '1♠', '1NT', '2♣', '2NT'] if sid == 'aabning' else ['1NT', '2♣', '2♦', '2NT', '3NT']
    for b in ekstra:
        if len(c) >= 8:
            break
        c.add(b)
    if sid != 'aabning':
        laveste = max(rang(c2) for _, c2 in auction(sid)) + 1
        c = {b for b in c if b == 'Pas' or rang(b) >= laveste}
    return sorted(c, key=lambda x: (0, 0) if x == 'Pas' else (1, rang(x)))


def _spoergsmaal(q, rigtig, forkerte, hvorfor):
    r = tx(*rigtig)
    return {"q": tx(*q), "correct": r, "options": [r] + [tx(*f) for f in forkerte], "why": tx(*hvorfor)}


def bonus(sid):
    """Åbning: hvilken farve åbnes? Svarer: hvad viser en ny farve på 1-trinnet og på 2-trinnet?"""
    if sid == 'aabning':
        return _spoergsmaal(
            ("Hvilken farve åbner du i Center-systemet?", "Which suit do you open in the Center system?"),
            ("Den længste farve, den højeste 5-farve eller den laveste 4-farve", "The longest suit, the highest five-card suit or the lowest four-card suit"),
            [("Altid den højeste farve med mindst 4 kort", "Always the highest suit with at least four cards"), ("Kun en 5-farve i major; ellers klør eller ruder", "Only a five-card major; otherwise clubs or diamonds")],
            ("Center-systemet åbner ikke kun 5-farver: med 5-5 åbnes den højeste, med 4-4 den laveste.", "The Center system does not require five-card suits: with 5-5 open the highest suit, with 4-4 the lowest."))
    return _spoergsmaal(
        ("Hvad viser svarers nye farve på 1-trinnet og på 2-trinnet i Center-systemet?", "What does responder's new suit at the one level and at the two level show in the Center system?"),
        ("1-o-1 viser 6+ hp og 2-o-1 viser 10+ hp; begge er rundekrav", "1-over-1 shows 6+ HCP and 2-over-1 shows 10+ HCP; both are forcing for one round"),
        [("1-o-1 viser 6+ hp og 2-o-1 viser 13+ hp (udgangskrav)", "1-over-1 shows 6+ HCP and 2-over-1 shows 13+ HCP (game forcing)"), ("Begge viser 10+ hp", "Both show 10+ HCP")],
        ("I Center-systemet er en ny farve på 2-trinnet ikke udgangskrav; den kræver 10+ hp, og med 6–9 hp uden meldbar farve på 1-trinnet melder svarer 1NT.",
         "In the Center system a new suit at the two level is not game forcing; it needs 10+ HCP, and with 6–9 HCP and no biddable suit at the one level responder bids 1NT."))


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
