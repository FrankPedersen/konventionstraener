"""
Revers (åbners omvendte genmelding) – træner bygget af regelfilen dealer/regler/revers.yaml, på samme måde som Josephine, Splinter og
Exclusion Blackwood: modulet har ingen regler selv, dealer/regelmotor.py læser filen og finder de rigtige svar.
Ret reglerne i regelfilen og kør `python3 build_pools.py revers`.

Meldeforløbet er uforstyrret (modstanderne passer). Rollen er hånden: Åbner (tre situationer: 1♦ – 1♠, 1♣ – 1♠ og 1♣ – 1♥; 12–21 hp;
revers med 17+ og 5-4, ellers 1NT eller gentaget åbningsfarve) eller Svarer (fire situationer efter revers: 1♦ – 1♠ – 2♥, 1♣ – 1♠ – 2♥,
1♣ – 1♠ – 2♦ og 1♣ – 1♥ – 2♦; 5–15 hp; Pas findes ikke). Hænderne trækkes uafhængigt. Hænder uden en passende regel (huller) kommer ikke
i puljen. Hullerne findes med `python3 tools/tjek_revers.py --huller`.
"""
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import rang, haand_streng

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'revers.yaml')
PER_CALL = 7

K = R.laes(REGELFIL, roller={}, ejer_kaede=True)
for _sid in K.raekkefoelge:
    K.roller[_sid] = 'Svarer' if _sid.startswith('svarer') else 'Åbner'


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
    """Uforstyrret meldeforløb med modstandernes pas: Åbner (Dig/Makker) og Svarer på skift, Modstander på hver anden plads."""
    toks = K.forloeb(sid)[:-1]
    n = len(toks)
    return [['Modstander' if i % 2 else ('Dig' if (n - i) % 4 == 0 else 'Makker'), t] for i, t in enumerate(toks)]


KANDIDATER = ['1NT', '2♣', '2♦', '2♥', '2♠', '2NT', '3♣', '3♦', '3♥', '3♠', '3NT', '4♥', '4♠']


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
    """Åbner: hvad kræver en revers? Svarer: må du passe efter en revers?"""
    if K.rolle(sid) == 'Svarer':
        return _spoergsmaal(
            ("Må svarer passe efter en revers?", "May responder pass after a reverse?"),
            ("Nej – revers er rundekrav; kun præferencen til åbningsfarven kan åbner passe", "No – a reverse is forcing for one round; opener may pass only the preference to his first suit"),
            [("Ja, med 5–7 hp", "Yes, with 5–7 HCP"), ("Ja, hvis svarer har fordelingen 4-3-3-3", "Yes, if responder is 4-3-3-3")],
            ("Åbner har lovet 17+ hp og 5-4, så parret har kræfter til udgang, også mod en svag svarer. Svarer melder derfor altid igen: med 5–7 hp en svag præference (eller en svag genmelding i egen farve), med 8+ hp et udgangskrav.",
             "Opener has promised 17+ HCP and 5-4 shape, so the partnership has game values even opposite a weak responder. Responder therefore always bids again: a weak preference (or a weak rebid in own suit) with 5–7 HCP, a game force with 8+."))
    return _spoergsmaal(
        ("Hvad kræver en revers af åbner?", "What does a reverse require from opener?"),
        ("17+ hp og mindst 5-4 med åbningsfarven længst; rundekrav", "17+ HCP and at least 5-4 with the opening suit longer; forcing for one round"),
        [("12–16 hp og mindst 4-4; ikke krav", "12–16 HCP and at least 4-4; not forcing"), ("15–17 hp og en jævn hånd", "15–17 HCP and a balanced hand")],
        ("En revers tvinger svarer til at melde på 3-trinnet for at vælge tilbage til åbningsfarven, så åbner skal have en ekstra stik: 17+ hp og mindst 5-4, fordi åbningsfarven skal være længere end reversfarven. Med 12–16 hp melder åbner 1NT (12–14 jævn) eller gentager åbningsfarven.",
         "A reverse forces responder to the three level to return to opener's first suit, so opener needs about an extra trick: 17+ HCP and at least 5-4 with the opening suit longer. With 12–16 HCP opener bids 1NT (12–14 balanced) or rebids the opening suit."))


# Ingen døde regler: tools/tjek_revers.py --huller kontrollerer det.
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
