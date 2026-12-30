"""
USP (transfersvar i defensiven) – træner bygget af regelfilen dealer/regler/usp.yaml (dealer/regeltraener.py).
"""
from .regeltraener import Traener, spoergsmaal

FOERSTE = 'Modstander'


def bonus(sid):
    fj, ind = {'u_1kl_1sp': ('♣', '♠'), 'u_1ru_1sp': ('♦', '♠'), 'u_1kl_1hj': ('♣', '♥')}[sid]
    top = '2♦' if ind == '♥' else '2♥'
    return spoergsmaal(
        (f"Hvad viser {top} efter (1{fj}) – 1{ind} – (Pas)?", f"What does {top} show after (1{fj}) – 1{ind} – (Pass)?"),
        (f"Overføring til {ind}: mindst invit med trekorts støtte", f"Transfer to {ind}: at least invitational with three-card support"),
        [(f"Naturlig: mindst fem kort i {top[1]}", f"Natural: at least five cards in {top[1]}"), (f"Simpel støtte til {ind}", f"A simple raise of {ind}")],
        (f"Overføring til makkers farve viser den gode støtte; 2{ind} direkte er 6–9 hp.", f"The transfer to partner's suit shows the good raise; a direct 2{ind} is 6–9 HCP."))


T = Traener('usp', FOERSTE, bonus)
K, export_pool = T.K, T.export_pool
SITUATIONS, CLASSIFIERS = T.SITUATIONS, T.CLASSIFIERS
