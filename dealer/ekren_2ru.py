"""
Ekren 2♦ (spærrende åbning med begge major) – træner bygget af regelfilen dealer/regler/ekren-2ru.yaml, på samme måde som Splinter m.fl.:
modulet har ingen regler selv, dealer/regelmotor.py læser filen og finder de rigtige svar. Ret reglerne i regelfilen og kør
`python3 build_pools.py ekren-2ru`.

Meldeforløbet er uforstyrret (modstanderne passer), og rollen er hånden: Åbner (åbningen og genmeldingen) eller Svarer. Huller i reglerne
findes med `python3 tools/tjek_ekren_2ru.py --huller`.
"""
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import rang, haand_streng

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'ekren-2ru.yaml')
PER_CALL = 7

K = R.laes(REGELFIL, roller={}, ejer_kaede=True)
for _sid in K.raekkefoelge:
    K.roller[_sid] = 'Svarer' if _sid.startswith('svarer') else 'Åbner'

# Meldeknapperne: reglernes meldinger og de nærliggende bud
CALLS = {
    'ekren_aabning': ['Pas', '1♥', '1♠', '2♦', '2♥', '2♠', '3♦'],
    'svarer_efter_ekren_2ru': ['Pas', '2♥', '2♠', '2NT', '3♣', '3♥', '3♠', '4♥', '4♠'],
    'aabner_efter_ekren_2hj': ['Pas', '2♠', '2NT', '3♣', '3♦', '3♥', '3♠'],
    'aabner_efter_ekren_2nt': ['Pas', '3♣', '3♦', '3♥', '3♠', '3NT', '4♥', '4♠'],
}

# hp-intervallet, hænderne trækkes i
HP = {'ekren_aabning': (0, 10), 'svarer_efter_ekren_2ru': (0, 19), 'aabner_efter_ekren_2hj': (6, 10), 'aabner_efter_ekren_2nt': (6, 10)}


def forklaring(regel, hand, hp):
    fordeling = haand_streng(hand)
    c, c_en = regel['melding'], 'Pass' if regel['melding'] == 'Pas' else regel['melding']
    return tx(f"{hp} hp og fordelingen {fordeling}: {c}. Meldingen viser: {regel['viser']}.",
              f"{hp} HCP and the shape {fordeling}: {c_en}. The call shows: {regel['viser_en']}.")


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


def _form_passer(sid, form):
    if max(form) > 7:
        return False
    s, h = form[SUITS.index('S')], form[SUITS.index('H')]
    if sid == 'svarer_efter_ekren_2ru':
        return True
    if sid == 'ekren_aabning':
        return min(s, h) >= 3 and max(s, h) >= 4
    return min(s, h) >= 4


def sampler_for(sid):
    """En fordeling, der kan stå i situationen (jævnt trukket, højst 7 i en farve), og kort i situationens hp-interval."""
    hp_min, hp_max = HP[sid]

    def sampler():
        while True:
            form = random.choice(R.FORMER)
            if _form_passer(sid, form):
                break
        for _ in range(12):
            hand = {s: sorted(random.sample(range(2, 15), n), reverse=True) for s, n in zip(SUITS, form)}
            hp = R.hp_of([x for s in SUITS for x in hand[s]])
            if hp_min <= hp <= hp_max:
                break
        return hand, hp, R.sp_of(R.lengths_of(hand), hp)
    return sampler


def regel_sampler(sid, melding):
    """Trækker hånden til en tilfældig af de regler, der giver meldingen (to regler giver åbningens Pas), og hånden skal have netop
    den regel som den første, der passer."""
    regler = [r for r in K.situationer[sid]['regler'] if r['melding'] == melding]
    base = sampler_for(sid)

    def sampler():
        r = random.choice(regler)
        for _ in range(2000):
            sidst = base()
            h = R.Haand(sidst[0])
            if K.naar_frem(sid, h) and K.svar(sid, h)[1] is r:
                return sidst
        return None
    return sampler


def auction(sid):
    """Uforstyrret meldeforløb med modstandernes pas: Makker og Dig melder på skift, Modstander på hver anden plads."""
    toks = K.forloeb(sid)[:-1]
    n = len(toks)
    return [['Modstander' if i % 2 else ('Dig' if (n - i) % 4 == 0 else 'Makker'), t] for i, t in enumerate(toks)]


def calls(sid):
    return sorted(CALLS[sid], key=lambda x: (0, 0) if x == 'Pas' else (1, rang(x)))


def _spoergsmaal(q, rigtig, forkerte, hvorfor):
    r = tx(*rigtig)
    return {"q": tx(*q), "correct": r, "options": [r] + [tx(*f) for f in forkerte], "why": tx(*hvorfor)}


BONUS = {
    'ekren_aabning': _spoergsmaal(
        ("Hvad viser åbningen 2♦ (Ekren)?", "What does a 2♦ (Ekren) opening show?"),
        ("6–10 hp og mindst 4-4 i majorfarverne", "6–10 HCP and at least 4-4 in the majors"),
        [("En svag toer i ruder med 6-farve", "A weak two in diamonds with a six-card suit"),
         ("En stærk hånd, udgangskrav", "A strong hand, game forcing")],
        ("Ekren viser begge major og en svag hånd. Ruderbuddet siger intet om ruder.",
         "Ekren shows both majors and a weak hand. The diamond bid says nothing about diamonds.")),
    'svarer_efter_ekren_2ru': _spoergsmaal(
        ("Hvad viser svarers 3♥ eller 3♠ over 2♦?", "What does responder's 3♥ or 3♠ show over 2♦?"),
        ("Et spærrende løft: 0–10 hp og 4+ støtte", "A preemptive raise: 0–10 HCP and 4+ support"),
        [("Udgangsinvit: 11–12 hp og 4+ støtte", "A game invitation: 11–12 HCP and 4+ support"),
         ("Naturligt og krav med en 6-farve", "Natural and forcing with a six-card suit")],
        ("Med fit hæver svarer spærrende. Udgangsinvit og bedre går gennem 2NT.",
         "With a fit responder raises preemptively. Invitations and better go through 2NT.")),
    'aabner_efter_ekren_2hj': _spoergsmaal(
        ("Hvad viser svarers 2♥ over 2♦?", "What does responder's 2♥ show over 2♦?"),
        ("Højst 3 kort i begge major og mindst lige så mange hjerter som spar", "At most 3 cards in either major and at least as many hearts as spades"),
        [("Udgangsinvit i hjerter", "A game invitation in hearts"),
         ("Mindst 4-korts støtte i hjerter", "At least four-card heart support")],
        ("2♥ er en præference. Har åbner flere spar end hjerter, rettes der til 2♠.",
         "2♥ is a preference. With more spades than hearts opener corrects to 2♠.")),
    'aabner_efter_ekren_2nt': _spoergsmaal(
        ("Hvad viser svarers 2NT over 2♦?", "What does responder's 2NT show over 2♦?"),
        ("Et relæ med 11+ hp, som spørger om styrke og længder", "A relay with 11+ HCP, asking for strength and lengths"),
        [("En afmelding i sans", "An offer to play in notrump"),
         ("Naturligt: en jævn hånd med 6–10 hp", "Natural: a balanced 6–10 HCP")],
        ("2NT er kunstigt. Åbner viser minimum med 3♣ og maksimum med 3♦, 3♥, 3♠ eller 3NT.",
         "2NT is artificial. Opener shows a minimum with 3♣ and a maximum with 3♦, 3♥, 3♠ or 3NT.")),
}

# Ingen døde regler: tools/tjek_ekren_2ru.py --huller kontrollerer det.
SITUATIONS, CLASSIFIERS, SAMPLERS, PER = {}, {}, {}, {}
for sid in K.raekkefoelge:
    SITUATIONS[sid] = {"rolle": K.rolle(sid), "auction": auction(sid), "calls": calls(sid), "bonus": BONUS[sid]}
    CLASSIFIERS[sid] = classify_for(sid)
    SAMPLERS[sid] = {m: regel_sampler(sid, m) for m in dict.fromkeys(r['melding'] for r in K.situationer[sid]['regler'])}
    PER[sid] = PER_CALL


def export_pool(path):
    return build_pool(path, SITUATIONS, CLASSIFIERS, SAMPLERS, PER)
