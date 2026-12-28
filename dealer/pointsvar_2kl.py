"""
Pointsvar på 2♣ – træner bygget af regelfilen dealer/regler/pointsvar-2kl.yaml (dealer/regeltraener.py).
"""
from .regeltraener import Traener, spoergsmaal

FOERSTE = 'Makker'


def bonus(sid):
    return spoergsmaal(('Hvad viser 2♠ efter makkers 2♣?', "What does 2♠ show after partner's 2♣?"),
        ('7–9 hp', '7–9 HCP'),
        [('Lang sparfarve', 'A long spade suit'), ('0–3 hp', '0–3 HCP')],
        ('Svarene viser kun point, ikke farver.', 'The replies show points only, not suits.'))


T = Traener('pointsvar-2kl', FOERSTE, bonus)
K, export_pool = T.K, T.export_pool
SITUATIONS, CLASSIFIERS = T.SITUATIONS, T.CLASSIFIERS
