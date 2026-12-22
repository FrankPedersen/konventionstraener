"""
Grundsystem Center-system (Sven Gerlith): åbningsvalget som 1. hånd, svarers melding over 1♥ og 1♠, åbners 2. melding, svarers 2. melding og svarene på invit – træner bygget af
regelfilen dealer/regler/grundsystem-center-system.yaml på samme måde som Feature Ask, Kokish og Bergen. Ret reglerne i regelfilen og kør
`python3 build_pools.py grundsystem-center-system`.

Meldeforløbet er uforstyrret (modstanderne passer). Rollen er hånden: Åbner (åbningsvalget og aa…) eller Svarer (sv…).
De almindelige situationer (åbningen, 1. melding og åbners 2. melding) får flere hænder i puljen end de sjældne fortsættelser (se PER_CALL).
Hænder uden en passende regel (huller) kommer ikke i puljen.
"""
import math
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import rang, haand_streng

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'grundsystem-center-system.yaml')
PER_CALL = 7        # svarers 1. melding og åbners 2. melding
PER_ANDEN = 4       # svarers 2. melding
PER_SJAELDEN = 2    # åbners 3. melding og svarers 3. melding

K = R.laes(REGELFIL, roller={}, ejer_kaede=True)
for _sid in K.raekkefoelge:
    K.roller[_sid] = 'Åbner' if _sid.startswith(('aabning', 'aa_', 'aa3')) else 'Svarer'


def per_call(sid):
    if sid.startswith(('aabning', 'svarer', 'aa_')):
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
    c = {r['melding'] for r in K.situationer[sid]['regler']} | {'Pas'}
    ekstra = ['1♣', '1♦', '1♥', '1♠', '1NT', '2♣', '2NT'] if sid == 'aabning' else KANDIDATER
    laveste = 0 if sid == 'aabning' else max(rang(c2) for _, c2 in auction(sid)) + 1
    for b in ekstra:
        if len(c) >= 8:
            break
        if rang(b) >= laveste:
            c.add(b)
    c = {b for b in c if b == 'Pas' or rang(b) >= laveste}
    return sorted(c, key=lambda x: (0, 0) if x == 'Pas' else (1, rang(x)))


def _spoergsmaal(q, rigtig, forkerte, hvorfor):
    r = tx(*rigtig)
    return {"q": tx(*q), "correct": r, "options": [r] + [tx(*f) for f in forkerte], "why": tx(*hvorfor)}


def _invit_efter_praeference():
    return _spoergsmaal(
        ("Hvad gør åbner normalt efter svarers præference på 2-trinnet?", "What does opener normally do after responder's preference at the two level?"),
        ("Passer med 12–16 hp; kun 17 hp inviterer med 2NT", "Passes with 12–16 HCP; only 17 HCP invites with 2NT"),
        [("Melder udgang med 14+ hp", "Bids game with 14+ HCP"), ("Melder altid videre, fordi præferencen er krav", "Always bids on, because the preference is forcing")],
        ("Præferencen viser 6–9 hp. Kun med 17 hp kan der være udgang (17 + 9 = 26), så kun toppen inviterer (tolket).",
         "The preference shows 6–9 HCP. Only with 17 HCP can there be game (17 + 9 = 26), so only the top invites (interpreted)."))


def bonus_fortsaettelse(sid):
    """Spørgsmål til åbners 2. melding og de efterfølgende meldinger."""
    dele = sid.split('_')
    if sid.startswith('sv3'):
        return _spoergsmaal(
            ("Hvornår tager svarer imod åbners 2NT-invit efter at have givet præference?", "When does responder accept opener's 2NT invitation after having given preference?"),
            ("Med 8–9 hp melder svarer 3NT; med 6–7 hp passer svarer", "With 8–9 HCP responder bids 3NT; with 6–7 HCP responder passes"),
            [("Altid, fordi 2NT er krav", "Always, because 2NT is forcing"), ("Kun med 12+ hp", "Only with 12+ HCP")],
            ("Præferencen viser 6–9 hp, så 2NT-invitten spørger, om svarer er i toppen. 8 + 17 giver 25 (tolket).",
             "The preference shows 6–9 HCP, so the 2NT invitation asks whether responder is at the top. 8 + 17 makes 25 (interpreted)."))
    if sid.startswith('aa3'):
        if any(r['melding'] == '2NT' for r in K.situationer[sid]['regler']):
            return _spoergsmaal(
                ("Hvad gør åbner efter svarers præference på 2-trinnet?", "What does opener do after responder's preference at the two level?"),
                ("Passer med 12–16 hp; 17–18 hp inviterer med 2NT", "Passes with 12–16 HCP; 17–18 HCP invites with 2NT"),
                [("Melder udgang med 14+ hp", "Bids game with 14+ HCP"), ("Melder altid videre, fordi præferencen er krav", "Always bids on, because the preference is forcing")],
                ("Præferencen viser 6–9 hp. Kun med 17–18 hp kan der være udgang, så kun toppen inviterer (tolket).",
                 "The preference shows 6–9 HCP. Only with 17–18 HCP can there be game, so only the top invites (interpreted)."))
        return _spoergsmaal(
            ("Hvordan afgør åbner, om svarers invit skal tages?", "How does opener decide whether to accept responder's invitation?"),
            ("Efter styrken: i toppen meldes udgang, ellers passer åbner", "By strength: at the top opener bids game, otherwise passes"),
            [("Altid udgang, fordi svarer har inviteret", "Always game, because responder has invited"), ("Altid pas, fordi invitten er svag", "Always pass, because the invitation is weak")],
            ("Svarers invit viser 10–12 hp, så de manglende point op til udgang skal komme fra åbners top. Grænsen står ved hver melding.",
             "Responder's invitation shows 10–12 HCP, so the missing values for game must come from the top of opener's range. The limit is given with each bid."))
    if sid in ('aa_1hj_2hj', 'aa_1sp_2sp'):
        return _spoergsmaal(
            ("Hvornår passer åbner efter makkers enkelte hævning (2M), og hvornår inviteres der?", "When does opener pass after partner's single raise (2M), and when is there an invitation?"),
            ("Pas med højst 16 point, 3M med 17–19 point (invit) og 4M med 20+ point (hp plus kortfarvepoint)", "Pass with at most 16 points, 3M with 17–19 points (invite) and 4M with 20+ points (HCP plus shortness points)"),
            [("Pas med højst 12 hp, 3M med 13–15 hp og 4M med 16+ hp", "Pass with at most 12 HCP, 3M with 13–15 HCP and 4M with 16+ HCP"), ("Altid pas, fordi hævningen er svag", "Always pass, because the raise is weak")],
            ("Svarer har vist 6–9 hp, så 20 point er nok til udgang selv over for 6 (grænserne er regnet ud fra 26 point).",
             "Responder has shown 6–9 HCP, so 20 points are enough for game even opposite 6 (the limits are calculated from 26 points)."))
    if sid in ('aa_1hj_3hj', 'aa_1sp_3sp'):
        return _spoergsmaal(
            ("Hvornår melder åbner udgang efter makkers 3M (10–12 hp)?", "When does opener bid game after partner's 3M (10–12 HCP)?"),
            ("Med 14+ point (hp plus kortfarvepoint); med højst 13 passer åbner", "With 14+ points (HCP plus shortness points); with at most 13 opener passes"),
            [("Altid, fordi 3M er krav", "Always, because 3M is forcing"), ("Kun med 19+ hp", "Only with 19+ HCP")],
            ("3M er en invit. 14 point over for 12 giver 26, som er nok til 4 i major (regnet).",
             "3M is an invitation. 14 points opposite 12 make 26, which is enough for four of a major (calculated)."))
    if sid in ('aa_1hj_4hj', 'aa_1sp_4sp'):
        return _spoergsmaal(
            ("Hvad gør åbner normalt efter makkers 4M (13–15 hp)?", "What does opener normally do after partner's 4M (13–15 HCP)?"),
            ("Passer; kun med 19+ point undersøges slem", "Passes; slam is only explored with 19+ points"),
            [("Melder altid 4NT", "Always bids 4NT"), ("Melder en ny farve", "Bids a new suit")],
            ("Med højst 18 point er udgangen nok. Slem kræver omkring 33 point tilsammen.",
             "With at most 18 points game is enough. Slam needs about 33 points combined."))
    if sid == 'aa_1hj_1sp':
        return _spoergsmaal(
            ("Hvad melder åbner med 4+ spar efter 1♥ – 1♠?", "What does opener bid with 4+ spades after 1♥ – 1♠?"),
            ("Hæver spar: 2♠ med 12–15, 3♠ med 16–18 og 4♠ med 19+ point (hp plus kortfarvepoint)", "Raises spades: 2♠ with 12–15, 3♠ with 16–18 and 4♠ with 19+ points (HCP plus shortness points)"),
            [("Melder 1NT med enhver minimumshånd", "Bids 1NT with any minimum hand"), ("Melder hjerter igen, fordi 1♠ kan være en 4-farve", "Rebids hearts, because 1♠ can be a four-card suit")],
            ("Med 4+ spar er der fit, og så tælles kortfarverne med.",
             "With 4+ spades there is a fit, so shortness counts."))
    if sid in ('aa_1hj_1nt', 'aa_1sp_1nt'):
        return _spoergsmaal(
            ("Hvad gør åbner efter svarers 1NT (nødsans) med højst 15 hp og ingen 6-farve?", "What does opener do after responder's 1NT with at most 15 HCP and no six-card suit?"),
            ("Passer", "Passes"),
            [("Melder altid igen, fordi 1NT er forcerende", "Always bids again, because 1NT is forcing"), ("Melder 2NT", "Bids 2NT")],
            ("1NT er en nødsans med 6–9 hp og ikke krav. Med 16+ hp melder åbner videre.",
             "1NT is a response with 6–9 HCP and not forcing. With 16+ HCP opener bids on."))
    if sid.startswith('aa_'):
        return _spoergsmaal(
            ("Er svarers nye farve på 2-trinnet udgangskrav i Center-systemet?", "Is responder's new suit at the two level game forcing in the Center system?"),
            ("Nej: den er krav i en runde og viser 10+ hp", "No: it is forcing for one round and shows 10+ HCP"),
            [("Ja: den viser 13+ hp som i 2 over 1", "Yes: it shows 13+ HCP as in two over one"), ("Nej: den er svag og ikke krav", "No: it is weak and not forcing")],
            ("To over en er krav i en runde. Udgangen afgøres, når åbners styrke er vist.",
             "Two over one is forcing for one round. Game is settled once opener's strength is shown."))
    forste, x = dele[2], dele[3]
    if forste == '2' + dele[1][1:]:        # 1M – 2M – 3M
        return _spoergsmaal(
            ("Hvor mange point skal svarer have for at melde udgang efter 1M – 2M – 3M?", "How many points does responder need to bid game after 1M – 2M – 3M?"),
            ("8+ point (hp plus kortfarvepoint); med 6–7 passer svarer", "8+ points (HCP plus shortness points); with 6–7 responder passes"),
            [("12 hp", "12 HCP"), ("Altid udgang, fordi 3M er krav", "Always game, because 3M is forcing")],
            ("3M efter 2M er en invit. Svarer har vist 6–9 hp, og de øverste hænder tager imod.",
             "3M after 2M is an invitation. Responder has shown 6–9 HCP, and the top hands accept."))
    spring = x in ('3kl', '3ru') or (x == '3hj' and dele[1] == '1sp')
    if forste == '1nt':
        if spring or x == '3sp' and dele[1] == '1hj':
            return _spoergsmaal(
                ("Må svarer passe efter åbners spring i ny farve?", "May responder pass after opener's jump in a new suit?"),
                ("Nej: springet viser 19–21 hp og er udgangskrav", "No: the jump shows 19–21 HCP and is game forcing"),
                [("Ja, med minimum", "Yes, with a minimum"), ("Ja, uden støtte", "Yes, without support")],
                ("Et spring i ny farve lover 19+ hp, så svarer melder videre til udgang.",
                 "A jump in a new suit promises 19+ HCP, so responder goes on to game."))
        if x == '2' + dele[1][1:]:
            return _spoergsmaal(
                ("Hvad gør svarer normalt, når åbner genmelder sin farve på 2-trinnet efter 1NT?", "What does responder normally do when opener rebids the suit at the two level after 1NT?"),
                ("Passer: åbner har 12–15 og 6+ kort, og der er ingen udgang", "Passes: opener has 12–15 and 6+ cards, and there is no game"),
                [("Hæver altid til 3", "Always raises to three"), ("Melder 2NT", "Bids 2NT")],
                ("Åbners 2M er et minimum. Svarer har højst 9 hp, så 15 + 9 giver højst 24.",
                 "Opener's 2M is a minimum. Responder has at most 9 HCP, so 15 + 9 makes at most 24."))
        return _spoergsmaal(
            ("Hvornår inviterer eller melder svarer udgang efter åbners ekstra styrke (16–18)?", "When does responder invite or bid game after opener shows extras (16–18)?"),
            ("Med 8–9 hp; med 6–7 giver svarer præference eller passer", "With 8–9 HCP; with 6–7 responder gives preference or passes"),
            [("Med 6+ hp altid", "Always with 6+ HCP"), ("Kun med 12+ hp", "Only with 12+ HCP")],
            ("Åbner har vist 16–18, så 8 hos svarer giver omkring 25. Grænsen er regnet.",
             "Opener has shown 16–18, so 8 opposite gives about 25. The limit is calculated."))
    if forste == '1sp':
        if spring:
            return _spoergsmaal(
                ("Må svarer passe efter åbners spring i ny farve?", "May responder pass after opener's jump in a new suit?"),
                ("Nej: springet viser 19–21 hp og er udgangskrav", "No: the jump shows 19–21 HCP and is game forcing"),
                [("Ja, med minimum", "Yes, with a minimum"), ("Ja, uden støtte", "Yes, without support")],
                ("Et spring i ny farve lover 19+ hp, så svarer melder videre til udgang.",
                 "A jump in a new suit promises 19+ HCP, so responder goes on to game."))
        if x == '2nt':
            return _spoergsmaal(
                ("Hvor meget skal svarer have for at melde videre efter 1♥ – 1♠ – 2NT (18–19 hp)?", "What does responder need to bid on after 1♥ – 1♠ – 2NT (18–19 HCP)?"),
                ("7 hp er nok til udgang; med 6 hp passer svarer", "7 HCP is enough for game; with 6 HCP responder passes"),
                [("10 hp", "10 HCP"), ("Altid udgang, fordi 2NT er krav", "Always game, because 2NT is forcing")],
                ("18 + 7 = 25 hp er nok til 3NT (grænsen er regnet).",
                 "18 + 7 = 25 HCP is enough for 3NT (the limit is calculated)."))
        if x in ('3sp', '3hj'):
            return _spoergsmaal(
                ("Hvornår tager svarer imod åbners invit (16–18 hp) med 3 i åbners farve eller i svarers spar?", "When does responder accept opener's invitation (16–18 HCP) in opener's suit or in responder's spades?"),
                ("Med 8+ hp eller point; med 6–7 passer svarer", "With 8+ HCP or points; with 6–7 responder passes"),
                [("Altid, fordi invitten er krav", "Always, because the invitation is forcing"), ("Kun med 12 hp", "Only with 12 HCP")],
                ("Åbner har vist 16–18, så 8 hos svarer giver omkring 25. Grænsen er regnet.",
                 "Opener has shown 16–18, so 8 opposite gives about 25. The limit is calculated."))
        if x in ('4sp', '4hj'):
            return _spoergsmaal(
                ("Hvad gør svarer normalt efter åbners udgangsmelding?", "What does responder normally do after opener's game bid?"),
                ("Passer: kun med en stærk hånd undersøges slem", "Passes: a slam is only explored with a strong hand"),
                [("Melder altid 4NT", "Always bids 4NT"), ("Melder altid en ny farve", "Always bids a new suit")],
                ("Åbner har selv meldt udgang. 4NT bruges kun, når der kan være 33 point.",
                 "Opener has bid game. 4NT is only used when there may be 33 points."))
        if x == '2sp':
            return _spoergsmaal(
                ("Hvad viser svarers 3♠ efter 1♥ – 1♠ – 2♠?", "What does responder's 3♠ show after 1♥ – 1♠ – 2♠?"),
                ("10–12 point: inviterer til udgang", "10–12 points: invites game"),
                [("Udgangskrav med 13+ hp", "Game forcing with 13+ HCP"), ("Svag, ikke krav", "Weak, not forcing")],
                ("Fittet er fundet, så kortfarverne tælles med. 13+ point melder selv udgang, 10–12 inviterer og 6–9 passer.",
                 "The fit is found, so shortness counts. 13+ points bid game, 10–12 invite and 6–9 pass."))
        if x in ('2kl', '2ru'):
            return _spoergsmaal(
                ("Hvad viser fjerde farve, når svarer melder den efter 1♥ – 1♠ og åbners nye farve?", "What does fourth suit show when responder bids it after 1♥ – 1♠ and opener's new suit?"),
                ("13+ hp uden en klar udgang: udgangskrav", "13+ HCP without a clear game: game forcing"),
                [("Naturlig og svag, ikke krav", "Natural and weak, not forcing"), ("En 4-farve og 6–9 hp", "A four-card suit and 6–9 HCP")],
                ("Fjerde farve er kunstig og udgangskrav.",
                 "Fourth suit is artificial and game forcing."))
        return _spoergsmaal(
            ("Hvad viser svarers invit på anden tur efter 1♥ – 1♠?", "What does responder's invitation on the second round show after 1♥ – 1♠?"),
            ("10–12 hp; 6–9 hp passer, giver præference eller melder egen 6-farve", "10–12 HCP; 6–9 HCP passes, gives preference or rebids a six-card suit"),
            [("13+ hp og udgangskrav", "13+ HCP and game forcing"), ("6–9 hp og krav", "6–9 HCP and forcing")],
            ("Svarers anden melding følger tre trin: 6–9 melder af, 10–12 inviterer og 13+ går til udgang.",
             "Responder's second bid follows three steps: 6–9 signs off, 10–12 invites and 13+ drives to game."))
    # svarer meldte ny farve på 2-trinnet
    if x == '2nt':
        return _spoergsmaal(
            ("Må svarer passe efter åbners 2NT på en ny farve på 2-trinnet?", "May responder pass after opener's 2NT over a new suit at the two level?"),
            ("Ja, med 10–11 hp: 2NT er ikke krav", "Yes, with 10–11 HCP: 2NT is not forcing"),
            [("Nej, ny farve på 2-trinnet er udgangskrav", "No, a new suit at the two level is game forcing"), ("Kun med 6–9 hp", "Only with 6–9 HCP")],
            ("Åbners 2NT viser en jævn 12–14 hp, så 10–11 hos svarer er ikke nok til udgang (11 + 14 = 25 er grænsen).",
             "Opener's 2NT shows a balanced 12–14 HCP, so responder's 10–11 is not enough for game (11 + 14 = 25 is the limit)."))
    if x == '3' + forste[1:]:        # åbner hæver svarers farve
        return _spoergsmaal(
            ("Er åbners hævning af svarers farve til 3-trinnet krav?", "Is opener's raise of responder's suit to the three level forcing?"),
            ("Nej: den viser 12–15 og er ikke krav", "No: it shows 12–15 and is not forcing"),
            [("Ja, altid udgangskrav", "Yes, always game forcing"), ("Ja, rundekrav", "Yes, forcing for one round")],
            ("Med en stærkere hånd springer åbner. Derfor kan svarer passe med en minimumshånd, hvor der ikke er udgang.",
             "With a stronger hand opener jumps. So responder can pass with a minimum, where there is no game."))
    if x in ('3nt', '4hj', '4sp', '3hj', '3sp'):
        return _spoergsmaal(
            ("Hvad gør svarer efter åbners spring på anden tur?", "What does responder do after opener's jump rebid?"),
            ("Vælger udgang efter styrke og støtte; 4NT kun med slemchance", "Picks the game by strength and support; 4NT only with slam interest"),
            [("Passer altid", "Always passes"), ("Melder altid 4NT", "Always bids 4NT")],
            ("Springet viser ekstra styrke, så svarers 10+ hp er nok til udgang.",
             "The jump shows extra strength, so responder's 10+ HCP are enough for game."))
    return _spoergsmaal(
        ("Hvordan inviterer svarer på anden tur efter en ny farve på 2-trinnet?", "How does responder invite on the second round after a new suit at the two level?"),
        ("Med 2NT eller 3 i en farve og 10–12 hp; 13+ hp går til udgang", "With 2NT or three of a suit and 10–12 HCP; 13+ HCP drives to game"),
        [("Med pas, fordi alt andet er udgangskrav", "By passing, because everything else is game forcing"), ("Med 4NT", "With 4NT")],
        ("Svarer har vist 10+ hp. Med 10–12 inviteres der, og med 13+ meldes udgang eller fjerde farve.",
         "Responder has shown 10+ HCP. With 10–12 responder invites, and with 13+ bids game or the fourth suit."))


def bonus(sid):
    """Åbning: hvilken farve åbnes? Svarer: hvad viser en ny farve? Senere meldinger: spørgsmål efter meldeforløbet."""
    if not sid.startswith(('aabning', 'svarer')):
        return bonus_fortsaettelse(sid)
    if sid == 'aabning':
        return _spoergsmaal(
            ("Hvilken farve åbner du i Center-systemet?", "Which suit do you open in the Center system?"),
            ("Den længste farve, den højeste 5-farve eller den laveste 4-farve", "The longest suit, the highest five-card suit or the lowest four-card suit"),
            [("Altid den højeste farve med mindst 4 kort", "Always the highest suit with at least four cards"), ("Kun en 5-farve i major; ellers klør eller ruder", "Only a five-card major; otherwise clubs or diamonds")],
            ("Center-systemet åbner ikke kun 5-farver: med 5-5 åbnes den højeste, med 4-4 den laveste.", "The Center system does not require five-card suits: with 5-5 open the highest suit, with 4-4 the lowest."))
    return _spoergsmaal(
        ("Hvad viser svarers nye farve på 1-trinnet og på 2-trinnet i Center-systemet?", "What does responder's new suit at the one level and at the two level show in the Center system?"),
        ("1-o-1 viser 6+ hp og 2-o-1 viser 10+ hp; begge er rundekrav", "1-over-1 shows 6+ HCP and 2-over-1 shows 10+ HCP; both are forcing for one round"),
        [("1-o-1 viser 6+ hp og 2-o-1 viser 13+ hp (udgangskrav)", "1-over-1 shows 6+ HCP and 2-over-1 shows 13+ HCP (game forcing)"), ("Begge viser 10+ hp", "Both show 10+ HCP")],
        ("I Center-systemet er en ny farve på 2-trinnet ikke udgangskrav; den kræver 10+ hp, og med 6–9 hp uden meldbar farve på 1-trinnet melder svarer 1NT.",
         "In the Center system a new suit at the two level is not game forcing; it needs 10+ HCP, and with 6–9 HCP and no biddable suit at the one level responder bids 1NT."))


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
