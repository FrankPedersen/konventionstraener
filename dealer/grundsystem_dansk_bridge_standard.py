"""
Grundsystem Dansk Bridge Standard: svarers melding over 1♥ og 1♠, åbners 2. melding, svarers 2. melding og svarene på invit – træner bygget af regelfilen
dealer/regler/grundsystem-dansk-bridge-standard.yaml på samme måde som Feature Ask, Kokish og Bergen: modulet har ingen regler selv, dealer/regelmotor.py læser
filen og finder de rigtige svar. Ret reglerne i regelfilen og kør `python3 build_pools.py grundsystem-dansk-bridge-standard`.

Meldeforløbet er uforstyrret (modstanderne passer). Rollen er hånden: Svarer (sv…) eller Åbner (aa…).
De almindelige situationer (1. melding og åbners 2. melding) får flere hænder i puljen end de sjældne fortsættelser (se PER_CALL).
Hænder uden en passende regel (huller) kommer ikke i puljen.
"""
import math
import os
import random

from .core import SUITS, build_pool, tx
from . import regelmotor as R
from .brozel import rang, haand_streng

REGELFIL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'regler', 'grundsystem-dansk-bridge-standard.yaml')
PER_CALL = 7        # svarers 1. melding og åbners 2. melding
PER_ANDEN = 4       # svarers 2. melding
PER_SJAELDEN = 2    # åbners 3. melding og svarers 3. melding

K = R.laes(REGELFIL, roller={}, ejer_kaede=True)
for _sid in K.raekkefoelge:
    K.roller[_sid] = 'Åbner' if _sid.startswith('aa') else 'Svarer'


def per_call(sid):
    if sid.startswith(('svarer', 'aa_')):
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
            return _invit_efter_praeference()
        return _spoergsmaal(
            ("Hvordan afgør åbner, om svarers invit skal tages?", "How does opener decide whether to accept responder's invitation?"),
            ("Efter styrken: i toppen meldes udgang, ellers passer åbner", "By strength: at the top opener bids game, otherwise passes"),
            [("Altid udgang, fordi svarer har inviteret", "Always game, because responder has invited"), ("Altid pas, fordi invitten er svag", "Always pass, because the invitation is weak")],
            ("Svarers invit viser 10–12 hp, så de manglende point op til udgang skal komme fra åbners top. Grænsen står ved hver melding.",
             "Responder's invitation shows 10–12 HCP, so the missing values for game must come from the top of opener's range. The limit is given with each bid."))
    if sid in ('aa_1hj_3hj', 'aa_1sp_3sp'):
        return _spoergsmaal(
            ("Hvad gør åbner efter makkers 3M, støtte med spring (12–15 hp)?", "What does opener do after partner's jump raise to 3M (12–15 HCP)?"),
            ("Melder mindst udgang; med 19+ point undersøges slem", "Bids at least game; with 19+ points slam is explored"),
            [("Passer med en minimumsåbning", "Passes with a minimum opening"), ("Melder altid 4NT", "Always bids 4NT")],
            ("Svarer har 12+ hp og 4+ trumf, så selv en minimumsåbning giver 12 + 14 = 26.",
             "Responder has 12+ HCP and 4+ trumps, so even a minimum opening makes 12 + 14 = 26."))
    if sid in ('aa_1hj_2nt', 'aa_1sp_2nt'):
        return _spoergsmaal(
            ("Hvad viser svarers 2NT over makkers 1♥ eller 1♠ i Dansk Bridge Standard?", "What does responder's 2NT over partner's 1♥ or 1♠ show in Dansk Bridge Standard?"),
            ("10–12 hp uden 5-farve: inviterer til udgang", "10–12 HCP without a five-card suit: invites game"),
            [("13+ hp med 4+ trumf (Jacoby)", "13+ HCP with 4+ trumps (Jacoby)"), ("6–9 hp uden støtte", "6–9 HCP without support")],
            ("2NT er en invit. Med 14+ hp går åbner til udgang, og med 12–13 hp passes eller afmeldes i major.",
             "2NT is an invitation. With 14+ HCP opener bids game, and with 12–13 HCP opener passes or signs off in the major."))
    if sid == 'aa_1hj_1sp':
        return _spoergsmaal(
            ("Hvad melder åbner med 4+ spar efter 1♥ – 1♠?", "What does opener bid with 4+ spades after 1♥ – 1♠?"),
            ("Hæver spar: 2♠ med 12–15, 3♠ med 16–18 og 4♠ med 19+ point (hp plus kortfarvepoint)", "Raises spades: 2♠ with 12–15, 3♠ with 16–18 and 4♠ with 19+ points (HCP plus shortness points)"),
            [("Melder 1NT med enhver minimumshånd", "Bids 1NT with any minimum hand"), ("Melder hjerter igen, fordi 1♠ kan være en 4-farve", "Rebids hearts, because 1♠ can be a four-card suit")],
            ("Med 4+ spar er der fit, og så tælles kortfarverne med.",
             "With 4+ spades there is a fit, so shortness counts."))
    if sid in ('aa_1hj_1nt', 'aa_1sp_1nt'):
        return _spoergsmaal(
            ("Hvad viser åbners 2NT efter 1NT-svaret?", "What does opener's 2NT show after the 1NT response?"),
            ("Jævn 18–19 hp: inviterer til udgang", "Balanced 18–19 HCP: invites game"),
            [("Jævn 12–14 hp, minimum", "Balanced 12–14 HCP, minimum"), ("Jævn 15–17 hp", "Balanced 15–17 HCP")],
            ("Jævne 15–17 hp åbner 1NT, så en jævn åbner har enten 12–14 hp (passer) eller 18–19 hp (2NT).",
             "A balanced 15–17 HCP opens 1NT, so a balanced opener has either 12–14 HCP (passes) or 18–19 HCP (2NT)."))
    if sid in ('aa_1hj_2hj', 'aa_1sp_2sp'):
        return _spoergsmaal(
            ("Hvornår passer åbner efter makkers enkelte hævning (2M), og hvornår inviteres der?", "When does opener pass after partner's single raise (2M), and when is there an invitation?"),
            ("Pas med højst 16 point, 3M med 17–19 point (invit) og 4M med 20+ point (hp plus kortfarvepoint)", "Pass with at most 16 points, 3M with 17–19 points (invite) and 4M with 20+ points (HCP plus shortness points)"),
            [("Pas med højst 12 hp, 3M med 13–15 hp og 4M med 16+ hp", "Pass with at most 12 HCP, 3M with 13–15 HCP and 4M with 16+ HCP"), ("Altid pas, fordi hævningen er svag", "Always pass, because the raise is weak")],
            ("Svarer har vist 6–9 hp, så 20 point er nok til udgang selv over for 6 (grænserne er regnet ud fra 26 point).",
             "Responder has shown 6–9 HCP, so 20 points are enough for game even opposite 6 (the limits are calculated from 26 points)."))
    if sid.startswith('aa_'):
        return _spoergsmaal(
            ("Er svarers nye farve på 2-trinnet udgangskrav i Dansk Bridge Standard?", "Is responder's new suit at the two level game forcing in Dansk Bridge Standard?"),
            ("Nej: den er rundekrav og viser 10+ hp", "No: it is forcing for one round and shows 10+ HCP"),
            [("Ja: den viser 13+ hp som i 2 over 1", "Yes: it shows 13+ HCP as in two over one"), ("Nej: den er svag og ikke krav", "No: it is weak and not forcing")],
            ("I DBS kræver en ny farve på 2-trinnet 10+ hp. Åbner skal melde igen, men udgangen er først sat, når begge har vist styrke nok.",
             "In DBS a new suit at the two level needs 10+ HCP. Opener must bid again, but game is only settled when both have shown enough strength."))
    forste, x = dele[2], dele[3]
    if forste == '2' + dele[1][1:]:        # 1M – 2M – 3M
        return _spoergsmaal(
            ("Hvor mange point skal svarer have for at melde udgang efter 1M – 2M – 3M?", "How many points does responder need to bid game after 1M – 2M – 3M?"),
            ("8+ point (hp plus kortfarvepoint); med 6–7 passer svarer", "8+ points (HCP plus shortness points); with 6–7 responder passes"),
            [("12 hp", "12 HCP"), ("Altid udgang, fordi 3M er krav", "Always game, because 3M is forcing")],
            ("3M efter 2M er en invit. Svarer har vist 6–9 hp, og de øverste hænder tager imod.",
             "3M after 2M is an invitation. Responder has shown 6–9 HCP, and the top hands accept."))
    if forste == '2nt':
        return _spoergsmaal(
            ("Hvornår melder svarer udgang efter 2NT-svaret, når åbner melder 3 i åbningsfarven?", "When does responder bid game after the 2NT response, when opener bids three of the opening suit?"),
            ("Med 12 hp og 2+ trumf; med 10–11 passer svarer", "With 12 HCP and 2+ trumps; with 10–11 responder passes"),
            [("Altid, fordi 3M er krav", "Always, because 3M is forcing"), ("Aldrig, fordi 3M lukker", "Never, because 3M closes")],
            ("Åbners 3 i åbningsfarven er ikke krav, så kun toppen af 2NT-svaret melder udgang.",
             "Opener's three of the opening suit is not forcing, so only the top of the 2NT response bids game."))
    if forste in ('1nt', '1sp'):
        if x in ('3kl', '3ru') or (x == '3hj' and dele[1] == '1sp'):
            return _spoergsmaal(
                ("Må svarer passe efter åbners spring i ny farve?", "May responder pass after opener's jump in a new suit?"),
                ("Nej: springet viser 18+ hp og er udgangskrav", "No: the jump shows 18+ HCP and is game forcing"),
                [("Ja, med minimum", "Yes, with a minimum"), ("Ja, uden støtte", "Yes, without support")],
                ("Et spring i ny farve lover 18+ hp, så svarer melder videre til udgang.",
                 "A jump in a new suit promises 18+ HCP, so responder goes on to game."))
        if x == '2nt':
            if forste == '1sp':
                return _spoergsmaal(
                    ("Må svarer passe efter 1♥ – 1♠ – 2NT?", "May responder pass after 1♥ – 1♠ – 2NT?"),
                    ("Nej: her er 2NT krav (jævn 18–19 hp)", "No: here 2NT is forcing (balanced 18–19 HCP)"),
                    [("Ja, med 6–7 hp", "Yes, with 6–7 HCP"), ("Ja, altid", "Yes, always")],
                    ("Kilden siger, at 2NT er krav efter 1♥ – 1♠. Svarer vælger udgangen: 4♥, 4♠ eller 3NT.",
                     "The source says 2NT is forcing after 1♥ – 1♠. Responder picks the game: 4♥, 4♠ or 3NT."))
            return _spoergsmaal(
                ("Hvor meget skal svarer have for at melde videre efter 1M – 1NT – 2NT (18–19 hp)?", "What does responder need to bid on after 1M – 1NT – 2NT (18–19 HCP)?"),
                ("7 hp er nok til udgang; med 6 hp passer svarer", "7 HCP is enough for game; with 6 HCP responder passes"),
                [("10 hp", "10 HCP"), ("Altid udgang, fordi 2NT er krav", "Always game, because 2NT is forcing")],
                ("18 + 7 = 25 hp er nok til 3NT (grænsen er regnet).",
                 "18 + 7 = 25 HCP is enough for 3NT (the limit is calculated)."))
        if x in ('3sp', '3hj'):
            return _spoergsmaal(
                ("Hvornår tager svarer imod åbners invit med 3 i åbners farve eller i svarers spar?", "When does responder accept opener's invitation in opener's suit or in responder's spades?"),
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
        if x == '2sp' and forste == '1sp':
            return _spoergsmaal(
                ("Hvad viser svarers 3♠ efter 1♥ – 1♠ – 2♠?", "What does responder's 3♠ show after 1♥ – 1♠ – 2♠?"),
                ("10–12 point: inviterer til udgang", "10–12 points: invites game"),
                [("Udgangskrav med 13+ hp", "Game forcing with 13+ HCP"), ("Svag, ikke krav", "Weak, not forcing")],
                ("Fittet er fundet, så kortfarverne tælles med. 13+ point melder selv udgang, 10–12 inviterer og 6–9 passer.",
                 "The fit is found, so shortness counts. 13+ points bid game, 10–12 invite and 6–9 pass."))
        if forste == '1sp' and x in ('2kl', '2ru'):
            return _spoergsmaal(
                ("Hvad viser fjerde farve, når svarer melder den efter 1♥ – 1♠ og åbners nye farve?", "What does fourth suit show when responder bids it after 1♥ – 1♠ and opener's new suit?"),
                ("Kunstig og udgangskrav", "Artificial and game forcing"),
                [("Naturlig og svag, ikke krav", "Natural and weak, not forcing"), ("En 4-farve og 6–9 hp", "A four-card suit and 6–9 HCP")],
                ("Fjerde farve er kunstig og udgangskrav: svarer har 16+ hp eller 13–15 hp uden en klar udgang.",
                 "Fourth suit is artificial and game forcing: responder has 16+ HCP, or 13–15 HCP without a clear game."))
        return _spoergsmaal(
            ("Hvad viser svarers invit på anden tur, for eksempel 2NT eller 3 i åbners major?", "What does responder's invitation on the second round show, for example 2NT or three of opener's major?"),
            ("10–12 hp; 6–9 hp passer eller giver præference", "10–12 HCP; 6–9 HCP passes or gives preference"),
            [("13+ hp og udgangskrav", "13+ HCP and game forcing"), ("6–9 hp og ikke krav", "6–9 HCP and not forcing")],
            ("Svarers anden melding følger tre trin: 6–9 melder af, 10–12 inviterer og 13+ går til udgang.",
             "Responder's second bid follows three steps: 6–9 signs off, 10–12 invites and 13+ drives to game."))
    # svarer meldte ny farve på 2-trinnet
    if x == '2nt':
        return _spoergsmaal(
            ("Må svarer passe efter åbners 2NT på en ny farve på 2-trinnet?", "May responder pass after opener's 2NT over a new suit at the two level?"),
            ("Ja, med 10–11 hp: 2NT er ikke krav", "Yes, with 10–11 HCP: 2NT is not forcing"),
            [("Nej, ny farve på 2-trinnet er udgangskrav", "No, a new suit at the two level is game forcing"), ("Kun med 6–9 hp", "Only with 6–9 HCP")],
            ("Åbners 2NT viser en jævn minimum (12–14 hp), og svarers 10–11 hp er ikke nok til udgang.",
             "Opener's 2NT shows a balanced minimum (12–14 HCP), and responder's 10–11 HCP is not enough for game."))
    if x == '3' + forste[1:]:        # åbner hæver svarers farve
        return _spoergsmaal(
            ("Er åbners hævning af svarers farve til 3-trinnet krav?", "Is opener's raise of responder's suit to the three level forcing?"),
            ("Nej: den viser 12–15 og er ikke krav", "No: it shows 12–15 and is not forcing"),
            [("Ja, altid udgangskrav", "Yes, always game forcing"), ("Ja, rundekrav", "Yes, forcing for one round")],
            ("Med en stærkere hånd springer åbner til 4-trinnet. Derfor kan svarer passe med 10–11 hp, hvor der ikke er udgang.",
             "With a stronger hand opener jumps to the four level. So responder can pass with 10–11 HCP, where there is no game."))
    if x in ('3nt', '4hj', '4sp', '3hj', '3sp'):
        return _spoergsmaal(
            ("Hvad gør svarer efter åbners spring på anden tur?", "What does responder do after opener's jump rebid?"),
            ("Vælger udgang efter styrke og støtte; 4NT kun med slemchance", "Picks the game by strength and support; 4NT only with slam interest"),
            [("Passer altid", "Always passes"), ("Melder altid 4NT", "Always bids 4NT")],
            ("Springet viser ekstra styrke (16+ hos åbner), så 10+ hp hos svarer er nok til udgang.",
             "The jump shows extra strength (16+ for opener), so 10+ HCP for responder is enough for game."))
    return _spoergsmaal(
        ("Hvordan inviterer svarer på anden tur efter en ny farve på 2-trinnet?", "How does responder invite on the second round after a new suit at the two level?"),
        ("Med 2NT eller 3 i en farve og 10–12 hp; 13+ hp går til udgang", "With 2NT or three of a suit and 10–12 HCP; 13+ HCP drives to game"),
        [("Med pas, fordi alt andet er udgangskrav", "By passing, because everything else is game forcing"), ("Med 4NT", "With 4NT")],
        ("Svarer har vist 10+ hp. Med 10–12 inviteres der, og med 13+ meldes udgang eller fjerde farve.",
         "Responder has shown 10+ HCP. With 10–12 responder invites, and with 13+ bids game or the fourth suit."))


def bonus(sid):
    """Svarer: hvad viser 1NT? Åbner og de senere meldinger: spørgsmål efter meldeforløbet."""
    if not sid.startswith('svarer'):
        return bonus_fortsaettelse(sid)
    return _spoergsmaal(
        ("Hvad viser svarers 1NT over makkers 1♥ eller 1♠ i Dansk Bridge Standard?", "What does responder's 1NT over partner's 1♥ or 1♠ show in Dansk Bridge Standard?"),
        ("6–9 hp uden støtte og uden en farve på 1-trinnet; ikke krav", "6–9 HCP without support and without a suit at the one level; not forcing"),
        [("6–12 hp og forcerende i en runde", "6–12 HCP and forcing for one round"), ("10–12 hp og inviterer til udgang", "10–12 HCP and invites game")],
        ("I DBS er 1NT et svar med 6–9 hp. En ny farve på 2-trinnet kræver 10+ hp, og 10–12 hp uden farve og støtte melder 2NT.",
         "In DBS 1NT is a response with 6–9 HCP. A new suit at the two level needs 10+ HCP, and 10–12 HCP without a suit and support bids 2NT."))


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
