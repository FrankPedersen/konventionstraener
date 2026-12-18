"""
Bergen-hævninger (3♣ og 3♦ efter 1♥/1♠) – træner bygget af regelfilen dealer/regler/bergen.yaml på samme måde som
Omvendt Drury, Revers og Splinter: modulet har ingen regler selv, dealer/regelmotor.py læser filen og finder de rigtige svar.
Ret reglerne i regelfilen og kør `python3 build_pools.py bergen`.

Meldeforløbet er uforstyrret (modstanderne passer). Rollen er hånden: Svarer (efter 1M; efter 3♣ – 3♦) eller Åbner (efter 3♣ og efter 3♦).
Fire trin pr. major = otte situationer. Hænderne trækkes uafhængigt. Hænder uden en passende regel (huller) kommer ikke
i puljen. Hullerne findes med `python3 tools/tjek_bergen.py --huller`.
"""
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import rang, haand_streng

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'bergen.yaml')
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
    """Svarer: hvad viser 3♣ og 3♦? Åbner efter 3♣: hvad spørger 3♦ om? Åbner efter 3♦: hvad viser 3♦? Svarer efter spørgsmålet: hvad viser 3M og 4M?"""
    if sid.startswith('svarer_spm'):
        return _spoergsmaal(
            ("Hvad viser 3M og 4M som svar på åbners 3♦ efter 3♣?", "What do 3M and 4M show in answer to opener's 3♦ after 3♣?"),
            ("3M: minimum (7–8 støttepoint). 4M: maksimum (9–10)", "3M: a minimum (7–8 support points). 4M: a maximum (9–10)"),
            [("3M: 4 trumf. 4M: 5 trumf", "3M: four trumps. 4M: five trumps"), ("3M afviser; 4M viser en kontrol i ruder", "3M declines; 4M shows a diamond control")],
            ("3♦ er et spørgsmål, ikke en naturlig ruderfarve: åbner spørger, om svarer har et minimum eller et maksimum for sin konstruktive hævning (7–10).",
             "3♦ is a question, not a natural diamond suit: opener asks whether responder has a minimum or a maximum for the constructive raise (7–10)."))
    if sid.startswith('svarer'):
        return _spoergsmaal(
            ("Hvad viser 3♣ over makkers 1♥/1♠ i Bergen?", "What does 3♣ over partner's 1♥/1♠ show in Bergen?"),
            ("4+ trumf og 7–10 støttepoint (konstruktiv hævning; alerteres)", "Four or more trumps and 7–10 support points (a constructive raise; alerted)"),
            [("4+ trumf og 11–12 støttepoint (det er 3♦)", "Four or more trumps and 11–12 support points (that is 3♦)"), ("En naturlig kløerfarve", "A natural club suit")],
            ("I Bergen viser 3♣ den konstruktive hævning med 7–10 støttepoint og 3♦ den inviterende med 11–12. I Omvendt Bergen er de to meldinger byttet om.",
             "In Bergen 3♣ shows the constructive raise with 7–10 support points and 3♦ the invitational raise with 11–12. In Reverse Bergen the two bids are swapped."))
    if sid.startswith('aabner_3kl'):
        return _spoergsmaal(
            ("Hvad spørger åbners 3♦ efter 1M – 3♣ om?", "What does opener's 3♦ ask after 1M – 3♣?"),
            ("Om svarer har et minimum (7–8) eller et maksimum (9–10) for 3♣", "Whether responder has a minimum (7–8) or a maximum (9–10) for 3♣"),
            [("Om svarer har en ruderfarve", "Whether responder has a diamond suit"), ("Antal esser", "The number of aces")],
            ("3♣ viser 7–10 støttepoint. Åbner med 16–17 støttepoint kan ikke selv afgøre udgangen og spørger med 3♦; svarer melder 3M med 7–8 og 4M med 9–10.",
             "3♣ shows 7–10 support points. Opener with 16–17 support points cannot decide on game alone and asks with 3♦; responder bids 3M with 7–8 and 4M with 9–10."))
    return _spoergsmaal(
        ("Hvad viser 3♦ over makkers 1♥/1♠ i Bergen?", "What does 3♦ over partner's 1♥/1♠ show in Bergen?"),
        ("4+ trumf og 11–12 støttepoint (inviterende hævning; alerteres)", "Four or more trumps and 11–12 support points (a limit raise; alerted)"),
        [("4+ trumf og 7–10 støttepoint (det er 3♣)", "Four or more trumps and 7–10 support points (that is 3♣)"), ("En naturlig ruderfarve", "A natural diamond suit")],
        ("3♦ er den inviterende hævning: åbner melder udgang med 15+ støttepoint og afmelder i 3M med færre.",
         "3♦ is the limit raise: opener bids game with 15+ support points and signs off in 3M with fewer."))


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
