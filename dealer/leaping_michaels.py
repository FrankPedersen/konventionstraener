"""
Leaping Michaels (4♣ / 4♦ mod spærreåbning i major) – træner bygget af regelfilen dealer/regler/leaping-michaels.yaml, på samme måde som
Cappelletti og Ekren: modulet har ingen regler selv, dealer/regelmotor.py læser filen og finder de rigtige svar. Ret reglerne i regelfilen
og kør `python3 build_pools.py leaping-michaels`.

Situationer: Indmelder = hånden, der melder 4♣/4♦ over modstandernes 2♥/2♠/3♥/3♠; Svarer = makkers hånd, der vælger udgangen. Modstanderne
passer. Huller findes med `python3 tools/tjek_leaping_michaels.py --huller`.
"""
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import haand_streng, kald, rang

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'leaping-michaels.yaml')
PER_CALL = 7

K = R.laes(REGELFIL)

# hp-intervallet, hænderne trækkes i: indmelderen har udgangsstyrke (skøn), svarer 0–16
HP_INDM, HP_SVAR = (14, 21), (0, 16)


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


def _aabning(sid):
    """(åbningens farve, den anden major) som bogstaver, fx ('H', 'S') for 2♥/3♥."""
    f = K.forloeb(sid)[0]
    return ('H', 'S') if '♥' in f else ('S', 'H')


FORMER_INDM = {}
for _sid in K.raekkefoelge:
    if K.rolle(_sid) == 'Indmelder':
        _, an = _aabning(_sid)
        i = SUITS.index(an)
        FORMER_INDM[_sid] = [f for f in R.FORMER if f[i] >= 5 and max(f[SUITS.index('D')], f[SUITS.index('C')]) >= 5 and max(f) <= 8]


def sampler_for(sid):
    """Indmelder: en fordeling med mindst 5-5 i den anden major og en minor; svarer: trukket som ved bordet (højst 7 i en farve, højst 4 i
    modstandernes farve). Kort i situationens hp-interval."""
    indm = K.rolle(sid) == 'Indmelder'
    hp_min, hp_max = HP_INDM if indm else HP_SVAR
    aab = _aabning(sid)[0]

    def sampler():
        while True:
            form = R.traek_form(FORMER_INDM[sid] if indm else R.FORMER)
            if indm or (max(form) <= 7 and form[SUITS.index(aab)] <= 4):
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
        for _ in range(6000):
            sidst = base()
            if not sidst:
                continue
            h = R.Haand(sidst[0])
            if K.naar_frem(sid, h) and K.svar(sid, h)[1] is r:
                return sidst
        return None
    return sampler


def auction(sid):
    """Modstanderne åbner og passer; makker melder 4♣/4♦, når rollen er Svarer."""
    toks = K.forloeb(sid)[:-1]
    return [['Modstander' if i % 2 == 0 else 'Makker', kald(t)] for i, t in enumerate(toks)] if K.rolle(sid) == 'Svarer' else \
        [['Modstander', kald(toks[0])]]


def calls(sid):
    f = K.forloeb(sid)
    aab = f[0]
    if K.rolle(sid) == 'Indmelder':
        c = {'Pas', 'X', '2♠', '3♣', '3♠', '3NT', '4♣', '4♦', '4♥', '4♠'}
    else:
        major = '♠' if '♥' in aab else '♥'
        minor = f[1][-1]
        c = {'Pas', f'4{major}', f'5{minor}', '4NT', '6' + major, '3NT', '4♥', '4♠'}
    laveste = max(rang(x) for _, x in auction(sid)) + 1
    c = {b for b in c if b in ('Pas', 'X') or rang(b) >= laveste}
    return sorted(c, key=lambda x: (0, 0) if x in ('Pas', 'X') else (1, rang(x)))


def _spoergsmaal(q, rigtig, forkerte, hvorfor):
    r = tx(*rigtig)
    return {"q": tx(*q), "correct": r, "options": [r] + [tx(*f) for f in forkerte], "why": tx(*hvorfor)}


def bonus(sid):
    f = K.forloeb(sid)
    aab = f[0]
    an = 'spar' if '♥' in aab else 'hjerter'
    an_en = 'spades' if '♥' in aab else 'hearts'
    if K.rolle(sid) == 'Indmelder':
        return _spoergsmaal(
            (f"Hvad viser 4♣ over modstandernes {aab}?", f"What does 4♣ show over the opponents' {aab}?"),
            (f"Klør og {an}, mindst 5-5, krav til udgang", f"Clubs and {an_en}, at least 5-5, game forcing"),
            [("En naturlig kløråbning til udgang", "A natural game-level club bid"), (f"Klør og {'hjerter' if an == 'spar' else 'spar'}", f"Clubs and {'hearts' if an == 'spar' else 'spades'}")],
            (f"4♣ siger klør og den anden major, her {an}; 4♦ siger ruder og {an}. Meldingen er krav til udgang.",
             f"4♣ shows clubs and the other major, here {an_en}; 4♦ shows diamonds and {an_en}. The bid is game forcing."))
    return _spoergsmaal(
        (f"Må du passe på makkers {f[1]} efter {aab}?", f"May you pass partner's {f[1]} after {aab}?"),
        ("Nej, den er krav til udgang", "No, it is forcing to game"),
        [("Ja, med en svag hånd", "Yes, with a weak hand"), ("Ja, hvis du har klør/ruder", "Yes, with clubs/diamonds")],
        ("Leaping Michaels er krav til udgang: vælg udgangen i majoren eller minoren.",
         "Leaping Michaels is forcing to game: choose game in the major or the minor."))


SITUATIONS, CLASSIFIERS, SAMPLERS, PER = {}, {}, {}, {}
for sid in K.raekkefoelge:
    SITUATIONS[sid] = {"rolle": K.rolle(sid), "auction": auction(sid), "calls": calls(sid), "bonus": bonus(sid)}
    CLASSIFIERS[sid] = classify_for(sid)
    SAMPLERS[sid] = {m: regel_sampler(sid, m) for m in dict.fromkeys(r['melding'] for r in K.situationer[sid]['regler'])}
    PER[sid] = PER_CALL


def export_pool(path):
    return build_pool(path, SITUATIONS, CLASSIFIERS, SAMPLERS, PER)
