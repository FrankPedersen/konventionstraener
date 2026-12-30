"""
Rubensohl (Transfer Lebensohl efter makkers 1NT og indmelding 2♥/2♠) – træner bygget af regelfilen
dealer/regler/rubensohl.yaml, på samme måde som Ekren: modulet har ingen regler selv, dealer/regelmotor.py læser filen og
finder de rigtige svar. Ret reglerne i regelfilen og kør `python3 build_pools.py rubensohl`.

Rollen er hånden: Svarer (første og anden melding) eller Åbner. Huller i reglerne findes med
`python3 tools/tjek_rubensohl.py --huller`.
"""
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import haand_streng, kald, rang

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'rubensohl.yaml')
PER_CALL = 7

K = R.laes(REGELFIL, roller={}, ejer_kaede=True)
for _sid in K.raekkefoelge:
    K.roller[_sid] = 'Åbner' if _sid.startswith('aab') else 'Svarer'

# Meldeknapperne: reglernes meldinger og de nærliggende bud
CALLS = {
    'svar_sp': ['Pas', 'X', '2NT', '3♣', '3♦', '3♥', '3♠', '3NT'],
    'svar_hj': ['Pas', 'X', '2♠', '2NT', '3♣', '3♦', '3♥', '3♠', '3NT'],
    'aab_sp_2nt': ['Pas', '3♣', '3♦', '3♠', '3NT'],
    'aab_hj_2nt': ['Pas', '3♣', '3♦', '3♥', '3NT'],
    'aab_sp_3kl': ['Pas', '3♦', '3♥', '3♠', '3NT'],
    'aab_hj_3kl': ['Pas', '3♦', '3♥', '3♠', '3NT'],
    'aab_sp_maj': ['Pas', '3♥', '3♠', '3NT', '4♥'],
    'aab_hj_maj': ['Pas', '3♠', '3NT', '4♥', '4♠'],
    'aab_sp_stay': ['Pas', '3♠', '3NT', '4♣', '4♦', '4♥'],
    'aab_hj_stay': ['Pas', '3♥', '3♠', '3NT', '4♣', '4♦', '4♠'],
    'aab_sp_3sp': ['Pas', '3NT', '4♣', '4♦', '4♥'],
    'aab_hj_3sp': ['Pas', '3NT', '4♣', '4♦', '4♠'],
    'sv2_sp_2nt': ['Pas', '3♦', '3♥', '3♠', '3NT'],
    'sv2_hj_2nt': ['Pas', '3♦', '3♥', '3♠', '3NT'],
    'sv2_sp_3kl': ['Pas', '3♥', '3♠', '3NT', '4♦'],
    'sv2_hj_3kl': ['Pas', '3♥', '3♠', '3NT', '4♦'],
    'sv2_sp_maj': ['Pas', '3♠', '3NT', '4♣', '4♥'],
    'sv2_hj_maj': ['Pas', '3NT', '4♣', '4♥', '4♠'],
}

AFTALE = ("Her er facit, at 2NT og 3♣ kan være svag, invit (8–9 hp) eller udgangskrav. Det afhænger af parrets aftale; "
          "nogle dobler med invit.",
          "The answer here is that 2NT and 3♣ can be weak, invitational (8–9 HCP) or game forcing. This depends on the "
          "partnership agreement; some double with an invitation.")


def minoropgave(sid, melding):
    return sid.endswith(('_2nt', '_3kl')) or sid.startswith('svar_') and melding in ('2NT', '3♣')


def forklaring(sid, regel, hand, hp):
    fordeling = haand_streng(hand)
    c = kald(regel['melding'])
    c_en = 'Pass' if c == 'Pas' else c
    da = f"{hp} hp og fordelingen {fordeling}: {c}. Meldingen viser: {regel['viser']}."
    en = f"{hp} HCP and the shape {fordeling}: {c_en}. The call shows: {regel['viser_en']}."
    if minoropgave(sid, c):
        da, en = f"{da} {AFTALE[0]}", f"{en} {AFTALE[1]}"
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


def _form_passer(sid, form):
    if max(form) > 7:
        return False
    if sid.startswith('aab'):
        return sorted(form) in R.BALANCED
    return form[SUITS.index('S' if '_sp' in sid else 'H')] <= 4


def sampler_for(sid):
    """En fordeling, der kan stå i situationen (som ved bordet, højst 7 i en farve), og kort i rollens hp-interval."""
    hp_min, hp_max = (15, 17) if sid.startswith('aab') else (0, 15)

    def sampler():
        while True:
            form = R.traek_form()
            if _form_passer(sid, list(form)):
                break
        for _ in range(12):
            hand = {s: sorted(random.sample(range(2, 15), n), reverse=True) for s, n in zip(SUITS, form)}
            hp = R.hp_of([x for s in SUITS for x in hand[s]])
            if hp_min <= hp <= hp_max:
                break
        return hand, hp, R.sp_of(R.lengths_of(hand), hp)
    return sampler


def regel_sampler(sid, melding):
    """Trækker hånden til en tilfældig af de regler, der giver meldingen (svag, invit og udgangskrav kan melde det samme), og
    hånden skal have netop den regel som den første, der passer."""
    regler = [r for r in K.situationer[sid]['regler'] if r['melding'] == melding]
    base = sampler_for(sid)

    def sampler():
        r = random.choice(regler)
        for _ in range(4000):
            sidst = base()
            h = R.Haand(sidst[0])
            if K.naar_frem(sid, h) and K.svar(sid, h)[1] is r:
                return sidst
        return None
    return sampler


def auction(sid):
    """Meldeforløbet: hver anden melding er modstanderens; Makker åbner 1NT for Svarer, og Dig for Åbner."""
    toks = K.forloeb(sid)[:-1]
    foerste, anden = ('Dig', 'Makker') if K.rolle(sid) == 'Åbner' else ('Makker', 'Dig')
    return [['Modstander' if i % 2 else (anden if i % 4 else foerste), kald(t)] for i, t in enumerate(toks)]


def calls(sid):
    return sorted(CALLS[sid], key=lambda x: (0, 0) if x in ('Pas', 'X') else (1, rang(x)))


def _spoergsmaal(q, rigtig, forkerte, hvorfor):
    r = tx(*rigtig)
    return {"q": tx(*q), "correct": r, "options": [r] + [tx(*f) for f in forkerte], "why": tx(*hvorfor)}


def bonus(sid):
    sp = '_sp' in sid
    O, OTHER, OTHER_EN = ('♠', 'hjerter', 'hearts') if sp else ('♥', 'spar', 'spades')
    maj_tr, stay = ('3♦', '3♥') if sp else ('3♥', '3♦')
    if sid.startswith('svar_'):
        return _spoergsmaal(
            (f"Hvad viser 2NT efter 1NT – 2{O}?", f"What does 2NT show after 1NT – 2{O}?"),
            ("Overføring til klør", "A transfer to clubs"),
            [("Naturligt og invit i sans", "Natural and invitational in notrump"),
             ("Relæ med en svag hånd i en vilkårlig farve", "A relay with a weak hand in any suit")],
            ("Fra 2NT og op er meldingerne overføringer: 2NT til klør, 3♣ til ruder, 3♦ til hjerter og 3♥ til spar.",
             "From 2NT upwards the bids are transfers: 2NT to clubs, 3♣ to diamonds, 3♦ to hearts and 3♥ to spades."))
    if sid.endswith(('_2nt', '_3kl')):
        bud, navn, navne = ('2NT', 'klør', 'clubs') if sid.endswith('_2nt') else ('3♣', 'ruder', 'diamonds')
        if sid.startswith('aab'):
            return _spoergsmaal(
                ("Hvornår melder åbner 3NT i stedet for at fuldføre overføringen?",
                 "When does opener bid 3NT instead of completing the transfer?"),
                (f"Med 17 hp, 3+ {navn} og hold i {O}", f"With 17 HCP, 3+ {navne} and a stopper in {O}"),
                [("Altid med hold i modstanderens farve", "Always with a stopper in their suit"),
                 ("Aldrig; overføringen skal fuldføres", "Never; the transfer must be completed")],
                ("Svarer kan have en invit, og efter en almindelig fuldførelse kan den ikke tages imod.",
                 "Responder may be inviting, and after a plain completion the invitation cannot be accepted."))
        return _spoergsmaal(
            (f"Hvad viser {bud}, som åbner har fuldført?", f"What can the {bud} you bid show?"),
            (f"Svag, invit eller udgangskrav med {navn}", f"A weak, invitational or game-forcing hand with {navne}"),
            [(f"Altid en svag hånd med {navn}", f"Always a weak hand with {navne}"),
             (f"Stayman efter 4-farve i {OTHER}", f"Stayman for four {OTHER_EN}")],
            ("Her er facit, at overføringen også bruges med invit. Det afhænger af parrets aftale.",
             "The answer here is that the transfer is also used with an invitation. This depends on the partnership agreement."))
    if sid.endswith('_maj'):
        if sid.startswith('aab'):
            return _spoergsmaal(
                (f"Hvad viser makkers {maj_tr}?", f"What does partner's {maj_tr} show?"),
                (f"Mindst 5 {OTHER}", f"At least five {OTHER_EN}"),
                [("Naturlige kort i den meldte farve", "Length in the suit bid"),
                 (f"Hold i {O}", f"A stopper in {O}")],
                (f"{maj_tr} er en overføring til {OTHER}.", f"{maj_tr} is a transfer to {OTHER_EN}."))
        return _spoergsmaal(
            (f"Hvornår springer åbner til udgang efter {maj_tr}?", f"When does opener jump to game after {maj_tr}?"),
            ("Med 17 hp og 4-korts støtte", "With 17 HCP and four-card support"),
            [("Med 16 hp og 3-korts støtte", "With 16 HCP and three-card support"),
             ("Altid med 3+ støtte", "Always with 3+ support")],
            ("Svarer kan være helt svag, så åbner springer kun med maksimum og 4-støtte.",
             "Responder may be very weak, so opener jumps only with a maximum and four-card support."))
    if sid.endswith('_stay'):
        return _spoergsmaal(
            (f"Hvad viser {stay} efter 1NT – 2{O}?", f"What does {stay} show after 1NT – 2{O}?"),
            (f"Udgangskrav med 4 {OTHER} uden hold i {O}", f"Game forcing with four {OTHER_EN} and no stopper in {O}"),
            [(f"Udgangskrav med 4 {OTHER} og hold i {O}", f"Game forcing with four {OTHER_EN} and a stopper in {O}"),
             (f"En farve af 5+ i {O}", f"A five-card or longer suit in {O}")],
            ("En overføring til modstanderens farve er Stayman. Med hold meldes 3♠.",
             "A transfer into their suit is Stayman. With a stopper the bid is 3♠."))
    return _spoergsmaal(
        (f"Hvad viser 3♠ efter 1NT – 2{O}?", f"What does 3♠ show after 1NT – 2{O}?"),
        (f"Udgangskrav med 4 {OTHER} og hold i {O}", f"Game forcing with four {OTHER_EN} and a stopper in {O}"),
        [(f"Udgangskrav med 4 {OTHER} uden hold i {O}", f"Game forcing with four {OTHER_EN} and no stopper in {O}"),
         ("Naturligt med 5+ spar", "Natural with 5+ spades")],
        ("Stayman med hold går direkte gennem 3♠; uden hold overføres der til modstanderens farve.",
         "Stayman with a stopper goes directly through 3♠; without one the transfer is into their suit."))


# Ingen døde regler: tools/tjek_rubensohl.py --huller kontrollerer det.
SITUATIONS, CLASSIFIERS, SAMPLERS, PER = {}, {}, {}, {}
for sid in K.raekkefoelge:
    SITUATIONS[sid] = {"rolle": K.rolle(sid), "auction": auction(sid), "calls": calls(sid), "bonus": bonus(sid)}
    if 'X' in CALLS[sid]:
        SITUATIONS[sid]["allowX"] = True
    CLASSIFIERS[sid] = classify_for(sid)
    SAMPLERS[sid] = {kald(m): regel_sampler(sid, m) for m in dict.fromkeys(r['melding'] for r in K.situationer[sid]['regler'])}
    PER[sid] = PER_CALL


def export_pool(path):
    return build_pool(path, SITUATIONS, CLASSIFIERS, SAMPLERS, PER)
