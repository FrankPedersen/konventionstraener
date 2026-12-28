"""
Mixed raise – træner bygget af regelfilen dealer/regler/mixed-raise.yaml (dealer/regeltraener.py).
"""
from .regeltraener import Traener, spoergsmaal

FOERSTE = 'Modstander'


def bonus(sid):
    return spoergsmaal(("Hvad viser spring-overmeldingen på 3-trinnet?", "What does the jump cue bid at the three level show?"),
        ("Fire trumf og 7–9 hp", "Four trumps and 7–9 HCP"),
        [("10+ hp med tre trumf", "10+ HCP with three trumps"), ("En lang farve i fjendens farve", "A long suit in their suit")],
        ("Den ligger mellem den svage springstøtte og den stærke overmelding.", "It sits between the weak jump raise and the strong cue bid."))


T = Traener('mixed-raise', FOERSTE, bonus, roller={s: 'Svarer' for s in ('mr_1ru_1hj', 'mr_1kl_1sp', 'mr_1hj_1sp')}, max_hp=14)
K, export_pool = T.K, T.export_pool
SITUATIONS, CLASSIFIERS = T.SITUATIONS, T.CLASSIFIERS
