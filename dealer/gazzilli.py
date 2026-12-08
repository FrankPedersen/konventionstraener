"""
Gazzilli (Aggarwal-struktur) – træner bygget af Franks regelfil dealer/regler/gazzilli.yaml, på samme måde som Brozel
(dealer/brozel.py) og Okuneff: modulet har ingen regler selv, dealer/regelmotor.py læser filen og finder de rigtige
svar. Ret reglerne i regelfilen og kør `python build_pools.py gazzilli`.

Meldeforløbet er uforstyrret (modstanderne passer), så Dig og Makker melder på skift. Rollerne er Åbner (hånden, der
åbnede 1♥/1♠) og Svarer. En Åbner-hånd kommer kun med i en situation, hvis den har valgt de meldinger, der fører dertil
(først 2♣, så 2♦-relæet fra Svarer), og opfylder forudsætningen; en hånd uden for ("uden_for") eller uden en passende
regel (et hul) kommer ikke i puljen. Hullerne findes med `python tools/tjek_gazzilli.py --huller`.
"""
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import rang, engelsk_betingelse, haand_streng, BENAEVNELSER

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'gazzilli.yaml')
PER_CALL = 7


def _rolle(sid):
    return 'Svarer' if sid.endswith('_svarer') else 'Åbner'


ROLLER = {sid: _rolle(sid) for sid in
          ['gazz_1hj_1sp_aabner', 'gazz_1hj_1sp_2kl_svarer', 'gazz_1hj_1sp_2kl_2ru_aabner',
           'gazz_1hj_1nt_aabner', 'gazz_1hj_1nt_2kl_svarer', 'gazz_1hj_1nt_2kl_2ru_aabner',
           'gazz_1sp_1nt_aabner', 'gazz_1sp_1nt_2kl_svarer', 'gazz_1sp_1nt_2kl_2ru_aabner']}

K = R.laes(REGELFIL, roller=ROLLER)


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


def sampler_for(sid):
    """Åbner-hænder: en tredjedel ægte tilfældige hænder, resten med jævnt trukket fordeling (mindst 5 i åbningsfarven,
    højst 8 i en farve) og 11–22 hp. Svarer-hænder: 6–11 hp."""
    hp_min, hp_max = (6, 11) if _rolle(sid) == 'Svarer' else (11, 22)
    major = 'H' if '_1hj_' in sid else 'S'
    kraev = 5 if _rolle(sid) == 'Åbner' else 0

    def sampler():
        if random.random() < 1 / 3:
            return R.traek_rigtig_haand()
        while True:
            form = random.choice(R.FORMER)
            if max(form) <= 8 and form[SUITS.index(major)] >= kraev:
                break
        for _ in range(8):
            hand = {s: sorted(random.sample(range(2, 15), n), reverse=True) for s, n in zip(SUITS, form)}
            hp = R.hp_of([x for s in SUITS for x in hand[s]])
            if hp_min <= hp <= hp_max:
                break
        return hand, hp, R.sp_of(R.lengths_of(hand), hp)
    return sampler


def auction(sid):
    """Uforstyrret meldeforløb: Dig melder på pladsen efter spørgsmålstegnet, og rollerne skifter hver plads."""
    toks = K.forloeb(sid)[:-1]
    n = len(toks)
    return [['Makker' if (n - i) % 2 == 1 else 'Dig', t] for i, t in enumerate(toks)]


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


def _viser(regler, felt):
    ud = []
    for r in regler:
        t = r.get(felt) or (r.get('viser') if felt == 'viser_en' else None)
        if t and t not in ud:
            ud.append(t)
    return ' – eller '.join(ud) if felt == 'viser' else ' – or '.join(ud)


def bonus(sid):
    """Spørgsmål om meldingen, der fører hertil (makkers 2♣ eller 2♦), eller i åbningssituationen om egen 2♣."""
    fg = K.forgaengere(sid)
    if fg:
        bud = fg[0][1]['melding']
        rigtige = [r for _, r in fg if r['melding'] == bud]
        sp = tx(f"Hvad viser makkers {bud} (Gazzilli)?", f"What does partner's {bud} (Gazzilli) show?")
    else:
        rigtige = [r for r in K.situationer[sid]['regler'] if r.get('naeste')]
        bud = rigtige[0]['melding']
        sp = tx(f"Hvad viser 2♣ her (Gazzilli)?", "What does 2♣ show here (Gazzilli)?")
    navn = tx(_viser(rigtige, 'viser'), _viser(rigtige, 'viser_en'))
    forkerte = []
    for s in K.situationer.values():
        for r in s['regler']:
            if r.get('viser') and r not in rigtige and r['viser'] not in [r2['viser'] for r2 in rigtige] \
                    and r['viser'] != str(navn) and r['viser'] not in [str(f) for f in forkerte]:
                forkerte.append(tx(r['viser'], r.get('viser_en') or r['viser']))
    # nærmeste først: forkerte svar fra andre meldinger end den, der spørges om, så to er nok
    forkerte = [f for f in forkerte if str(f) != str(navn)][:2]
    return {"q": sp, "correct": navn, "options": [navn] + forkerte, "why": tx(f"{navn}.", f"{navn.en}.")}


# Regler, der aldrig er den første, der passer (hånden er allerede taget af en tidligere regel, eller `uden_for` tager
# den). De kommer ikke i puljen; tools/tjek_gazzilli.py --huller kontrollerer, at listen stadig passer, og spørgsmålene
# til Frank står i pull requestens beskrivelse.
DOEDE = {('gazz_1hj_1sp_2kl_2ru_aabner', '3NT'), ('gazz_1hj_1nt_2kl_2ru_aabner', '3NT'),
         ('gazz_1sp_1nt_2kl_2ru_aabner', '3♥'), ('gazz_1sp_1nt_2kl_2ru_aabner', '3NT')}

# Døde regler, hvis melding også står i en anden regel i situationen, der bliver brugt (derfor skal meldingen stadig med).
DOEDE_MEN_MELDINGEN_LEVER = {('gazz_1sp_1nt_aabner', '2♠')}

SITUATIONS, CLASSIFIERS, SAMPLERS, PER = {}, {}, {}, {}
for sid in K.raekkefoelge:
    SITUATIONS[sid] = {"rolle": K.rolle(sid), "auction": auction(sid), "calls": calls(sid), "bonus": bonus(sid)}
    CLASSIFIERS[sid] = classify_for(sid)
    SAMPLERS[sid] = {r['melding']: sampler_for(sid) for r in K.situationer[sid]['regler']
                     if (sid, r['melding']) not in DOEDE}
    PER[sid] = PER_CALL


def export_pool(path):
    return build_pool(path, SITUATIONS, CLASSIFIERS, SAMPLERS, PER)
