"""
Exclusion Blackwood (Voidwood) – træner bygget af regelfilen dealer/regler/exclusion-blackwood.yaml, på samme måde som Splinter:
modulet har ingen regler selv, dealer/regelmotor.py læser filen og finder de rigtige svar.
Ret reglerne i regelfilen og kør `python3 build_pools.py exclusion-blackwood`.

Meldeforløbet er uforstyrret. Rollen er hånden: Åbner (spørger med renonce; 16–19 hp og 5+ trumf) eller Svarer (viser nøglekort i trin;
10–12 hp og 4+ trumf). Hullerne findes med `python3 tools/tjek_exclusion_blackwood.py --huller`.
"""
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import rang, haand_streng, BENAEVNELSER

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'exclusion-blackwood.yaml')
PER_CALL = 7

K = R.laes(REGELFIL, roller={}, ejer_kaede=True)
for _sid in K.raekkefoelge:
    K.roller[_sid] = 'Åbner' if _sid.startswith('excl') else 'Svarer'

DAFARVE = {'♠': 'spar', '♥': 'hjerter', '♦': 'ruder', '♣': 'klør'}
ENFARVE = {'♠': 'spades', '♥': 'hearts', '♦': 'diamonds', '♣': 'clubs'}


def aabning(sid):
    """Trumffarven (♥ eller ♠), som situationens første bud viser."""
    return K.forloeb(sid)[0][1]


def renoncefarve(sid):
    """Den farve, spørgemeldingen (næstsidste bud i svarsituationen) viser renonce i."""
    return K.forloeb(sid)[-3][-1]


def forklaring(regel, hand, hp, sid):
    fordeling = haand_streng(hand)
    c = regel['melding']
    if K.rolle(sid) == 'Åbner':
        da = f"{hp} hp og fordelingen {fordeling}: {c}. Meldingen viser: {regel['viser']}."
        en = f"{hp} HCP and the shape {fordeling}: {c}. The bid shows: {regel['viser_en']}."
    else:
        h = R.Haand(hand)
        trumf = R.NAVN[K.situationer[sid]['trumf']]
        n = h.noeglekort_ekskl(trumf, R.NAVN[K.situationer[sid]['alfa']])
        da = f"{hp} hp, fordelingen {fordeling} og {n} nøglekort uden for renoncefarven: {c}. Meldingen viser: {regel['viser']}."
        en = f"{hp} HCP, the shape {fordeling} and {n} key cards outside the void suit: {c}. The bid shows: {regel['viser_en']}."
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
    """Åbner: 16–19 hp, 5+ i trumffarven og en renonce. Svarer: 10–12 hp og 4+ i trumffarven."""
    major = R.NAVN[DAFARVE[aabning(sid)]]
    aabner = K.rolle(sid) == 'Åbner'
    kraev = 5 if aabner else 4
    hp_min, hp_max = (16, 19) if aabner else (10, 12)
    former = [f for f in R.FORMER if max(f) <= 8 and f[SUITS.index(major)] >= kraev and (not aabner or 0 in f)]

    def sampler():
        for _ in range(500):
            form = random.choice(former)
            hand = {s: sorted(random.sample(range(2, 15), n), reverse=True) for s, n in zip(SUITS, form)}
            hp = R.hp_of([x for s in SUITS for x in hand[s]])
            if hp_min <= hp <= hp_max:
                return hand, hp, R.sp_of(R.lengths_of(hand), hp)
        return None
    return sampler


def regel_sampler(sid, melding):
    """Trækker hænder, til reglen for meldingen er den første, der passer."""
    base = sampler_for(sid)

    def sampler():
        for _ in range(400):
            r = base()
            if not r:
                continue
            h = R.Haand(r[0])
            if K.naar_frem(sid, h) and K.svar(sid, h)[0] == melding:
                return r
        return None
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
    if K.rolle(sid) == 'Åbner':
        c.update({'4NT', '4♣', f'4{m}'})
    laveste = max(rang(c2) for _, c2 in auction(sid)) + 1
    for b in [f'{n}{x}' for n in range(2, 7) for x in BENAEVNELSER if rang(f'{n}{x}') >= laveste]:
        if len(c) >= 7:
            break
        c.add(b)
    return sorted(c, key=lambda x: (0, 0) if x == 'Pas' else (1, rang(x)))


def _spoergsmaal(q, rigtig, forkerte, hvorfor):
    r = tx(*rigtig)
    return {"q": tx(*q), "correct": r, "options": [r] + [tx(*f) for f in forkerte], "why": tx(*hvorfor)}


def bonus(sid):
    m = aabning(sid)
    if K.rolle(sid) == 'Åbner':
        b = K.situationer[sid]['regler'][1]['melding']
        farve = b[-1]
        q = (f"Hvad viser et spring til {b} efter 1{m} – 3{m}?", f"What does a jump to {b} show after 1{m} – 3{m}?")
        rigtig = (f"Exclusion Blackwood: renonce i {DAFARVE[farve]} og spørgsmål om nøglekort uden esset i {DAFARVE[farve]}",
                  f"Exclusion Blackwood: a void in {ENFARVE[farve]}, asking for key cards excluding the {ENFARVE[farve][:-1]} ace")
        forkerte = [(f"Naturligt: en lang farve i {DAFARVE[farve]}", f"Natural: a long suit in {ENFARVE[farve]}"),
                    (f"Cuebid: kontrol i {DAFARVE[farve]}", f"Cue bid: control in {ENFARVE[farve]}")]
        hvorfor = ("Et spring over udgang i en ny farve er Exclusion Blackwood: spørgeren har renonce, så makker tæller ikke det es med. "
                   "Spørgeren skal have kontrol i de to andre sidefarver og nøglekort nok til at tåle et svar uden nøglekort.",
                   "A jump above game in a new suit is Exclusion Blackwood: the asker is void, so partner does not count that ace. "
                   "The asker needs a control in the other two side suits and enough key cards to cope with a reply showing none.")
        return _spoergsmaal(q, rigtig, forkerte, hvorfor)
    bud = K.forloeb(sid)[-3]
    farve = bud[-1]
    q = (f"Hvad spørger makkers {bud} om efter 1{m} – 3{m}?", f"What does partner's {bud} ask after 1{m} – 3{m}?")
    rigtig = (f"Nøglekort uden esset i {DAFARVE[farve]}: 3 esser og trumfkonge, makker har renonce i {DAFARVE[farve]}",
              f"Key cards excluding the {ENFARVE[farve][:-1]} ace: 3 aces and the trump king; partner is void in {ENFARVE[farve]}")
    forkerte = [("Alle fem nøglekort, som ved almindelig RKCB", "All five key cards, as in ordinary RKCB"),
                (f"Kontrol i {DAFARVE[farve]}", f"A control in {ENFARVE[farve]}")]
    hvorfor = ("Svaret er trin over spørgemeldingen (0314): 0/3, 1/4, 2 uden trumfdame, 2 med trumfdame. "
               f"Esset i {DAFARVE[farve]} tælles ikke med.",
               "The reply goes in steps above the asking bid (0314): 0/3, 1/4, 2 without the trump queen, 2 with it. "
               f"The {ENFARVE[farve][:-1]} ace is not counted.")
    return _spoergsmaal(q, rigtig, forkerte, hvorfor)


# Ingen døde regler: tools/tjek_exclusion_blackwood.py --huller kontrollerer det.
DOEDE = set()

SITUATIONS, CLASSIFIERS, SAMPLERS, PER = {}, {}, {}, {}
for sid in K.raekkefoelge:
    SITUATIONS[sid] = {"rolle": K.rolle(sid), "auction": auction(sid), "calls": calls(sid), "bonus": bonus(sid)}
    CLASSIFIERS[sid] = classify_for(sid)
    SAMPLERS[sid] = {m: regel_sampler(sid, m) for m in dict.fromkeys(r['melding'] for r in K.situationer[sid]['regler'])}
    PER[sid] = PER_CALL


def export_pool(path):
    return build_pool(path, SITUATIONS, CLASSIFIERS, SAMPLERS, PER)
