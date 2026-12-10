"""
Cappelletti / Hamilton (forsvar mod 1NT) – træner bygget af regelfilen dealer/regler/cappelletti.yaml, på samme måde som Brozel og
Ekren: modulet har ingen regler selv, dealer/regelmotor.py læser filen og finder de rigtige svar. Ret reglerne i regelfilen og kør
`python3 build_pools.py cappelletti`.

Situationer: Indmelder = hånden, der melder ind over 1NT, også senere i forløbet; Svarer = makkers hånd. En Indmelder-hånd kommer
kun med i en situation, hvis den har valgt de meldinger, der fører dertil. Huller findes med `python3 tools/tjek_cappelletti.py --huller`.
"""
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import BENAEVNELSER, haand_streng, kald, rang

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'cappelletti.yaml')
PER_CALL = 7

K = R.laes(REGELFIL)


def forklaring(regel, hand, hp):
    fordeling = haand_streng(hand)
    c = kald(regel['melding'])
    c_en = 'Pass' if c == 'Pas' else c
    return tx(f"{hp} hp og fordelingen {fordeling}: {c}. Meldingen viser: {regel['viser']}.",
              f"{hp} HCP and the shape {fordeling}: {c_en}. The call shows: {regel['viser_en']}.")


def classify_for(sid):
    def classify(hand, hp):
        h = R.Haand(hand)
        if not K.naar_frem(sid, h):
            return None
        melding, regel = K.svar(sid, h)
        if regel is None:
            return None
        return kald(melding), forklaring(regel, hand, hp)
    return classify


# hp-intervallet, hænderne trækkes i: indmelderen har efter sin første melding 6–14 hp, og over for 15–17 hp har svarer højst 19
def _hp(sid):
    if sid == 'capp_indmeld_1nt':
        return 0, 22
    return (6, 14) if K.rolle(sid) == 'Indmelder' else (0, 19)


# Fordelingen, en indmelder har vist (S, H, D, C)
FORM = {
    'capp_indmeld_efter_2ru_relae': lambda s, h, d, c: max(s, h, d, c) >= 6,
    'capp_indmeld_efter_2kl_2nt': lambda s, h, d, c: max(s, h, d, c) >= 6,
    'capp_indmeld_efter_2ru_2nt': lambda s, h, d, c: min(s, h) >= 4 and max(s, h) >= 5,
    'capp_indmeld_efter_2hj_2nt': lambda s, h, d, c: h >= 5 and max(d, c) >= 4,
    'capp_indmeld_efter_2sp_2nt': lambda s, h, d, c: s >= 5 and max(d, c) >= 4,
}


def sampler_for(sid):
    """Halvdelen af fordelingerne som ved bordet, resten jævnt trukket uden renonce, så de skæve også kommer med (højst 7 i en
    farve), og kort i situationens hp-interval."""
    hp_min, hp_max = _hp(sid)
    passer = FORM.get(sid)

    def sampler():
        while True:
            if random.random() < 0.5:
                bord = R.traek_rigtig_haand()[0]
                form = tuple(len(bord[s]) for s in SUITS)
            else:
                form = random.choice(R.FORMER)
            if max(form) <= 7 and (not passer or passer(*form)):
                break
        for _ in range(12):
            hand = {s: sorted(random.sample(range(2, 15), n), reverse=True) for s, n in zip(SUITS, form)}
            hp = R.hp_of([x for s in SUITS for x in hand[s]])
            if hp_min <= hp <= hp_max:
                return hand, hp, R.sp_of(R.lengths_of(hand), hp)
        return None
    return sampler


def regel_sampler(sid, melding):
    """Trækker hånden til en tilfældig af de regler, der giver meldingen (samme melding kan have flere regler), og hånden skal have
    netop den regel som den første, der passer. Sjældne hænder, fx pas på 2♦ med lang ruder, søges blandt alle fordelinger."""
    regler = [r for r in K.situationer[sid]['regler'] if r['melding'] == melding]
    base = sampler_for(sid)
    hp_min, hp_max = _hp(sid)
    passer = FORM.get(sid)

    def sampler():
        r = random.choice(regler)
        for i in range(6000):
            if i < 1000:
                sidst = base()
            else:
                form = random.choice(R.FORMER)
                if max(form) > 7 or (passer and not passer(*form)):
                    continue
                hand = {s: sorted(random.sample(range(2, 15), n), reverse=True) for s, n in zip(SUITS, form)}
                hp = R.hp_of([x for s in SUITS for x in hand[s]])
                sidst = (hand, hp, R.sp_of(R.lengths_of(hand), hp)) if hp_min <= hp <= hp_max else None
            if not sidst:
                continue
            h = R.Haand(sidst[0])
            if K.naar_frem(sid, h) and K.svar(sid, h)[1] is r:
                return sidst
        return None
    return sampler


def auction(sid):
    rolle = K.rolle(sid)
    ud = []
    for i, tok in enumerate(K.forloeb(sid)[:-1]):
        who = 'Modstander' if i % 2 == 0 else (('Dig' if i % 4 == 1 else 'Makker') if rolle == 'Indmelder'
                                              else ('Makker' if i % 4 == 1 else 'Dig'))
        ud.append([who, kald(tok)])
    return ud


def calls(sid):
    """Meldeknapperne: reglernes meldinger og så mange nærliggende lovlige bud, at der er mindst seks."""
    c = {kald(r['melding']) for r in K.situationer[sid]['regler']}
    laveste = max(rang(x) for _, x in auction(sid)) + 1
    c.add('Pas')
    for b in (f'{n}{s}' for n in range(2, 5) for s in BENAEVNELSER):
        if len(c) >= 6:
            break
        if rang(b) >= laveste:
            c.add(b)
    return sorted(c, key=lambda x: (0, 0) if x in ('Pas', 'X') else (1, rang(x)))


def _spoergsmaal(q, rigtig, forkerte, hvorfor):
    r = tx(*rigtig)
    return {"q": tx(*q), "correct": r, "options": [r] + [tx(*f) for f in forkerte], "why": tx(*hvorfor)}


_ENFARVET = ("En enfarvet hånd med en god 6+ farve, 9–14 hp", "A one-suiter with a good 6+ suit, 9–14 HCP")
_KL = ("Klør", "Clubs")

BONUS = {
    'capp_indmeld_1nt': _spoergsmaal(
        ("Hvad viser indmeldingen 2♣ over modstandernes 1NT?", "What does a 2♣ overcall of the opponents' 1NT show?"),
        _ENFARVET,
        [("Begge major", "Both majors"), ("Klør og en højere farve", "Clubs and a higher suit")],
        ("2♣ er kunstigt og siger intet om klør. Begge major vises med 2♦.",
         "2♣ is artificial and says nothing about clubs. Both majors are shown with 2♦.")),
    'capp_efter_2kl': _spoergsmaal(
        ("Hvad viser makkers 2♣?", "What does partner's 2♣ show?"),
        _ENFARVET,
        [("Klør og en major", "Clubs and a major"), ("Begge minor", "Both minors")],
        ("Farven er ukendt. Svarer spørger med relæet 2♦ eller kravet 2NT og passer kun med lang klør.",
         "The suit is unknown. Advancer asks with the 2♦ relay or the forcing 2NT and passes only with long clubs.")),
    'capp_indmeld_efter_2ru_relae': _spoergsmaal(
        ("Hvad viser makkers 2♦ over din 2♣?", "What does partner's 2♦ over your 2♣ show?"),
        ("Et kunstigt relæ, som beder om farven", "An artificial relay asking for the suit"),
        [("Naturligt med lang ruder", "Natural with long diamonds"), ("Udgangskrav", "Game forcing")],
        ("2♦ er svagt og kunstigt. Med ruder passes relæet.",
         "2♦ is weak and artificial. With diamonds the relay is passed.")),
    'capp_indmeld_efter_2kl_2nt': _spoergsmaal(
        ("Hvad viser makkers 2NT over din 2♣?", "What does partner's 2NT over your 2♣ show?"),
        ("12+ hp, krav: hvilken er din farve?", "12+ HCP, forcing: which is your suit?"),
        [("Begge minor", "Both minors"), ("En svag hånd, der vil spille 2NT", "A weak hand wanting to play 2NT")],
        ("Med 12+ hp kan udgangen være der, så svarer spørger i stedet for at passe.",
         "With 12+ HCP game may be on, so advancer asks instead of passing.")),
    'capp_efter_2ru': _spoergsmaal(
        ("Hvad viser makkers 2♦?", "What does partner's 2♦ show?"),
        ("Begge major, mindst 5-4", "Both majors, at least 5-4"),
        [("En enfarvet hånd med ruder", "A one-suiter in diamonds"), ("Ruder og en major", "Diamonds and a major")],
        ("2♦ siger intet om ruder. Svarer vælger major efter længderne.",
         "2♦ says nothing about diamonds. Advancer chooses a major according to length.")),
    'capp_indmeld_efter_2ru_2nt': _spoergsmaal(
        ("Hvad viser makkers 2NT over din 2♦?", "What does partner's 2NT over your 2♦ show?"),
        ("11+ hp uden 4-korts støtte, krav", "11+ HCP without four-card support, forcing"),
        [("Begge minor", "Both minors"), ("En afmelding i sans", "To play in notrump")],
        ("2NT spørger efter styrke og længder.", "2NT asks for strength and lengths.")),
    'capp_efter_2hj': _spoergsmaal(
        ("Hvad viser makkers 2♥?", "What does partner's 2♥ show?"),
        ("Hjerter og en ukendt minor", "Hearts and an unknown minor"),
        [("Begge major", "Both majors"), ("En enfarvet hånd med hjerter", "A one-suiter in hearts")],
        ("Uden fit i hjerter spørger 2NT efter minoren.", "Without a heart fit 2NT asks for the minor.")),
    'capp_indmeld_efter_2hj_2nt': _spoergsmaal(
        ("Hvad viser makkers 2NT over din 2♥?", "What does partner's 2NT over your 2♥ show?"),
        ("Et relæ uden hjerterfit, som spørger efter minoren", "A relay without a heart fit, asking for the minor"),
        [("Naturligt og udgangskrav i sans", "Natural and game forcing in notrump"), ("4-korts støtte i hjerter", "Four-card heart support")],
        ("2NT spørger altid om minoren, uanset styrken.", "2NT always asks for the minor, whatever the strength.")),
    'capp_efter_2sp': _spoergsmaal(
        ("Hvad viser makkers 2♠?", "What does partner's 2♠ show?"),
        ("Spar og en ukendt minor", "Spades and an unknown minor"),
        [("Begge major", "Both majors"), ("En enfarvet hånd med spar", "A one-suiter in spades")],
        ("Uden fit i spar spørger 2NT efter minoren.", "Without a spade fit 2NT asks for the minor.")),
    'capp_indmeld_efter_2sp_2nt': _spoergsmaal(
        ("Hvad viser makkers 2NT over din 2♠?", "What does partner's 2NT over your 2♠ show?"),
        ("Et relæ uden sparfit, som spørger efter minoren", "A relay without a spade fit, asking for the minor"),
        [("Naturligt og udgangskrav i sans", "Natural and game forcing in notrump"), ("4-korts støtte i spar", "Four-card spade support")],
        ("2NT spørger altid om minoren, uanset styrken.", "2NT always asks for the minor, whatever the strength.")),
    'capp_efter_2nt': _spoergsmaal(
        ("Hvad viser makkers 2NT-indmelding?", "What does partner's 2NT overcall show?"),
        ("Begge minor, mindst 5-5", "Both minors, at least 5-5"),
        [("En jævn hånd med 15–17 hp", "A balanced 15–17 HCP"), ("Begge major", "Both majors")],
        ("2NT er ikke naturligt. Svarer vælger minor eller melder udgang.",
         "2NT is not natural. Advancer chooses a minor or bids game.")),
}

SITUATIONS, CLASSIFIERS, SAMPLERS, PER = {}, {}, {}, {}
for sid in K.raekkefoelge:
    c = calls(sid)
    SITUATIONS[sid] = {"rolle": K.rolle(sid), "auction": auction(sid), "calls": c, "bonus": BONUS[sid]}
    if 'X' in c:
        SITUATIONS[sid]["allowX"] = True
    CLASSIFIERS[sid] = classify_for(sid)
    SAMPLERS[sid] = {kald(m): regel_sampler(sid, m) for m in dict.fromkeys(r['melding'] for r in K.situationer[sid]['regler'])}
    PER[sid] = PER_CALL


def export_pool(path):
    return build_pool(path, SITUATIONS, CLASSIFIERS, SAMPLERS, PER)
