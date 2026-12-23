"""
Grundsystem Nordisk Standard: svarers melding over 1♥ og 1♠ og åbners 2. melding (efter 1NT, 1♥-1♠ og enkelt hævning) – træner bygget af regelfilen
dealer/regler/grundsystem-nordisk-standard.yaml på samme måde som Feature Ask, Kokish og Bergen: modulet har ingen regler selv, dealer/regelmotor.py læser
filen og finder de rigtige svar. Ret reglerne i regelfilen og kør `python3 build_pools.py grundsystem-nordisk-standard`.

Meldeforløbet er uforstyrret (modstanderne passer). Rollen er hånden: Svarer (over 1♥/1♠) eller Åbner (anden melding).
Treogtredive situationer (fase 4: svarers 2. melding efter 1♥ – 1♠; åbners 2. melding efter to over en og 3M). Hænder uden en passende regel (huller) kommer ikke i puljen.
"""
import os
import math
import random
import re

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import rang, haand_streng

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'grundsystem-nordisk-standard.yaml')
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


def vaegt(form):
    """Fordelingens hyppighed ved bordet: antallet af hænder med netop de længder (uden den trækker alle fordelinger lige tit)."""
    return math.prod(math.comb(13, n) for n in form)


def sampler_for(sid):
    """Åbner: 12–21 hp i en fordeling, der passer til situationen. Svarer: alle styrker, reglerne kan bruge. Højst 40 forsøg pr. fordeling."""
    former = former_for(sid)
    vaegte = [vaegt(f) for f in former]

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
    """Trækker en hånd, hvor reglen for meldingen er den, der passer. Kun fordelinger, hvor reglen kan passe, bruges,
    så sjældne regler ikke koster millioner af forsøg; giver None, hvis der alligevel ikke findes en hånd."""
    regler = [r for r in K.situationer[sid]['regler'] if r['melding'] == melding]
    muligt = {}

    def passer(r, hand):
        return _gyldig(sid, hand) and K.svar(sid, R.Haand(hand))[1] is r

    def sampler():
        r = random.choice(regler)
        if id(r) not in muligt:
            state = random.getstate()
            random.seed(13)
            muligt[id(r)] = [f for f in former_for(sid) if any(passer(r, _draw(f, i % 2 == 0)) for i in range(60))]
            random.setstate(state)
        former = muligt[id(r)]
        for _ in range(200 if former else 0):
            hand = _draw(random.choices(former, weights=[vaegt(f) for f in former])[0], random.random() < 0.5)
            if passer(r, hand):
                hp = R.Haand(hand).hp
                return hand, hp, R.sp_of(R.lengths_of(hand), hp)
        return None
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
    """Hvad viser 1NT i Nordisk Standard?"""
    if sid.startswith('svarerj'):
        return _spoergsmaal(
            ("Må svarer passe, når åbner springer i ny farve i Nordisk Standard?", "May responder pass when opener makes a jump shift in Nordic Standard?"),
            ("Nej: spring i ny farve viser 19–21 hp og er udgangskrav", "No: a jump shift shows 19–21 HCP and is game forcing"),
            [("Ja, med 6–7 hp", "Yes, with 6–7 HCP"), ("Ja, uden støtte til nogen af farverne", "Yes, without support for either suit")],
            ("DBf-oversigten: spring i ny farve viser 19–21 hp. At det er udgangskrav, og hvilken udgang svarer vælger, er tolket. 3 i åbners egen farve og 2NT kan derimod passes.",
             "DBf overview: a jump shift shows 19–21 HCP. That it is game forcing, and which game responder picks, is interpreted. A jump rebid or 2NT can be passed."))
    if sid.startswith('aabnerp'):
        return _spoergsmaal(
            ("Hvornår byder åbner igen, når svarer har givet præference i Nordisk Standard?", "When does opener bid again after responder's preference in Nordic Standard?"),
            ("Kun med 17–18 hp; med højst 16 hp passer åbner", "Only with 17–18 HCP; with at most 16 HCP opener passes"),
            [("Altid, fordi præference viser støtte", "Always, because preference shows support"), ("Med 14+ hp", "With 14+ HCP")],
            ("Præference er ofte kun to kort og 6–10 hp, så den tæller ikke som støtte. Kilden rpbridge.net (Richard Pavlicek) byder igen med 17+ eller ekstrem fordeling.",
             "Preference is often just two cards and 6–10 HCP, so it is not support. rpbridge.net (Richard Pavlicek) bids again with 17+ or extreme shape."))
    if sid.startswith('aabner3'):
        return _spoergsmaal(
            ("Må åbner passe, når svarer melder fjerde farve i Nordisk Standard?", "May opener pass when responder bids the fourth suit in Nordic Standard?"),
            ("Nej: fjerde farve er udgangskrav, og åbner støtter med 3 kort, genmelder en længere farve eller melder sans med hold",
             "No: fourth suit is game forcing; opener supports with three cards, rebids a longer suit or bids notrump with a stopper"),
            [("Ja, med en minimumshånd", "Yes, with a minimum hand"), ("Ja, med under 14 hp", "Yes, with fewer than 14 HCP")],
            ("DBf-oversigten: melding fra svarer efter fjerde farve er udgangskrav. En invit kan derimod afslås med højst 13 hp eller htp (regnet).",
             "DBf overview: bidding after fourth suit is game forcing. An invitation can be declined with at most 13 points (calculated)."))
    if re.match(r'svarer2_1.._2(kl|ru|hj)_', sid):
        return _spoergsmaal(
            ("Hvornår melder svarer udgang efter to over en i Nordisk Standard?", "When does responder bid game after a two over one in Nordic Standard?"),
            ("Med omkring 25 hp på de to hænder, typisk 13+ hp hos svarer overfor en minimumsåbner", "With about 25 HCP between the two hands, typically 13+ HCP opposite a minimum opener"),
            [("Altid, fordi to over en er udgangskrav", "Always, because two over one is game forcing"), ("Kun med 16+ hp", "Only with 16+ HCP")],
            ("To over en viser 11+ hp og er rundekrav, ikke udgangskrav. Grænserne er tolket og regnet; oversigten giver kun styrkebånd og fjerde farve.",
             "A two over one shows 11+ HCP and is forcing for one round, not to game. The limits are interpreted; the overview only gives strength bands and fourth suit."))
    if sid.startswith('svarer2'):
        return _spoergsmaal(
            ("Hvad viser svarers 2NT eller 2 i en tidligere meldt farve efter 1♥ – 1♠ og åbners genmelding i Nordisk Standard?", "What do responder's 2NT or 2 in a previously bid suit show after 1♥ – 1♠ and opener's rebid in Nordic Standard?"),
            ("Henholdsvis 10–12 hp (2NT) og 6–9 hp (2 i tidligere meldt farve)", "10–12 HCP (2NT) and 6–9 HCP (2 in a previously bid suit) respectively"),
            [("Begge 13–15 hp og udgangskrav", "Both 13–15 HCP and game forcing"), ("2NT 6–9 hp og 2 i tidligere meldt farve 10–12 hp", "2NT 6–9 HCP and 2 in a previously bid suit 10–12 HCP")],
            ("DBf's oversigt: 1NT eller 2 i tidligere meldt farve viser 6–9, 2NT eller 3 i tidligere meldt farve 10–12, og 3NT eller 4 i tidligere meldt major 13–15. Genmelding af egen farve lover 6-farve.",
             "DBf overview: 1NT or 2 in a previously bid suit shows 6–9, 2NT or 3 in a previously bid suit 10–12, and 3NT or 4 in a previously bid major 13–15. A rebid of one's own suit promises six cards."))
    if sid.startswith('svarer'):
        return _spoergsmaal(
            ("Hvad viser svarers 1NT over makkers 1♥ eller 1♠ i Nordisk Standard?", "What does responder's 1NT over partner's 1♥ or 1♠ show in Nordic Standard?"),
            ("6–10 hp uden støtte og uden en farve på 1-trinnet; afvisende", "6–10 HCP without support and without a suit at the one level; discouraging"),
            [("6–12 hp og forcerende i en runde", "6–12 HCP and forcing for one round"), ("10–12 hp og inviterer til udgang", "10–12 HCP and invites game")],
            ("I Nordisk Standard er 1NT et afvisende svar med 6–10 hp (DBf's Systemoversigt). Svarer melder en ny farve på 2-trinnet med 11+ hp (rundekrav), og 10–12 hp med støtte dobbelthæver.",
             "In Nordic Standard 1NT is a discouraging response with 6–10 HCP (the DBf system overview). Responder bids a new suit at the two level with 11+ HCP (forcing for one round), and 10–12 HCP with support double raises."))
    if sid in ('aabner_1hj_3hj', 'aabner_1sp_3sp'):
        return _spoergsmaal(
            ("Hvornår melder åbner udgang efter makkers 3M (dobbelthævning, 10–12 htp)?", "When does opener bid game after partner's 3M (double raise, 10–12 points)?"),
            ("Med 14+ htp; med højst 13 htp passer åbner", "With 14+ points; with at most 13 opener passes"),
            [("Altid, fordi 3M er forcerende", "Always, because 3M is forcing"), ("Kun med 19+ hp", "Only with 19+ HCP")],
            ("3M viser 10–12 htp og inviterer. Med 14+ htp hos åbner er der omkring 26 point, så åbner melder udgang (grænsen er regnet; oversigten siger intet om åbners svar).",
             "3M shows 10–12 points and invites. With 14+ points opener reaches about 26, so opener bids game (the limit is calculated; the overview says nothing about opener's reply)."))
    if sid.endswith('_inv'):
        return _spoergsmaal(
            ("Hvornår tager åbner imod svarers invit (3 i åbners farve) efter 1M – 1♠/2M?", "When does opener accept responder's invitation (3 in opener's suit) after 1M – 1♠/2M?"),
            ("Med 14+ htp efter 2♠ og 15+ htp efter 2♥; med mindre passer åbner", "With 14+ points after 2♠ and 15+ after 2♥; with less opener passes"),
            [("Altid, fordi invitten er forcerende", "Always, because the invitation is forcing"), ("Kun med 12 hp", "Only with 12 HCP")],
            ("Svarer har 10–12 point, og omkring 26 point giver udgang, så åbner melder udgang fra 14–15 htp (grænsen er regnet; oversigten siger intet om åbners svar).",
             "Responder has 10–12 points and game needs about 26, so opener bids game from 14–15 points (the limit is calculated; the overview says nothing about opener's reply)."))
    if '_21' in sid:
        return _spoergsmaal(
            ("Hvad viser åbners 2NT efter makkers to over en i Nordisk Standard?", "What does opener's 2NT show after partner's two over one in Nordic Standard?"),
            ("Jævn 12–14 hp (sans billigst muligt); 3NT viser 18–19 hp", "Balanced 12–14 HCP (notrump as cheaply as possible); 3NT shows 18–19 HCP"),
            [("Jævn 18–19 hp", "Balanced 18–19 HCP"), ("Jævn 15–17 hp", "Balanced 15–17 HCP")],
            ("DBf-oversigten: jævn 12–14 melder sans billigst muligt og 18–19 sans med enkeltspring. En jævn åbner med 15–17 hp og en 5-farve i major åbner 1NT.",
             "DBf overview: balanced 12–14 bids notrump as cheaply as possible and 18–19 notrump with a single jump. A balanced opener with 15–17 HCP and a five-card major opens 1NT."))
    if sid in ('aabner_1hj_2hj', 'aabner_1sp_2sp'):
        return _spoergsmaal(
            ("Hvornår passer åbner efter makkers enkelte hævning (2M) i Nordisk Standard?", "When does opener pass after partner's single raise (2M) in Nordic Standard?"),
            ("Pas med højst 15 hp, 3M med 16–18 hp (invit) og 4M med 19+ hp", "Pass with at most 15 HCP, 3M with 16–18 HCP (invite) and 4M with 19+ HCP"),
            [("Pas med højst 12 hp, 3M med 13–15 hp og 4M med 16+ hp", "Pass with at most 12 HCP, 3M with 13–15 HCP and 4M with 16+ HCP"), ("Altid pas, fordi hævningen er svag", "Always pass, because the raise is weak")],
            ("DBf-oversigten siger intet om sekvensen; grænserne er regnet (6–9 + 15 giver højst 24 hp) og kun 3M 16–18 har en kilde (Georgia Tech).",
             "The DBf overview says nothing about this sequence; the limits are calculated (6–9 + 15 gives at most 24 HCP) and only 3M 16–18 has a source (Georgia Tech)."))
    if sid == 'aabner_1hj_1sp':
        return _spoergsmaal(
            ("Hvad melder åbner med præcis 3 spar og 5 hjerter, 12–15 hp, efter 1♥ – 1♠ i Nordisk Standard?", "What does opener bid with exactly 3 spades and 5 hearts, 12–15 HCP, after 1♥ – 1♠ in Nordic Standard?"),
            ("2♠: støtte til 2-trinnet kan ske med 3 kort", "2♠: support at the two level can be given with 3 cards"),
            [("1NT: der er ikke et fit på 8 kort", "1NT: there is no eight-card fit"), ("2♥: altid rebud af hjerterne", "2♥: always rebid the hearts")],
            ("Oversigten tillader støtte til 2-trinnet med 3-farve (2/1 kræver 4 spar). 3♠ og 4♠ kræver 4+ spar (tolket).",
             "The overview allows support at the two level with a three-card suit (2/1 requires 4 spades). 3♠ and 4♠ require 4+ spades (interpreted)."))
    return _spoergsmaal(
        ("Hvad gør åbner med en jævn hånd på 12–14 hp efter svarers 1NT i Nordisk Standard?", "What does opener do with a balanced 12–14 HCP after responder's 1NT in Nordic Standard?"),
        ("Passer: 1NT er afvisende (6–10 hp), og åbner melder sans billigst muligt", "Passes: 1NT is discouraging (6–10 HCP), and opener bids notrump as cheaply as possible"),
        [("Melder 2NT, fordi 1NT er forcerende", "Bids 2NT, because 1NT is forcing"), ("Melder 2♣ som kunstig forespørgsel", "Bids 2♣ as an artificial inquiry")],
        ("DBf-oversigten: jævn 12–14 melder sans billigst muligt, 18–19 sans med enkeltspring (2NT). Er 1NT forcerende, er et pas ikke mulig; oversigten kalder den afvisende, så Pas er tolket (2/1 har 1NT forcerende).",
         "DBf overview: balanced 12–14 bids notrump as cheaply as possible, 18–19 notrump with a single jump (2NT). If 1NT were forcing a pass would be impossible; the overview calls it discouraging, so Pass is interpreted (2/1 has 1NT forcing)."))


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
