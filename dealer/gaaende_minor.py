"""
Gående minor (3NT-åbningen) – træner bygget af regelfilen dealer/regler/gaaende-minor.yaml (dealer/regeltraener.py).
"""
from .regeltraener import Traener, spoergsmaal

FOERSTE = 'Makker'


def bonus(sid):
    if sid == 'gm_aabn':
        return spoergsmaal(("Hvad viser 3NT-åbningen?", "What does the 3NT opening show?"),
            ("Syv kort i en minor med es, konge og dame", "Seven cards in a minor headed by ace, king and queen"),
            [("Jævn hånd med 25–27 hp", "A balanced 25–27 HCP hand"), ("Begge minorfarver", "Both minor suits")],
            ("3NT viser den gående minor uden es eller konge i sidefarverne.", "3NT shows a running minor with no side ace or king."))
    return spoergsmaal(("Hvad viser 4♣ efter 3NT?", "What does 4♣ show after 3NT?"),
        ("Pas eller ret til 4♦", "Pass or correct to 4♦"),
        [("Egen klørfarve, stopmelding", "A club suit of your own, to play"), ("Esspørgsmål", "Asking for aces")],
        ("Svareren kender ikke åbners farve. Åbner passer med klør og retter til 4♦ med ruder.", "Responder does not know opener's suit. Opener passes with clubs and corrects to 4♦ with diamonds."))


T = Traener('gaaende-minor', FOERSTE, bonus, roller={'gm_aabn': 'Åbner'})
K, export_pool = T.K, T.export_pool
SITUATIONS, CLASSIFIERS = T.SITUATIONS, T.CLASSIFIERS
