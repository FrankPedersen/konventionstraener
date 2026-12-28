"""
Garbage Stayman – træner bygget af regelfilen dealer/regler/garbage-stayman.yaml (dealer/regeltraener.py).
"""
from .regeltraener import Traener, spoergsmaal

FOERSTE = 'Makker'


def bonus(sid):
    return spoergsmaal(('Hvad gør svarer efter åbners svar på garbage Stayman?', "What does responder do after opener's reply to garbage Stayman?"),
        ('Passer', 'Passes'),
        [('Melder 2NT', 'Bids 2NT'), ('Melder 3NT', 'Bids 3NT')],
        ('Hånden er svag og kan spille i ethvert af svarene.', 'The hand is weak and can play any of the replies.'))


T = Traener('garbage-stayman', FOERSTE, bonus)
K, export_pool = T.K, T.export_pool
SITUATIONS, CLASSIFIERS = T.SITUATIONS, T.CLASSIFIERS
