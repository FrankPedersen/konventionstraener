"""
Splinter-meldinger (korthedsspring med majorstøtte) – træner bygget af regelfilen dealer/regler/splinter.yaml, på samme måde som Brozel,
Okuneff, Gazzilli, Smolen, Texas og Trelde: modulet har ingen regler selv, dealer/regelmotor.py læser filen og finder de rigtige svar.
Ret reglerne i regelfilen og kør `python3 build_pools.py splinter`.

Meldeforløbet er uforstyrret (modstanderne passer). Rollen er hånden: Svarer (splinter over 1♥/1♠, 11–14 hp, 4+ trumf og højst 1 kort i den
sprungne farve) eller Åbner (afmelder i udgang eller forsøger slem; 5+ trumf og 11–19 hp). Åbners hånd afhænger kun af, hvad makker har meldt
(åbneren har ikke meldt andet end åbningen), så kæden fra svarer til åbner kontrolleres ikke. Hænder uden en passende regel (huller) kommer
ikke i puljen. Hullerne findes med `python3 tools/tjek_splinter.py --huller`.
"""
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import rang, haand_streng, BENAEVNELSER

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'splinter.yaml')
PER_CALL = 7
BOGSTAV = R.NAVN

K = R.laes(REGELFIL, roller={}, ejer_kaede=True)
for _sid in K.raekkefoelge:
    K.roller[_sid] = 'Svarer' if _sid.startswith('splinter') else 'Åbner'

DAFARVE = {'♠': 'spar', '♥': 'hjerter', '♦': 'ruder', '♣': 'klør'}
ENFARVE = {'♠': 'spades', '♥': 'hearts', '♦': 'diamonds', '♣': 'clubs'}


def aabning(sid):
    """Åbningsfarven (♥ eller ♠), som situationens første bud viser."""
    return K.forloeb(sid)[0][1]


def forklaring(regel, hand, hp, sid):
    fordeling = haand_streng(hand)
    c = regel['melding']
    sp = R.sp_of(R.lengths_of(hand), hp)
    if K.rolle(sid) == 'Svarer':
        da = f"{hp} hp ({sp} støttepoint) og fordelingen {fordeling}: {c}. Meldingen viser: {regel['viser']}."
        en = f"{hp} HCP ({sp} support points) and the shape {fordeling}: {c}. The bid shows: {regel['viser_en']}."
    else:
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
    """Svarer: 11–14 hp, 4+ i åbningsfarven og højst 1 kort i en sidefarve (jævnt trukket fordeling, højst 8 i en farve).
    Åbner: 11–19 hp og 5+ i åbningsfarven."""
    major = BOGSTAV[DAFARVE[aabning(sid)]]
    svarer = K.rolle(sid) == 'Svarer'
    kraev = 4 if svarer else 5
    hp_min, hp_max = (11, 14) if svarer else (11, 19)

    def sampler():
        while True:
            form = random.choice(R.FORMER)
            if max(form) > 8 or form[SUITS.index(major)] < kraev:
                continue
            if svarer and min(n for s, n in zip(SUITS, form) if s != major) > 1:
                continue
            break
        for _ in range(12):
            hand = {s: sorted(random.sample(range(2, 15), n), reverse=True) for s, n in zip(SUITS, form)}
            hp = R.hp_of([x for s in SUITS for x in hand[s]])
            if hp_min <= hp <= hp_max:
                break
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
    """Meldeknapperne: reglernes meldinger, Pas og nærliggende bud, så der er mindst syv. Svarer får også 2NT, støtte på 3-trinnet og
    4M (de meldinger, splinter ikke er); åbner får de laveste lovlige bud over splinteren."""
    c = {r['melding'] for r in K.situationer[sid]['regler']}
    c.add('Pas')
    m = aabning(sid)
    if K.rolle(sid) == 'Svarer':
        for b in ('2NT', f'3{m}', f'4{m}'):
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
    """Spørgsmål om splinterens betydning: svarers (hvad viser et spring i en ny farve?) og åbners (hvad viser makkers spring, og hvordan svarer åbner?)."""
    m = aabning(sid)
    if K.rolle(sid) == 'Svarer':
        q = (f"Hvad viser et dobbeltspring i en ny farve, fx {K.situationer[sid]['regler'][0]['melding']}, over makkers 1{m}?",
             f"What does a double jump in a new suit, such as {K.situationer[sid]['regler'][0]['melding']}, show over partner's 1{m}?")
        rigtig = (f"Splinter: 4+ {DAFARVE[m]}, 11–14 hp og renonce eller singleton i den sprungne farve, udgangskrav",
                  f"Splinter: 4+ {ENFARVE[m]}, 11–14 HCP and a void or singleton in the jumped suit, game forcing")
        forkerte = [("Naturligt: en lang farve og en spærrende hånd", "Natural: a long suit and a preemptive hand"),
                    (f"Bergen: 7–11 hp med 4-korts støtte i {DAFARVE[m]}", f"Bergen: 7–11 HCP with four-card support in {ENFARVE[m]}")]
        hvorfor = (f"Et dobbeltspring i en ny farve er en splinter: svarer har 4+ støtte i {DAFARVE[m]}, 11–14 hp og højst ét kort i den sprungne farve. "
                   "Åbner kan så vurdere, om hans honnører passer til svarers korthed.",
                   f"A double jump in a new suit is a splinter: responder has 4+ {ENFARVE[m]} support, 11–14 HCP and at most one card in the jumped suit. "
                   "Opener can then judge whether his honours fit responder's shortness.")
        return _spoergsmaal(q, rigtig, forkerte, hvorfor)
    bud = K.forloeb(sid)[-3]
    kort = bud[1:]
    q = (f"Hvad viser makkers {bud} over din åbning 1{m}?", f"What does partner's {bud} show over your 1{m} opening?")
    rigtig = (f"Splinter: 4+ {DAFARVE[m]}, 11–14 hp og renonce eller singleton i {DAFARVE[kort]}, udgangskrav",
              f"Splinter: 4+ {ENFARVE[m]}, 11–14 HCP and a void or singleton in {ENFARVE[kort]}, game forcing")
    forkerte = [(f"Naturligt: en farve i {DAFARVE[kort]}", f"Natural: a suit in {ENFARVE[kort]}"),
                (f"Spørgemelding: spørger om kontrol i {DAFARVE[kort]}", f"Asking bid: asks for control in {ENFARVE[kort]}")]
    hvorfor = (f"{bud} er en splinter. Åbner afmelder i 4{m} med minimum eller spildte honnører i {DAFARVE[kort]} og forsøger slem med cuebid eller 4NT (RKCB), når der er kontrol og ingen spild.",
               f"{bud} is a splinter. Opener signs off in 4{m} with a minimum or wasted honours in {ENFARVE[kort]} and tries for slam with a cue bid or 4NT (RKCB) with controls and no waste.")
    return _spoergsmaal(q, rigtig, forkerte, hvorfor)


# Ingen døde regler: tools/tjek_splinter.py --huller kontrollerer det.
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
