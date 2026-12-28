"""
DOPI og ROPI – træner bygget af regelfilen dealer/regler/dopi-ropi.yaml (dealer/regeltraener.py).
"""
from .regeltraener import Traener, spoergsmaal

FOERSTE = 'Makker'


def bonus(sid):
    if sid == 'rp_dbl':
        return spoergsmaal(("Hvad hedder aftalen, når modparten dobler 4NT?", "What is the agreement called when they double 4NT?"),
            ("ROPI", "ROPI"), [("DOPI", "DOPI"), ("DEPO", "DEPO")],
            ("ROPI: redobling er første trin og pas andet trin.", "ROPI: redouble is the first step and pass the second."))
    return spoergsmaal(("Hvad viser pas efter modpartens indmelding over 4NT?", "What does a pass show after they bid over 4NT?"),
        ("1 eller 4 nøglekort", "1 or 4 key cards"),
        [("Ingen nøglekort", "No key cards"), ("At man ikke vil svare", "No wish to answer")],
        ("I DOPI er dobling første trin og pas andet trin.", "In DOPI double is the first step and pass the second."))


T = Traener('dopi-ropi', FOERSTE, bonus)
K, export_pool = T.K, T.export_pool
SITUATIONS, CLASSIFIERS = T.SITUATIONS, T.CLASSIFIERS
