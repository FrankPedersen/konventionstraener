"""
Fælles bygning af 1NT-svartrænerne Smolen og Texas Transfer (dealer/smolen.py og dealer/texas.py), bygget af Franks regelfiler
dealer/regler/smolen.yaml og texas.yaml på samme måde som Brozel, Okuneff og Gazzilli: træner-modulerne har ingen regler selv,
dealer/regelmotor.py læser filen og finder de rigtige svar. Ret reglerne i regelfilen og kør `python build_pools.py smolen` eller `texas`.

Meldeforløbet er uforstyrret (modstanderne passer). Rollen er hånden: Svarer (svarer over 1NT) eller Åbner (1NT-åbneren).
Begge hænder følger kæden (`ejer_kaede`): svarers Smolen-spring kræver, at hånden først har meldt Stayman 2♣, og åbners
valg efter Smolen kræver, at hånden har svaret 2♦ på Stayman. Hænder `uden_for` og hænder uden en passende regel (huller)
kommer ikke i puljen. Hullerne findes med `python tools/tjek_smolen.py --huller` og `python tools/tjek_texas.py --huller`.
"""
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import rang, engelsk_betingelse, haand_streng, BENAEVNELSER

PER_CALL = 7


def _jaevne_former():
    ud = set()
    for f in R.BALANCED:
        for _ in range(200):
            p = list(f)
            random.shuffle(p)
            ud.add(tuple(p))
    return sorted(ud)


JAEVNE = _jaevne_former()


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




def byg(regelfil, roller, bonus, ingen_major=()):
    """Bygger træneren: (K, SITUATIONS, CLASSIFIERS, SAMPLERS, PER). `ingen_major`: åbner-situationer, hvor åbner ikke har en
    4-farve i major (efter 2♦ på Stayman)."""
    K = R.laes(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', regelfil), roller=roller, ejer_kaede=True)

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
        """Åbner: jævn hånd på 15–17 hp (1NT-åbneren). Svarer: en tredjedel ægte tilfældige hænder, resten med jævnt trukket
        fordeling (højst 8 i en farve), 0–20 hp."""
        if K.rolle(sid) == 'Åbner':
            def sampler():
                while True:
                    form = random.choice(JAEVNE)
                    if sid not in ingen_major or (form[0] <= 3 and form[1] <= 3):
                        break
                for _ in range(40):
                    hand = {s: sorted(random.sample(range(2, 15), n), reverse=True) for s, n in zip(SUITS, form)}
                    hp = R.hp_of([x for s in SUITS for x in hand[s]])
                    if 15 <= hp <= 17:
                        return hand, hp, R.sp_of(R.lengths_of(hand), hp)
                return None
            return sampler

        def sampler():
            if random.random() < 1 / 3:
                return R.traek_rigtig_haand()
            while True:
                form = random.choice(R.FORMER)
                if max(form) <= 8:
                    break
            for _ in range(8):
                hand = {s: sorted(random.sample(range(2, 15), n), reverse=True) for s, n in zip(SUITS, form)}
                hp = R.hp_of([x for s in SUITS for x in hand[s]])
                if hp <= 20:
                    break
            return hand, hp, R.sp_of(R.lengths_of(hand), hp)
        return sampler

    def auction(sid):
        """Uforstyrret meldeforløb med modstandernes pas: 1NT og makkers/egne meldinger på skift, Modstander på hver anden plads."""
        toks = K.forloeb(sid)[:-1]
        n = len(toks)
        return [['Modstander' if i % 2 else ('Dig' if (n - i) % 4 == 0 else 'Makker'), t] for i, t in enumerate(toks)]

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

    def regel_sampler(sid, melding):
        """Trækker hånden til en tilfældig af de regler, der giver meldingen, så også de sjældne regler (fx 5-5 i major) kommer
        med; hånden skal have netop den regel som den første, der passer."""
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

    SITUATIONS, CLASSIFIERS, SAMPLERS, PER = {}, {}, {}, {}
    for sid in K.raekkefoelge:
        SITUATIONS[sid] = {"rolle": K.rolle(sid), "auction": auction(sid), "calls": calls(sid), "bonus": bonus[sid]}
        CLASSIFIERS[sid] = classify_for(sid)
        SAMPLERS[sid] = {m: regel_sampler(sid, m) for m in dict.fromkeys(r['melding'] for r in K.situationer[sid]['regler'])}
        PER[sid] = PER_CALL * (2 if sid.startswith('svarer_over_1nt') else 1)  # flest regler pr. melding
    return K, SITUATIONS, CLASSIFIERS, SAMPLERS, PER


def spoergsmaal(q, rigtig, forkerte, hvorfor):
    r = tx(*rigtig)
    return {"q": tx(*q), "correct": r, "options": [r] + [tx(*f) for f in forkerte], "why": tx(*hvorfor)}
