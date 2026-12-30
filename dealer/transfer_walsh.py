"""
Transfer Walsh – træner bygget af regelfilen dealer/regler/transfer-walsh.yaml (dealer/regeltraener.py).
"""
from .regeltraener import Traener, spoergsmaal

FOERSTE = 'Makker'


def bonus(sid):
    if sid == 'tw_svar':
        return spoergsmaal(("Hvad viser svaret 1♦ på 1♣?", "What does the 1♦ response to 1♣ show?"),
            ("Mindst fire hjerter", "At least four hearts"),
            [("Mindst fire ruder", "At least four diamonds"), ("Ingen firefarve i major", "No four-card major")],
            ("Svaret er en overføring: ét trin under den farve, svarer har.", "The response is a transfer: one step below responder's suit."))
    return spoergsmaal(("Hvad viser det, at åbner fuldfører overføringen på 1-trinnet?", "What does completing the transfer at the one level show?"),
        ("Tre kort i farven", "Three cards in the suit"),
        [("Ingen støtte til farven", "No support for the suit"), ("En stærk hånd med 18-19 hp", "A strong hand with 18-19 HCP")],
        ("Med præcis tre kort fuldføres overføringen på 1-trinnet.", "With exactly three cards the transfer is completed at the one level."))


T = Traener('transfer-walsh', FOERSTE, bonus, roller={'tw_svar': 'Svarer', 'tw_hjerter': 'Åbner', 'tw_spar': 'Åbner'}, max_hp=18)
K, export_pool = T.K, T.export_pool
SITUATIONS, CLASSIFIERS = T.SITUATIONS, T.CLASSIFIERS
