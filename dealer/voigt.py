"""
Voigt (forsvar mod Multi 2♦) – træner bygget af regelfilen dealer/regler/voigt.yaml, på samme måde som Leaping Michaels:
modulet har ingen regler selv, dealer/regelmotor.py læser filen og finder de rigtige svar. Ret reglerne i regelfilen og kør
`python3 build_pools.py voigt`.

Situationer: Indmelder = hånden over modstandernes Multi 2♦ (dobling, 2♥, 2♠, 2NT, 3♣, 3♦, 3NT eller pas); Svarer = makkers hånd efter indmeldingen.
Modstanderne åbner Multi 2♦ og passer. Huller findes med `python3 tools/tjek_voigt.py --huller`.
"""
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import haand_streng, kald, rang

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'voigt.yaml')
PER_CALL = 7

K = R.laes(REGELFIL)

# hp-intervallet, hænderne trækkes i (skøn): indmelder 0–20, svarer 0–16
HP_INDM, HP_SVAR = (0, 20), (0, 16)

def forklaring(regel, hand, hp):
    fordeling = haand_streng(hand)
    c = regel['melding']
    return tx(f"{hp} hp og fordelingen {fordeling}: {'dobling' if c == 'Dobl' else c}. Meldingen viser: {regel['viser']}.",
              f"{hp} HCP and the shape {fordeling}: {'double' if c == 'Dobl' else c}. The call shows: {regel['viser_en']}.")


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


def sampler_for(sid):
    """Højst 8 kort i en farve; kort i situationens hp-interval."""
    hp_min, hp_max = HP_INDM if K.rolle(sid) == 'Indmelder' else HP_SVAR

    def sampler():
        while True:
            form = R.traek_form()
            if max(form) <= 8:
                break
        for _ in range(60):
            hand = {s: sorted(random.sample(range(2, 15), n), reverse=True) for s, n in zip(SUITS, form)}
            hp = R.hp_of([x for s in SUITS for x in hand[s]])
            if hp_min <= hp <= hp_max:
                return hand, hp, R.sp_of(R.lengths_of(hand), hp)
        return None
    return sampler


def regel_sampler(sid, melding):
    """Trækker hånden til en regel, der giver meldingen, og hånden skal have netop den regel som den første, der passer."""
    regler = [r for r in K.situationer[sid]['regler'] if r['melding'] == melding]
    base = sampler_for(sid)

    def sampler():
        r = random.choice(regler)
        for _ in range(20000):
            sidst = base()
            if not sidst:
                continue
            h = R.Haand(sidst[0])
            if K.naar_frem(sid, h) and K.svar(sid, h)[1] is r:
                return sidst
        return None
    return sampler


def auction(sid):
    """Modstanderne åbner og passer; som Svarer er makkers melding med."""
    toks = K.forloeb(sid)[:-1]
    if K.rolle(sid) == 'Indmelder':
        return [['Modstander', kald(toks[0])]]
    return [['Modstander' if i % 2 == 0 else 'Makker' if i == 1 else 'Modstander', kald(t)] for i, t in enumerate(toks)]


ALLE = ['Pas', 'Dobl', '2♥', '2♠', '2NT', '3♣', '3♦', '3♥', '3♠', '3NT', '4♣', '4♦', '4♥', '4♠', '5♣', '5♦']


def calls(sid):
    laveste = max(rang(x) for _, x in auction(sid)) + 1
    c = [b for b in ALLE if b in ('Pas', 'Dobl') or rang(b) >= laveste]
    if K.rolle(sid) == 'Svarer':
        c = [b for b in c if b != 'Dobl']
    return sorted(c, key=lambda x: (0, 0) if x in ('Pas', 'Dobl') else (1, rang(x)))


def _spoergsmaal(q, rigtig, forkerte, hvorfor):
    r = tx(*rigtig)
    return {"q": tx(*q), "correct": r, "options": [r] + [tx(*f) for f in forkerte], "why": tx(*hvorfor)}


def _sp(q, qe, r, re_, fk, hv, hve):
    return _spoergsmaal((q, qe), (r, re_), fk, (hv, hve))


BONUS = {
    'vg_indm': _sp("Hvad viser dobling af Multi 2♦ i Voigt?", "What does a double of Multi 2♦ show in Voigt?",
                   "Åbningshånd med mindst 4 hjerter", "An opening hand with at least four hearts",
                   [("Oplysning med de umeldte farver", "Takeout of the unbid suits"), ("En stærk hånd uden major", "A strong hand without a major")],
                   "I Voigt viser dobling hjerter og 2♥ viser spar. 2♠ viser 5-5 i minorfarverne, og 2NT 16–18 hp med hold i begge majorer.",
                   "In Voigt a double shows hearts and 2♥ shows spades. 2♠ shows 5-5 in the minors and 2NT 16–18 HCP with both majors stopped."),
    'vg_svar_dobl': _sp("Hvad viser 2♠ efter makkers dobling?", "What does 2♠ show after partner's double?",
                   "Udgangskrav; lover ikke sparhold", "Game forcing; does not promise a spade stopper",
                   [("Naturlig sparfarve", "A natural spade suit"), ("Svag melding", "A weak bid")],
                   "Efter dobling er 2♥ svag og andre støttemeldinger limit. 2♠ er udgangskrav, og 2NT/3NT lover sparhold.",
                   "After the double 2♥ is weak and other raises are limit. 2♠ is game forcing, and 2NT/3NT promise a spade stopper."),
    'vg_svar_2hj': _sp("Hvad viser 3♥ efter makkers 2♥?", "What does 3♥ show after partner's 2♥?",
                   "Udgangskrav; lover ikke hjerterhold", "Game forcing; does not promise a heart stopper",
                   [("Støtte til hjerter", "Heart support"), ("Svag melding", "A weak bid")],
                   "2♥ viser spar. Svar 2♠ er svagt, og 3♥ er udgangskrav uden løfte om hjerterhold.",
                   "2♥ shows spades. 2♠ in reply is weak, and 3♥ is game forcing with no promise of a heart stopper."),
    'vg_svar_2sp': _sp("Hvad viser 3♣ eller 3♦ efter makkers 2♠?", "What does 3♣ or 3♦ show after partner's 2♠?",
                   "Svaghed: valg af den bedste minor", "Weakness: a choice of the better minor",
                   [("Udgangskrav", "Game forcing"), ("10–12 hp med en lang minor", "10–12 HCP with a long minor")],
                   "2♠ viser 5-5 i minorfarverne. 3♣/3♦ er svaghed; 3♥/3♠ er en god 5-farve og rundekrav.",
                   "2♠ shows 5-5 in the minors. 3♣/3♦ is weak; 3♥/3♠ is a good five-card suit and forcing for a round."),
    'vg_svar_3kl': _sp("Hvad viser 4♣ efter makkers 3♣?", "What does 4♣ show after partner's 3♣?",
                   "Støtte og svaghed", "Support and weakness",
                   [("Støtte og 10–12 hp", "Support and 10–12 HCP"), ("Gerber", "Gerber")],
                   "Støtte til 4. trin er svaghed; støtte til 5. trin viser 10–12 hp.",
                   "Support at the four level is weak; support at the five level shows 10–12 HCP."),
    'vg_svar_3ru': _sp("Hvad viser 5♦ efter makkers 3♦?", "What does 5♦ show after partner's 3♦?",
                   "Støtte og 10–12 hp", "Support and 10–12 HCP",
                   [("Støtte og svaghed", "Support and weakness"), ("Et spærrebud", "A preempt")],
                   "Støtte til 4. trin er svaghed; støtte til 5. trin viser 10–12 hp.",
                   "Support at the four level is weak; support at the five level shows 10–12 HCP."),
}

SITUATIONS, CLASSIFIERS, SAMPLERS, PER = {}, {}, {}, {}
for sid in K.raekkefoelge:
    SITUATIONS[sid] = {"rolle": K.rolle(sid), "auction": auction(sid), "calls": calls(sid), "bonus": BONUS[sid]}
    CLASSIFIERS[sid] = classify_for(sid)
    SAMPLERS[sid] = {m: regel_sampler(sid, m) for m in dict.fromkeys(r['melding'] for r in K.situationer[sid]['regler'])}
    PER[sid] = PER_CALL


def export_pool(path):
    return build_pool(path, SITUATIONS, CLASSIFIERS, SAMPLERS, PER)
