"""
Ostot (transfer efter modpartens oplysningsdobling) – træner bygget af regelfilen dealer/regler/ostot.yaml (dealer/regeltraener.py).
"""
from .regeltraener import Traener, spoergsmaal

FOERSTE = 'Makker'


def bonus(sid):
    s = '♥' if sid == 'o_1hj' else '♠'
    top = '2♦' if sid == 'o_1hj' else '2♥'
    return spoergsmaal(
        (f"Hvad viser {top} efter 1{s} – X?", f"What does {top} show after 1{s} – X?"),
        (f"Overføring til {s}: trekorts støtte og 8–10 hp", f"Transfer to {s}: three-card support and 8–10 HCP"),
        [(f"Naturlig: mindst fem kort i {top[1]}", f"Natural: at least five cards in {top[1]}"), (f"Svag støtte til {s}", f"A weak raise of {s}")],
        (f"Fra 1NT til farven under åbningsfarven er alle meldinger overføringer. Den øverste overføring går til makkers farve og er bedre end 2{s}.", f"From 1NT up to the suit below opener's suit every call is a transfer. The highest one shows partner's suit and is stronger than 2{s}."))


T = Traener('ostot', FOERSTE, bonus)
K, export_pool = T.K, T.export_pool
SITUATIONS, CLASSIFIERS = T.SITUATIONS, T.CLASSIFIERS
