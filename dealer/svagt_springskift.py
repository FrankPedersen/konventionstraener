"""
Svagt springskift – træner bygget af regelfilen dealer/regler/svagt-springskift.yaml (dealer/regeltraener.py).
"""
from .regeltraener import Traener, spoergsmaal

FOERSTE = 'Makker'


def bonus(sid):
    return spoergsmaal(("Hvad viser et spring i ny farve, når modparten passer?", "What does a jump in a new suit show when the opponents pass?"),
        ("Lang farve og en svag hånd", "A long suit and a weak hand"),
        [("Sleminteresse med god farve", "Slam interest with a good suit"), ("Støtte til åbners farve", "A raise of opener's suit")],
        ("Med svagt springskift er springet spærrende.", "With weak jump shifts the jump is preemptive."))


T = Traener('svagt-springskift', FOERSTE, bonus)
K, export_pool = T.K, T.export_pool
SITUATIONS, CLASSIFIERS = T.SITUATIONS, T.CLASSIFIERS
