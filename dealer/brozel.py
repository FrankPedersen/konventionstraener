"""
Brozel (forsvar mod 1NT) – træner bygget af Franks regelfil dealer/regler/brozel.yaml. Modulet har ingen regler
selv: dealer/regelmotor.py læser filen, bedømmer hænderne efter betingelserne og finder de rigtige svar.
Ret reglerne i regelfilen og kør `python build_pools.py brozel`.

Situationer: hver situation i filen er en træningssituation (Indmelder = hånden, der melder ind over 1NT, også
senere i forløbet; Svarer = makkers hånd efter indmeldingen). En hånd kommer kun med i en situation, hvis den
kan være dér: en Indmelder-hånd skal have valgt de meldinger, der fører dertil, og opfylde forudsætningen; en hånd
uden for ("uden_for") eller uden en passende regel (et hul) kommer ikke i puljen. Hullerne findes med
`python tools/tjek_brozel.py`.
"""
import os
import random
import re

from .core import SUITS, SUIT_SYM, build_pool, tx
from . import regelmotor as R

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'brozel.yaml')
PER_CALL = 7
MELDING = re.compile(r'^([1-7])(♣|♦|♥|♠|NT)$')
BENAEVNELSER = ['♣', '♦', '♥', '♠', 'NT']

K = R.laes(REGELFIL)


def kald(m):
    """Meldingen, som træneren bruger: Dobl hedder X."""
    return {'Dobl': 'X', 'Redobl': 'XX'}.get(m, m)


def rang(c):
    m = MELDING.match(c)
    return int(m.group(1)) * 5 + BENAEVNELSER.index(m.group(2)) if m else 0


ENGELSK = [(r'\bog\b', 'and'), (r'\beller\b', 'or'), (r'\bikke\b', 'not'), (r'\benten\b', 'either'),
           (r'\bjævn\b', 'balanced'), (r'længere end', 'longer than'), (r'\bspar\b', 'spades'),
           (r'\bhjerter\b', 'hearts'), (r'\bruder\b', 'diamonds'), (r'\bkloer\b', 'clubs'),
           (r'\btoppe\b', 'top honours'), (r'\bstop\b', 'stopper')]


def engelsk_betingelse(t):
    for da, en in ENGELSK:
        t = re.sub(da, en, t)
    return t


def haand_streng(h):
    return '-'.join(str(len(h[s])) for s in SUITS)


def forklaring(sid, regel, hand, hp):
    fordeling = haand_streng(hand)
    c = kald(regel['melding'])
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
        return kald(melding), forklaring(sid, regel, hand, hp)
    return classify


def sampler():
    """En tredjedel ægte tilfældige hænder; resten med jævnt trukket fordeling (højst 7 i en farve, to gange ud af tre
    uden renonce), og med flere hænder på 8–17 hp, så de sjældne fordelinger også kommer med."""
    r = random.random()
    if r < 1 / 3:
        return R.traek_rigtig_haand()
    while True:
        form = random.choice(R.FORMER)
        if max(form) <= 7 and (min(form) >= 1 or r > 2 / 3):
            break
    for _ in range(4):
        hand = {s: sorted(random.sample(range(2, 15), n), reverse=True) for s, n in zip(SUITS, form)}
        hp = R.hp_of([x for s in SUITS for x in hand[s]])
        if 8 <= hp <= 17:
            break
    return hand, hp, R.sp_of(R.lengths_of(hand), hp)


def auction(sid):
    rolle = K.rolle(sid)
    ud = []
    for i, tok in enumerate(K.forloeb(sid)[:-1]):
        who = 'Modstander' if i % 2 == 0 else (('Dig' if i % 4 == 1 else 'Makker') if rolle == 'Indmelder'
                                              else ('Makker' if i % 4 == 1 else 'Dig'))
        ud.append([who, kald(tok)])
    return ud


def calls(sid):
    """Meldeknapperne: reglernes meldinger og så mange nærliggende lovlige bud, at der er mindst fem."""
    c = {kald(r['melding']) for r in K.situationer[sid]['regler']}
    laveste = max(rang(c2) for _, c2 in auction(sid)) + 1
    bud = [f'{n}{b}' for n in range(2, 5) for b in BENAEVNELSER if rang(f'{n}{b}') >= laveste]
    c.add('Pas')
    for b in bud:
        if len(c) >= 6:
            break
        c.add(b)
    return sorted(c, key=lambda x: (0, 0) if x in ('Pas', 'X', 'XX') else (1, rang(x)))


def joined(regler, felt):
    ud = []
    for r in regler:
        t = r.get(felt) or (r.get('viser') if felt == 'viser_en' else None)
        if t and t not in ud:
            ud.append(t)
    return ' – eller '.join(ud) if felt == 'viser' else ' – or '.join(ud)


def bonus(sid):
    """Et spørgsmål om makkers (eller egen) melding, bygget af `viser` på reglerne, der fører videre."""
    alle = {}
    for s in K.situationer.values():
        for r in s['regler']:
            if r.get('viser'):
                alle.setdefault(kald(r['melding']) + '|' + s['id'], r)
    fg = K.forgaengere(sid)
    if fg:
        bud = kald(fg[0][1]['melding'])
        regler = [r for _, r in fg if kald(r['melding']) == bud]
        spoergsmaal = tx(f"Hvad viser makkers {bud}?", f"What does partner's {bud} show?")
        navn_rigtig = tx(joined(regler, 'viser'), joined(regler, 'viser_en'))
        udelukket = {id(r) for r in regler}
        nabo = [r for r in K.situationer[fg[0][0]]['regler'] if r.get('viser') and id(r) not in udelukket]
        if len(nabo) < 2:
            nabo += [r for r in alle.values() if id(r) not in udelukket and r not in nabo]
    else:
        rigtig = next(r for r in K.situationer[sid]['regler'] if r['melding'] == '2♠')
        spoergsmaal = tx("Hvad viser 2♠ efter modstanderens 1NT?", "What does 2♠ show after the opponents' 1NT?")
        navn_rigtig = tx(rigtig['viser'], rigtig['viser_en'])
        nabo = [r for r in K.situationer[sid]['regler'] if r.get('viser') and r is not rigtig and r['melding'] in ('2♥', '2NT', '3♣')]
    forkerte = [tx(r['viser'], r.get('viser_en') or r['viser']) for r in nabo if str(r['viser']) != str(navn_rigtig)][:2]
    return {"q": spoergsmaal, "correct": navn_rigtig, "options": [navn_rigtig] + forkerte,
            "why": tx(f"{navn_rigtig}.", f"{navn_rigtig.en}.")}


SITUATIONS, CLASSIFIERS, SAMPLERS, PER = {}, {}, {}, {}
for sid in K.raekkefoelge:
    c = calls(sid)
    SITUATIONS[sid] = {"rolle": K.rolle(sid), "auction": auction(sid), "calls": c, "bonus": bonus(sid)}
    if 'X' in c:
        SITUATIONS[sid]["allowX"] = True
    CLASSIFIERS[sid] = classify_for(sid)
    SAMPLERS[sid] = {kald(r['melding']): sampler for r in K.situationer[sid]['regler']}
    PER[sid] = PER_CALL


def export_pool(path):
    return build_pool(path, SITUATIONS, CLASSIFIERS, SAMPLERS, PER)
