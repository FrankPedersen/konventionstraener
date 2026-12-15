"""
Marionet Stayman, dansk version (2♣ over 1NT) – træner bygget af regelfilen dealer/regler/marionet-stayman-dk.yaml, på samme måde som Namyats:
modulet har ingen regler selv, dealer/regelmotor.py læser filen og finder de rigtige svar. Ret reglerne i regelfilen og kør
`python3 build_pools.py marionet-stayman-dk`.

Situationer: svarers 2♣, åbners relæ 2♦ og de videre meldinger (en major, begge majors, opfordring til udgang). Modstanderne passer.
Huller findes med `python3 tools/tjek_marionet_stayman_dk.py --huller`.
"""
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import haand_streng, kald, rang

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'marionet-stayman-dk.yaml')
PER_CALL = 7

K = R.laes(REGELFIL, roller={}, ejer_kaede=True)
for _sid in K.raekkefoelge:
    K.roller[_sid] = 'Svarer' if _sid.startswith('svarer') else 'Åbner'

CALLS = {
    'svarer_2kl': ['Pas', '2♣', '2♦', '2NT', '3♣', '3NT'],
    'aabner_2ru': ['Pas', '2♦', '2♥', '2♠', '2NT', '3NT'],
    'svarer_efter_2ru': ['Pas', '2♥', '2♠', '2NT', '3NT', '4♥', '4♠'],
    'aabner_efter_2hj': ['Pas', '2♠', '2NT', '3♥', '3♠', '3NT'],
    'aabner_efter_2sp': ['Pas', '2♥', '2NT', '3♥', '3♠', '3NT'],
    'svarer_efter_fit_sp': ['Pas', '2NT', '3♠', '3NT', '4♠', '4NT'],
    'svarer_efter_fit_hj': ['Pas', '2NT', '3♥', '3NT', '4♥', '4NT'],
    'aabner_efter_3sp': ['Pas', '3NT', '4♥', '4♠', '4NT', '5♠'],
    'aabner_efter_3hj': ['Pas', '3NT', '4♥', '4♠', '4NT', '5♥'],
    'aabner_efter_2sans': ['Pas', '3♥', '3♠', '3NT', '4♥', '4♠'],
}

# hp-vinduet, hænderne trækkes i: åbner har 1NT (15–17 og jævn), svarer 0–16
VINDUE_AABNER, VINDUE_SVARER = (15, 17), (0, 16)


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


def traek(sid):
    """En hånd i situationens hp-vindue: åbner jævn (1NT), svarer en tilfældig fordeling."""
    aabner = K.rolle(sid) == 'Åbner'
    hp_min, hp_max = VINDUE_AABNER if aabner else VINDUE_SVARER
    while True:
        form = random.choice(R.FORMER)
        if (sorted(form) in R.BALANCED) if aabner else max(form) <= 8:
            break
    for _ in range(300):
        hand = {s: sorted(random.sample(range(2, 15), n), reverse=True) for s, n in zip(SUITS, form)}
        hp = R.hp_of([x for s in SUITS for x in hand[s]])
        if hp_min <= hp <= hp_max:
            return hand, hp, R.sp_of(R.lengths_of(hand), hp)
    return None


def sampler_for(sid):
    """En hånd i situationens vindue; bruges af testen."""
    return lambda: traek(sid)


def regel_sampler(sid, melding):
    """Trækker hånden til en tilfældig af de regler, der giver meldingen, og hånden skal have netop den regel som den første, der passer."""
    regler = [r for r in K.situationer[sid]['regler'] if r['melding'] == melding]

    def sampler():
        r = random.choice(regler)
        for _ in range(40000):
            sidst = traek(sid)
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


def _sp(q, qe, r, re_, fk, hv, hve):
    return _spoergsmaal((q, qe), (r, re_), fk, (hv, hve))


BONUS = {
    'svarer_2kl': _sp("Hvad viser 2♣ over makkers 1NT i Marionet Stayman?", "What does 2♣ over partner's 1NT show in Puppet Stayman?",
                      "Mindst 9 hp og en eller to major 4-farver", "At least 9 HCP and one or two four-card majors",
                      [("Kun 5 spar eller 5 hjerter", "Only five spades or five hearts"), ("En svag hånd uden major", "A weak hand without a major")],
                      "Med en længere major bruges Jacoby. 2♣ viser en eller to 4-farver og mindst 9 hp.",
                      "With a longer major, Jacoby is used. 2♣ shows one or two four-card majors and at least 9 HCP."),
    'aabner_2ru': _sp("Hvad melder åbner over 2♣, uanset hånd?", "What does opener bid over 2♣, whatever his hand?",
                      "2♦, altid", "2♦, always",
                      [("2♥ eller 2♠ med en major 4-farve", "2♥ or 2♠ with a four-card major"), ("2NT med en jævn hånd", "2NT with a balanced hand")],
                      "2♦ er et relæ og siger intet om ruder: åbner melder det med og uden major 4-farve.",
                      "2♦ is a relay and says nothing about diamonds: opener bids it with or without a four-card major."),
    'svarer_efter_2ru': _sp("Hvilken major melder svarer med 4 spar efter 2♦?", "Which major does responder bid with four spades after 2♦?",
                      "Hjerter, den major han ikke har", "Hearts, the major he does not hold",
                      [("Spar, hans egen major", "Spades, his own major"), ("2NT", "2NT")],
                      "Svarer melder den major, han ikke har. Har åbner 4 spar, melder han dem.",
                      "Responder bids the major he does not hold. If opener has four spades, he bids them."),
    'aabner_efter_2hj': _sp("Hvad melder åbner med 4 spar efter svarers 2♥?", "What does opener bid with four spades after responder's 2♥?",
                      "2♠", "2♠", [("3♠", "3♠"), ("Pas", "Pass")],
                      "Svarer har ikke hjerter; 2♥ spørger efter spar. Åbner viser dem ved at melde 2♠.",
                      "Responder does not hold hearts; 2♥ asks for spades. Opener shows them by bidding 2♠."),
    'aabner_efter_2sp': _sp("Hvad melder åbner med 4 hjerter efter svarers 2♠?", "What does opener bid with four hearts after responder's 2♠?",
                      "2♥", "2♥", [("3♥", "3♥"), ("Pas", "Pass")],
                      "Svarer har ikke spar; 2♠ spørger efter hjerter. Åbner viser dem ved at melde 2♥.",
                      "Responder does not hold spades; 2♠ asks for hearts. Opener shows them by bidding 2♥."),
    'svarer_efter_fit_sp': _sp("Hvad melder svarer med 9 hp efter fundet spar-fit?", "What does responder bid with 9 HCP after a spade fit?",
                      "3♠, opfordring til udgang", "3♠, an invitation to game",
                      [("4♠", "4♠"), ("Pas", "Pass")],
                      "Med kun 9 hp opfordrer svarer; med udgangsværdier melder han 4♠.",
                      "With only 9 HCP responder invites; with values for game he bids 4♠."),
    'svarer_efter_fit_hj': _sp("Hvad melder svarer med 9 hp efter fundet hjerte-fit?", "What does responder bid with 9 HCP after a heart fit?",
                      "3♥, opfordring til udgang", "3♥, an invitation to game",
                      [("4♥", "4♥"), ("Pas", "Pass")],
                      "Med kun 9 hp opfordrer svarer; med udgangsværdier melder han 4♥.",
                      "With only 9 HCP responder invites; with values for game he bids 4♥."),
    'aabner_efter_3sp': _sp("Hvad gør åbner efter opfordringen 3♠?", "What does opener do after the invitation 3♠?",
                      "Passer med minimum (15 hp), melder 4♠ med maksimum (16–17 hp)", "Passes with a minimum (15 HCP), bids 4♠ with a maximum (16–17 HCP)",
                      [("Melder altid 4♠", "Always bids 4♠"), ("Passer altid", "Always passes")],
                      "Åbner svarer på invitationen efter styrken.", "Opener answers the invitation according to strength."),
    'aabner_efter_3hj': _sp("Hvad gør åbner efter opfordringen 3♥?", "What does opener do after the invitation 3♥?",
                      "Passer med minimum (15 hp), melder 4♥ med maksimum (16–17 hp)", "Passes with a minimum (15 HCP), bids 4♥ with a maximum (16–17 HCP)",
                      [("Melder altid 4♥", "Always bids 4♥"), ("Passer altid", "Always passes")],
                      "Åbner svarer på invitationen efter styrken.", "Opener answers the invitation according to strength."),
    'aabner_efter_2sans': _sp("Hvad viser svarers 2NT efter relæet?", "What does responder's 2NT show after the relay?",
                      "Begge majors (4-4) og 9 hp", "Both majors (4-4) and 9 HCP",
                      [("En jævn hånd uden major", "A balanced hand without a major"), ("20–21 hp", "20–21 HCP")],
                      "Svarer kan ikke melde den major, han ikke har, når han har begge. Derfor 2NT med 9 hp og 3NT med 10–14 hp.",
                      "With both majors responder cannot bid the major he lacks, so 2NT with 9 HCP and 3NT with 10–14 HCP."),
}

SITUATIONS, CLASSIFIERS, SAMPLERS, PER = {}, {}, {}, {}
for sid in K.raekkefoelge:
    SITUATIONS[sid] = {"rolle": K.rolle(sid), "auction": auction(sid), "calls": calls(sid), "bonus": BONUS[sid]}
    CLASSIFIERS[sid] = classify_for(sid)
    SAMPLERS[sid] = {m: regel_sampler(sid, m) for m in dict.fromkeys(r['melding'] for r in K.situationer[sid]['regler'])}
    PER[sid] = PER_CALL


def export_pool(path):
    return build_pool(path, SITUATIONS, CLASSIFIERS, SAMPLERS, PER)
