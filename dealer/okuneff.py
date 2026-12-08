"""
Okuneff (holdspørgsmål i fjendens farve) – træner bygget af Franks regelfil dealer/regler/okuneff.yaml, på samme
måde som Brozel (dealer/brozel.py): modulet har ingen regler selv, dealer/regelmotor.py læser filen og finder de
rigtige svar. Ret reglerne i regelfilen og kør `python build_pools.py okuneff`.

Situationerne er uafhængige hænder: hver situation er en ny hånd, og kun forudsætningen og `uden_for` afgør, om en hånd
kan stå dér. Hænder uden for og hænder uden en passende regel (huller) kommer ikke i puljen. Hullerne findes med
`python tools/tjek_okuneff.py --huller`.
"""
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import rang, engelsk_betingelse, haand_streng, BENAEVNELSER

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'okuneff.yaml')
PER_CALL = 7
ROLLER = {'aabner_spoerger_sparhold': 'Åbner', 'svarer_viser_sparhold': 'Svarer', 'svarer_spoerger_sparhold': 'Svarer',
          'aabner_viser_sparhold': 'Åbner', 'svarer_efter_3ru_okuneff': 'Svarer'}

K = R.laes(REGELFIL, roller=ROLLER, kaede=False)


def forklaring(regel, hand, hp):
    fordeling = haand_streng(hand)
    c = regel['melding']
    viser, viser_en = regel.get('viser'), regel.get('viser_en')
    da = f"{hp} hp og fordelingen {fordeling}: {c}."
    en = f"{hp} HCP and the shape {fordeling}: {c}."
    if viser:
        da += f" Meldingen viser: {viser}."
        en += f" The bid shows: {viser_en or viser}."
    else:
        da += f" Reglen: «{regel['betingelse']}»."
        en += f" The rule: «{engelsk_betingelse(regel['betingelse'])}»."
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


def sampler():
    """En tredjedel ægte tilfældige hænder; resten med jævnt trukket fordeling (højst 7 i en farve) og 6–22 hp."""
    if random.random() < 1 / 3:
        return R.traek_rigtig_haand()
    while True:
        form = random.choice(R.FORMER)
        if max(form) <= 7:
            break
    for _ in range(6):
        hand = {s: sorted(random.sample(range(2, 15), n), reverse=True) for s, n in zip(SUITS, form)}
        hp = R.hp_of([x for s in SUITS for x in hand[s]])
        if 6 <= hp <= 22:
            break
    return hand, hp, R.sp_of(R.lengths_of(hand), hp)


def auction(sid):
    """Rollerne regnes fra spørgsmålstegnet: Dig på pladsen, Makker to pladser før, Modstander ellers."""
    toks = K.forloeb(sid)
    n = len(toks) - 1
    return [['Dig' if (n - i) % 4 == 0 else ('Makker' if (n - i) % 4 == 2 else 'Modstander'), t] for i, t in enumerate(toks[:-1])]


def calls(sid):
    """Meldeknapperne: reglernes meldinger og så mange nærliggende lovlige bud, at der er mindst seks."""
    c = {r['melding'] for r in K.situationer[sid]['regler']}
    laveste = max(rang(c2) for _, c2 in auction(sid)) + 1
    bud = [f'{n}{b}' for n in range(2, 5) for b in BENAEVNELSER if rang(f'{n}{b}') >= laveste]
    c.add('Pas')
    for b in bud:
        if len(c) >= 6:
            break
        c.add(b)
    return sorted(c, key=lambda x: (0, 0) if x == 'Pas' else (1, rang(x)))


def bonus(sid):
    """Et spørgsmål om meldingen, der spørger (fra situationen, der fører hertil) – eller i Scenarie C om svarets 3NT."""
    fg = K.forgaengere(sid)
    if fg:
        bud = fg[0][1]['melding']
        rigtig = fg[0][1]
        sp = tx(f"Hvad viser makkers {bud} (Okuneff)?", f"What does partner's {bud} (Okuneff) show?")
        andre = [r for r in K.situationer[sid]['regler'] if r.get('viser')]
    else:
        rigtig = K.situationer[sid]['regler'][0]
        bud = rigtig['melding']
        sp = tx(f"Hvad viser {bud} her?", f"What does {bud} show here?")
        andre = K.situationer[sid]['regler'][1:]
    navn = tx(rigtig['viser'], rigtig.get('viser_en') or rigtig['viser'])
    forkerte = []
    for r in andre + [r for s in K.situationer.values() for r in s['regler'] if r.get('viser')]:
        if r is not rigtig and r['viser'] != rigtig['viser'] and r['viser'] not in [str(f) for f in forkerte]:
            forkerte.append(tx(r['viser'], r.get('viser_en') or r['viser']))
        if len(forkerte) == 2:
            break
    return {"q": sp, "correct": navn, "options": [navn] + forkerte, "why": tx(f"{navn}.", f"{navn.en}.")}


SITUATIONS, CLASSIFIERS, SAMPLERS, PER = {}, {}, {}, {}
for sid in K.raekkefoelge:
    SITUATIONS[sid] = {"rolle": K.rolle(sid), "auction": auction(sid), "calls": calls(sid), "bonus": bonus(sid)}
    CLASSIFIERS[sid] = classify_for(sid)
    SAMPLERS[sid] = {r['melding']: sampler for r in K.situationer[sid]['regler']}
    PER[sid] = PER_CALL


def export_pool(path):
    return build_pool(path, SITUATIONS, CLASSIFIERS, SAMPLERS, PER)
