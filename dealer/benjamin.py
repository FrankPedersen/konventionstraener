"""
Benjamin Twos (2♣ / 2♦ åbning, Acol) – træner bygget af regelfilen dealer/regler/benjamin.yaml, på samme måde som Namyats:
modulet har ingen regler selv, dealer/regelmotor.py læser filen og finder de rigtige svar. Ret reglerne i regelfilen og kør
`python3 build_pools.py benjamin`.

Situationer: åbning (2♦, 2♣ eller svag 2♥/2♠), svarers melding efter 2♣ og åbners genmelding efter det negative 2♦. Modstanderne passer.
Huller findes med `python3 tools/tjek_benjamin.py --huller`.
"""
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import haand_streng, kald, rang

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'benjamin.yaml')
PER_CALL = 7

K = R.laes(REGELFIL, roller={}, ejer_kaede=True)
for _sid in K.raekkefoelge:
    K.roller[_sid] = 'Svarer' if _sid.startswith('svarer') else 'Åbner'

CALLS = {
    'aabning': ['Pas', '1♣', '1♠', '2♣', '2♦', '2♥', '2♠'],
    'svarer_efter_2kl': ['2♦', '2♥', '2♠', '2NT', '3♣', '3♦', '3NT'],
    'aabner_efter_2ru': ['2♥', '2♠', '2NT', '3♣', '3♦', '3NT', '4♥'],
}

# hp-vinduet, hænderne trækkes i: pr. regel i åbningen, ellers pr. situation (træningsskøn for svarer)
AABNING_VINDUE = [(23, 31), (21, 22), (23, 24), (19, 20), (17, 18), (6, 10), (6, 10)]
VINDUE = {'svarer_efter_2kl': (0, 17), 'aabner_efter_2ru': (17, 24)}


def forklaring(regel, hand, hp):
    fordeling = haand_streng(hand)
    c = regel['melding']
    return tx(f"{hp} hp og fordelingen {fordeling}: {c}. Meldingen viser: {regel['viser']}.",
              f"{hp} HCP and the shape {fordeling}: {c}. The call shows: {regel['viser_en']}.")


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


def traek(vindue):
    """En hånd i hp-vinduet: en tilfældig fordeling, derefter op til 300 trækninger."""
    hp_min, hp_max = vindue
    form = random.choice(R.FORMER)
    for _ in range(300):
        hand = {s: sorted(random.sample(range(2, 15), n), reverse=True) for s, n in zip(SUITS, form)}
        hp = R.hp_of([x for s in SUITS for x in hand[s]])
        if hp_min <= hp <= hp_max:
            return hand, hp, R.sp_of(R.lengths_of(hand), hp)
    return None


def sampler_for(sid):
    """En hånd i situationens hp-vindue (i åbningen et tilfældigt af reglernes vinduer); bruges af testen."""
    def sampler():
        vindue = random.choice(AABNING_VINDUE + [(0, 31)]) if sid == 'aabning' else VINDUE[sid]
        return traek(vindue)
    return sampler


def regel_sampler(sid, melding):
    """Trækker hånden til en tilfældig af de regler, der giver meldingen, og hånden skal have netop den regel som den første, der passer."""
    regler = [r for r in K.situationer[sid]['regler'] if r['melding'] == melding]

    def sampler():
        r = random.choice(regler)
        vindue = AABNING_VINDUE[K.situationer[sid]['regler'].index(r)] if sid == 'aabning' else VINDUE[sid]
        for _ in range(40000):
            sidst = traek(vindue)
            if not sidst:
                continue
            h = R.Haand(sidst[0])
            if K.naar_frem(sid, h) and K.svar(sid, h)[1] is r:
                return sidst
        return None
    return sampler


def auction(sid):
    """Uforstyrret meldeforløb med modstandernes pas: Makker og Dig melder på skift, Modstander på hver anden plads."""
    toks = K.forloeb(sid)[:-1]
    n = len(toks)
    return [['Modstander' if i % 2 else ('Dig' if (n - i) % 4 == 0 else 'Makker'), t] for i, t in enumerate(toks)]


def calls(sid):
    return sorted(CALLS[sid], key=lambda x: (0, 0) if x == 'Pas' else (1, rang(x)))


def _spoergsmaal(q, rigtig, forkerte, hvorfor):
    r = tx(*rigtig)
    return {"q": tx(*q), "correct": r, "options": [r] + [tx(*f) for f in forkerte], "why": tx(*hvorfor)}


BONUS = {
    'aabning': _spoergsmaal(
        ("Hvad viser en 2♦-åbning i Benjamin?", "What does a 2♦ opening show in Benjamin?"),
        ("Den stærkeste åbning: kunstig, krav til udgang", "The strongest opening: artificial, game forcing"),
        [("En svag to i ruder", "A weak two in diamonds"), ("Den svageste af de to stærke åbninger", "The weaker of the two strong openings")],
        ("2♦ er den stærkeste åbning og siger intet om ruder; 2♣ er stærk, men svagere; 2♥ og 2♠ er svage.",
         "2♦ is the strongest opening and says nothing about diamonds; 2♣ is strong but weaker; 2♥ and 2♠ are weak.")),
    'svarer_efter_2kl': _spoergsmaal(
        ("Hvad viser 2♦ over makkers 2♣?", "What does 2♦ show over partner's 2♣?"),
        ("Negativt svar: 0–7 hp", "A negative response: 0–7 HCP"),
        [("Mindst 8 hp og ruder", "At least 8 HCP and diamonds"), ("En naturlig ruderfarve", "A natural diamond suit")],
        ("Over 2♣ er 2♦ det negative svar; alle andre svar er positive. Åbner må ikke passe 2♣.",
         "Over 2♣, 2♦ is the negative response; all other responses are positive. Opener must not pass 2♣.")),
    'aabner_efter_2ru': _spoergsmaal(
        ("Må åbner passe efter 2♣ – 2♦?", "May opener pass after 2♣ – 2♦?"),
        ("Nej, åbner melder en farve eller en stærk melding", "No, opener bids a suit or a strong call"),
        [("Ja, 2♦ er et afslag", "Yes, 2♦ is a sign-off"), ("Ja, med en jævn hånd", "Yes, with a balanced hand")],
        ("2♣ er forcerende: åbner beskriver sin hånd med en naturlig farve.", "2♣ is forcing: opener describes the hand with a natural suit.")),
}

SITUATIONS, CLASSIFIERS, SAMPLERS, PER = {}, {}, {}, {}
for sid in K.raekkefoelge:
    SITUATIONS[sid] = {"rolle": K.rolle(sid), "auction": auction(sid), "calls": calls(sid), "bonus": BONUS[sid]}
    CLASSIFIERS[sid] = classify_for(sid)
    SAMPLERS[sid] = {m: regel_sampler(sid, m) for m in dict.fromkeys(r['melding'] for r in K.situationer[sid]['regler'])}
    PER[sid] = PER_CALL


def export_pool(path):
    return build_pool(path, SITUATIONS, CLASSIFIERS, SAMPLERS, PER)
