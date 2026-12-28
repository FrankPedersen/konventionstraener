"""
Straf eller oplysende? – en træner uden hænder: et meldeforløb vises, og svaret er, hvilken slags makkers dobling er
(traener.html, situationer med `valg`). Kun forløb, hvor de læste kilder og sitets aftaler ikke strider mod hinanden
(specen "de manglende doblinger", afsnit D). Den sidste melding er altid makkers dobling.
"""
from .core import export, tx

VALG = ['Straf', 'Oplysende']
ROLLER = ['Makker', 'Modstander', 'Dig', 'Modstander']


def rolle(i, n):
    return ROLLER[(i - (n - 1)) % 4]


FIT = ("Vores side har allerede fundet trumffarven, og der er plads til andet: doblingen er straf.",
       "Our side has already found the trump suit and there is room for other bids: the double is for penalty.")
SANS = ("Modparten har meldt 1NT ind og vist en afgrænset hånd: doblingen er straf.",
        "The opponents have overcalled 1NT, showing a limited hand: the double is for penalty.")
TIDLIG = ("Tidlig dobling på lavt niveau, og vi har ikke fundet fit: doblingen er oplysende.",
          "An early low-level double and no fit found yet: the double is for takeout.")
STOETTET = ("Modparten har meldt og støttet hinanden, og vi har ikke fundet fit: doblingen er oplysende.",
            "The opponents have bid and raised, and we have found no fit: the double is for takeout.")

FORLOEB = [
    ('s_fit_1sp', '1♠ Pas 2♠ 3♣ X', 'Straf', FIT),
    ('s_fit_1hj', '1♥ Pas 2♥ 2♠ X', 'Straf', FIT),
    ('s_fit_inv', '1♠ Pas 3♠ 4♣ X', 'Straf', FIT),
    ('s_fit_game', '1♥ Pas 4♥ 4♠ X', 'Straf', FIT),
    ('s_sans_hj', '1♥ 1NT X', 'Straf', SANS),
    ('s_sans_sp', '1♠ 1NT X', 'Straf', SANS),
    ('s_sans_flugt', '1♥ 1NT X 2♣ X', 'Straf', ("Vi har allerede doblet for at vise styrke: når modparten flygter, er den næste dobling straf.",
                                                "We have already doubled to show strength: when they run, the next double is for penalty.")),
    ('s_redobl', '1♥ X XX 1♠ X', 'Straf', ("Efter vores redobling har vi flertallet af pointene: doblingen er straf.",
                                          "After our redouble we hold most of the points: the double is for penalty.")),
    ('s_strafpas', '1♥ X Pas Pas 1♠ X', 'Straf', ("Vi har allerede passet en dobling til straf: når modparten flygter, er doblingen straf.",
                                                "We have already passed a double for penalty: when they run, the double is for penalty.")),
    ('o_direkte', '1♦ X', 'Oplysende', TIDLIG),
    ('o_stoettet', '1♥ Pas 2♥ X', 'Oplysende', STOETTET),
    ('o_balance', '1♥ Pas 2♥ Pas Pas X', 'Oplysende', STOETTET),
    ('o_genaabn', '1♠ Pas Pas X', 'Oplysende', ("Genåbning efter to passer: doblingen er oplysende og må være lettere.",
                                               "Balancing after two passes: the double is for takeout and may be lighter.")),
    ('o_negativ', '1♣ 1♠ X', 'Oplysende', ("Negativ dobling efter makkers åbning og en indmelding: den er oplysende.",
                                          "A negative double after partner's opening and an overcall: it is for takeout.")),
    ('o_stoettet_ru', '1♦ Pas 2♦ X', 'Oplysende', STOETTET),
    ('o_responsiv', '1♣ 1♥ 2♣ X', 'Oplysende', ("Responsiv dobling: modparten har støttet, og doblingen viser de to andre farver.",
                                               "A responsive double: they have raised, and the double shows the other two suits.")),
    ('o_responsiv_x', '1♠ X 2♠ X', 'Oplysende', ("Responsiv dobling efter makkers oplysningsdobling og modpartens støtte.",
                                               "A responsive double after partner's takeout double and their raise.")),
    ('o_genaabn_aab', '1♦ 1♠ Pas Pas X', 'Oplysende', ("Åbner genåbner: svarer kan sidde med lurepas, men doblingen i sig selv er oplysende.",
                                                     "Opener reopens: responder may be trap passing, but the double itself is for takeout.")),
]


def situation(forloeb):
    calls = forloeb.split()
    return {"rolle": "", "auction": [[rolle(i, len(calls)), c] for i, c in enumerate(calls)], "valg": VALG, "calls": VALG}


def export_pool(path):
    situations = {sid: situation(f) for sid, f, _, _ in FORLOEB}
    hands = [{"situation": sid, "correct": svar, "why": tx(*hvorfor)} for sid, _, svar, hvorfor in FORLOEB]
    return export(path, situations, hands)
