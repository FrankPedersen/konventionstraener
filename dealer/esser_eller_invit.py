"""
Esser eller invit? – en træner uden hænder: et meldeforløb, der ender med makkers 4NT, vises, og svaret er, om 4NT spørger
efter esser eller inviterer til 6NT (traener.html, situationer med `valg`). Kun klare forløb: efter en naturlig sansmelding
(eller sansforløb uden aftalt farve) er 4NT invit; efter en støttet farve er 4NT nøglekortspørgsmål.
Kilde: Wikipedia: Blackwood convention, kildetjek 28. december 2026. Den sidste melding er altid makkers 4NT.
"""
from .core import export, tx

VALG = ['Esser', 'Invit']
ROLLER = ['Makker', 'Modstander', 'Dig', 'Modstander']
SPM = ['Hvad betyder makkers 4NT?', "What does partner's 4NT mean?"]


def rolle(i, n):
    return ROLLER[(i - (n - 1)) % 4]


DIREKTE = ("Makkers 4NT er en hævning af sansmeldingen: det inviterer til 6NT.",
           "Partner's 4NT raises the notrump bid: it invites 6NT.")
SANS = ("Sidste naturlige melding var i sans, og ingen farve er aftalt: 4NT inviterer til 6NT.",
        "The last natural bid was in notrump and no suit is agreed: 4NT invites 6NT.")
UDEN_FIT = ("Der er ikke fundet fit efter sansåbningen: 4NT inviterer til 6NT.",
            "No fit has been found after the notrump opening: 4NT invites 6NT.")
STOETTET = ("En trumffarve er støttet: 4NT spørger efter nøglekort.",
            "A trump suit has been raised: 4NT asks for key cards.")
KUNSTIG = ("2NT var en kunstig støtte til majoren, så farven er aftalt: 4NT spørger efter nøglekort.",
           "2NT was an artificial raise of the major, so the suit is agreed: 4NT asks for key cards.")

FORLOEB = [
    ('i_1nt', '1NT Pas 4NT', 'Invit', DIREKTE),
    ('i_2nt', '2NT Pas 4NT', 'Invit', DIREKTE),
    ('i_2nt_genm', '1♣ Pas 1♥ Pas 2NT Pas 4NT', 'Invit', SANS),
    ('i_1nt_genm', '1♦ Pas 1♠ Pas 1NT Pas 4NT', 'Invit', SANS),
    ('i_stayman', '1NT Pas 2♣ Pas 2♦ Pas 4NT', 'Invit', UDEN_FIT),
    ('i_stayman_2nt', '2NT Pas 3♣ Pas 3♦ Pas 4NT', 'Invit', UDEN_FIT),
    ('i_overf', '2NT Pas 3♦ Pas 3♥ Pas 4NT', 'Invit', UDEN_FIT),
    ('i_2kl', '2♣ Pas 2♦ Pas 2NT Pas 4NT', 'Invit', SANS),
    ('e_direkte_sp', '1♠ Pas 3♠ Pas 4NT', 'Esser', STOETTET),
    ('e_direkte_hj', '1♥ Pas 2♥ Pas 4NT', 'Esser', STOETTET),
    ('e_genm', '1♦ Pas 1♥ Pas 3♥ Pas 4NT', 'Esser', STOETTET),
    ('e_genm_sp', '1♣ Pas 1♠ Pas 3♠ Pas 4NT', 'Esser', STOETTET),
    ('e_gf', '1♠ Pas 2♣ Pas 2♠ Pas 3♠ Pas 4NT', 'Esser', STOETTET),
    ('e_minor', '1♦ Pas 3♦ Pas 4NT', 'Esser', STOETTET),
    ('e_jacoby', '1♥ Pas 2NT Pas 3♣ Pas 4NT', 'Esser', KUNSTIG),
    ('e_2kl', '2♣ Pas 2♦ Pas 2♠ Pas 3♠ Pas 4NT', 'Esser', STOETTET),
]


def situation(forloeb):
    calls = forloeb.split()
    return {"rolle": "", "auction": [[rolle(i, len(calls)), c] for i, c in enumerate(calls)], "valg": VALG, "calls": VALG, "spm": SPM}


def export_pool(path):
    situations = {sid: situation(f) for sid, f, _, _ in FORLOEB}
    hands = [{"situation": sid, "correct": svar, "why": tx(*hvorfor)} for sid, _, svar, hvorfor in FORLOEB]
    return export(path, situations, hands)
