"""
Kokish-relæ (2♥ efter 2♣ – 2♦) – træner bygget af regelfilen dealer/regler/kokish.yaml på samme måde som
Omvendt Drury og Bergen: modulet har ingen regler selv, dealer/regelmotor.py læser filen og finder de rigtige svar.
Ret reglerne i regelfilen og kør `python3 build_pools.py kokish`.

Meldeforløbet er uforstyrret (modstanderne passer). Rollen er hånden: Åbner (efter 2♦ og efter relæet) eller Svarer (relæet 2♠).
Tre situationer. Hænder uden en passende regel (huller) kommer ikke i puljen. Hullerne findes med `python3 tools/tjek_kokish.py --huller`.
"""
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import rang, haand_streng

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'kokish.yaml')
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
    """Åbner efter 2♦: hvad viser 2♥? Svarer: hvad melder du efter 2♥? Åbner efter relæet: hvad viser 2NT?"""
    if sid == 'svarer_relae':
        return _spoergsmaal(
            ("Hvad melder svarer efter 2♣ – 2♦ – 2♥ i Kokish?", "What does responder bid after 2♣ – 2♦ – 2♥ in Kokish?"),
            ("2♠ (relæ) med enhver hånd", "2♠ (a relay) with any hand"),
            [("Pas med en svag hånd", "Pass with a weak hand"), ("2NT med en jævn hånd", "2NT with a balanced hand")],
            ("2♥ er kunstigt og spørger ikke om hjerter. Svarer melder altid 2♠, så åbner kan vise, om hånden er jævn og stærk eller har hjerter.",
             "2♥ is artificial and does not ask about hearts. Responder always bids 2♠, so opener can show whether the hand is balanced and strong or has hearts."))
    if sid == 'aabner_efter_2ru':
        return _spoergsmaal(
            ("Hvad viser åbners 2♥ efter 2♣ – 2♦ i Kokish?", "What does opener's 2♥ show after 2♣ – 2♦ in Kokish?"),
            ("Enten en jævn hånd med 25+ hp eller en ujævn hånd med 5+ hjerter (relæ; alerteres)", "Either a balanced hand with 25+ HCP or an unbalanced hand with five or more hearts (a relay; alerted)"),
            [("Naturlig hjerterfarve med 22–24 hp", "A natural heart suit with 22–24 HCP"), ("En jævn hånd med 22–24 hp", "A balanced hand with 22–24 HCP")],
            ("2NT viser 22–24 hp direkte. 2♥ er relæet: efter svarers 2♠ viser åbner 2NT (jævn, 25+) eller hjerterne.",
             "2NT shows 22–24 HCP directly. 2♥ is the relay: after responder's 2♠ opener shows 2NT (balanced, 25+) or the hearts."))
    return _spoergsmaal(
        ("Hvad viser åbners 2NT efter 2♣ – 2♦ – 2♥ – 2♠?", "What does opener's 2NT show after 2♣ – 2♦ – 2♥ – 2♠?"),
        ("En jævn hånd med 25+ hp (krav; svarer må melde)", "A balanced hand with 25+ HCP (forcing; responder must bid)"),
        [("22–24 hp (jævn)", "22–24 HCP (balanced)"), ("En 6-korts hjerterfarve", "A six-card heart suit")],
        ("Med 22–24 hp melder åbner 2NT direkte. 2NT efter relæet er stærkere og krav, så åbner ikke behøver at springe til 3NT og kan få plads til slemundersøgelse.",
         "With 22–24 HCP opener bids 2NT directly. 2NT after the relay is stronger and forcing, so opener need not jump to 3NT and has room for slam exploration."))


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
