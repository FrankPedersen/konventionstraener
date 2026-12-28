"""
Svar på 2NT – træner bygget af regelfilen dealer/regler/svar-2nt.yaml (dealer/regeltraener.py).
"""
from .regeltraener import Traener, spoergsmaal

FOERSTE = 'Makker'


def bonus(sid):
    if sid == 's2_aabn':
        return spoergsmaal(("Hvad spørger makkers 3♣ om?", "What does partner's 3♣ ask?"),
            ("Om du har en 4-farve i major", "Whether you have a four-card major"),
            [("Om du har maksimum", "Whether you have a maximum"), ("Hvor mange esser du har", "How many aces you have")],
            ("3♣ er Stayman over 2NT.", "3♣ is Stayman over 2NT."))
    return spoergsmaal(("Hvor stærk er makkers 2NT?", "How strong is partner's 2NT?"),
        ("20–21 hp, jævn", "20–21 HCP, balanced"),
        [("15–17 hp, jævn", "15–17 HCP, balanced"), ("Svag med lang klør", "Weak with long clubs")],
        ("2NT er her en stærk, jævn åbning.", "Here 2NT is a strong balanced opening."))


T = Traener('svar-2nt', FOERSTE, bonus, roller={'s2_aabn': 'Åbner'}, max_hp=21)
K, export_pool = T.K, T.export_pool
SITUATIONS, CLASSIFIERS = T.SITUATIONS, T.CLASSIFIERS
