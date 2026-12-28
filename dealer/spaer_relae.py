"""
Spær med relæ – træner bygget af regelfilen dealer/regler/spaer-relae.yaml (dealer/regeltraener.py).
"""
from .regeltraener import Traener, spoergsmaal

FOERSTE = 'Makker'


def bonus(sid):
    return spoergsmaal(("Hvad melder makker normalt efter 2NT?", "What does partner normally bid after 2NT?"),
        ("3♣ som relæ", "3♣ as a relay"),
        [("3NT, fordi 2NT er jævn", "3NT, because 2NT is balanced"), ("Pas", "Pass")],
        ("2NT viser en lang klørfarve, og 3♣ er næste trin.", "2NT shows a long club suit, and 3♣ is the next step."))


T = Traener('spaer-relae', FOERSTE, bonus, roller={'sr_aabn': 'Åbner'})
K, export_pool = T.K, T.export_pool
SITUATIONS, CLASSIFIERS = T.SITUATIONS, T.CLASSIFIERS
