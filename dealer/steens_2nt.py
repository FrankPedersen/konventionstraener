"""
Steens 2NT (klassisk) – træner bygget af regelfilen dealer/regler/steens-2nt.yaml (dealer/regeltraener.py).
"""
from .regeltraener import Traener, spoergsmaal

FOERSTE = 'Makker'


def bonus(sid):
    if sid.startswith('st_aabn'):
        return spoergsmaal(("Hvad går forud hos åbner?", "What comes first for opener?"),
            ("En kortfarve, uanset styrke", "Shortness, whatever the strength"),
            [("Styrken i tre trin", "Strength in three steps"), ("En god sidefarve", "A good side suit")],
            ("Med singleton eller renonce vises den altid. Kun ellers meldes efter styrke.", "A singleton or void is always shown. Only otherwise is strength shown."))
    return spoergsmaal(("Hvad viser 3♣ efter Steens 2NT?", "What does 3♣ show after Steens 2NT?"),
        ("Ingen kortfarve og tillæg", "No shortness and extras"),
        [("Kortfarve i klør", "Shortness in clubs"), ("Minimum uden kortfarve", "A minimum with no shortness")],
        ("3♣ viser 15+ uden kortfarve. 3NT viser minimum.", "3♣ shows 15+ with no shortness. 3NT shows a minimum."))


T = Traener('steens-2nt', FOERSTE, bonus, roller={'st_aabn_1hj': 'Åbner', 'st_aabn_1sp': 'Åbner'}, max_hp=21)
K, export_pool = T.K, T.export_pool
SITUATIONS, CLASSIFIERS = T.SITUATIONS, T.CLASSIFIERS
