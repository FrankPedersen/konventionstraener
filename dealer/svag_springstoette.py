"""
Svag springstøtte – træner bygget af regelfilen dealer/regler/svag-springstoette.yaml (dealer/regeltraener.py).
"""
from .regeltraener import Traener, spoergsmaal

FOERSTE = 'Makker'


def bonus(sid):
    return spoergsmaal(("Hvad er formålet med den svage springstøtte?", "What is the point of the weak jump raise?"),
        ("At tage meldeplads fra modparten", "To take bidding space from the opponents"),
        [("At invitere til udgang", "To invite game"), ("At spørge efter kontroller", "To ask for controls")],
        ("En svag hånd med mange trumf spærrer.", "A weak hand with many trumps preempts."))


T = Traener('svag-springstoette', FOERSTE, bonus)
K, export_pool = T.K, T.export_pool
SITUATIONS, CLASSIFIERS = T.SITUATIONS, T.CLASSIFIERS
