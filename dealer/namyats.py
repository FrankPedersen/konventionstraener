"""
Namyats (4♣ / 4♦) – træner bygget af regelfilen dealer/regler/namyats.yaml, på samme måde som Ekren 2♦ og Josephine: modulet har ingen
regler selv, dealer/regelmotor.py læser filen og finder de rigtige svar. Ret reglerne i regelfilen og kør `python3 build_pools.py namyats`.

Meldeforløbet er uforstyrret (modstanderne passer), og rollen er hånden: Åbner (åbningen 4♣/4♥ eller 4♦/4♠ og genmeldingen efter relæet)
eller Svarer (afslag eller relæ, også efter dobling af 4♣/4♦). Huller i reglerne findes med `python3 tools/tjek_namyats.py --huller`.
"""
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import rang, haand_streng

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'namyats.yaml')
PER_CALL = 7

K = R.laes(REGELFIL, roller={}, ejer_kaede=True)
for _sid in K.raekkefoelge:
    K.roller[_sid] = 'Svarer' if _sid.startswith('svarer') else 'Åbner'

# Meldeknapperne: reglernes meldinger og de nærliggende bud
CALLS = {
    'aabning_hj': ['Pas', '1♥', '2♥', '3♥', '4♦', '4♣', '4♥'],
    'aabning_sp': ['Pas', '1♠', '2♠', '3♠', '4♣', '4♦', '4♠'],
    'svarer_efter_4kl': ['Pas', '4♦', '4♥', '4♠', '4NT', '5♥', '6♥'],
    'svarer_efter_4ru': ['Pas', '4♥', '4♠', '4NT', '5♦', '5♠', '6♠'],
    'svarer_efter_dobl_4kl': ['Pas', '4♦', '4♥', '4♠', '4NT', '5♥', '6♥'],
    'svarer_efter_dobl_4ru': ['Pas', '4♥', '4♠', '4NT', '5♦', '5♠', '6♠'],
    'aabner_efter_relae_hj': ['Pas', '4♥', '4♠', '4NT', '5♣', '5♦', '5♥'],
    'aabner_efter_relae_sp': ['Pas', '4♠', '4NT', '5♣', '5♦', '5♥', '5♠'],
}

# hp-intervallet, hænderne trækkes i
HP = {'aabning_hj': (4, 16), 'aabning_sp': (4, 16), 'svarer_efter_4kl': (0, 19), 'svarer_efter_4ru': (0, 19),
      'svarer_efter_dobl_4kl': (0, 19), 'svarer_efter_dobl_4ru': (0, 19),
      'aabner_efter_relae_hj': (11, 15), 'aabner_efter_relae_sp': (11, 15)}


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


def _major(sid):
    return 'H' if sid.endswith(('hj', '4kl')) else 'S'


def _form_passer(sid, form):
    if max(form) > 9:
        return False
    major = form[SUITS.index(_major(sid))]
    anden = form[SUITS.index('S' if _major(sid) == 'H' else 'H')]
    if sid.startswith('svarer'):
        return True
    return major >= 7 and anden <= 4


def sampler_for(sid):
    """En fordeling, der kan stå i situationen (jævnt trukket), og kort i situationens hp-interval."""
    hp_min, hp_max = HP[sid]

    def sampler():
        while True:
            form = random.choice(R.FORMER)
            if _form_passer(sid, form):
                break
        for _ in range(40):
            hand = {s: sorted(random.sample(range(2, 15), n), reverse=True) for s, n in zip(SUITS, form)}
            hp = R.hp_of([x for s in SUITS for x in hand[s]])
            if hp_min <= hp <= hp_max:
                break
        return hand, hp, R.sp_of(R.lengths_of(hand), hp)
    return sampler


def regel_sampler(sid, melding):
    """Trækker hånden til en tilfældig af de regler, der giver meldingen, og hånden skal have netop den regel som den første, der passer."""
    regler = [r for r in K.situationer[sid]['regler'] if r['melding'] == melding]
    base = sampler_for(sid)

    def sampler():
        r = random.choice(regler)
        for _ in range(4000):
            sidst = base()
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
    'aabning_hj': _spoergsmaal(
        ("Hvad viser 4♣-åbningen (Namyats)?", "What does a 4♣ opening (Namyats) show?"),
        ("En stærk 4♥-åbning: 7+ hjerter og 8–9 stik", "A strong 4♥ opening: 7+ hearts and 8–9 tricks"),
        [("En naturlig klørspærreåbning", "A natural club preempt"), ("En stærk hånd med klør og hjerter", "A strong hand with clubs and hearts")],
        ("4♣ er kunstigt og siger intet om klør. Direkte 4♥ er den svagere spærreåbning.",
         "4♣ is artificial and says nothing about clubs. A direct 4♥ is the weaker preempt.")),
    'aabning_sp': _spoergsmaal(
        ("Hvad viser 4♦-åbningen (Namyats)?", "What does a 4♦ opening (Namyats) show?"),
        ("En stærk 4♠-åbning: 7+ spar og 8–9 stik", "A strong 4♠ opening: 7+ spades and 8–9 tricks"),
        [("En naturlig ruderspærreåbning", "A natural diamond preempt"), ("En stærk hånd med ruder og spar", "A strong hand with diamonds and spades")],
        ("4♦ er kunstigt og siger intet om ruder. Direkte 4♠ er den svagere spærreåbning.",
         "4♦ is artificial and says nothing about diamonds. A direct 4♠ is the weaker preempt.")),
    'svarer_efter_4kl': _spoergsmaal(
        ("Hvad viser 4♦ over makkers 4♣ (Namyats)?", "What does 4♦ over partner's 4♣ (Namyats) show?"),
        ("Et relæ: sleminteresse, og åbner uddyber", "A relay: slam interest, and opener describes"),
        [("Et afslag: åbner skal melde 4♥", "A sign-off: opener must bid 4♥"), ("Naturligt: en god ruderfarve", "Natural: a good diamond suit")],
        ("Over 4♣ er 4♥ afslaget (åbner passer), og 4♦ er relæet. Det er netop det, der ofte byttes om.",
         "Over 4♣ the sign-off is 4♥ (opener passes) and the relay is 4♦. This is the pair that is often swapped.")),
    'svarer_efter_4ru': _spoergsmaal(
        ("Hvad viser 4♥ over makkers 4♦ (Namyats)?", "What does 4♥ over partner's 4♦ (Namyats) show?"),
        ("Et relæ: sleminteresse, og åbner uddyber", "A relay: slam interest, and opener describes"),
        [("Et afslag: åbner skal melde 4♠", "A sign-off: opener must bid 4♠"), ("Naturligt: en god hjertefarve", "Natural: a good heart suit")],
        ("Over 4♦ er 4♠ afslaget (åbner passer), og 4♥ er relæet.",
         "Over 4♦ the sign-off is 4♠ (opener passes) and the relay is 4♥.")),
    'aabner_efter_relae_hj': _spoergsmaal(
        ("Hvad melder åbner efter 4♣ – 4♦ med et minimum?", "What does opener bid after 4♣ – 4♦ with a minimum?"),
        ("4♥: stop i udgang", "4♥: stop in game"), [("4♠: cuebid", "4♠: a cue-bid"), ("4NT: nøglekortsspørgsmål", "4NT: a key-card ask")],
        ("Relæet beder åbner uddybe. Minimum melder trumffarven; med maksimum og en kontrol i en sidefarve cuebider åbner den billigste.",
         "The relay asks opener to describe. A minimum bids the trump suit; with a maximum and a side-suit control opener cue-bids the cheapest.")),
    'aabner_efter_relae_sp': _spoergsmaal(
        ("Hvad melder åbner efter 4♦ – 4♥ med et minimum?", "What does opener bid after 4♦ – 4♥ with a minimum?"),
        ("4♠: stop i udgang", "4♠: stop in game"), [("5♣: cuebid", "5♣: a cue-bid"), ("4NT: nøglekortsspørgsmål", "4NT: a key-card ask")],
        ("Relæet beder åbner uddybe. Minimum melder trumffarven; med maksimum og en kontrol i en sidefarve cuebider åbner den billigste.",
         "The relay asks opener to describe. A minimum bids the trump suit; with a maximum and a side-suit control opener cue-bids the cheapest.")),
}

BONUS['svarer_efter_dobl_4kl'] = _spoergsmaal(
    ("Hvad betyder 4♦ over makkers 4♣, når modparten har doblet?", "What does 4♦ over partner's 4♣ mean when the opponents have doubled?"),
    ("Stadig relæet: sleminteresse, og åbner uddyber", "Still the relay: slam interest, and opener describes"),
    [("Naturligt: en god ruderfarve", "Natural: a good diamond suit"), ("Et afslag: åbner skal melde 4♥", "A sign-off: opener must bid 4♥")],
    ("Dobling ændrer ikke svarene: 4♥ er afslag og 4♦ relæ.", "A double does not change the responses: 4♥ is the sign-off and 4♦ the relay."))
BONUS['svarer_efter_dobl_4ru'] = _spoergsmaal(
    ("Hvad betyder 4♥ over makkers 4♦, når modparten har doblet?", "What does 4♥ over partner's 4♦ mean when the opponents have doubled?"),
    ("Stadig relæet: sleminteresse, og åbner uddyber", "Still the relay: slam interest, and opener describes"),
    [("Naturligt: en god hjertefarve", "Natural: a good heart suit"), ("Et afslag: åbner skal melde 4♠", "A sign-off: opener must bid 4♠")],
    ("Dobling ændrer ikke svarene: 4♠ er afslag og 4♥ relæ.", "A double does not change the responses: 4♠ is the sign-off and 4♥ the relay."))

SITUATIONS, CLASSIFIERS, SAMPLERS, PER = {}, {}, {}, {}
for sid in K.raekkefoelge:
    SITUATIONS[sid] = {"rolle": K.rolle(sid), "auction": auction(sid), "calls": calls(sid), "bonus": BONUS[sid]}
    CLASSIFIERS[sid] = classify_for(sid)
    SAMPLERS[sid] = {m: regel_sampler(sid, m) for m in dict.fromkeys(r['melding'] for r in K.situationer[sid]['regler'])}
    PER[sid] = PER_CALL


def export_pool(path):
    return build_pool(path, SITUATIONS, CLASSIFIERS, SAMPLERS, PER)
