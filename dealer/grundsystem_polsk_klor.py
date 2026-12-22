"""
Grundsystem Polsk klør (WJ): åbningsvalget som 1. hånd, svar på 1♣, åbners 2. melding, svarers 2. melding og afslutningerne – træner bygget af regelfilen
dealer/regler/grundsystem-polsk-klor.yaml på samme måde som Benjamin og Grundsystem 2 over 1. Ret reglerne i regelfilen og kør `python3 build_pools.py grundsystem-polsk-klor`.

Meldeforløbet er uforstyrret. Rollen er hånden: Åbner (åbningsvalget og aa…) eller Svarer. De almindelige situationer får flere hænder i puljen end de sjældne (se per_call).
Hænder uden en passende regel (huller) kommer ikke i puljen.
"""
import math
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import rang, haand_streng

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'grundsystem-polsk-klor.yaml')
PER_CALL = 7        # åbningen, svar på 1♣ og åbners 2. melding
PER_ANDEN = 4       # svarers 2. melding
PER_SJAELDEN = 2    # de senere meldinger

K = R.laes(REGELFIL, roller={}, ejer_kaede=True)
for _sid in K.raekkefoelge:
    K.roller[_sid] = 'Åbner' if _sid == 'aabning' or _sid.startswith('aa') else 'Svarer'


def per_call(sid):
    if sid.startswith('sv2'):
        return PER_ANDEN
    return PER_SJAELDEN if sid.startswith('aa3') else PER_CALL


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
    """Hænder i en fordeling, der passer til situationen. Højst 40 forsøg pr. fordeling."""
    former = former_for(sid)

    vaegte = [math.prod(math.comb(13, n) for n in form) for form in former]

    def sampler():
        while True:
            form = random.choices(former, weights=vaegte)[0]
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


KANDIDATER = ['1♦', '1♥', '1♠', '1NT', '2♣', '2♦', '2♥', '2♠', '2NT', '3♣', '3♦', '3♥', '3♠', '3NT', '4♣', '4♦', '4♥', '4♠', '4NT']


def calls(sid):
    """Meldeknapperne: reglernes meldinger, Pas og nærliggende bud."""
    if sid == 'aabning':
        c = {'Pas', '1♣', '1♦', '1♥', '1♠', '1NT', '2♣', '2NT'}
    else:
        c = {r['melding'] for r in K.situationer[sid]['regler']} | {'Pas'}
        laveste = max(rang(c2) for _, c2 in auction(sid)) + 1
        for bud in KANDIDATER:
            if len(c) >= 8:
                break
            if rang(bud) >= laveste:
                c.add(bud)
        c = {x for x in c if x == 'Pas' or rang(x) >= laveste}
    return sorted(c, key=lambda x: (0, 0) if x == 'Pas' else (1, rang(x)))


def _spoergsmaal(q, rigtig, forkerte, hvorfor):
    r = tx(*rigtig)
    return {"q": tx(*q), "correct": r, "options": [r] + [tx(*f) for f in forkerte], "why": tx(*hvorfor)}


def bonus_fortsaettelse(sid):
    """Spørgsmål til svarene på 1♣ og de senere meldinger."""
    if sid == 'svar_1kl':
        return _spoergsmaal(
            ("Hvad viser 1♦ som svar på Polsk klørs 1♣?", "What does 1♦ show in response to the Polish 1♣?"),
            ("0–6 hp, 7 hp uden major eller 8–11 hp med en minor og en skæv hånd", "0–6 HCP, 7 HCP without a major, or 8–11 HCP with a minor and an unbalanced hand"),
            [("5+ ruder og 7+ hp", "5+ diamonds and 7+ HCP"), ("Altid højst 6 hp", "Always at most 6 HCP")],
            ("1♦ er det afventende svar og siger intet om ruderfarven.", "1♦ is the waiting response and says nothing about the diamond suit."))
    if sid == 'aa_1kl_1ru':
        return _spoergsmaal(
            ("Hvad kan 1♥ eller 1♠ som åbners 2. melding efter 1♣–1♦ være?", "What can 1♥ or 1♠ as opener's rebid after 1♣–1♦ be?"),
            ("Også en jævn 12–14-hånd med kun 3 kort i farven", "Also a balanced 12–14 hand with only three cards in the suit"),
            [("Altid 5+ kort", "Always five or more cards"), ("Altid udgangskrav", "Always game forcing")],
            ("Med den svage jævne hånd melder åbner sin længste major, også når den kun har 3 kort.", "With the weak balanced hand opener bids the longest major, even with only three cards."))
    if sid in ('aa_1kl_1hj', 'aa_1kl_1sp'):
        return _spoergsmaal(
            ("Hvad viser åbners enkle støtte efter 1♣ og svarers major?", "What does opener's single raise show after 1♣ and responder's major?"),
            ("12–14 hp med støtte", "12–14 HCP with support"),
            [("18+ hp med støtte", "18+ HCP with support"), ("5–7 hp med støtte", "5–7 HCP with support")],
            ("Med 18+ hp bruger åbner en kunstig 2♦ i stedet for at støtte direkte.", "With 18+ HCP opener uses an artificial 2♦ instead of raising directly."))
    if sid == 'aa_1kl_1nt':
        return _spoergsmaal(
            ("Hvad gør åbner med en jævn 12–14 efter 1♣–1NT?", "What does opener do with a balanced 12–14 after 1♣–1NT?"),
            ("Passer, fordi der ikke er point til udgang", "Passes, because there are not enough values for game"),
            [("Melder 3NT", "Bids 3NT"), ("Melder altid 2♣", "Always bids 2♣")],
            ("Svarer har 8–10 hp, så 14 + 10 er kun 24.", "Responder has 8–10 HCP, so 14 + 10 is only 24."))
    if sid.startswith('sv2'):
        return _spoergsmaal(
            ("Hvordan deler svarer sin styrke i 2. melding?", "How does responder split their strength at the second turn?"),
            ("Svage hænder melder af, mellemhænder inviterer, og stærke melder udgang", "Weak hands sign off, medium hands invite, and strong hands bid game"),
            [("Alle hænder melder udgang", "All hands bid game"), ("Alle meldinger er krav", "Every bid is forcing")],
            ("Grænserne står ved hver melding; de afhænger af, hvad åbner har vist.", "The limits are given with each bid; they depend on what opener has shown."))
    return _spoergsmaal(
        ("Hvordan afgør åbner, om en invit skal tages?", "How does opener decide whether to accept an invitation?"),
        ("Efter styrken: i toppen meldes udgang, ellers passer åbner", "By strength: at the top opener bids game, otherwise passes"),
        [("Altid udgang", "Always game"), ("Altid pas", "Always pass")],
        ("Grænsen står ved hver melding og er regnet ud fra, at udgang kræver omkring 25–26 point.", "The limit is given with each bid and is calculated from game needing about 25–26 points."))


def bonus(sid):
    """Åbning: hvilke håndtyper har 1♣? Senere meldinger: spørgsmål efter meldeforløbet."""
    if sid != 'aabning':
        return bonus_fortsaettelse(sid)
    return _spoergsmaal(
        ("Hvilke hænder åbner 1♣ i Polsk klør?", "Which hands open 1♣ in Polish Club?"),
        ("Svag jævn 12–14, naturlig klør med 15–17 hp eller enhver hånd med 18+ hp", "Weak balanced 12–14, natural clubs with 15–17 HCP, or any hand with 18+ HCP"),
        [("Kun hænder med 5+ klør og mindst 12 hp", "Only hands with 5+ clubs and at least 12 HCP"), ("Kun stærke hænder med 18+ hp som i Præcisionsklør", "Only strong hands with 18+ HCP as in Precision Club")],
        ("1♣ er flertydig: den samler den svage jævne hånd, den naturlige klørhånd og alle stærke hænder, så 1♦, 1♥ og 1♠ er begrænset til 17 hp.",
         "1♣ is multi-meaning: it collects the weak balanced hand, the natural club hand and all strong hands, so 1♦, 1♥ and 1♠ are limited to 17 HCP."))


# Ingen døde regler: tools/tjek_omvendt_drury.py --huller kontrollerer det.
DOEDE = set()

SITUATIONS, CLASSIFIERS, SAMPLERS, PER = {}, {}, {}, {}
for sid in K.raekkefoelge:
    SITUATIONS[sid] = {"rolle": K.rolle(sid), "auction": auction(sid), "calls": calls(sid), "bonus": bonus(sid)}
    CLASSIFIERS[sid] = classify_for(sid)
    SAMPLERS[sid] = {m: regel_sampler(sid, m) for m in dict.fromkeys(r['melding'] for r in K.situationer[sid]['regler'])
                     if (sid, m) not in DOEDE}
    PER[sid] = per_call(sid)


def export_pool(path):
    return build_pool(path, SITUATIONS, CLASSIFIERS, SAMPLERS, PER)
