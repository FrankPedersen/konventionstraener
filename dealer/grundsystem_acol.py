"""
Grundsystem ACOL (4-korts major, svag sans 12–14): åbningsvalget som 1. hånd, svar på 1♣, 1♦, 1♥, 1♠ og 1NT, åbners 2. melding og svarers 2. melding efter 1♥–1♠ og 1♦–1♠ – træner bygget af
regelfilen dealer/regler/grundsystem-acol.yaml på samme måde som de øvrige grundsystemer. Ret reglerne i regelfilen og kør `python3 build_pools.py grundsystem-acol`.

Meldeforløbet er uforstyrret. Rollen er hånden: Åbner (åbningsvalget og aa…) eller Svarer. Hænder uden en passende regel (huller) kommer ikke i puljen.
"""
import math
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import rang, haand_streng

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'grundsystem-acol.yaml')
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
        c = {'Pas', '1♣', '1♦', '1♥', '1♠', '1NT', '2♣', '2♦', '2♥', '2♠', '2NT'}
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
            ("Hvordan åbnes i ACOL med 4 spar, 4 hjerter og 15 hp?", "How is a hand with 4 spades, 4 hearts and 15 HCP opened in Acol?"),
            ("1♥, og næste gang vises styrken", "1♥, and the strength is shown next time"),
            [("1NT, fordi hånden er jævn", "1NT, because the hand is balanced"), ("1♣, den billigste farve", "1♣, the cheapest suit")],
            ("Svag sans er kun 12–14 hp. Med 4-4 i major åbnes 1♥, så spar kan findes på 1-trinnet.",
             "The weak notrump is only 12–14 HCP. With 4-4 in the majors open 1♥, so spades can still be found at the one level."))
    if sid.startswith('sv2') and sid.endswith('1nt'):
        return _spoergsmaal(
            ("Hvad viser åbners genmelding 1NT i ACOL?", "What does opener's 1NT rebid show in Acol?"),
            ("Jævn hånd med 15–17 hp", "A balanced hand with 15–17 HCP"),
            [("Jævn hånd med 12–14 hp", "A balanced hand with 12–14 HCP"), ("Jævn hånd med 18–19 hp", "A balanced hand with 18–19 HCP")],
            ("Åbningen 1NT dækker 12–14 hp, så genmeldingen dækker det andet interval. Den styrer, hvor højt svarer går.",
             "The 1NT opening covers 12–14 HCP, so the rebid covers the other range. It decides how high responder goes."))
    if sid.startswith('sv2'):
        return _spoergsmaal(
            ("Hvad viser en invitation i svarers 2. melding i ACOL?", "What does an invitation in responder's second bid show in Acol?"),
            ("10–12 hp", "10–12 HCP"),
            [("6–9 hp", "6–9 HCP"), ("13+ hp", "13+ HCP")],
            ("Svag hånd (6–9 hp) slutter lavt, 10–12 hp inviterer, og 13+ hp melder udgang.",
             "A weak hand (6–9 HCP) stops low, 10–12 HCP invites, and 13+ HCP bids game."))
    if sid.startswith('svarer'):
        return _spoergsmaal(
            ("Hvad viser en ny farve på 2-trinnet i ACOL?", "What does a new suit at the two level show in Acol?"),
            ("10+ hp og rundekrav, ikke udgangskrav", "10+ HCP, forcing for one round, not game forcing"),
            [("13+ hp og udgangskrav", "13+ HCP and game forcing"), ("6–9 hp og ikke krav", "6–9 HCP and not forcing")],
            ("I ACOL skal åbner melde igen efter en ny farve på 2-trinnet, men parret er ikke forpligtet til udgang.",
             "In Acol opener must bid again after a new suit at the two level, but the pair is not committed to game."))
    if sid == 'svar_1nt':
        return _spoergsmaal(
            ("Hvor mange hp viser ACOL-åbningen 1NT?", "How many HCP does the Acol 1NT opening show?"),
            ("12–14 hp", "12–14 HCP"),
            [("15–17 hp", "15–17 HCP"), ("16–18 hp", "16–18 HCP")],
            ("Med svag sans skal svarer have omkring 11 hp for at invitere og 13 hp for at melde udgang.",
             "With the weak notrump responder needs about 11 HCP to invite and 13 HCP to bid game."))
    return _spoergsmaal(
        ("Hvordan viser åbner en jævn hånd med 15–17 hp i ACOL?", "How does opener show a balanced 15–17 HCP in Acol?"),
        ("Åbner 1 i farve og melder 1NT næste gang", "Opens one of a suit and rebids 1NT"),
        [("Åbner 1NT", "Opens 1NT"), ("Åbner 2NT", "Opens 2NT")],
        ("1NT er 12–14 og 2NT er 20–22. De jævne hænder derimellem vises med genmeldingen: 1NT med 15–17 og 2NT med 18–19.",
         "1NT is 12–14 and 2NT is 20–22. The balanced hands in between are shown with the rebid: 1NT with 15–17 and 2NT with 18–19."))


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
