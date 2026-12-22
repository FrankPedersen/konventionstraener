"""
Grundsystem Præcisionsklør: åbningsvalget som 1. hånd, svarers melding på 1♣, 1♥ og 1♠ og fortsættelserne efter 1♣–1♦ – træner bygget af regelfilen dealer/regler/grundsystem-praecisionskloer.yaml på samme måde som
Benjamin og Grundsystem 2 over 1. Ret reglerne i regelfilen og kør `python3 build_pools.py grundsystem-praecisionskloer`.

Meldeforløbet er uforstyrret. Rollen er hånden: Åbner (åbningsvalget og aa…) eller Svarer.
De almindelige situationer får flere hænder i puljen end de sjældne fortsættelser (se per_call). Hænder uden en passende regel (huller) kommer ikke i puljen.
"""
import math
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import rang, haand_streng

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'grundsystem-praecisionskloer.yaml')
PER_CALL = 7        # åbningen, svarene på 1-åbningen og åbners 2. melding
PER_ANDEN = 4       # svarers 2. melding
PER_SJAELDEN = 2    # de senere meldinger

K = R.laes(REGELFIL, roller={}, ejer_kaede=True)
for _sid in K.raekkefoelge:
    K.roller[_sid] = 'Åbner' if _sid == 'aabning' or _sid.startswith('aa') else 'Svarer'


def per_call(sid):
    if sid.startswith('sv2'):
        return PER_ANDEN
    return PER_SJAELDEN if sid.startswith(('aa3', 'aa4', 'sv3')) else PER_CALL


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


KANDIDATER = ['1♠', '1NT', '2♣', '2♦', '2♥', '2♠', '2NT', '3♣', '3♦', '3♥', '3♠', '3NT', '4♣', '4♦', '4♥', '4♠', '4NT']


def calls(sid):
    """Meldeknapperne: reglernes meldinger, Pas og nærliggende bud."""
    if sid.startswith(('aa', 'sv2', 'sv3')) and sid != 'aabning':
        c = {r['melding'] for r in K.situationer[sid]['regler']} | {'Pas'}
        laveste = max(rang(c2) for _, c2 in auction(sid)) + 1
        for b in KANDIDATER:
            if len(c) >= 8:
                break
            if rang(b) >= laveste:
                c.add(b)
        c = {b for b in c if b == 'Pas' or rang(b) >= laveste}
    elif sid == 'aabning':
        c = {'Pas', '1♣', '1♦', '1♥', '1♠', '1NT', '2♣', '2♦', '2♥', '2♠', '2NT'}
    elif sid == 'svar_1hj':
        c = {'Pas', '1♠', '1NT', '2♣', '2♦', '2♥', '2♠', '2NT', '3♠', '3♥', '3NT', '4♣', '4♦'}
    elif sid == 'svar_1sp':
        c = {'Pas', '1NT', '2♣', '2♦', '2♥', '2♠', '2NT', '3♠', '3NT', '4♣', '4♦', '4♥'}
    else:
        c = {'Pas', '1♦', '1♥', '1♠', '1NT', '2♣', '2♦', '2♥', '2♠', '2NT', '3NT'}
    return sorted(c, key=lambda x: (0, 0) if x == 'Pas' else (1, rang(x)))


def _spoergsmaal(q, rigtig, forkerte, hvorfor):
    r = tx(*rigtig)
    return {"q": tx(*q), "correct": r, "options": [r] + [tx(*f) for f in forkerte], "why": tx(*hvorfor)}


def bonus_fortsaettelse(sid):
    """Spørgsmål til meldingerne efter 1♣–1♦."""
    if sid == 'aa_1kl_1ru':
        return _spoergsmaal(
            ("Hvad viser 1♥ eller 1♠ som åbners 2. melding efter 1♣–1♦?", "What does 1♥ or 1♠ as opener's rebid after 1♣–1♦ show?"),
            ("16–21 hp og 5+ kort, også med 5-3-3-2; ikke krav", "16–21 HCP and 5+ cards, also with 5-3-3-2; not forcing"),
            [("22+ hp og udgangskrav", "22+ HCP, game forcing"), ("Præcis 4 kort og 16+ hp", "Exactly four cards and 16+ HCP")],
            ("Med 22+ hp springer åbner i farven. Uden spring er hånden 16–21 hp, og svarer må passe.",
             "With 22+ HCP opener jumps in the suit. Without a jump the hand is 16–21 HCP, and responder may pass."))
    if sid in ('sv2_1kl_1ru_1hj', 'sv2_1kl_1ru_1sp'):
        return _spoergsmaal(
            ("Hvornår melder svarer udgang efter åbners 1♥ eller 1♠?", "When does responder bid game after opener's 1♥ or 1♠?"),
            ("Med 3+ trumf og 10+ point (hp plus kortfarvepoint)", "With 3+ trumps and 10+ points (HCP plus shortness points)"),
            [("Altid med 5+ hp", "Always with 5+ HCP"), ("Aldrig, fordi 1♦ har nægtet udgang", "Never, because 1♦ denied game")],
            ("Åbner kan have kun 16 hp, så der skal 10 point hos svarer: 10 + 16 = 26 (regnet).",
             "Opener may hold only 16 HCP, so responder needs 10 points: 10 + 16 = 26 (calculated)."))
    if sid in ('sv2_1kl_1ru_1nt', 'sv2_1kl_1ru_2nt', 'sv2_1kl_1ru_3nt'):
        return _spoergsmaal(
            ("Hvordan viser svarer en 5-korts major efter åbners sans?", "How does responder show a five-card major after opener's notrump?"),
            ("Med en overføring: ruder viser hjerter, og hjerter viser spar", "With a transfer: diamonds show hearts and hearts show spades"),
            [("Ved at melde farven direkte", "By bidding the suit directly"), ("Ved at melde klør først", "By bidding clubs first")],
            ("Overføringen lader den stærke hånd blive spilfører.", "The transfer lets the strong hand become declarer."))
    if sid in ('sv2_1kl_1ru_2kl', 'sv2_1kl_1ru_2ru'):
        return _spoergsmaal(
            ("Hvad gør svarer med 0–4 hp efter åbners 2♣ eller 2♦?", "What does responder do with 0–4 HCP after opener's 2♣ or 2♦?"),
            ("Passer, fordi åbners melding ikke er krav", "Passes, because opener's bid is not forcing"),
            [("Melder 2NT", "Bids 2NT"), ("Giver altid præference", "Always gives preference")],
            ("2♣ og 2♦ viser 16–21 hp og er ikke krav.", "2♣ and 2♦ show 16–21 HCP and are not forcing."))
    if sid.startswith('sv2'):
        return _spoergsmaal(
            ("Må svarer passe efter åbners spring?", "May responder pass after opener's jump?"),
            ("Nej, springet viser 22+ hp og er udgangskrav", "No, the jump shows 22+ HCP and is game forcing"),
            [("Ja, med 0–4 hp", "Yes, with 0–4 HCP"), ("Ja, hvis der ikke er støtte", "Yes, without support")],
            ("Åbners spring kræver, at makkerparret når udgang, også når svarer intet har.", "Opener's jump requires the partnership to reach game even when responder has nothing."))
    if sid.startswith('sv3'):
        return _spoergsmaal(
            ("Hvad ved svarer om åbners styrke i dette meldeforløb?", "What does responder know about opener's strength in this auction?"),
            ("Åbner har mindst 16 hp, fordi 1♣ er den stærke åbning", "Opener has at least 16 HCP, because 1♣ is the strong opening"),
            [("Åbner har 11–15 hp", "Opener has 11–15 HCP"), ("Intet, fordi 1♣ kan være svag", "Nothing, because 1♣ may be weak")],
            ("1♣ viser 16+ hp, og de senere meldinger afgrænser styrken yderligere.", "1♣ shows 16+ HCP, and the later bids narrow the strength further."))
    return _spoergsmaal(
        ("Hvad ved åbner om svarers styrke i dette meldeforløb?", "What does opener know about responder's strength in this auction?"),
        ("Svarer har højst 7 hp, fordi 1♦ var det negative svar", "Responder has at most 7 HCP, because 1♦ was the negative response"),
        [("Svarer har 8+ hp", "Responder has 8+ HCP"), ("Intet, fordi 1♦ kan være stærk", "Nothing, because 1♦ may be strong")],
        ("Efter 1♦ har svarer 0–7 hp, så åbner afgør ud fra sin egen styrke, hvor højt der meldes.", "After 1♦ responder has 0–7 HCP, so opener judges from their own strength how high to bid."))


def bonus(sid):
    """Åbning: hvad viser 2♦? Svar: hvad viser 1♦ over 1♣? Senere meldinger: spørgsmål efter meldeforløbet."""
    if sid.startswith(('aa', 'sv2', 'sv3')) and sid != 'aabning':
        return bonus_fortsaettelse(sid)
    if sid in ('svar_1hj', 'svar_1sp'):
        m, v = ('♥', 'hjerter') if sid == 'svar_1hj' else ('♠', 'spar')
        me, ve = ('♥', 'hearts') if sid == 'svar_1hj' else ('♠', 'spades')
        return _spoergsmaal(
            (f"Hvad viser 2NT som svar på 1{m} i Præcisionsklør?", f"What does 2NT show in response to 1{me} in Precision Club?"),
            (f"Jacoby 2NT: 13+ hp, 4+ {v} og ingen singleton eller renonce; udgangskrav", f"Jacoby 2NT: 13+ HCP, 4+ {ve} and no singleton or void; game forcing"),
            [("En naturlig jævn hånd med 11–12 hp", "A natural balanced hand with 11–12 HCP"), (f"En jævn hånd med 13–15 hp og 3 {v}", f"A balanced hand with 13–15 HCP and 3 {ve}")],
            ("Ingen af de læste kilder har en naturlig 2NT; en jævn hånd med 11–12 hp uden støtte melder 1NT (8–12 hp), og 2NT er Jacoby med udgangskrav.",
             "None of the sources read has a natural 2NT; a balanced hand with 11–12 HCP and no support bids 1NT (8–12 HCP), and 2NT is Jacoby, game forcing."))
    if sid != 'aabning':
        return _spoergsmaal(
            ("Hvad viser 1♦ som svar på Præcisionsklørs 1♣?", "What does 1♦ show in response to the Precision 1♣?"),
            ("0–7 hp og ingen bestemt ruderfarve (negativt svar)", "0–7 HCP and no particular diamond holding (negative response)"),
            [("8+ hp og 5+ ruder", "8+ HCP and 5+ diamonds"), ("Jævn hånd med 8–10 hp", "Balanced hand with 8–10 HCP")],
            ("1♦ er det negative svar: det viser kun få point, så alle svar med 8+ hp er positive og krav.", "1♦ is the negative response: it shows only few points, so every response with 8+ HCP is positive and forcing."))
    return _spoergsmaal(
        ("Hvad viser 2♦ i Præcisionsklør?", "What does 2♦ show in Precision Club?"),
        ("11–15 hp med 0–1 ruder i en af fordelingerne 4-4-1-4, 4-4-0-5, 4-3-1-5 og 3-4-1-5", "11–15 HCP with 0–1 diamonds in one of the shapes 4-4-1-4, 4-4-0-5, 4-3-1-5 and 3-4-1-5"),
        [("En svag to med 6+ ruder og 6–10 hp", "A weak two with 6+ diamonds and 6–10 HCP"), ("Stærk hånd med 16+ hp som 1♣", "A strong hand with 16+ HCP like 1♣")],
        ("2♦ er kunstig og viser kort ruder: de tre andre farver er 4-4-x-4 eller har fem klør, og hånden er for svag til 1♣ og for ubalanceret til 1NT.",
         "2♦ is artificial and shows short diamonds: the other three suits are 4-4-x-4 or include five clubs, and the hand is too weak for 1♣ and too unbalanced for 1NT."))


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
