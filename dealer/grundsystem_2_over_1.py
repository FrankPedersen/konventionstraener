"""
Grundsystem 2 over 1 (2/1 game force): svarers melding over 1♥ og 1♠ og åbners genmelding efter 1NT – træner bygget af regelfilen
dealer/regler/grundsystem-2-over-1.yaml på samme måde som Feature Ask, Kokish og Bergen: modulet har ingen regler selv, dealer/regelmotor.py læser
filen og finder de rigtige svar. Ret reglerne i regelfilen og kør `python3 build_pools.py grundsystem-2-over-1`.

Meldeforløbet er uforstyrret (modstanderne passer). Rollen er hånden: Svarer (over 1♥/1♠) eller Åbner (efter 1NT).
Syv situationer: svarer over 1♥ og 1♠, åbner efter 1NT, åbner efter 1♥-1♠ og åbner efter enkelt hævning (1♥-2♥, 1♠-2♠).
Hænder uden en passende regel (huller) kommer ikke i puljen.
"""
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import rang, haand_streng

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'grundsystem-2-over-1.yaml')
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


KANDIDATER = ['1♠', '1NT', '2♣', '2♦', '2♥', '2♠', '2NT', '3♥', '3♠', '3NT', '4♥', '4♠']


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
    """Svarer: hvad viser 1NT, og hvad lover en to over en? Åbner: spørgsmål efter meldeforløbet."""
    if sid.startswith('svarer'):
        return _spoergsmaal(
            ("Hvad viser svarers 1NT over makkers 1♥ eller 1♠ i to over en?", "What does responder's 1NT over partner's 1♥ or 1♠ show in two over one?"),
            ("6–12 hp uden støtte og uden en farve på 1-trinnet; forcerende i en runde", "6–12 HCP without support and without a suit at the one level; forcing for one round"),
            [("6–9 hp og ikke krav (som i Standard American)", "6–9 HCP and not forcing (as in Standard American)"), ("13+ hp og udgangskrav", "13+ HCP and game forcing")],
            ("1NT er forcerende og rummer alt fra 6 til 12 hp, også hænder med 3 trumf og 10–12 hp (kilderne er uenige om dem). En ny farve på 2-trinnet viser 13+ hp og er udgangskrav.",
             "1NT is forcing and holds anything from 6 to 12 HCP, also hands with three trumps and 10–12 HCP (the sources disagree). A new suit at the two level shows 13+ HCP and is game forcing."))
    if sid in ('aabner_1hj_2hj', 'aabner_1sp_2sp'):
        return _spoergsmaal(
            ("Hvornår passer åbner efter makkers enkelte hævning (2M), og hvornår inviterer han?", "When does opener pass after partner's single raise (2M), and when does he invite?"),
            ("Pas med højst 15 hp, 3M med 16–18 hp (invit) og 4M med 19+ hp", "Pass with at most 15 HCP, 3M with 16–18 HCP (invite) and 4M with 19+ HCP"),
            [("Pas med højst 12 hp, 3M med 13–15 hp og 4M med 16+ hp", "Pass with at most 12 HCP, 3M with 13–15 HCP and 4M with 16+ HCP"), ("Altid pas, fordi hævningen er svag", "Always pass, because the raise is weak")],
            ("Svarer har 6–9 hp, så 15 + 9 giver højst 24 hp (ingen udgang). Fra 16 hp er udgang mulig, og med 19+ hp er den der selv med 6 hp (grænserne er regnet, kun 3M 16–18 er fra en kilde).",
             "Responder has 6–9 HCP, so 15 + 9 gives at most 24 HCP (no game). From 16 HCP game is possible, and with 19+ HCP it is there even opposite 6 HCP (the limits are calculated, only 3M 16–18 is from a source)."))
    if sid == 'aabner_1hj_1sp':
        return _spoergsmaal(
            ("Hvad melder åbner med 4+ spar efter 1♥ – 1♠?", "What does opener bid with 4+ spades after 1♥ – 1♠?"),
            ("Hæver spar: 2♠ med højst 15 hp, 3♠ med 16–18 hp og 4♠ med 19+ hp", "Raises spades: 2♠ with at most 15 HCP, 3♠ with 16–18 HCP and 4♠ with 19+ HCP"),
            [("Melder 1NT med enhver minimumshånd", "Bids 1NT with any minimum hand"), ("Rebyder hjerter, fordi 1♠ kan være en 4-farve", "Rebids hearts, because 1♠ can be a four-card suit")],
            ("1♠ er ikke begrænset, så åbner må melde igen. Med 4+ spar er der et fit på 8 kort, og hævningen følger de fælles grænser 12–15, 16–18 og 19+.",
             "1♠ is unlimited, so opener must bid again. With 4+ spades there is an eight-card fit, and the raise follows the common limits 12–15, 16–18 and 19+."))
    return _spoergsmaal(
        ("Hvad viser åbners 2NT efter 1NT-svaret?", "What does opener's 2NT show after the 1NT response?"),
        ("Jævn 18–19 hp: mere end en 1NT-åbning, inviterer til udgang", "Balanced 18–19 HCP: more than a 1NT opening, invites game"),
        [("Jævn 12–14 hp, minimum", "Balanced 12–14 HCP, minimum"), ("Jævn 15–17 hp", "Balanced 15–17 HCP")],
        ("Jævne 15–17 hp åbner 1NT, så en jævn åbner efter 1♥/1♠ – 1NT har enten 12–14 hp (2 i en minor) eller 18–19 hp (2NT).",
         "A balanced 15–17 HCP opens 1NT, so a balanced opener after 1♥/1♠ – 1NT has either 12–14 HCP (two of a minor) or 18–19 HCP (2NT)."))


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
