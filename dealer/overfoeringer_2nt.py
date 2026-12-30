"""
Overføringer efter 2NT-genmelding – træner bygget af regelfilen dealer/regler/overfoeringer-2nt.yaml (dealer/regeltraener.py).
"""
from .regeltraener import Traener, spoergsmaal

FOERSTE = 'Makker'


def bonus(sid):
    return spoergsmaal(("Hvad viser 3♦ efter 1♣ – 1♥ – 2NT?", "What does 3♦ show after 1♣ – 1♥ – 2NT?"),
        ("En femfarve i hjerter", "A five-card heart suit"),
        [("En femfarve i ruder", "A five-card diamond suit"), ("Ingen interesse i udgang", "No interest in game")],
        ("Meldingen er en overføring til hjerter, så åbner bliver spilfører.", "The bid is a transfer to hearts, so opener becomes declarer."))


T = Traener('overfoeringer-2nt', FOERSTE, bonus, roller={'on_hjerter': 'Svarer', 'on_spar': 'Svarer', 'on_aabner_h': 'Åbner', 'on_aabner_s': 'Åbner'}, max_hp=19)
K, export_pool = T.K, T.export_pool
SITUATIONS, CLASSIFIERS = T.SITUATIONS, T.CLASSIFIERS
