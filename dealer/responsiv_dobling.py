"""
Responsiv dobling (efter makkers indmelding eller dobling og modpartens støtte) – træner bygget af regelfilen
dealer/regler/responsiv-dobling.yaml på samme måde som Fishbein og Leaping Michaels: modulet har ingen regler selv,
dealer/regelmotor.py læser filen og finder de rigtige svar. Ret reglerne i regelfilen og kør `python3 build_pools.py responsiv-dobling`.

Rollen er Svarer: makker har meldt ind eller doblet, modparten har åbnet og støttet. Modstanderne melder kun åbning og støtte; ingen
andre meldinger. Huller findes med `python3 tools/tjek_responsiv_dobling.py --huller`.
"""
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import haand_streng, kald, rang

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'responsiv-dobling.yaml')
PER_CALL = 7

K = R.laes(REGELFIL)

HP = (0, 16)
BOGSTAV = {'♣': 'C', '♦': 'D', '♥': 'H', '♠': 'S'}
# Længst tilladte i modpartens (støttede) farve hos dig: modparten har støttet, så du har få
MAX_STOETTET = 3


def forklaring(regel, hand, hp):
    fordeling = haand_streng(hand)
    c = kald(regel['melding'])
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


def _stoettet(sid):
    """Farven, modparten åbnede og støttede (bogstav C, D, H, S)."""
    return BOGSTAV[K.forloeb(sid)[0][-1]]


def sampler_for(sid):
    """Højst tre kort i modpartens farve, højst syv i en farve; 0–16 hp. Højst 60 forsøg pr. fordeling."""
    i = SUITS.index(_stoettet(sid))
    hp_min, hp_max = HP

    def sampler():
        while True:
            form = random.choice(R.FORMER)
            if max(form) <= 7 and form[i] <= MAX_STOETTET:
                break
        for _ in range(60):
            hand = {s: sorted(random.sample(range(2, 15), n), reverse=True) for s, n in zip(SUITS, form)}
            hp = R.hp_of([x for s in SUITS for x in hand[s]])
            if hp_min <= hp <= hp_max:
                return hand, hp, R.sp_of(R.lengths_of(hand), hp)
        return None
    return sampler


def regel_sampler(sid, melding):
    """Trækker hånden til en regel, der giver meldingen; hånden skal have netop den regel som den første, der passer."""
    regler = [r for r in K.situationer[sid]['regler'] if r['melding'] == melding]
    base = sampler_for(sid)

    def sampler():
        r = random.choice(regler)
        for _ in range(20000):
            sidst = base()
            if not sidst:
                continue
            h = R.Haand(sidst[0])
            if K.naar_frem(sid, h) and not K.uden_for(sid, h) and K.svar(sid, h)[1] is r:
                return sidst
        return None
    return sampler


def auction(sid):
    """Modparten åbner, makker melder ind eller dobler, modparten støtter."""
    toks = K.forloeb(sid)[:-1]
    return [['Modstander' if i % 2 == 0 else 'Makker', kald(t)] for i, t in enumerate(toks)]


def calls(sid):
    """Meldeknapperne: reglernes meldinger, Pas, dobling og nærliggende bud, så der er mindst seks."""
    c = {r['melding'] for r in K.situationer[sid]['regler']} | {'Pas', 'Dobl'}
    laveste = max(rang(x) for _, x in auction(sid)) + 1
    for b in ['2♥', '2♠', '3♣', '3♦', '3♥', '3♠', '2NT', '3NT', '4♣', '4♦', '4♥', '4♠']:
        if len(c) >= 7:
            break
        if rang(b) >= laveste:
            c.add(b)
    c = {b for b in c if b in ('Pas', 'Dobl') or rang(b) >= laveste}
    return sorted(c, key=lambda x: (0, 0) if x == 'Pas' else (0, 1) if x == 'Dobl' else (1, rang(x)))


def _spoergsmaal(q, rigtig, forkerte, hvorfor):
    r = tx(*rigtig)
    return {"q": tx(*q), "correct": r, "options": [r] + [tx(*f) for f in forkerte], "why": tx(*hvorfor)}


def bonus(sid):
    f = K.forloeb(sid)
    seq = ' – '.join(kald(t) for t in f[:-1])
    if sid in ('r_1ru_x_2ru', 'r_1ru_x_3ru'):
        viser = ("Begge majorer; makker vælger sin bedste", "Both majors; partner picks his better one")
    elif sid == 'r_1hj_x_2hj':
        viser = ("Begge minorer; spar er den umeldte major og meldes naturligt", "Both minors; spades, the unbid major, is bid naturally")
    elif sid == 'r_1kl_1sp_2kl':
        viser = ("De to umeldte farver, ruder og hjerter", "The two unbid suits, diamonds and hearts")
    else:
        viser = ("De to umeldte farver, klør og ruder", "The two unbid suits, clubs and diamonds")
    return _spoergsmaal(
        (f"Hvad viser din dobling efter {seq}?", f"What does your double show after {seq}?"),
        viser,
        [("Straf: du vil gerne have modparten doblet", "Penalty: you want to double the opponents"),
         ("Støtte til makkers farve eller makkers oplysningsdobling i alle farver", "Support for partner's suit or for all suits after a takeout double")],
        ("Når modparten har støttet åbners farve, er din dobling responsiv, ikke straf. Den viser de to farver, ingen af parterne har meldt.",
         "When the opponents have raised opener's suit, your double is responsive, not for penalties. It shows the two suits neither side has bid."))


SITUATIONS, CLASSIFIERS, SAMPLERS, PER = {}, {}, {}, {}
for sid in K.raekkefoelge:
    SITUATIONS[sid] = {"rolle": K.rolle(sid), "auction": auction(sid), "calls": calls(sid), "bonus": bonus(sid)}
    CLASSIFIERS[sid] = classify_for(sid)
    SAMPLERS[sid] = {m: regel_sampler(sid, m) for m in dict.fromkeys(r['melding'] for r in K.situationer[sid]['regler'])}
    PER[sid] = PER_CALL


def export_pool(path):
    return build_pool(path, SITUATIONS, CLASSIFIERS, SAMPLERS, PER)
