"""
Texas Transfer – træner bygget af Franks regelfil dealer/regler/texas.yaml (se dealer/svar1nt.py). Ret reglerne i regelfilen og kør `python build_pools.py texas`.
"""
from .core import build_pool
from .svar1nt import byg, spoergsmaal as S

ROLLER = {'svarer_over_1nt_texas': 'Svarer', 'aabner_efter_texas_4ru': 'Åbner', 'aabner_efter_texas_4hj': 'Åbner'}

BONUS = {
    'svarer_over_1nt_texas': S(
        ("Hvad viser 4♦ over makkers 1NT?", "What does 4♦ show over partner's 1NT?"),
        ("Texas Transfer: 6+ hjerter og 10–14 hp – makker melder 4♥", "Texas Transfer: 6+ hearts and 10–14 HCP – partner bids 4♥"),
        [("Naturligt: 6+ ruder og udgangsværdier", "Natural: 6+ diamonds and game values"),
         ("Splinter: kort i ruder med fit i en major", "Splinter: a short diamond suit with a major-suit fit")],
        ("4♦ og 4♥ er Texas Transfer: 6+ i major og direkte udgang uden sleminteresse (10–14 hp). Med 15+ hp overføres først med 2♦/2♥.",
         "4♦ and 4♥ are Texas Transfers: 6+ in a major and straight to game without slam interest (10–14 HCP). With 15+ HCP, transfer first with 2♦/2♥.")),
    'aabner_efter_texas_4ru': S(
        ("Hvad viser makkers 4♦?", "What does partner's 4♦ show?"),
        ("Texas Transfer: 6+ hjerter, direkte udgang – du melder 4♥", "Texas Transfer: 6+ hearts, straight to game – you bid 4♥"),
        [("Naturligt: 6+ ruder", "Natural: 6+ diamonds"), ("Spørger efter dine esser", "Asks for your aces")],
        ("Texas Transfer beder åbner melde 4♥, så åbner bliver spilfører.", "A Texas Transfer asks opener to bid 4♥, so opener becomes declarer.")),
    'aabner_efter_texas_4hj': S(
        ("Hvad viser makkers 4♥?", "What does partner's 4♥ show?"),
        ("Texas Transfer: 6+ spar, direkte udgang – du melder 4♠", "Texas Transfer: 6+ spades, straight to game – you bid 4♠"),
        [("Naturligt: 6+ hjerter, du passer", "Natural: 6+ hearts, you pass"), ("Spørger efter dine esser", "Asks for your aces")],
        ("Texas Transfer beder åbner melde 4♠, så åbner bliver spilfører.", "A Texas Transfer asks opener to bid 4♠, so opener becomes declarer.")),
}

K, SITUATIONS, CLASSIFIERS, SAMPLERS, PER = byg('texas.yaml', ROLLER, BONUS, ingen_major=())
# Ingen døde regler: tools/tjek_texas.py --huller kontrollerer det.
DOEDE = set()


def export_pool(path):
    return build_pool(path, SITUATIONS, CLASSIFIERS, SAMPLERS, PER)
