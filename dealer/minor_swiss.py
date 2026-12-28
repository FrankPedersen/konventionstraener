"""
Minor Swiss – træner bygget af regelfilen dealer/regler/minor-swiss.yaml (dealer/regeltraener.py).
"""
from .regeltraener import Traener, spoergsmaal

FOERSTE = 'Makker'


def bonus(sid):
    m = '♣' if sid == 'ms_1kl' else '♦'
    return spoergsmaal(
        (f"Hvad viser 3♥ efter 1{m}?", f"What does 3♥ show after 1{m}?"),
        (f"Mindst fem {m}, 13+ hp og singleton eller renonce i ♥", f"At least five {m}, 13+ HCP and a singleton or void in ♥"),
        [("En lang hjerterfarve og en svag hånd", "A long heart suit and a weak hand"), ("Mindst fire hjerter og invit", "At least four hearts, invitational")],
        ("Den meldte farve er den korte. Åbner kan stadig melde 3NT som stop eller gå mod slem.", "The suit named is the short one. Opener can still sign off in 3NT or move towards slam."))


T = Traener('minor-swiss', FOERSTE, bonus)
K, export_pool = T.K, T.export_pool
SITUATIONS, CLASSIFIERS = T.SITUATIONS, T.CLASSIFIERS
