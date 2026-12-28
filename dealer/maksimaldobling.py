"""
Maksimaldobling – træner bygget af regelfilen dealer/regler/maksimaldobling.yaml (dealer/regeltraener.py).
"""
from .regeltraener import Traener, spoergsmaal


def bonus(sid):
    s = '♥' if sid == 'm_hj' else '♠'
    lav = '♦' if sid == 'm_hj' else '♥'
    return spoergsmaal(
        (f"Hvad betyder dobling efter 1{s} – (2♦) – 2{s} – (3♦)?" if s == '♠' else f"Hvad betyder 3{s} efter 1{s} – (2{lav}) – 2{s} – (3{lav})?",
         f"What does a double mean after 1{s} – (2♦) – 2{s} – (3♦)?" if s == '♠' else f"What does 3{s} mean after 1{s} – (2{lav}) – 2{s} – (3{lav})?"),
        ("Straf: der er plads til et udgangsforsøg i 3♥", "Penalty: there is room for a game try in 3♥") if s == '♠' else ("Konkurrence: ikke en invit", "Competitive: not an invitation"),
        [("Maksimaldobling: invit til udgang", "Maximal double: game invitation"), ("Negativ dobling", "Negative double")] if s == '♠' else
        [("Invit til udgang", "Game invitation"), ("Krav til udgang", "Forcing to game")],
        ("Doblingen er kun maksimal, når modparten har taget al plads. Over 3♦ er 3♥ ledig til et udgangsforsøg i spar-forløbet." if s == '♠' else
         "Når dobling er invitten, er 3 i jeres farve kun konkurrence.",
         "The double is only maximal when the opponents have taken all the room. Over 3♦, 3♥ is free for a game try in the spade auction." if s == '♠' else
         "When the double is the invitation, 3 of your suit is only competitive."))


T = Traener('maksimaldobling', 'Modstander', bonus, roller={'m_hj': 'Åbner', 'm_sp': 'Åbner'})
K, export_pool = T.K, T.export_pool
SITUATIONS, CLASSIFIERS = T.SITUATIONS, T.CLASSIFIERS
