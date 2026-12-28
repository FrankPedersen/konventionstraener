"""
Steens 2NT (hp-udgaven) – træner bygget af regelfilen dealer/regler/steens-2nt.yaml (dealer/regeltraener.py).
"""
from .regeltraener import Traener, spoergsmaal

FOERSTE = 'Makker'


def bonus(sid):
    if sid.startswith('st_aabn'):
        return spoergsmaal(("Hvad viser 4♣ efter Steens 2NT?", "What does 4♣ show after Steens 2NT?"),
            ("Renonce i klør", "A void in clubs"),
            [("Naturlig klørfarve", "A natural club suit"), ("Esspørgsmål", "Asking for aces")],
            ("4♣ og 4♦ viser renonce i den meldte farve.", "4♣ and 4♦ show a void in the suit bid."))
    return spoergsmaal(("Hvad svarer åbner med 16–18 hp uden kortfarve?", "What does opener answer with 16–18 HCP and no shortness?"),
        ("3♦", "3♦"), [("3♣", "3♣"), ("3♥", "3♥")],
        ("3♣ viser 12–15 hp, 3♦ 16–18 hp og 3♥ 19–21 hp.", "3♣ shows 12–15 HCP, 3♦ 16–18 and 3♥ 19–21."))


T = Traener('steens-2nt', FOERSTE, bonus, roller={'st_aabn_1hj': 'Åbner', 'st_aabn_1sp': 'Åbner'}, max_hp=21)
K, export_pool = T.K, T.export_pool
SITUATIONS, CLASSIFIERS = T.SITUATIONS, T.CLASSIFIERS
