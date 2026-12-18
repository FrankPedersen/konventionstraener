"""
XYZ (2♣ relæ og 2♦ udgangskrav efter tre ettrins-meldinger) – træner bygget af regelfilen dealer/regler/xyz.yaml på
samme måde som Kokish og Bergen: modulet har ingen regler selv, dealer/regelmotor.py læser filen og finder de rigtige svar.
Ret reglerne i regelfilen og kør `python3 build_pools.py xyz`.

Meldeforløbet er uforstyrret (modstanderne passer). Rollen er hånden: Svarer (første melding og beskrivelsen efter 2♣ – 2♦) eller
Åbner (svaret på 2♣ og beskrivelsen efter 2♦). Otte situationer: fire for 1♦ – 1♥ – 1♠ og fire for 1♣ – 1♥ – 1♠.
Hænder uden en passende regel (huller) kommer ikke i puljen. Hullerne findes med `python3 tools/tjek_xyz.py`.
"""
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import rang, haand_streng

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'xyz.yaml')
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


KANDIDATER = ['2♣', '2♦', '2♥', '2♠', '2NT', '3♣', '3♦', '3♥', '3♠', '3NT']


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


def _aabning(sid):
    return "1♦" if sid.endswith('_ru') else "1♣"


def bonus(sid):
    """Svarer: hvad viser 2♣ og 2♦? Åbner efter 2♣: hvad melder du? Svarer efter relæet: hvad viser 2♥? Åbner efter 2♦: hvad melder du først?"""
    a = _aabning(sid)
    if sid.startswith('svarer_invit'):
        return _spoergsmaal(
            (f"Hvad viser 2♥ efter {a} – 1♥ – 1♠ – 2♣ – 2♦ i XYZ?", f"What does 2♥ show after {a} – 1♥ – 1♠ – 2♣ – 2♦ in XYZ?"),
            ("En invitationshånd med 5+ hjerter", "An invitational hand with five or more hearts"),
            [("Et svagt afslag i hjerter", "A weak sign-off in hearts"), ("Udgangskrav med hjerter", "A game force with hearts")],
            ("2♣ er relæet for alle invitationshænder. Efter åbners 2♦ er svarers 2♥ derfor en invitation, ikke et svagt afslag. Det svage afslag i hjerter melder svarer direkte i stedet for 2♣.",
             "2♣ is the relay for all invitational hands. After opener's 2♦ responder's 2♥ is therefore an invitation, not a weak sign-off. The weak sign-off in hearts is bid directly instead of 2♣."))
    if sid.startswith('svarer'):
        return _spoergsmaal(
            (f"Hvad viser svarers 2♦ efter {a} – 1♥ – 1♠ i XYZ?", f"What does responder's 2♦ show after {a} – 1♥ – 1♠ in XYZ?"),
            ("Kunstigt udgangskrav (alerteres)", "An artificial game force (alerted)"),
            [("Naturlig melding med ruder", "A natural bid showing diamonds"), ("Et relæ til 2♣", "A relay to 2♣")],
            ("2♦ siger intet om ruder: svarer vil til udgang og vil høre åbners hånd først. Relæet til 2♦ er 2♣.",
             "2♦ says nothing about diamonds: responder wants game and wants to hear opener's hand first. The relay to 2♦ is 2♣."))
    if sid.startswith('aabner_relae'):
        return _spoergsmaal(
            (f"Hvad melder åbner efter {a} – 1♥ – 1♠ – 2♣ i XYZ?", f"What does opener bid after {a} – 1♥ – 1♠ – 2♣ in XYZ?"),
            ("2♦ med enhver hånd", "2♦ with any hand"),
            [("Pas med en minimumshånd", "Pass with a minimum hand"), ("2♠ med fire spar", "2♠ with four spades")],
            ("2♣ er et relæ, ikke en naturlig melding med klør. Åbner melder altid 2♦, så svarer kan passe med en svag hånd med ruder eller beskrive en invitationshånd.",
             "2♣ is a relay, not a natural club bid. Opener always bids 2♦, so responder can pass with a weak hand with diamonds or describe an invitational hand."))
    return _spoergsmaal(
        (f"Hvad kommer først efter {a} – 1♥ – 1♠ – 2♦ i XYZ?", f"What comes first after {a} – 1♥ – 1♠ – 2♦ in XYZ?"),
        ("Tre hjerter: åbner melder 2♥ som støtte", "Three hearts: opener bids 2♥ as support"),
        [("Fire spar: åbner melder 2♠", "Four spades: opener bids 2♠"), ("Jævn hånd: åbner melder altid 2NT", "A balanced hand: opener always bids 2NT")],
        ("Åbner viser først støtte til svarers farve (tre hjerter, 2♥), og ellers 2NT med en jævn hånd eller sin hånd i trin.",
         "Opener first shows support for responder's suit (three hearts, 2♥), and otherwise 2NT with a balanced hand or the hand in steps."))


# Ingen døde regler: tools/tjek_xyz.py kontrollerer det.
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
