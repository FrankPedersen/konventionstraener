"""
Smolen & Texas Transfer – træner bygget af Franks regelfil dealer/regler/smolen-texas.yaml, på samme måde som Brozel,
Okuneff og Gazzilli: modulet har ingen regler selv, dealer/regelmotor.py læser filen og finder de rigtige svar.
Ret reglerne i regelfilen og kør `python build_pools.py smolen-texas`.

Meldeforløbet er uforstyrret (modstanderne passer). Rollen er hånden: Svarer (svarer over 1NT) eller Åbner (1NT-åbneren).
Begge hænder følger kæden (`ejer_kaede`): svarers Smolen-spring kræver, at hånden først har meldt Stayman 2♣, og åbners
valg efter Smolen kræver, at hånden har svaret 2♦ på Stayman. Hænder `uden_for` og hænder uden en passende regel (huller)
kommer ikke i puljen. Hullerne findes med `python tools/tjek_smolen_texas.py --huller`.
"""
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import rang, engelsk_betingelse, haand_streng, BENAEVNELSER

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'smolen-texas.yaml')
PER_CALL = 7

ROLLER = {'svarer_over_1nt_smolen_texas': 'Svarer', 'aabner_efter_texas_4ru': 'Åbner', 'aabner_efter_texas_4hj': 'Åbner',
          'aabner_efter_stayman_smolen': 'Åbner', 'svarer_smolen_efter_2ru': 'Svarer',
          'aabner_efter_smolen_3hj': 'Åbner', 'aabner_efter_smolen_3sp': 'Åbner'}

K = R.laes(REGELFIL, roller=ROLLER, ejer_kaede=True)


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


def _jaevne_former():
    ud = set()
    for f in R.BALANCED:
        for _ in range(200):
            p = list(f)
            random.shuffle(p)
            ud.add(tuple(p))
    return sorted(ud)


JAEVNE = _jaevne_former()


def sampler_for(sid):
    """Åbner: jævn hånd på 15–17 hp (1NT-åbneren), efter Smolen uden 4-farve i major. Svarer: en tredjedel ægte tilfældige
    hænder, resten med jævnt trukket fordeling (højst 8 i en farve), 0–20 hp."""
    if K.rolle(sid) == 'Åbner':
        ingen_major = sid in ('aabner_efter_smolen_3hj', 'aabner_efter_smolen_3sp')

        def sampler():
            while True:
                form = random.choice(JAEVNE)
                if not ingen_major or (form[0] <= 3 and form[1] <= 3):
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


def _spoergsmaal(q, rigtig, forkerte, hvorfor):
    r = tx(*rigtig)
    return {"q": tx(*q), "correct": r, "options": [r] + [tx(*f) for f in forkerte], "why": tx(*hvorfor)}


BONUS = {
    'svarer_over_1nt_smolen_texas': _spoergsmaal(
        ("Hvad viser 4♦ over makkers 1NT?", "What does 4♦ show over partner's 1NT?"),
        ("Texas Transfer: 6+ hjerter og 10–14 hp – makker melder 4♥", "Texas Transfer: 6+ hearts and 10–14 HCP – partner bids 4♥"),
        [("Naturligt: 6+ ruder og udgangsværdier", "Natural: 6+ diamonds and game values"),
         ("Splinter: kort i ruder med fit i en major", "Splinter: a short diamond suit with a major-suit fit")],
        ("4♦ og 4♥ er Texas Transfer: 6+ i major og direkte udgang uden sleminteresse (10–14 hp). Med 15+ hp overføres først med 2♦/2♥.",
         "4♦ and 4♥ are Texas Transfers: 6+ in a major and straight to game without slam interest (10–14 HCP). With 15+ HCP, transfer first with 2♦/2♥.")),
    'aabner_efter_texas_4ru': _spoergsmaal(
        ("Hvad viser makkers 4♦?", "What does partner's 4♦ show?"),
        ("Texas Transfer: 6+ hjerter, direkte udgang – du melder 4♥", "Texas Transfer: 6+ hearts, straight to game – you bid 4♥"),
        [("Naturligt: 6+ ruder", "Natural: 6+ diamonds"), ("Spørger efter dine esser", "Asks for your aces")],
        ("Texas Transfer beder åbner melde 4♥, så åbner bliver spilfører.", "A Texas Transfer asks opener to bid 4♥, so opener becomes declarer.")),
    'aabner_efter_texas_4hj': _spoergsmaal(
        ("Hvad viser makkers 4♥?", "What does partner's 4♥ show?"),
        ("Texas Transfer: 6+ spar, direkte udgang – du melder 4♠", "Texas Transfer: 6+ spades, straight to game – you bid 4♠"),
        [("Naturligt: 6+ hjerter, du passer", "Natural: 6+ hearts, you pass"), ("Spørger efter dine esser", "Asks for your aces")],
        ("Texas Transfer beder åbner melde 4♠, så åbner bliver spilfører.", "A Texas Transfer asks opener to bid 4♠, so opener becomes declarer.")),
    'aabner_efter_stayman_smolen': _spoergsmaal(
        ("Hvad spørger makkers 2♣ om?", "What does partner's 2♣ ask?"),
        ("Om du har en 4-farve i major", "Whether you have a four-card major"),
        [("Om du har en 5-farve i minor", "Whether you have a five-card minor"),
         ("Om du har minimum eller maksimum", "Whether you have a minimum or a maximum")],
        ("2♣ er Stayman. Åbner melder 2♥ eller 2♠ med en major (med begge: hjerter først) og 2♦ uden; 2♦ åbner for Smolen.",
         "2♣ is Stayman. Opener bids 2♥ or 2♠ with a major (with both: hearts first) and 2♦ without; 2♦ opens the door for Smolen.")),
    'svarer_smolen_efter_2ru': _spoergsmaal(
        ("Hvad viser åbners 2♦ over Stayman?", "What does opener's 2♦ show over Stayman?"),
        ("Ingen 4-farve i major", "No four-card major"),
        [("4 ruder", "Four diamonds"), ("Minimum uden 4-farve i major – svarer må passe", "A minimum without a four-card major – responder may pass")],
        ("2♦ er det kunstige svar uden 4-farve i major. Svarer kan nu melde Smolen med 5-4 i major og udgangskrav.",
         "2♦ is the artificial answer without a four-card major. Responder can now bid Smolen with 5-4 in the majors and game-forcing values.")),
    'aabner_efter_smolen_3hj': _spoergsmaal(
        ("Hvad viser makkers 3♥ efter 1NT – 2♣ – 2♦?", "What does partner's 3♥ show after 1NT – 2♣ – 2♦?"),
        ("Smolen: 5 spar og 4 hjerter, udgangskrav", "Smolen: 5 spades and 4 hearts, game forcing"),
        [("5 hjerter og 4 spar", "Five hearts and four spades"), ("Naturligt: 6+ hjerter, invit", "Natural: 6+ hearts, invitational")],
        ("Smolen springer i den korte major: 3♥ viser 5 spar og 4 hjerter, så åbner kan vælge 4♠ med 3 spar.",
         "Smolen jumps in the shorter major: 3♥ shows 5 spades and 4 hearts, so opener can choose 4♠ with three spades.")),
    'aabner_efter_smolen_3sp': _spoergsmaal(
        ("Hvad viser makkers 3♠ efter 1NT – 2♣ – 2♦?", "What does partner's 3♠ show after 1NT – 2♣ – 2♦?"),
        ("Smolen: 5 hjerter og 4 spar, udgangskrav", "Smolen: 5 hearts and 4 spades, game forcing"),
        [("5 spar og 4 hjerter", "Five spades and four hearts"), ("Naturligt: 6+ spar, invit", "Natural: 6+ spades, invitational")],
        ("Smolen springer i den korte major: 3♠ viser 5 hjerter og 4 spar, så åbner kan vælge 4♥ med 3 hjerter.",
         "Smolen jumps in the shorter major: 3♠ shows 5 hearts and 4 spades, so opener can choose 4♥ with three hearts.")),
}

# Regler, der aldrig er den første, der passer (`uden_for` tager hånden, eller en tidligere regel gør). De kommer ikke i
# puljen; tools/tjek_smolen_texas.py --huller kontrollerer, at listen stadig passer, og spørgsmålene til Frank står i
# pull requestens beskrivelse.
DOEDE = {('svarer_over_1nt_smolen_texas', 'Pas'), ('svarer_smolen_efter_2ru', '2NT')}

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
    SITUATIONS[sid] = {"rolle": K.rolle(sid), "auction": auction(sid), "calls": calls(sid), "bonus": BONUS[sid]}
    CLASSIFIERS[sid] = classify_for(sid)
    SAMPLERS[sid] = {m: regel_sampler(sid, m) for m in dict.fromkeys(r['melding'] for r in K.situationer[sid]['regler'])
                     if (sid, m) not in DOEDE}
    PER[sid] = PER_CALL * (2 if sid == 'svarer_over_1nt_smolen_texas' else 1)  # flest regler pr. melding


def export_pool(path):
    return build_pool(path, SITUATIONS, CLASSIFIERS, SAMPLERS, PER)
