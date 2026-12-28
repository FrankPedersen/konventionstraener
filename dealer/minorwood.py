"""
Minorwood – træner bygget af regelfilen dealer/regler/minorwood.yaml (dealer/regeltraener.py).
"""
from .regeltraener import Traener, spoergsmaal

FOERSTE = 'Makker'


def bonus(sid):
    return spoergsmaal(("Hvad kræver Minorwood?", "What does Minorwood require?"),
        ("At minoren er klart aftalt", "That the minor is clearly agreed"),
        [("At modparten har meldt", "That the opponents have bid"), ("At spørgeren har alle esser", "That the asker holds all the aces")],
        ("4 i minoren spørger kun, når trumfen er aftalt.", "Four of the minor asks only when trumps are agreed."))


T = Traener('minorwood', FOERSTE, bonus, roller={'mw_kl': 'Åbner', 'mw_ru': 'Åbner'}, max_hp=19)
K, export_pool = T.K, T.export_pool
SITUATIONS, CLASSIFIERS = T.SITUATIONS, T.CLASSIFIERS
