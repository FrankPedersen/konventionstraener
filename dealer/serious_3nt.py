"""
Serious 3NT (slemforsøg efter major-fit i udgangskrav) – træner bygget af regelfilen dealer/regler/serious-3nt.yaml på samme måde som
Kokish, Bergen og Omvendt Drury: modulet har ingen regler selv, dealer/regelmotor.py læser filen og finder de rigtige svar.
Ret reglerne i regelfilen og kør `python3 build_pools.py serious-3nt`.

Meldeforløbet er uforstyrret (modstanderne passer). Rollen er hånden: Åbner (efter 3♠) eller Svarer (efter Serious 3NT).
To situationer, begge med spar som trumf (1♠ – 2♣ – 2♠ – 3♠). Pas er en knap, men aldrig det rigtige svar.
Hænder uden en passende regel (huller) kommer ikke i puljen.
"""
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import rang, haand_streng

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'serious-3nt.yaml')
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


KANDIDATER = ['3NT', '4♣', '4♦', '4♥', '4♠', '4NT', '5♣', '5♦', '5♠']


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
    """Åbner efter 3♠: hvad viser 3NT? Svarer efter 3NT: må man passe?"""
    if sid == 'svarer_efter_3nt':
        return _spoergsmaal(
            ("Åbner har meldt Serious 3NT efter 1♠ – 2♣ – 2♠ – 3♠. Hvad gør svarer?", "Opener has bid Serious 3NT after 1♠ – 2♣ – 2♠ – 3♠. What does responder do?"),
            ("Melder sin billigste kontrol (4♣, 4♦ eller 4♥) eller 4♠ uden kontrol; Pas er ikke en mulighed", "Shows his cheapest control (4♣, 4♦ or 4♥), or bids 4♠ with no control; Pass is not an option"),
            [("Passer 3NT, fordi spar er aftalt og 3NT er et spilforslag", "Passes 3NT as a contract"), ("Melder 4NT (RKCB) med en maksimumhånd", "Bids 4NT (RKCB) with a maximum")],
            ("Spar er aftalt i et udgangskrav, så 3NT er et cuebid og ikke et spilforslag. Svarer melder billigste kontrol, også med et minimum, og 4♠ viser et rent minimum.",
             "Spades are agreed in a game force, so 3NT is a cue bid and not a contract. Responder shows his cheapest control, even with a minimum, and 4♠ shows a pure minimum."))
    return _spoergsmaal(
        ("Hvad viser åbners 3NT efter 1♠ – 2♣ – 2♠ – 3♠?", "What does opener's 3NT show after 1♠ – 2♣ – 2♠ – 3♠?"),
        ("Serious 3NT (alerteres): ekstra styrke og seriøs sleminteresse; makker skal melde sin billigste kontrol", "Serious 3NT (alerted): extra strength and serious slam interest; partner must show his cheapest control"),
        [("Et naturligt forslag til 3NT som kontrakt", "A natural suggestion to play 3NT"), ("Et minimum med en jævn fordeling, der beder makker slå af", "A minimum with a balanced shape asking partner to sign off")],
        ("Trumf er aftalt i et udgangskrav, så 3NT er ikke et spilforslag. 4-trins cuebids viser i stedet et minimum med en kontrol, og 4♠ er et rent minimum.",
         "Trumps are agreed in a game force, so 3NT is not a contract. A cue bid at the four level instead shows a minimum with a control, and 4♠ is a pure minimum."))


# Ingen døde regler: tools/tjek_serious_3nt.py --huller kontrollerer det.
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
