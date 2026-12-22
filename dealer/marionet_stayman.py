"""
Marionet Stayman (Puppet Stayman over 2NT og 1NT) – træner bygget af regelfilen dealer/regler/marionet-stayman.yaml, på samme måde som Namyats og
Josephine: modulet har ingen regler selv, dealer/regelmotor.py læser filen og finder de rigtige svar. Ret reglerne i regelfilen og kør
`python3 build_pools.py marionet-stayman`.

Meldeforløbet er uforstyrret (modstanderne passer), og rollen er hånden: Åbner (2NT med 20–21 hp eller 1NT med 15–17 hp, der svarer på 3♣ og vælger udgang)
eller Svarer (3♣ og fittet). Huller i reglerne findes med `python3 tools/tjek_marionet_stayman.py --huller`.
"""
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import rang, haand_streng

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'marionet-stayman.yaml')
PER_CALL = 7

K = R.laes(REGELFIL, roller={}, ejer_kaede=True)
for _sid in K.raekkefoelge:
    K.roller[_sid] = 'Svarer' if _sid.startswith('svarer') else 'Åbner'

CALLS = {
    'svarer_puppet': ['Pas', '3♣', '3♦', '3♥', '3♠', '3NT', '4♥'],
    'aabner_efter_3kl': ['Pas', '3♦', '3♥', '3♠', '3NT', '4♥', '4♠'],
    'svarer_efter_3ru': ['Pas', '3♥', '3♠', '3NT', '4♦', '4♥', '4♠'],
    'aabner_efter_3sp': ['Pas', '3NT', '4♦', '4♥', '4♠', '4NT'],
    'aabner_efter_3hj': ['Pas', '3♠', '3NT', '4♦', '4♥', '4♠'],
    'aabner_efter_4ru': ['Pas', '4♥', '4♠', '4NT', '5♣', '5♦'],
    'svarer_efter_3hj': ['Pas', '3♠', '3NT', '4♦', '4♥', '4♠'],
    'svarer_efter_3sp': ['Pas', '3NT', '4♣', '4♦', '4♥', '4♠'],
    'svarer_puppet_1nt': ['Pas', '2♣', '2♦', '3♣', '3♥', '3NT', '4♥'],
    'aabner_efter_3kl_1nt': ['Pas', '3♦', '3♥', '3♠', '3NT', '4♥', '4♠'],
    'svarer_efter_3ru_1nt': ['Pas', '3♥', '3♠', '3NT', '4♥', '4♠'],
    'aabner_efter_3sp_1nt': ['Pas', '3NT', '4♦', '4♥', '4♠', '4NT'],
    'aabner_efter_3hj_1nt': ['Pas', '3♠', '3NT', '4♦', '4♥', '4♠'],
    'svarer_efter_3hj_1nt': ['Pas', '3♠', '3NT', '4♦', '4♥', '4♠'],
    'svarer_efter_3sp_1nt': ['Pas', '3NT', '4♣', '4♦', '4♥', '4♠'],
}

# Åbner: 2NT = 20–21 hp jævn. Svarer: 0–10 hp (5+ til udgang); 11+ er slem (ikke med).
HP_AABNER, HP_SVARER = (20, 21), (0, 10)
HP_AABNER_1NT, HP_SVARER_1NT = (15, 17), (10, 14)
JAEVNE = [f for f in R.FORMER if sorted(f) in ([3, 3, 3, 4], [2, 3, 4, 4], [2, 3, 3, 5])]
SPAR, HJERTER = SUITS.index('S'), SUITS.index('H')
FIRE_MAJOR = [f for f in JAEVNE if (f[SPAR] == 4 or f[HJERTER] == 4) and f[SPAR] <= 4 and f[HJERTER] <= 4]
SVARER_FORMER = [f for f in R.FORMER if max(f) <= 6 and f[SPAR] <= 5 and f[HJERTER] <= 5]
# Over 1NT: svarer har aldrig 5-5 i major (overføringer) og kan have 4-4 (Stayman, tælles med i den første situation)
JAEVNE_UDEN_5 = [f for f in JAEVNE if f[SPAR] <= 4 and f[HJERTER] <= 4]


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


def sampler_for(sid):
    """Åbner: jævn hånd med 20–21 hp (efter 3♦ med en 4-korts major); svarer: fordelinger som ved bordet med højst 5 i en major og 0–10 hp."""
    aabner = K.rolle(sid) == 'Åbner'
    en_nt = sid.endswith('_1nt')
    if en_nt:
        hp_min, hp_max = HP_AABNER_1NT if aabner else HP_SVARER_1NT
        former = (JAEVNE if sid == 'aabner_efter_3kl_1nt' else JAEVNE_UDEN_5) if aabner else SVARER_FORMER
    else:
        hp_min, hp_max = HP_AABNER if aabner else HP_SVARER
        former = (JAEVNE if sid == 'aabner_efter_3kl' else FIRE_MAJOR) if aabner else SVARER_FORMER

    def sampler():
        form = R.traek_form(former)
        for _ in range(4000):
            hand = {s: sorted(random.sample(range(2, 15), n), reverse=True) for s, n in zip(SUITS, form)}
            hp = R.hp_of([x for s in SUITS for x in hand[s]])
            if hp_min <= hp <= hp_max:
                return hand, hp, R.sp_of(R.lengths_of(hand), hp)
        return None
    return sampler


def regel_sampler(sid, melding):
    """Trækker hånden til en tilfældig af de regler, der giver meldingen, og hånden skal have netop den regel som den første, der passer."""
    regler = [r for r in K.situationer[sid]['regler'] if r['melding'] == melding]
    base = sampler_for(sid)

    def sampler():
        r = random.choice(regler)
        for _ in range(4000):
            sidst = base()
            if not sidst:
                continue
            h = R.Haand(sidst[0])
            if K.naar_frem(sid, h) and K.svar(sid, h)[1] is r:
                return sidst
        return None
    return sampler


def auction(sid):
    """Uforstyrret meldeforløb med modstandernes pas: åbner melder 2NT, makker og Dig melder på skift."""
    aabner = K.rolle(sid) == 'Åbner'
    ud = []
    for i, tok in enumerate(K.forloeb(sid)[:-1]):
        if i % 2:
            who = 'Modstander'
        else:
            who = 'Dig' if ((i // 2) % 2 == 0) == aabner else 'Makker'
        ud.append([who, tok])
    return ud


def calls(sid):
    return sorted(CALLS[sid], key=lambda x: (0, 0) if x == 'Pas' else (1, rang(x)))


def _spoergsmaal(q, rigtig, forkerte, hvorfor):
    r = tx(*rigtig)
    return {"q": tx(*q), "correct": r, "options": [r] + [tx(*f) for f in forkerte], "why": tx(*hvorfor)}


BONUS = {
    'svarer_puppet': _spoergsmaal(
        ("Hvad spørger 3♣ over makkers 2NT om?", "What does 3♣ ask about over partner's 2NT?"),
        ("Om åbner har en 4- eller 5-korts major", "Whether opener has a four- or five-card major"),
        [("Om åbner har klør", "Whether opener has clubs"), ("Om åbner har en 4-korts major, men ikke en 5-korts", "Whether opener has a four-card major, but not a five-card one")],
        ("Puppet Stayman spørger efter både 4- og 5-korts major, derfor melder svarer 3♣ også med kun 3 kort i en major.",
         "Puppet Stayman asks about both four- and five-card majors, so responder bids 3♣ even with only three cards in a major.")),
    'aabner_efter_3kl': _spoergsmaal(
        ("Hvad viser åbners 3♦ efter 3♣?", "What does opener's 3♦ show after 3♣?"),
        ("En 4-korts major (eller begge) og ingen 5-korts major", "A four-card major (or both) and no five-card major"),
        [("En naturlig ruderfarve", "A natural diamond suit"), ("5 kort i en major", "Five cards in a major")],
        ("3♥ og 3♠ viser 5 kort, 3♦ viser en 4-korts major, og 3NT viser ingen 4- eller 5-korts major.",
         "3♥ and 3♠ show five cards, 3♦ shows a four-card major, and 3NT shows no four- or five-card major.")),
    'svarer_efter_3ru': _spoergsmaal(
        ("Hvad melder du efter 3♣ – 3♦ med 4 hjerter og 3 spar?", "What do you bid after 3♣ – 3♦ with four hearts and three spades?"),
        ("3♠: den anden major viser 4 hjerter", "3♠: the other major shows four hearts"),
        [("3♥: hjerter, som du har 4 af", "3♥: hearts, which you hold four of"), ("4♦: begge major", "4♦: both majors")],
        ("Efter 3♦ melder svarer den anden major: 3♠ viser 4 hjerter, 3♥ viser 4 spar, og 4♦ viser begge.",
         "After 3♦ responder bids the other major: 3♠ shows four hearts, 3♥ shows four spades, and 4♦ shows both.")),
    'aabner_efter_3sp': _spoergsmaal(
        ("Hvad melder åbner efter 3♣ – 3♦ – 3♠ med 4 hjerter?", "What does opener bid after 3♣ – 3♦ – 3♠ with four hearts?"),
        ("4♥: fit, så den stærke hånd spiller", "4♥: a fit, so the strong hand declares"),
        [("4♠: sparudgang", "4♠: the spade game"), ("3NT: ingen major", "3NT: no major")],
        ("Svarers 3♠ viser 4 hjerter. Har åbner 4 hjerter, er der fit, og åbner melder 4♥; ellers 3NT.",
         "Responder's 3♠ shows four hearts. With four hearts opener has a fit and bids 4♥; otherwise 3NT.")),
    'aabner_efter_3hj': _spoergsmaal(
        ("Hvad melder åbner efter 3♣ – 3♦ – 3♥ med 4 spar?", "What does opener bid after 3♣ – 3♦ – 3♥ with four spades?"),
        ("4♠: fit, så den stærke hånd spiller", "4♠: a fit, so the strong hand declares"),
        [("4♥: hjerteudgang", "4♥: the heart game"), ("3NT: ingen major", "3NT: no major")],
        ("Svarers 3♥ viser 4 spar. Har åbner 4 spar, er der fit, og åbner melder 4♠; ellers 3NT.",
         "Responder's 3♥ shows four spades. With four spades opener has a fit and bids 4♠; otherwise 3NT.")),
    'aabner_efter_4ru': _spoergsmaal(
        ("Hvad viser svarers 4♦ efter 3♣ – 3♦?", "What does responder's 4♦ show after 3♣ – 3♦?"),
        ("4+ kort i begge major: åbner vælger udgangen", "Four or more cards in both majors: opener chooses the game"),
        [("En naturlig ruderfarve", "A natural diamond suit"), ("Sleminteresse i ruder", "Slam interest in diamonds")],
        ("4♦ beder åbner vælge major: 4♥ med 4 hjerter, ellers 4♠.", "4♦ asks opener to choose the major: 4♥ with four hearts, otherwise 4♠.")),
    'svarer_efter_3hj': _spoergsmaal(
        ("Hvad melder du efter 3♣ – 3♥ med 3 hjerter?", "What do you bid after 3♣ – 3♥ with three hearts?"),
        ("4♥: åbner har 5 hjerter, så der er fit", "4♥: opener has five hearts, so there is a fit"),
        [("3NT: der er ikke fit uden 4 hjerter", "3NT: there is no fit without four hearts"), ("3♠: en anden major", "3♠: the other major")],
        ("Åbners 3♥ viser 5 hjerter, så 3 hjerter giver et fit på mindst 8 kort.", "Opener's 3♥ shows five hearts, so three hearts give a fit of at least eight cards.")),
    'svarer_efter_3sp': _spoergsmaal(
        ("Hvad melder du efter 3♣ – 3♠ med 3 spar?", "What do you bid after 3♣ – 3♠ with three spades?"),
        ("4♠: åbner har 5 spar, så der er fit", "4♠: opener has five spades, so there is a fit"),
        [("3NT: der er ikke fit uden 4 spar", "3NT: there is no fit without four spades"), ("4♥: en anden major", "4♥: the other major")],
        ("Åbners 3♠ viser 5 spar, så 3 spar giver et fit på mindst 8 kort.", "Opener's 3♠ shows five spades, so three spades give a fit of at least eight cards.")),
}

BONUS['svarer_puppet_1nt'] = _spoergsmaal(
    ("Hvilken melding bruger du over 1NT med 4 hjerter og 3 spar og udgangsværdier: 2♣ eller 3♣?", "Over 1NT with four hearts, three spades and game values: 2♣ or 3♣?"),
    ("3♣: Marionet Stayman, fordi du ikke har 4-4 eller 5-4 i major", "3♣: Puppet Stayman, because you do not have 4-4 or 5-4 in the majors"),
    [("2♣: Stayman, fordi du har en 4-korts major", "2♣: Stayman, because you have a four-card major"), ("3NT: der er intet at spørge om", "3NT: there is nothing to ask about")],
    ("2♣ er stadig Stayman for 4-4 og 5-4 i major. 3♣ er puppet og udgangskrav med en major på 3 eller 4 kort uden de to fordelinger.",
     "2♣ is still Stayman for 4-4 and 5-4 in the majors. 3♣ is the puppet and game forcing with a three- or four-card major without those two shapes."))
BONUS['aabner_efter_3kl_1nt'] = _spoergsmaal(
    ("Hvad viser åbners 3♦ over 1NT – 3♣?", "What does opener's 3♦ show over 1NT – 3♣?"),
    ("Ingen 5-korts major; åbner kan have en 4-korts major eller ingen", "No five-card major; opener may have a four-card major or none"),
    [("En 4-korts major", "A four-card major"), ("En naturlig ruderfarve", "A natural diamond suit")],
    ("3♥ og 3♠ viser 5 kort. 3♦ viser, at åbner ikke har en 5-korts major; der er ingen 3NT-melding, så 3♦ dækker også 4-korts major og ingen major.",
     "3♥ and 3♠ show five cards. 3♦ shows that opener has no five-card major; there is no 3NT call, so 3♦ also covers a four-card major and no major."))
for _a, _b in (('svarer_efter_3ru_1nt', 'svarer_efter_3ru'), ('aabner_efter_3sp_1nt', 'aabner_efter_3sp'), ('aabner_efter_3hj_1nt', 'aabner_efter_3hj'),
               ('svarer_efter_3hj_1nt', 'svarer_efter_3hj'), ('svarer_efter_3sp_1nt', 'svarer_efter_3sp')):
    BONUS[_a] = BONUS[_b]

SITUATIONS, CLASSIFIERS, SAMPLERS, PER = {}, {}, {}, {}
for sid in K.raekkefoelge:
    SITUATIONS[sid] = {"rolle": K.rolle(sid), "auction": auction(sid), "calls": calls(sid), "bonus": BONUS[sid]}
    CLASSIFIERS[sid] = classify_for(sid)
    SAMPLERS[sid] = {m: regel_sampler(sid, m) for m in dict.fromkeys(r['melding'] for r in K.situationer[sid]['regler'])}
    PER[sid] = PER_CALL


def export_pool(path):
    return build_pool(path, SITUATIONS, CLASSIFIERS, SAMPLERS, PER)
