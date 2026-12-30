"""
Walsh (svar på 1♣) – træner bygget af regelfilen dealer/regler/walsh.yaml (dealer/regeltraener.py).
"""
from .regeltraener import Traener, spoergsmaal

FOERSTE = 'Makker'


def bonus(sid):
    if sid == 'w_svar':
        return spoergsmaal(
            ("Hvad siger 1♥ eller 1♠ om ruderfarven?", "What does 1♥ or 1♠ say about the diamonds?"),
            ("Ingenting: ruderfarven kan være længere end majoren", "Nothing: the diamonds may be longer than the major"),
            [("Højst tre ruder", "At most three diamonds"), ("Mindst fire ruder", "At least four diamonds")],
            ("Uden udgangskrav meldes majoren først, så et fit ikke går tabt, når åbner genmelder 1NT.", "Without game-forcing values the major is bid first, so a fit is not lost when opener rebids 1NT."))
    return spoergsmaal(
        ("Hvad viser åbners 1♥ eller 1♠ efter 1♣ – 1♦?", "What does opener's 1♥ or 1♠ show after 1♣ – 1♦?"),
        ("En ujævn hånd med klør og firefarve i major", "An unbalanced hand with clubs and a four-card major"),
        [("En jævn hånd med firefarve i major", "A balanced hand with a four-card major"), ("Femfarve i major", "A five-card major")],
        ("Jævne hænder genmelder i sans, også med firefarve i major.", "Balanced hands rebid notrump, even with a four-card major."))


T = Traener('walsh', FOERSTE, bonus, roller={'w_aabner': 'Åbner'}, max_hp=19)
K, export_pool = T.K, T.export_pool
SITUATIONS, CLASSIFIERS = T.SITUATIONS, T.CLASSIFIERS
