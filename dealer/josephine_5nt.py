"""
Josephine / Grand Slam Force (5NT) – træner bygget af regelfilen dealer/regler/josephine-5nt.yaml, på samme måde som Splinter, Jacoby 2NT og
Exclusion Blackwood: modulet har ingen regler selv, dealer/regelmotor.py læser filen og finder de rigtige svar.
Ret reglerne i regelfilen og kør `python3 build_pools.py josephine-5nt`.

Meldeforløbet er uforstyrret (modstanderne passer). Rollen er hånden: Åbner (spørger efter 1♥/1♠ – 3M: 16–19 hp, 5+ trumf og 3–4 esser;
5NT med alle 4 esser og trumfesset som eneste af de tre øverste trumfhonnører, 4NT med 3 esser) eller Svarer (besvarer 5NT: 10–12 hp, 4+ trumf,
højst 2 af de tre øverste trumfhonnører; 7M med 2, 6M med 0–1). Hænderne trækkes uafhængigt. Hænder uden en passende regel (huller) kommer
ikke i puljen. Hullerne findes med `python3 tools/tjek_josephine_5nt.py --huller`.
"""
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import rang, haand_streng, BENAEVNELSER

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'josephine-5nt.yaml')
PER_CALL = 7
BOGSTAV = R.NAVN

K = R.laes(REGELFIL, roller={}, ejer_kaede=True)
for _sid in K.raekkefoelge:
    K.roller[_sid] = 'Svarer' if _sid.startswith('svarer') else 'Åbner'

DAFARVE = {'♠': 'spar', '♥': 'hjerter', '♦': 'ruder', '♣': 'klør'}
ENFARVE = {'♠': 'spades', '♥': 'hearts', '♦': 'diamonds', '♣': 'clubs'}


def aabning(sid):
    """Åbningsfarven (♥ eller ♠), som situationens første bud viser."""
    return K.forloeb(sid)[0][1]


def forklaring(regel, hand, hp, sid):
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
        return melding, forklaring(regel, hand, hp, sid)
    return classify


def sampler_for(sid):
    """Spørger: 16–19 hp, 5+ i åbningsfarven og 3 eller 4 esser (halvdelen med 4). Svarer: 10–12 hp og 4+ i åbningsfarven."""
    major = BOGSTAV[DAFARVE[aabning(sid)]]
    svarer = K.rolle(sid) == 'Svarer'
    kraev = 4 if svarer else 5
    hp_min, hp_max = (10, 12) if svarer else (16, 19)

    def sampler():
        while True:
            form = random.choice(R.FORMER)
            if max(form) > 8 or form[SUITS.index(major)] < kraev:
                continue
            esser = set(SUITS) if random.random() < 0.5 else set(random.sample(SUITS, 3))
            if not svarer and any(n == 0 for s, n in zip(SUITS, form) if s in esser):
                continue
            for _ in range(60):
                hand = {}
                for s, n in zip(SUITS, form):
                    if not svarer and s in esser:
                        hand[s] = sorted([14] + random.sample(range(2, 14), n - 1), reverse=True)
                    else:
                        hand[s] = sorted(random.sample(range(2, 14 if not svarer else 15), n), reverse=True)
                hp = R.hp_of([x for s in SUITS for x in hand[s]])
                if hp_min <= hp <= hp_max and K.naar_frem(sid, R.Haand(hand)):
                    return hand, hp, R.sp_of(R.lengths_of(hand), hp)
    return sampler


def regel_sampler(sid, melding):
    """Trækker en hånd, hvor reglen for meldingen er den første, der passer."""
    regler = [r for r in K.situationer[sid]['regler'] if r['melding'] == melding]
    base = sampler_for(sid)

    def sampler():
        r = random.choice(regler)
        sidst = None
        for _ in range(2000):
            sidst = base()
            if not sidst:
                continue
            h = R.Haand(sidst[0])
            if K.naar_frem(sid, h) and K.svar(sid, h)[1] is r:
                return sidst
        return sidst
    return sampler


def auction(sid):
    """Uforstyrret meldeforløb med modstandernes pas: Makker og Dig melder på skift, Modstander på hver anden plads."""
    toks = K.forloeb(sid)[:-1]
    n = len(toks)
    return [['Modstander' if i % 2 else ('Dig' if (n - i) % 4 == 0 else 'Makker'), t] for i, t in enumerate(toks)]


def calls(sid):
    """Meldeknapperne: reglernes meldinger, Pas og nærliggende bud, så der er mindst syv."""
    c = {r['melding'] for r in K.situationer[sid]['regler']}
    c.add('Pas')
    m = aabning(sid)
    if K.rolle(sid) == 'Svarer':
        for b in (f'6{m}', f'7{m}', '6NT', '7NT'):
            c.add(b)
    else:
        for b in ('5NT', '4NT', f'4{m}', f'5{m}', f'6{m}', f'7{m}'):
            c.add(b)
    laveste = max(rang(c2) for _, c2 in auction(sid)) + 1
    c = {b for b in c if b == 'Pas' or rang(b) >= laveste}
    for b in [f'{n}{x}' for n in range(4, 8) for x in BENAEVNELSER if rang(f'{n}{x}') >= laveste]:
        if len(c) >= 7:
            break
        c.add(b)
    return sorted(c, key=lambda x: (0, 0) if x == 'Pas' else (1, rang(x)))


def _spoergsmaal(q, rigtig, forkerte, hvorfor):
    r = tx(*rigtig)
    return {"q": tx(*q), "correct": r, "options": [r] + [tx(*f) for f in forkerte], "why": tx(*hvorfor)}


def bonus(sid):
    """Spørger: hvornår 5NT frem for 4NT? Svarer: hvad viser 7M?"""
    m = aabning(sid)
    if K.rolle(sid) == 'Svarer':
        q = (f"Hvad melder du på makkers 5NT efter 1{m} – 3{m} med to af de tre øverste trumfhonnører (E, K, D)?",
             f"What do you bid over partner's 5NT after 1{m} – 3{m} with two of the top three trump honours (A, K, Q)?")
        return _spoergsmaal(q, (f"7{m}", f"7{m}"),
                            [(f"6{m}", f"6{m}"), ("6NT", "6NT")],
                            (f"5NT er Josephine: spørgeren har alle esser og trumfesset, og med to af de tre øverste trumfhonnører har vi alle tre. Svar 7{m} med to eller flere, ellers 6{m}.",
                             f"5NT is Josephine: the asker has all the aces and the trump ace, and with two of the top three trump honours we hold all three. Bid 7{m} with two or more, otherwise 6{m}."))
    q = (f"Hvornår melder du 5NT (Josephine) frem for 4NT efter 1{m} – 3{m}?",
         f"When do you bid 5NT (Josephine) rather than 4NT after 1{m} – 3{m}?")
    return _spoergsmaal(q, ("Når jeg har alle 4 esser og kun mangler at høre om de to øvrige trumfhonnører", "When I hold all 4 aces and only need to hear about the other two trump honours"),
                        [("Når jeg mangler et es", "When I am missing an ace"),
                         ("Altid med 16+ hp", "Always with 16+ HCP")],
                        ("5NT spørger kun efter trumfhonnørerne, så alle esser skal være på plads. Mangler et es, melder spørgeren 4NT (RKCB) i stedet.",
                         "5NT asks only about the trump honours, so all the aces must be accounted for. With an ace missing, the asker bids 4NT (RKCB) instead."))


# Ingen døde regler: tools/tjek_josephine_5nt.py --huller kontrollerer det.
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
