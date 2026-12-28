"""
Grundsystem SAYC (Standard American Yellow Card): åbningsvalget som 1. hånd, svar på 1♣, 1♦, 1♥, 1♠ og 1NT, åbners 2. melding og svarers 2. melding efter 1♥–1♠ og 1♦–1♠ – træner bygget af
regelfilen dealer/regler/grundsystem-sayc.yaml på samme måde som de øvrige grundsystemer. Ret reglerne i regelfilen og kør `python3 build_pools.py grundsystem-sayc`.

Meldeforløbet er uforstyrret. Rollen er hånden: Åbner (åbningsvalget og aa…) eller Svarer. Hænder uden en passende regel (huller) kommer ikke i puljen.
"""
import math
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import rang, haand_streng

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'grundsystem-sayc.yaml')
PER_CALL = 7        # hænder pr. melding i hver situation

K = R.laes(REGELFIL, roller={}, ejer_kaede=True)
for _sid in K.raekkefoelge:
    K.roller[_sid] = 'Åbner' if _sid == 'aabning' or _sid.startswith('aa') else 'Svarer'


def per_call(sid):
    return PER_CALL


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
    """Hænder i en fordeling, der passer til situationen. Højst 40 forsøg pr. fordeling."""
    former = former_for(sid)

    vaegte = [math.prod(math.comb(13, n) for n in form) for form in former]

    def sampler():
        while True:
            form = random.choices(former, weights=vaegte)[0]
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


KANDIDATER = ['1♦', '1♥', '1♠', '1NT', '2♣', '2♦', '2♥', '2♠', '2NT', '3♣', '3♦', '3♥', '3♠', '3NT', '4♣', '4♦', '4♥', '4♠', '4NT']


def calls(sid):
    """Meldeknapperne: reglernes meldinger, Pas og nærliggende bud."""
    if sid == 'aabning':
        c = {'Pas', '1♣', '1♦', '1♥', '1♠', '1NT', '2♣', '2♦', '2♥', '2♠', '2NT', '3NT'}
    else:
        c = {r['melding'] for r in K.situationer[sid]['regler']} | {'Pas'}
        laveste = max(rang(c2) for _, c2 in auction(sid)) + 1
        for bud in KANDIDATER:
            if len(c) >= 8:
                break
            if rang(bud) >= laveste:
                c.add(bud)
        c = {x for x in c if x == 'Pas' or rang(x) >= laveste}
    return sorted(c, key=lambda x: (0, 0) if x == 'Pas' else (1, rang(x)))


def _spoergsmaal(q, rigtig, forkerte, hvorfor):
    r = tx(*rigtig)
    return {"q": tx(*q), "correct": r, "options": [r] + [tx(*f) for f in forkerte], "why": tx(*hvorfor)}


def bonus(sid):
    """Et ekstra spørgsmål om systemet til hver situation."""
    if sid == 'aabning':
        return _spoergsmaal(
            ("Hvordan åbnes i SAYC uden en 5-farve i major og med 4-4 i minor?", "How is a hand with no five-card major and 4-4 in the minors opened in SAYC?"),
            ("Med 1♦", "With 1♦"),
            [("Med 1♣", "With 1♣"), ("Med 1NT uanset styrke", "With 1NT whatever the strength")],
            ("Med 4-4 i minor åbnes 1♦ og med 3-3 åbnes 1♣. 1NT kræver 15–17 hp og en jævn hånd.",
             "With 4-4 in the minors open 1♦ and with 3-3 open 1♣. 1NT needs 15–17 HCP and a balanced hand."))
    if sid.startswith('sv2') and sid.endswith('1nt'):
        return _spoergsmaal(
            ("Hvad viser åbners genmelding 1NT i SAYC?", "What does opener's 1NT rebid show in SAYC?"),
            ("Jævn hånd med 12–14 hp", "A balanced hand with 12–14 HCP"),
            [("Jævn hånd med 15–17 hp", "A balanced hand with 15–17 HCP"), ("Jævn hånd med 18–19 hp", "A balanced hand with 18–19 HCP")],
            ("Åbningen 1NT dækker 15–17 hp, så genmeldingen dækker det andet interval. Den styrer, hvor højt svarer går.",
             "The 1NT opening covers 15–17 HCP, so the rebid covers the other range. It decides how high responder goes."))
    if sid.startswith('sv2'):
        return _spoergsmaal(
            ("Hvad viser en invitation i svarers 2. melding i SAYC?", "What does an invitation in responder's second bid show in SAYC?"),
            ("10–11 hp", "10–11 HCP"),
            [("6–9 hp", "6–9 HCP"), ("13+ hp", "13+ HCP")],
            ("Svag hånd (6–9 hp) slutter lavt, 10–11 hp inviterer, og 13+ hp melder udgang.",
             "A weak hand (6–9 HCP) stops low, 10–11 HCP invites, and 13+ HCP bids game."))
    if sid.startswith('svarer'):
        return _spoergsmaal(
            ("Hvad viser en ny farve på 2-trinnet i SAYC?", "What does a new suit at the two level show in SAYC?"),
            ("10+ hp og rundekrav, ikke udgangskrav", "10+ HCP, forcing for one round, not game forcing"),
            [("13+ hp og udgangskrav", "13+ HCP and game forcing"), ("6–9 hp og ikke krav", "6–9 HCP and not forcing")],
            ("Det er forskellen til 2 over 1, hvor en ny farve på 2-trinnet er udgangskrav.",
             "This is the difference from 2 over 1, where a new suit at the two level is game forcing."))
    if sid == 'svar_1nt':
        return _spoergsmaal(
            ("Hvor mange hp viser SAYC-åbningen 1NT?", "How many HCP does the SAYC 1NT opening show?"),
            ("15–17 hp", "15–17 HCP"),
            [("12–14 hp", "12–14 HCP"), ("16–18 hp", "16–18 HCP")],
            ("Med stærk sans har svarer brug for omkring 8 hp for at invitere og 10 hp for at melde udgang.",
             "With the strong notrump responder needs about 8 HCP to invite and 10 HCP to bid game."))
    return _spoergsmaal(
        ("Hvordan viser åbner en jævn hånd med 12–14 hp i SAYC?", "How does opener show a balanced 12–14 HCP in SAYC?"),
        ("Åbner 1 i farve og melder 1NT næste gang", "Opens one of a suit and rebids 1NT"),
        [("Åbner 1NT", "Opens 1NT"), ("Passer", "Passes")],
        ("1NT-åbningen er 15–17. Jævne 12–14 åbner i farve og genmelder 1NT, og 18–19 genmelder 2NT.",
         "The 1NT opening is 15–17. Balanced 12–14 opens a suit and rebids 1NT, and 18–19 rebids 2NT."))


# Ingen døde regler: tools/tjek_omvendt_drury.py --huller kontrollerer det.
DOEDE = set()

SITUATIONS, CLASSIFIERS, SAMPLERS, PER = {}, {}, {}, {}
for sid in K.raekkefoelge:
    SITUATIONS[sid] = {"rolle": K.rolle(sid), "auction": auction(sid), "calls": calls(sid), "bonus": bonus(sid)}
    CLASSIFIERS[sid] = classify_for(sid)
    SAMPLERS[sid] = {m: regel_sampler(sid, m) for m in dict.fromkeys(r['melding'] for r in K.situationer[sid]['regler'])
                     if (sid, m) not in DOEDE}
    PER[sid] = per_call(sid)


def export_pool(path):
    return build_pool(path, SITUATIONS, CLASSIFIERS, SAMPLERS, PER)
