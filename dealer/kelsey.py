"""
Kelsey – træner bygget af regelfilen dealer/regler/kelsey.yaml (dealer/regeltraener.py).
"""
from .regeltraener import Traener, spoergsmaal

FOERSTE = 'Modstander'


def bonus(sid):
    return spoergsmaal(('Hvilke farver kan være korte efter 2♣?', 'Which suits may be short after 2♣?'),
        ('Ruder eller hjerter', 'Diamonds or hearts'),
        [('Klør eller spar', 'Clubs or spades'), ('Begge majorfarver', 'Both majors')],
        ('2♣ viser korthed i ruder eller hjerter, 2♦ i klør eller spar.', '2♣ shows shortness in diamonds or hearts, 2♦ in clubs or spades.'))


T = Traener('kelsey', FOERSTE, bonus)
K, export_pool = T.K, T.export_pool
SITUATIONS, CLASSIFIERS = T.SITUATIONS, T.CLASSIFIERS
