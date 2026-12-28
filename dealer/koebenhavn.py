"""
København-konventionen – træner bygget af regelfilen dealer/regler/koebenhavn.yaml (dealer/regeltraener.py).
"""
from .regeltraener import Traener, spoergsmaal

FOERSTE = 'Modstander'


def bonus(sid):
    return spoergsmaal(('Hvad viser 2NT, når modparten har meldt to farver?', 'What does 2NT show when the opponents have bid two suits?'),
        ('De to umeldte farver', 'The two unbid suits'),
        [('20–21 hp jævn', '20–21 HCP balanced'), ('Støtte til makker', 'A raise of partner')],
        ('Med to meldte farver viser 2NT de to andre. 3♣ og 3♦ er naturlige.', 'With two suits bid, 2NT shows the other two. 3♣ and 3♦ are natural.'))


T = Traener('koebenhavn', FOERSTE, bonus)
K, export_pool = T.K, T.export_pool
SITUATIONS, CLASSIFIERS = T.SITUATIONS, T.CLASSIFIERS
