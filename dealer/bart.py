"""
BART – træner bygget af regelfilen dealer/regler/bart.yaml (dealer/regeltraener.py).
"""
from .regeltraener import Traener, spoergsmaal

FOERSTE = 'Makker'


def bonus(sid):
    if sid == 'b_svar':
        return spoergsmaal(
            ("Hvad siger 2♦ efter 1♠ – 1NT – 2♣?", "What does 2♦ say after 1♠ – 1NT – 2♣?"),
            ("Det er kunstigt: svarer har en hånd, der vil høre mere", "It is artificial: responder wants to hear more"),
            [("Naturlig: lang ruderfarve til at spille", "Natural: a long diamond suit to play"), ("Udgangskrav med spar", "Game forcing with spades")],
            ("2♦ samler de hænder, der ikke kan meldes direkte, fx fem hjerter og to spar.", "2♦ collects the hands that cannot be bid directly, such as five hearts and two spades."))
    return spoergsmaal(
        ("Hvad viser åbners 2♠ efter 2♦?", "What does opener's 2♠ show after 2♦?"),
        ("Minimum uden hjertertolerance", "A minimum with no heart tolerance"),
        [("Seks spar og tillægsstyrke", "Six spades and extra strength"), ("Mindst to hjerter", "At least two hearts")],
        ("Med mindst to hjerter melder åbner 2♥, så parret kan spille dér, hvis svarer har fem.", "With at least two hearts opener bids 2♥, so the pair can play there if responder has five."))


T = Traener('bart', FOERSTE, bonus, roller={'b_aabner': 'Åbner'}, max_hp=19)
K, export_pool = T.K, T.export_pool
SITUATIONS, CLASSIFIERS = T.SITUATIONS, T.CLASSIFIERS
