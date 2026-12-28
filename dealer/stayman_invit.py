"""
Invit med 5-farve efter Stayman – træner bygget af regelfilen dealer/regler/stayman-invit.yaml (dealer/regeltraener.py).
"""
from .regeltraener import Traener, spoergsmaal

FOERSTE = 'Makker'


def bonus(sid):
    return spoergsmaal(("Må åbner passe 2♥ eller 2♠ her?", "May opener pass 2♥ or 2♠ here?"),
        ("Ja, det er en invit", "Yes, it is an invitation"),
        [("Nej, det er udgangskrav", "No, it is game forcing"), ("Nej, det er et relæ", "No, it is a relay")],
        ("2♥ og 2♠ viser 5 kort og 8–9 hp og er ikke krav.", "2♥ and 2♠ show five cards and 8–9 HCP and are not forcing."))


T = Traener('stayman-invit', FOERSTE, bonus)
K, export_pool = T.K, T.export_pool
SITUATIONS, CLASSIFIERS = T.SITUATIONS, T.CLASSIFIERS
