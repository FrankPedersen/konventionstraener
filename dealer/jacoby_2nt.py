"""
Jacoby 2NT (udgangskrævende majorstøtte) – træner bygget af regelfilen dealer/regler/jacoby-2nt.yaml, på samme måde som Brozel,
Okuneff, Gazzilli, Smolen, Texas og Trelde: modulet har ingen regler selv, dealer/regelmotor.py læser filen og finder de rigtige svar.
Ret reglerne i regelfilen og kør `python3 build_pools.py jacoby-2nt`.

Meldeforløbet er uforstyrret (modstanderne passer). Rollen er hånden: Svarer (2NT over 1♥/1♠: 13+ hp og 4+ trumf; med singleton eller renonce
kun med 15+ hp) eller Åbner (genmelding efter 2NT; 5+ trumf og 12–19 hp). Åbners hånd afhænger kun af, hvad makker har meldt
(åbneren har ikke meldt andet end åbningen), så kæden fra svarer til åbner kontrolleres ikke. Hænder uden en passende regel (huller) kommer
ikke i puljen. Hullerne findes med `python3 tools/tjek_jacoby_2nt.py --huller`.
"""
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import rang, haand_streng, BENAEVNELSER

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'jacoby-2nt.yaml')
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
    """Svarer: 13–19 hp og 4+ i åbningsfarven (jævnt trukket fordeling, højst 8 i en farve).
    Åbner: 12–19 hp og 5+ i åbningsfarven."""
    major = BOGSTAV[DAFARVE[aabning(sid)]]
    svarer = K.rolle(sid) == 'Svarer'
    kraev = 4 if svarer else 5
    hp_min, hp_max = (13, 19) if svarer else (12, 19)

    def sampler():
        while True:
            form = random.choice(R.FORMER)
            if max(form) > 8 or form[SUITS.index(major)] < kraev:
                continue
            # Svarer: de fleste hænder uden kortfarve (kortfarve kræver 15+ hp), så 13–14 hp også kommer med
            if svarer and min(n for s, n in zip(SUITS, form) if s != major) <= 1 and random.random() < 0.7:
                continue
            for _ in range(40):
                hand = {s: sorted(random.sample(range(2, 15), n), reverse=True) for s, n in zip(SUITS, form)}
                hp = R.hp_of([x for s in SUITS for x in hand[s]])
                if hp_min <= hp <= hp_max:
                    return hand, hp, R.sp_of(R.lengths_of(hand), hp)
    return sampler


def regel_sampler(sid, melding):
    """Trækker hånden til en tilfældig af de regler, der giver meldingen (to regler giver åbners 4♥/4♠: minimum og spildte honnører),
    og hånden skal have netop den regel som den første, der passer."""
    regler = [r for r in K.situationer[sid]['regler'] if r['melding'] == melding]
    base = sampler_for(sid)

    def sampler():
        r = random.choice(regler)
        sidst = None
        for _ in range(400):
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
    """Meldeknapperne: reglernes meldinger, Pas og nærliggende bud, så der er mindst syv. Svarer får også 3M, 4M, 2♣ og 3♣ (de
    meldinger, 2NT ikke er); åbner får de laveste lovlige bud over 2NT."""
    c = {r['melding'] for r in K.situationer[sid]['regler']}
    c.add('Pas')
    m = aabning(sid)
    if K.rolle(sid) == 'Svarer':
        for b in ('2NT', f'3{m}', f'4{m}', '2♣', '3♣'):
            c.add(b)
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
    """Spørgsmål om 2NT's betydning: svarers (hvilken melding viser 4+ støtte og 13+ hp?) og åbners (hvad viser makkers 2NT?)."""
    m = aabning(sid)
    rigtig = (f"Jacoby 2NT: 4+ {DAFARVE[m]}, 13+ hp, udgangskrav (med singleton eller renonce kun med 15+ hp)",
              f"Jacoby 2NT: 4+ {ENFARVE[m]}, 13+ HCP, game forcing (with a singleton or void only with 15+ HCP)")
    forkerte = [("Naturligt: 11–12 hp, jævn hånd, invit til 3NT", "Natural: 11–12 HCP, balanced, invitational to 3NT"),
                (f"Spærrende: 6–9 hp og 4+ støtte i {DAFARVE[m]}", f"Preemptive: 6–9 HCP and 4+ {ENFARVE[m]} support")]
    hvorfor = (f"2NT over 1{m} er Jacoby: svarer har 4+ støtte i {DAFARVE[m]} og mindst 13 hp. Åbner beskriver sin hånd med ét bud: kortfarve på 3-trinnet, "
               "god 5-farve på 4-trinnet, 3 i åbningsfarven med 18+, 3NT med 15–17 eller 4 i åbningsfarven med minimum.",
               f"2NT over 1{m} is Jacoby: responder has 4+ {ENFARVE[m]} support and at least 13 HCP. Opener describes his hand with one bid: shortness at the 3-level, "
               "a good five-card suit at the 4-level, 3 of the major with 18+, 3NT with 15–17 or 4 of the major with a minimum.")
    if K.rolle(sid) == 'Svarer':
        q = (f"Hvilken melding viser 4+ {DAFARVE[m]} og 13+ hp over makkers 1{m}?", f"Which call shows 4+ {ENFARVE[m]} and 13+ HCP over partner's 1{m}?")
        return _spoergsmaal(q, ("2NT (Jacoby)", "2NT (Jacoby)"),
                            [(f"3{m}: spærrende støtte", f"3{m}: a preemptive raise"), (f"4{m}: afslutter uden slemundersøgelse", f"4{m}: closes out without a slam investigation")], hvorfor)
    q = (f"Hvad viser makkers 2NT over din åbning 1{m}?", f"What does partner's 2NT show over your 1{m} opening?")
    return _spoergsmaal(q, rigtig, forkerte, hvorfor)


# Ingen døde regler: tools/tjek_jacoby_2nt.py --huller kontrollerer det.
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
