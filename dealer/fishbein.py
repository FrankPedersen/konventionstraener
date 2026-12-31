"""
Fishbein (forsvar mod spær på 3-trinnet) – træner bygget af regelfilen dealer/regler/fishbein.yaml, på samme måde som Leaping Michaels:
modulet har ingen regler selv, dealer/regelmotor.py læser filen og finder de rigtige svar. Ret reglerne i regelfilen og kør
`python3 build_pools.py fishbein`.

Situationer: Indmelder = hånden over modstandernes 3♣/3♦/3♥/3♠ (3NT, Fishbein, dobling eller pas); Svarer = makkers hånd efter
Fishbein-meldingen. Modstanderne åbner og passer. Huller findes med `python3 tools/tjek_fishbein.py --huller`.
"""
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import haand_streng, kald, rang

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'fishbein.yaml')
PER_CALL = 7

K = R.laes(REGELFIL)

# hp-intervallet, hænderne trækkes i (skøn): indmelder 0–22, svarer 0–16
HP_INDM, HP_SVAR = (0, 22), (0, 16)
BOGSTAV = {'♣': 'C', '♦': 'D', '♥': 'H', '♠': 'S'}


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


def _aabning(sid):
    """Spærreåbningens farve som bogstav (C, D, H, S)."""
    return BOGSTAV[K.forloeb(sid)[0][-1]]


def sampler_for(sid):
    """Højst 4 kort i spærrefarven (spæreren har 7+), højst 7 i en farve; kort i situationens hp-interval."""
    indm = K.rolle(sid) == 'Indmelder'
    hp_min, hp_max = HP_INDM if indm else HP_SVAR
    i = SUITS.index(_aabning(sid))

    def sampler():
        while True:
            form = R.traek_form()
            if max(form) <= 7 and form[i] <= 5:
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


def calls(sid):
    aab = K.forloeb(sid)[0]
    laveste = max(rang(x) for _, x in auction(sid)) + 1
    c = {'Pas', 'Dobl', '3♦', '3♥', '3♠', '3NT', '4♣', '4♦', '4♥', '4♠', '5♣'}
    c = {b for b in c if b in ('Pas', 'Dobl') or rang(b) >= laveste}
    return sorted(c, key=lambda x: (0, 0) if x in ('Pas', 'Dobl') else (1, rang(x)))


def _spoergsmaal(q, rigtig, forkerte, hvorfor):
    r = tx(*rigtig)
    return {"q": tx(*q), "correct": r, "options": [r] + [tx(*f) for f in forkerte], "why": tx(*hvorfor)}


def bonus(sid):
    f = K.forloeb(sid)
    aab = f[0]
    if K.rolle(sid) == 'Indmelder':
        return _spoergsmaal(
            (f"Hvad er dobling over modstandernes {aab}?", f"What is a double over the opponents' {aab}?"),
            ("Straf: mange kort i spærrefarven med toppe", "Penalty: length and honours in their suit"),
            [("Oplysning (takeout)", "Takeout"), ("Spørger efter makkers længste farve", "Asks partner for his longest suit")],
            ("I Fishbein er dobling straf, og næste farve er oplysning. Over 3♠ er oplysningsmeldingen 4♣.",
             "In Fishbein the double is for penalties and the next suit is takeout. Over 3♠ the takeout bid is 4♣."))
    return _spoergsmaal(
        (f"Må du passe på makkers oplysningsmelding {f[1]}?", f"May you pass partner's takeout bid {f[1]}?"),
        ("Ja, med lang farve i farven, han meldte", "Yes, with a long suit in the suit he bid"),
        [("Nej, aldrig", "No, never"), ("Kun med en svag hånd uden farve", "Only with a weak hand and no suit")],
        ("Makker svarer som på en oplysningsdobling og må passe, hvis han har lang farve i oplysningsfarven.",
         "Partner answers as to a takeout double and may pass with a long suit in the takeout suit."))


SITUATIONS, CLASSIFIERS, SAMPLERS, PER = {}, {}, {}, {}
for sid in K.raekkefoelge:
    SITUATIONS[sid] = {"rolle": K.rolle(sid), "auction": auction(sid), "calls": calls(sid), "bonus": bonus(sid)}
    CLASSIFIERS[sid] = classify_for(sid)
    SAMPLERS[sid] = {m: regel_sampler(sid, m) for m in dict.fromkeys(r['melding'] for r in K.situationer[sid]['regler'])}
    PER[sid] = PER_CALL


def export_pool(path):
    return build_pool(path, SITUATIONS, CLASSIFIERS, SAMPLERS, PER)
