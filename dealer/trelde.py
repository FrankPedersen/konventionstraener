"""
Trelde-spørgemeldinger (Alfa, Beta og Gamma) – træner bygget af regelfilen dealer/regler/trelde.yaml, på samme måde som Brozel,
Okuneff, Gazzilli og Smolen & Texas: modulet har ingen regler selv, dealer/regelmotor.py læser filen og finder de rigtige svar.
Ret reglerne i regelfilen og kør `python build_pools.py trelde`.

Dig er altid den, der svarer på spørgemeldingen (rollen Svarer); spørgeren er makker, og modstanderne passer. Hver situation har
en fastlagt trumffarve (`trumf:`) og en Alfa-farve (`alfa:`), som regelfilens betingelser bruger som `trumf` og `alfa`. Beta og Gamma
følger kæden (`ejer_kaede`): Beta kræver, at hånden svarede 1. trin på Alfa, og Gamma, at hånden svarede det trin, forløbet viser.
Hænder uden en passende regel (huller) kommer ikke i puljen. Hullerne findes med `python tools/tjek_trelde.py --huller`.
"""
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import rang, haand_streng, BENAEVNELSER

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'trelde.yaml')
PER_CALL = 7
BOGSTAV = R.NAVN

K = R.laes(REGELFIL, roller={}, ejer_kaede=True)
for _sid in K.raekkefoelge:
    K.roller[_sid] = 'Svarer'


def forklaring(regel, hand, hp):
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
        return melding, forklaring(regel, hand, hp)
    return classify


def sampler_for(sid):
    """Svarerens hånd: en tredjedel ægte tilfældige hænder, resten med jævnt trukket fordeling (højst 8 i en farve og mindst så
    mange i trumf, som forudsætningen kræver), 6–15 hp."""
    trumf = BOGSTAV[K.situationer[sid]['trumf']]
    kraev = 4 if sid.startswith('alfa_spring') else 3

    def sampler():
        if random.random() < 1 / 3:
            return R.traek_rigtig_haand()
        while True:
            form = random.choice(R.FORMER)
            if max(form) <= 8 and form[SUITS.index(trumf)] >= kraev:
                break
        for _ in range(8):
            hand = {s: sorted(random.sample(range(2, 15), n), reverse=True) for s, n in zip(SUITS, form)}
            hp = R.hp_of([x for s in SUITS for x in hand[s]])
            if 6 <= hp <= 15:
                break
        return hand, hp, R.sp_of(R.lengths_of(hand), hp)
    return sampler


def regel_sampler(sid, melding):
    """Trækker hænder, til en har netop den regel som den første, der passer, og kan stå i situationen."""
    regel = next(r for r in K.situationer[sid]['regler'] if r['melding'] == melding)
    base = sampler_for(sid)

    def sampler():
        sidst = None
        for _ in range(400):
            sidst = base()
            if not sidst:
                continue
            h = R.Haand(sidst[0])
            if K.naar_frem(sid, h) and K.svar(sid, h)[1] is regel:
                return sidst
        return sidst
    return sampler


def auction(sid):
    """Uforstyrret meldeforløb med modstandernes pas: Makker og Dig melder på skift, Modstander på hver anden plads."""
    toks = K.forloeb(sid)[:-1]
    n = len(toks)
    return [['Modstander' if i % 2 else ('Dig' if (n - i) % 4 == 0 else 'Makker'), t] for i, t in enumerate(toks)]


def calls(sid):
    """Meldeknapperne: reglernes meldinger og så mange nærliggende lovlige bud, at der er mindst seks."""
    c = {r['melding'] for r in K.situationer[sid]['regler']}
    laveste = max(rang(c2) for _, c2 in auction(sid)) + 1
    bud = [f'{n}{b}' for n in range(3, 7) for b in BENAEVNELSER if rang(f'{n}{b}') >= laveste]
    c.add('Pas')
    for b in bud:
        if len(c) >= 7:
            break
        c.add(b)
    return sorted(c, key=lambda x: (0, 0) if x == 'Pas' else (1, rang(x)))


def _spoergsmaal(q, rigtig, forkerte, hvorfor):
    r = tx(*rigtig)
    return {"q": tx(*q), "correct": r, "options": [r] + [tx(*f) for f in forkerte], "why": tx(*hvorfor)}


DAFARVE = {'♠': 'spar', '♥': 'hjerter', '♦': 'ruder', '♣': 'klør'}
ENFARVE = {'♠': 'spades', '♥': 'hearts', '♦': 'diamonds', '♣': 'clubs'}


def bonus(sid):
    """Spørgsmål om makkers spørgemelding (den sidste før spørgsmålstegnet, bortset fra modstandernes pas)."""
    s = K.situationer[sid]
    bud = K.forloeb(sid)[-3]
    alfa = {'spar': '♠', 'hjerter': '♥', 'ruder': '♦', 'kloer': '♣'}.get(s.get('alfa'))
    trumf = {'spar': '♠', 'hjerter': '♥', 'ruder': '♦', 'kloer': '♣'}[s['trumf']]
    if sid.startswith('alfa'):
        spring = sid.startswith('alfa_spring')
        rigtig = (f"Alfa: kontrol i {DAFARVE[alfa]} og antal esser (trumf konge tæller som es) – du svarer i trin",
                  f"Alfa: control in {ENFARVE[alfa]} and the number of aces (the trump king counts as an ace) – you answer in steps")
        forkerte = [(f"Naturligt: makker har {DAFARVE[alfa]} og vil spille dér", f"Natural: partner has {ENFARVE[alfa]} and wants to play there"),
                    (f"Gamma: spørger om længde og tophonnører i {DAFARVE[trumf]}", f"Gamma: asks about length and top honours in {ENFARVE[trumf]}")]
        hvorfor = ((f"{bud} er en spørgemelding i {DAFARVE[alfa]}" + (f", og springet fastlægger {DAFARVE[trumf]} som trumf" if spring else "") +
                    ". Svaret er det trin, der viser kontrol og esser; trumffarven er aldrig et stop."),
                   (f"{bud} is a control-asking bid in {ENFARVE[alfa]}" + (f", and the jump fixes {ENFARVE[trumf]} as trumps" if spring else "") +
                    ". The answer is the step that shows control and aces; the trump suit is never a stop."))
        q = (f"Hvad spørger makkers {bud} om?", f"What does partner's {bud} ask?")
    elif sid.startswith('beta'):
        rigtig = (f"Beta: 2. og 3. omgangs kontrol i {DAFARVE[alfa]}", f"Beta: 2nd- and 3rd-round control in {ENFARVE[alfa]}")
        forkerte = [(f"Alfa: 1. og 2. omgangs kontrol og esser i {DAFARVE[alfa]}", f"Alfa: 1st- and 2nd-round control and aces in {ENFARVE[alfa]}"),
                    (f"Gamma: trumflængde og tophonnører i {DAFARVE[trumf]}", f"Gamma: trump length and top honours in {ENFARVE[trumf]}")]
        hvorfor = (f"Når spørgeren gentager Alfa-farven efter 1. trin (ingen kontrol), spørger han eller hun efter 3. omgangs kontrol (dame x x eller dobbeltton).",
                   "When the asker repeats the Alfa suit after step 1 (no control), the asker asks for third-round control (Q x x or a doubleton).")
        q = (f"Hvad spørger makkers {bud} om?", f"What does partner's {bud} ask?")
    else:
        rigtig = (f"Gamma: trumflængde og tophonnører (E, K, D) i {DAFARVE[trumf]}", f"Gamma: trump length and top honours (A, K, Q) in {ENFARVE[trumf]}")
        forkerte = [(f"Udgang: makker vil spille {bud}, du passer", f"Sign-off: partner wants to play {bud}, you pass"),
                    ("Alfa: kontrol i en sidefarve og esser", "Alfa: control in a side suit and aces")]
        hvorfor = (f"Trumffarven meldt på 4-trinnet efter Alfa er Gamma: svaret er det trin, der viser tophonnører (E, K, D) og længde i {DAFARVE[trumf]}.",
                   f"The trump suit bid at the four level after Alfa is Gamma: the answer is the step showing top honours (A, K, Q) and length in {ENFARVE[trumf]}.")
        q = (f"Hvad spørger makkers {bud} om?", f"What does partner's {bud} ask?")
    return _spoergsmaal(q, rigtig, forkerte, hvorfor)


# Døde regler: Beta 3. trin (2. omgangs kontrol) kan ikke forekomme, fordi Alfa 1. trin allerede har nægtet konge og singleton.
# De kommer ikke i puljen; tools/tjek_trelde.py --huller kontrollerer, at listen stadig passer. Spørgsmålet til Frank står i pull requesten.
DOEDE = {('beta_1hj', '5♦'), ('beta_1sp', '5♠')}

SITUATIONS, CLASSIFIERS, SAMPLERS, PER = {}, {}, {}, {}
for sid in K.raekkefoelge:
    SITUATIONS[sid] = {"rolle": K.rolle(sid), "auction": auction(sid), "calls": calls(sid), "bonus": bonus(sid)}
    CLASSIFIERS[sid] = classify_for(sid)
    SAMPLERS[sid] = {r['melding']: regel_sampler(sid, r['melding']) for r in K.situationer[sid]['regler']
                     if (sid, r['melding']) not in DOEDE}
    PER[sid] = PER_CALL


def export_pool(path):
    return build_pool(path, SITUATIONS, CLASSIFIERS, SAMPLERS, PER)
