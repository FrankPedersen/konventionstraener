"""
Udspilsdirigerende dobling af kunstige meldinger – træner bygget af regelfilen
dealer/regler/udspilsdirigerende-dobling.yaml (dealer/regeltraener.py). Svaret er altid Dobl eller Pas.
"""
from .regeltraener import Traener, spoergsmaal

MELDING = {'u_stayman': ('2♣ (Stayman)', '♣'), 'u_overf_hj': ('2♦ (overføring til hjerter)', '♦'), 'u_overf_sp': ('2♥ (overføring til spar)', '♥'),
           'u_bw': ('5♦ (svar på Blackwood)', '♦'), 'u_cue': ('4♣ (kontrolmelding)', '♣')}
ENGELSK = {'u_stayman': '2♣ (Stayman)', 'u_overf_hj': '2♦ (transfer to hearts)', 'u_overf_sp': '2♥ (transfer to spades)',
           'u_bw': '5♦ (Blackwood reply)', 'u_cue': '4♣ (control bid)'}


def bonus(sid):
    m, s = MELDING[sid]
    return spoergsmaal(
        (f"Hvad beder dobling af {m} om?", f"What does a double of {ENGELSK[sid]} ask for?"),
        (f"Udspil i {s}", f"A {s} lead"),
        [("Straf: kontrakten skal spilles doblet", "Penalty: to play the contract doubled"), ("Melding i de umeldte farver", "Bidding the unbid suits")],
        ("Meldingen er kunstig, så doblingen peger på netop den farve. Modparten kan redoble, og spilføreren får også oplysningen.",
         "The bid is artificial, so the double points at that very suit. The opponents may redouble, and declarer learns it too."))


T = Traener('udspilsdirigerende-dobling', 'Modstander', bonus, roller={sid: 'Fjerde hånd' for sid in MELDING})
for _s in T.SITUATIONS.values():
    _s['calls'] = ['Pas', 'X']
    _s['allowX'] = True
K, export_pool = T.K, T.export_pool
SITUATIONS, CLASSIFIERS = T.SITUATIONS, T.CLASSIFIERS
