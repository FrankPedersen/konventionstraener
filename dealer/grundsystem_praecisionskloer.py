"""
Grundsystem Præcisionsklør: åbningsvalget som 1. hånd, svarers melding på 1♣ og svarers melding på 1♥ og 1♠ – træner bygget af regelfilen dealer/regler/grundsystem-praecisionskloer.yaml på samme måde som
Benjamin og Grundsystem 2 over 1. Ret reglerne i regelfilen og kør `python3 build_pools.py grundsystem-praecisionskloer`.

Meldeforløbet er uforstyrret. Rollen er hånden: Åbner i åbningsvalget, ellers Svarer. Hænder uden en passende regel (huller) kommer ikke i puljen.
"""
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import rang, haand_streng

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'grundsystem-praecisionskloer.yaml')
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
    """Hænder i en fordeling, der passer til situationen. Højst 40 forsøg pr. fordeling."""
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
    """Meldeknapperne: reglernes meldinger, Pas og nærliggende bud (svar kun over 1♣)."""
    if sid == 'aabning':
        c = {'Pas', '1♣', '1♦', '1♥', '1♠', '1NT', '2♣', '2♦', '2♥', '2♠', '2NT'}
    elif sid == 'svar_1hj':
        c = {'Pas', '1♠', '1NT', '2♣', '2♦', '2♥', '2♠', '2NT', '3♠', '3♥', '3NT', '4♣', '4♦'}
    elif sid == 'svar_1sp':
        c = {'Pas', '1NT', '2♣', '2♦', '2♥', '2♠', '2NT', '3♠', '3NT', '4♣', '4♦', '4♥'}
    else:
        c = {'Pas', '1♦', '1♥', '1♠', '1NT', '2♣', '2♦', '2♥', '2♠', '2NT', '3NT'}
    return sorted(c, key=lambda x: (0, 0) if x == 'Pas' else (1, rang(x)))


def _spoergsmaal(q, rigtig, forkerte, hvorfor):
    r = tx(*rigtig)
    return {"q": tx(*q), "correct": r, "options": [r] + [tx(*f) for f in forkerte], "why": tx(*hvorfor)}


def bonus(sid):
    """Åbning: hvad viser 2♦? Svar: hvad viser 1♦ over 1♣?"""
    if sid in ('svar_1hj', 'svar_1sp'):
        m, v = ('♥', 'hjerter') if sid == 'svar_1hj' else ('♠', 'spar')
        me, ve = ('♥', 'hearts') if sid == 'svar_1hj' else ('♠', 'spades')
        return _spoergsmaal(
            (f"Hvad viser 2NT som svar på 1{m} i Præcisionsklør?", f"What does 2NT show in response to 1{me} in Precision Club?"),
            (f"Jacoby 2NT: 13+ hp, 4+ {v} og ingen singleton eller renonce; udgangskrav", f"Jacoby 2NT: 13+ HCP, 4+ {ve} and no singleton or void; game forcing"),
            [("En naturlig jævn hånd med 11–12 hp", "A natural balanced hand with 11–12 HCP"), (f"En jævn hånd med 13–15 hp og 3 {v}", f"A balanced hand with 13–15 HCP and 3 {ve}")],
            ("Ingen af de læste kilder har en naturlig 2NT; en jævn hånd med 11–12 hp uden støtte melder 1NT (8–12 hp), og 2NT er Jacoby med udgangskrav.",
             "None of the sources read has a natural 2NT; a balanced hand with 11–12 HCP and no support bids 1NT (8–12 HCP), and 2NT is Jacoby, game forcing."))
    if sid != 'aabning':
        return _spoergsmaal(
            ("Hvad viser 1♦ som svar på Præcisionsklørs 1♣?", "What does 1♦ show in response to the Precision 1♣?"),
            ("0–7 hp og ingen bestemt ruderfarve (negativt svar)", "0–7 HCP and no particular diamond holding (negative response)"),
            [("8+ hp og 5+ ruder", "8+ HCP and 5+ diamonds"), ("Jævn hånd med 8–10 hp", "Balanced hand with 8–10 HCP")],
            ("1♦ er det negative svar: det viser kun få point, så alle svar med 8+ hp er positive og krav.", "1♦ is the negative response: it shows only few points, so every response with 8+ HCP is positive and forcing."))
    return _spoergsmaal(
        ("Hvad viser 2♦ i Præcisionsklør?", "What does 2♦ show in Precision Club?"),
        ("11–15 hp med 0–1 ruder i en af fordelingerne 4-4-1-4, 4-4-0-5, 4-3-1-5 og 3-4-1-5", "11–15 HCP with 0–1 diamonds in one of the shapes 4-4-1-4, 4-4-0-5, 4-3-1-5 and 3-4-1-5"),
        [("En svag to med 6+ ruder og 6–10 hp", "A weak two with 6+ diamonds and 6–10 HCP"), ("Stærk hånd med 16+ hp som 1♣", "A strong hand with 16+ HCP like 1♣")],
        ("2♦ er kunstig og viser kort ruder: de tre andre farver er 4-4-x-4 eller har fem klør, og hånden er for svag til 1♣ og for ubalanceret til 1NT.",
         "2♦ is artificial and shows short diamonds: the other three suits are 4-4-x-4 or include five clubs, and the hand is too weak for 1♣ and too unbalanced for 1NT."))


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
