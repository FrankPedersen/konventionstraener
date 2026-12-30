"""
Blackwood – træner bygget af regelfilen dealer/regler/blackwood.yaml (dealer/regeltraener.py).
"""
from .regeltraener import Traener, spoergsmaal

FOERSTE = 'Makker'


def bonus(sid):
    return spoergsmaal(("Hvad viser 5NT efter svaret på 4NT?", "What does 5NT show after the reply to 4NT?"),
        ("At parret har alle fire esser", "That the partnership holds all four aces"),
        [("At spørgeren vil spille 5NT", "That the asker wants to play 5NT"), ("At der mangler et es", "That an ace is missing")],
        ("5NT spørger efter konger og siger samtidig, at parret har alle esser.", "5NT asks for kings and also says that the partnership holds all the aces."))


T = Traener('blackwood', FOERSTE, bonus, roller={'bw_es': 'Åbner', 'bw_konge': 'Åbner'}, max_hp=18)
K, export_pool = T.K, T.export_pool
SITUATIONS, CLASSIFIERS = T.SITUATIONS, T.CLASSIFIERS
