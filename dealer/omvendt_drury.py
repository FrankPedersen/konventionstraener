"""
Omvendt Drury (2♣ af passet hånd efter 1♥/1♠ i 3. eller 4. hånd) – træner bygget af regelfilen dealer/regler/omvendt-drury.yaml på samme måde som
Revers, Josephine og Splinter: modulet har ingen regler selv, dealer/regelmotor.py læser filen og finder de rigtige svar.
Ret reglerne i regelfilen og kør `python3 build_pools.py omvendt-drury`.

Meldeforløbet er uforstyrret (modstanderne passer). Rollen er hånden: Svarer (efter 1♠/1♥ i 3. eller 4. hånd; efter 2♣ – 2♦) eller Åbner (efter 2♣).
Tre trin pr. major og pr. åbnerplads = tolv situationer. Hænderne trækkes uafhængigt. Hænder uden en passende regel (huller) kommer ikke
i puljen. Hullerne findes med `python3 tools/tjek_omvendt_drury.py --huller`.
"""
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import rang, haand_streng

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'omvendt-drury.yaml')
PER_CALL = 7

K = R.laes(REGELFIL, roller={}, ejer_kaede=True)
for _sid in K.raekkefoelge:
    K.roller[_sid] = 'Åbner' if _sid.startswith('aabner') else 'Svarer'


def _draw(form, hoej):
    """Tilfældige kort i fordelingen; med hoej trækkes høje kort tre gange så ofte (så 17+ hp er almindeligt)."""
    hand = {}
    vaegte = [3 if r >= 11 else 1 for r in range(2, 15)]
    for s, n in zip(SUITS, form):
        ranks = list(range(2, 15))
        v = list(vaegte) if hoej else [1] * 13
        valgt = []
        for _ in range(n):
            r = random.choices(ranks, weights=v)[0]
            i = ranks.index(r)
            ranks.pop(i)
            v.pop(i)
            valgt.append(r)
        hand[s] = sorted(valgt, reverse=True)
    return hand


def _gyldig(sid, hand):
    h = R.Haand(hand)
    return K.naar_frem(sid, h) and not K.uden_for(sid, h)


_FORMER = {}


def former_for(sid):
    """Fordelinger, hvor mindst én hånd kan stå i situationen (beregnes én gang)."""
    if sid not in _FORMER:
        state = random.getstate()
        random.seed(11)
        ok = []
        for form in R.FORMER:
            if max(form) > 8:
                continue
            if any(_gyldig(sid, _draw(form, i % 2 == 0)) for i in range(40)):
                ok.append(form)
        random.setstate(state)
        _FORMER[sid] = ok
    return _FORMER[sid]


def sampler_for(sid):
    """Åbner: 12–21 hp i en fordeling, der passer til situationen. Svarer: 5–15 hp. Højst 40 forsøg pr. fordeling."""
    former = former_for(sid)

    def sampler():
        while True:
            form = random.choice(former)
            for i in range(40):
                hand = _draw(form, random.random() < 0.5)
                if _gyldig(sid, hand):
                    hp = R.Haand(hand).hp
                    return hand, hp, R.sp_of(R.lengths_of(hand), hp)
    return sampler


def regel_sampler(sid, melding):
    """Trækker en hånd, hvor reglen for meldingen er den, der passer."""
    regler = [r for r in K.situationer[sid]['regler'] if r['melding'] == melding]
    base = sampler_for(sid)

    def sampler():
        r = random.choice(regler)
        sidst = None
        for _ in range(4000):
            sidst = base()
            h = R.Haand(sidst[0])
            if K.svar(sid, h)[1] is r:
                return sidst
        return sidst
    return sampler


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


def auction(sid):
    """Uforstyrret meldeforløb med modstandernes pas. Rollerne tælles bagfra: det sidste pas er Modstander, og hver anden plads er Modstander."""
    toks = K.forloeb(sid)[:-1]
    n = len(toks)
    return [['Modstander' if (n - 1 - i) % 2 == 0 else ('Dig' if (n - i) % 4 == 0 else 'Makker'), t] for i, t in enumerate(toks)]


KANDIDATER = ['2♦', '2♥', '2♠', '2NT', '3♦', '3♥', '3♠', '3NT', '4♥', '4♠']


def calls(sid):
    """Meldeknapperne: reglernes meldinger, Pas og nærliggende bud, så der er mindst otte."""
    c = {r['melding'] for r in K.situationer[sid]['regler']}
    c.add('Pas')
    laveste = max(rang(c2) for _, c2 in auction(sid)) + 1
    for b in KANDIDATER:
        if len(c) >= 8:
            break
        if rang(b) >= laveste:
            c.add(b)
    c = {b for b in c if b == 'Pas' or rang(b) >= laveste}
    return sorted(c, key=lambda x: (0, 0) if x == 'Pas' else (1, rang(x)))


def _spoergsmaal(q, rigtig, forkerte, hvorfor):
    r = tx(*rigtig)
    return {"q": tx(*q), "correct": r, "options": [r] + [tx(*f) for f in forkerte], "why": tx(*hvorfor)}


def bonus(sid):
    """Svarer: hvilken melding viser Drury? Åbner: hvad viser 2♦? Svarer efter 2♦: hvad adskiller omvendt fra klassisk Drury?"""
    if sid.startswith('svarer'):
        return _spoergsmaal(
            ("Hvilken melding viser en passet hånd med 10–11 hp og mindst 3 kort i åbners major?", "Which call shows a passed hand with 10–11 HCP and at least 3 cards in opener's major?"),
            ("2♣ (Omvendt Drury; alerteres)", "2♣ (Reverse Drury; alerted)"),
            [("Et spring til 3-trinnet i åbners major", "A jump to the three level in opener's major"), ("2NT (naturlig)", "2NT (natural)")],
            ("2♣ er kunstig og spørger, om åbner har en let eller en fuld åbning. Med 6–9 hp melder svarer 2M direkte, og med 0–5 hp passer svarer.",
             "2♣ is artificial and asks whether opener has a light or a full opening. With 6–9 HCP responder raises to 2M directly, and with 0–5 HCP responder passes."))
    if sid.startswith('aabner'):
        return _spoergsmaal(
            ("Hvad viser åbners 2♦ efter 2♣ i omvendt Drury?", "What does opener's 2♦ show after 2♣ in Reverse Drury?"),
            ("Fuld åbningsstyrke (12+ hp); 2M er den lette åbning", "A full opening (12+ HCP); 2M is the light opening"),
            [("En let åbning med 10–11 hp", "A light opening with 10–11 HCP"), ("En 4-korts ruderfarve", "A four-card diamond suit")],
            ("I omvendt Drury er det omvendt af klassisk Drury: 2M afviser udgang (let åbning), og 2♦ er fuld åbningsstyrke, så parret fortsætter mod udgang.",
             "Reverse Drury is the opposite of classic Drury: 2M declines game (light opening), and 2♦ shows full opening strength, so the partnership continues towards game."))
    return _spoergsmaal(
        ("Hvad er forskellen på omvendt og klassisk Drury?", "What is the difference between Reverse and classic Drury?"),
        ("Omvendt: 2M = let åbning, 2♦ = fuld åbning. Klassisk: 2♦ = let, 2M = fuld", "Reverse: 2M = light opening, 2♦ = full opening. Classic: 2♦ = light, 2M = full"),
        [("Omvendt Drury bruges af upasset hånd, klassisk af passet hånd", "Reverse Drury is used by an unpassed hand, classic by a passed hand"), ("Kun styrken i 2♣ er forskellig", "Only the strength of 2♣ differs")],
        ("2♣ er ens i begge udgaver. Forskellen er åbners svar: omvendt Drury lader den lette åbning blive i 2M, så parret kan stoppe lavt.",
         "2♣ is the same in both versions. The difference is opener's answer: Reverse Drury keeps the light opening in 2M, so the partnership can stop low."))


# Ingen døde regler: tools/tjek_omvendt_drury.py --huller kontrollerer det.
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
