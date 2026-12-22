"""
Grundsystem 2 over 1 (2/1 game force): svarers melding over 1♥ og 1♠, åbners genmelding, svarers 2. melding og svarene på invit og slemforsøg – træner bygget af regelfilen
dealer/regler/grundsystem-2-over-1.yaml på samme måde som Feature Ask, Kokish og Bergen: modulet har ingen regler selv, dealer/regelmotor.py læser
filen og finder de rigtige svar. Ret reglerne i regelfilen og kør `python3 build_pools.py grundsystem-2-over-1`.

Meldeforløbet er uforstyrret (modstanderne passer). Rollen er hånden: Svarer (situationer, der begynder med svarer eller sv) eller Åbner (aabner eller aa).
De almindelige situationer (1. melding og åbners 2. melding) får flere hænder i puljen end de sjældne fortsættelser (se PER_CALL).
Hænder uden en passende regel (huller) kommer ikke i puljen.
"""
import math
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import rang, haand_streng

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'grundsystem-2-over-1.yaml')
PER_CALL = 7        # svarers 1. melding og åbners 2. melding
PER_ANDEN = 4       # svarers 2. melding og åbners melding efter to over en, 3M og 4M
PER_SJAELDEN = 2    # åbners 3. melding og svarers 3. melding

K = R.laes(REGELFIL, roller={}, ejer_kaede=True)
for _sid in K.raekkefoelge:
    K.roller[_sid] = 'Åbner' if _sid.startswith(('aabner', 'aa')) else 'Svarer'


def per_call(sid):
    if sid.startswith(('svarer', 'aabner')):
        return PER_CALL
    return PER_SJAELDEN if sid.startswith(('aa3', 'sv3')) else PER_ANDEN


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
    """En hånd, der kan stå i situationen. Fordelingerne trækkes med deres naturlige hyppighed, så renoncer og lange farver ikke bliver for almindelige."""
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

    def sampler():
        base = sampler_for(sid)          # fordelingerne beregnes først, når der trækkes en hånd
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


KANDIDATER = ['1♠', '1NT', '2♣', '2♦', '2♥', '2♠', '2NT', '3♥', '3♠', '3NT', '4♥', '4♠', '3♣', '3♦', '4♣', '4♦', '4NT', '5♣', '5♦', '5♥', '5♠', '6♥', '6♠']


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


def bonus_fortsaettelse(sid):
    """Spørgsmål til svarers 2. melding og de efterfølgende meldinger."""
    dele = sid.split('_')
    if sid.startswith('sv3'):
        return _spoergsmaal(
            ("Hvornår tager svarer imod åbners 2NT-invit efter 1NT – 2 i en minor – 2 i åbners major?", "When does responder accept opener's 2NT invitation after 1NT – two of a minor – two of opener's major?"),
            ("Med 8–9 hp melder svarer 3NT; med 6–7 hp passer svarer", "With 8–9 HCP responder bids 3NT; with 6–7 HCP responder passes"),
            [("Altid, fordi 2NT er krav", "Always, because 2NT is forcing"), ("Kun med 12+ hp", "Only with 12+ HCP")],
            ("Svarer har højst 9 hp efter 1NT og præferencen, så 2NT-invitten spørger, om svarer er i toppen. 8 + 17 giver 25.",
             "Responder has at most 9 HCP after 1NT and the preference, so the 2NT invitation asks whether responder is at the top. 8 + 17 makes 25."))
    if sid.startswith('aa3'):
        return _spoergsmaal(
            ("Hvordan afgør åbner, om svarers invit skal tages?", "How does opener decide whether to accept responder's invitation?"),
            ("Efter styrken: med maksimum meldes udgang, ellers passer åbner", "By strength: with a maximum opener bids game, otherwise passes"),
            [("Altid udgang, fordi svarer har inviteret", "Always game, because responder has invited"), ("Altid pas, fordi invitten er svag", "Always pass, because the invitation is weak")],
            ("Invitten viser 10–12 hp (eller 8–9 efter en præference), så de manglende point op til udgang skal komme fra åbners maksimum. Grænserne står ved hver melding.",
             "The invitation shows 10–12 HCP (or 8–9 after a preference), so the missing values for game must come from opener's maximum. The limits are given with each bid."))
    if sid.startswith('aa2'):
        return _spoergsmaal(
            ("Hvor mange point skal åbner have for at melde udgang efter makkers 3M (10–12 hp)?", "How many points does opener need to bid game after partner's 3M (10–12 HCP)?"),
            ("14 point, altså hp plus kortfarvepoint (14 + 12 = 26)", "14 points, that is HCP plus shortness points (14 + 12 = 26)"),
            [("19+ hp", "19+ HCP"), ("Altid udgang, fordi 3M er forcerende", "Always game, because 3M is forcing")],
            ("3M er en invit, ikke krav. Når fittet er fundet, tælles kortfarverne med, og 26 point er nok til 4 i major.",
             "3M is an invitation, not forcing. Once the fit is found, shortness counts, and 26 points are enough for four of a major."))
    if sid.startswith('aa_') and sid.endswith(('4hj', '4sp')):
        return _spoergsmaal(
            ("Hvad gør åbner normalt efter makkers direkte 4M?", "What does opener normally do after partner's direct jump to 4M?"),
            ("Passer: 4M er til spil, og slemforsøg kræver en meget stærk hånd", "Passes: 4M is to play, and a slam try needs a very strong hand"),
            [("Melder 4NT med 16+ hp", "Bids 4NT with 16+ HCP"), ("Melder altid en ny farve", "Always bids a new suit")],
            ("Svarers direkte 4M viser en begrænset hånd, så udgangen er nok. Kun med 23+ point undersøger åbner slem (tolket).",
             "Responder's direct 4M shows a limited hand, so game is enough. Only with 23+ points does opener look for slam (interpreted)."))
    if sid.startswith('aa_'):
        return _spoergsmaal(
            ("Hvad viser åbners 2NT efter svarers to over en?", "What does opener's 2NT show after responder's two over one?"),
            ("Jævn 5-3-3-2 med 12–14 eller 18–19 hp", "Balanced 5-3-3-2 with 12–14 or 18–19 HCP"),
            [("Jævn 15–17 hp", "Balanced 15–17 HCP"), ("Mindst 6 kort i åbningsfarven", "At least six cards in the opening suit")],
            ("Jævne 15–17 hp med en 5-farve i major åbner 1NT, så en 2NT-genmelding viser minimum eller 18–19 hp. Udgangskravet gælder stadig.",
             "Balanced 15–17 HCP with a five-card major opens 1NT, so a 2NT rebid shows a minimum or 18–19 HCP. The game force still applies."))
    if dele[0] == 'sv2' and dele[2] == '2' + dele[1][1:]:        # 1M – 2M – 3M
        return _spoergsmaal(
            ("Hvor mange point skal svarer have for at melde udgang efter 1M – 2M – 3M?", "How many points does responder need to bid game after 1M – 2M – 3M?"),
            ("8 point (hp plus kortfarvepoint); med 6–7 passer svarer", "8 points (HCP plus shortness points); with 6–7 responder passes"),
            [("12 hp", "12 HCP"), ("Altid udgang, fordi 3M er forcerende", "Always game, because 3M is forcing")],
            ("3M efter 2M er en invit. Svarer har vist 6–9, og de øverste hænder tager imod.",
             "3M after 2M is an invitation. Responder has shown 6–9, and the top hands accept."))
    if dele[0] == 'sv2' and dele[2] in ('1nt', '1sp'):
        x = dele[3]
        if x in ('3kl', '3ru') or (x == '3hj' and dele[1] == '1sp'):
            return _spoergsmaal(
                ("Må svarer passe efter åbners spring i ny farve?", "May responder pass after opener's jump in a new suit?"),
                ("Nej: springet viser 18+ hp og er krav til udgang", "No: the jump shows 18+ HCP and is game forcing"),
                [("Ja, med minimum", "Yes, with a minimum"), ("Ja, uden støtte", "Yes, without support")],
                ("Et spring i ny farve lover 18+ hp. Så er der mindst 24 hp tilsammen, og svarer melder videre til udgang.",
                 "A jump in a new suit promises 18+ HCP, so responder goes on to game."))
        if x == '2nt':
            return _spoergsmaal(
                ("Hvor meget skal svarer have for at melde videre efter åbners 2NT (18–19 hp)?", "What does responder need to bid on after opener's 2NT (18–19 HCP)?"),
                ("7 hp er nok til udgang; med 6 hp passer svarer", "7 HCP is enough for game; with 6 HCP responder passes"),
                [("10 hp", "10 HCP"), ("13 hp", "13 HCP")],
                ("18 + 7 = 25 hp, som er nok til 3NT (grænsen er regnet).",
                 "18 + 7 = 25 HCP, which is enough for 3NT (the limit is calculated)."))
        if x in ('3sp', '3hj'):
            return _spoergsmaal(
                ("Hvornår tager svarer imod åbners invit med 3 i åbners farve eller svarers spar?", "When does responder accept opener's invitation in opener's suit or in responder's spades?"),
                ("Med 8+ hp eller point; med 6–7 passer svarer", "With 8+ HCP or points; with 6–7 responder passes"),
                [("Altid, fordi invitten er forcerende", "Always, because the invitation is forcing"), ("Kun med 12 hp", "Only with 12 HCP")],
                ("Åbner har vist 16–18, så 8 hos svarer giver omkring 25. Grænsen er regnet.",
                 "Opener has shown 16–18, so 8 opposite gives about 25. The limit is calculated."))
        if x in ('4sp', '4hj'):
            return _spoergsmaal(
                ("Hvad gør svarer normalt efter åbners udgangsmelding?", "What does responder normally do after opener's game bid?"),
                ("Passer: kun med en stærk hånd undersøges slem", "Passes: a slam is only explored with a strong hand"),
                [("Melder altid 4NT", "Always bids 4NT"), ("Melder altid en ny farve", "Always bids a new suit")],
                ("Åbner har selv meldt udgang. Med 14+ hp over for en 19+ åbner kan der være 33 point, så 4NT bruges kun der.",
                 "Opener has bid game. With 14+ HCP opposite a 19+ opener there may be 33 points, so 4NT is only used then."))
        if x == '2sp' and dele[2] == '1sp':
            return _spoergsmaal(
                ("Hvad viser svarers 3♠ efter 1♥ – 1♠ – 2♠?", "What does responder's 3♠ show after 1♥ – 1♠ – 2♠?"),
                ("10–12 point: inviterer til udgang", "10–12 points: invites game"),
                [("Udgangskrav med 13+ hp", "Game forcing with 13+ HCP"), ("Svag, ikke krav", "Weak, not forcing")],
                ("Fittet er fundet, så kortfarverne tælles med. 13+ point melder selv udgang, 10–12 inviterer og 6–9 passer.",
                 "The fit is found, so shortness counts. 13+ points bid game, 10–12 invite and 6–9 pass."))
        if dele[2] == '1sp' and x in ('2kl', '2ru'):
            return _spoergsmaal(
                ("Hvad viser fjerde farve, når svarer melder den efter 1♥ – 1♠ og åbners nye farve?", "What does fourth suit show when responder bids it after 1♥ – 1♠ and opener's new suit?"),
                ("Kunstig og udgangskrav (13+ hp)", "Artificial and game forcing (13+ HCP)"),
                [("Naturlig og svag, ikke krav", "Natural and weak, not forcing"), ("En 4-farve og 6–9 hp", "A four-card suit and 6–9 HCP")],
                ("Fjerde farve er kunstig og krav til udgang: svarer har 16+ hp eller 13–15 hp uden en god udgang.",
                 "Fourth suit is artificial and game forcing: responder has 16+ HCP, or 13–15 HCP without a clear game."))
        if x in ('2kl', '2ru', '2hj', '2sp', '1nt'):
            return _spoergsmaal(
                ("Hvad viser svarers invit på anden tur (3 i egen farve, 3 i åbners farve eller 2NT)?", "What does responder's invitation on the second round show (three of own suit, three of opener's suit, or 2NT)?"),
                ("10–12 hp; 6–9 hp passer eller giver præference", "10–12 HCP; 6–9 HCP passes or gives preference"),
                [("13+ hp og udgangskrav", "13+ HCP and game forcing"), ("6–9 hp og ikke krav", "6–9 HCP and not forcing")],
                ("Svarers anden melding følger tre trin: 6–9 melder af, 10–12 inviterer og 13+ går til udgang.",
                 "Responder's second bid follows three steps: 6–9 signs off, 10–12 invites and 13+ drives to game."))
    return _spoergsmaal(
        ("Hvad viser svarers direkte spring til 4 i major efter to over en?", "What does responder's direct jump to four of the major show after two over one?"),
        ("13–15 hp og støtte: den svageste udgangsmelding", "13–15 HCP and support: the weakest game bid"),
        [("16+ hp og slemchance", "16+ HCP and slam interest"), ("10–12 hp uden støtte", "10–12 HCP without support")],
        ("Udgangskravet er sat, så et spring til udgang lukker. Med 16+ hp støtter svarer langsomt eller melder fjerde farve.",
         "The game force is on, so a jump to game closes. With 16+ HCP responder supports slowly or bids the fourth suit."))


def bonus(sid):
    """Svarer: hvad viser 1NT, og hvad lover en to over en? Åbner: spørgsmål efter meldeforløbet."""
    if not (sid.startswith('svarer') or sid.startswith('aabner')):
        return bonus_fortsaettelse(sid)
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
            ("Pas med højst 16 point, 3M med 17–19 point (invit) og 4M med 20+ point (hp plus kortfarvepoint)", "Pass with at most 16 points, 3M with 17–19 points (invite) and 4M with 20+ points (HCP plus shortness points)"),
            [("Pas med højst 12 hp, 3M med 13–15 hp og 4M med 16+ hp", "Pass with at most 12 HCP, 3M with 13–15 HCP and 4M with 16+ HCP"), ("Altid pas, fordi hævningen er svag", "Always pass, because the raise is weak")],
            ("Når fittet er fundet, tælles kortfarverne med, og 4 i major kræver 26 point. Svarer har vist 6–9, så 20 point er nok til udgang selv over for 6 (grænserne er regnet).",
             "Once the fit is found, shortness counts, and four of a major needs 26 points. Responder has shown 6–9, so 20 points are enough for game even opposite 6 (the limits are calculated)."))
    if sid == 'aabner_1hj_1sp':
        return _spoergsmaal(
            ("Hvad melder åbner med 4+ spar efter 1♥ – 1♠?", "What does opener bid with 4+ spades after 1♥ – 1♠?"),
            ("Hæver spar: 2♠ med højst 15 point, 3♠ med 16–18 point og 4♠ med 19+ point (hp plus kortfarvepoint)", "Raises spades: 2♠ with at most 15 points, 3♠ with 16–18 points and 4♠ with 19+ points (HCP plus shortness points)"),
            [("Melder 1NT med enhver minimumshånd", "Bids 1NT with any minimum hand"), ("Rebyder hjerter, fordi 1♠ kan være en 4-farve", "Rebids hearts, because 1♠ can be a four-card suit")],
            ("1♠ er ikke begrænset, så åbner må melde igen. Med 4+ spar er der et fit på 8 kort, og så tælles kortfarverne med: højst 15, 16–18 og 19+ point (regnet).",
             "1♠ is unlimited, so opener must bid again. With 4+ spades there is an eight-card fit, so shortness counts: at most 15, 16–18 and 19+ points (calculated)."))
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
    PER[sid] = per_call(sid)


def export_pool(path):
    return build_pool(path, SITUATIONS, CLASSIFIERS, SAMPLERS, PER)
