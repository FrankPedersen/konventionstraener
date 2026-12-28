"""
Strafpas og lurepas – træner bygget af regelfilen dealer/regler/strafpas.yaml (dealer/regeltraener.py).
"""
from .regeltraener import Traener, spoergsmaal


def bonus(sid):
    if sid.startswith('l_'):
        return spoergsmaal(
            ("Hvorfor passer svarer med lang og stærk farve i modpartens trumf?", "Why does responder pass with a long, strong holding in the opponents' suit?"),
            ("Åbner genåbner med dobling, og den passes til straf", "Opener reopens with a double, which is passed for penalty"),
            [("Fordi hånden er for svag til at melde", "Because the hand is too weak to bid"), ("Fordi pas er udgangskrav", "Because pass is game forcing")],
            ("Når der spilles negative doblinger, kan svarer ikke selv strafdoble.", "With negative doubles, responder cannot double for penalty directly."))
    return spoergsmaal(
        ("Hvad kræves for at passe makkers oplysningsdobling på 1-trinnet?", "What does it take to pass partner's takeout double at the one level?"),
        ("Mindst fem trumf med tre af de fem tophonnører", "At least five trumps with three of the top five honours"),
        [("Blot en svag hånd uden god farve", "Just a weak hand without a good suit"), ("Fire trumf og mindst 8 hp", "Four trumps and at least 8 HCP")],
        ("Med en svag hånd meldes den bedste farve. Pas betyder, at doblingen skal stå som straf.",
         "With a weak hand you bid your best suit. A pass means the double stands for penalty."))


T = Traener('strafpas', 'Makker', bonus)
for _sid in T.K.raekkefoelge:   # efter oplysningsdoblingen er det modparten, der har åbnet
    if _sid.startswith('p_'):
        T.foerste = 'Modstander'
        T.SITUATIONS[_sid]['auction'] = T.auction(_sid)
        T.foerste = 'Makker'
K, export_pool = T.K, T.export_pool
SITUATIONS, CLASSIFIERS = T.SITUATIONS, T.CLASSIFIERS
