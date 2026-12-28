"""
Stenberg 2NT – træner bygget af regelfilen dealer/regler/stenberg-2nt.yaml (dealer/regeltraener.py).
"""
from .regeltraener import Traener, spoergsmaal

FOERSTE = 'Makker'


def bonus(sid):
    if sid.startswith('sb_aabn'):
        return spoergsmaal(("Hvad viser 3♣ efter Stenberg 2NT?", "What does 3♣ show after Stenberg 2NT?"),
            ("Kortfarve i klør", "Shortness in clubs"),
            [("Naturlig klørfarve med tillæg", "A natural club suit with extras"), ("Minimum uden kortfarve", "A minimum with no shortness")],
            ("3 i en ny farve viser kortfarve i den farve.", "Three of a new suit shows shortness in that suit."))
    return spoergsmaal(("Hvad kræver Stenberg 2NT af svarer?", "What does Stenberg 2NT require of responder?"),
        ("Mindst fire trumf og 13+ hp", "At least four trumps and 13+ HCP"),
        [("En jævn hånd med 11–12 hp", "A balanced 11–12 HCP"), ("Tre trumf og 10+ hp", "Three trumps and 10+ HCP")],
        ("2NT er udgangskrav med god trumfstøtte.", "2NT is game forcing with good trump support."))


T = Traener('stenberg-2nt', FOERSTE, bonus, roller={'sb_aabn_1hj': 'Åbner', 'sb_aabn_1sp': 'Åbner'}, max_hp=21)
K, export_pool = T.K, T.export_pool
SITUATIONS, CLASSIFIERS = T.SITUATIONS, T.CLASSIFIERS
