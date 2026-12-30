"""
Smolen – træner bygget af Franks regelfil dealer/regler/smolen.yaml (se dealer/svar1nt.py). Ret reglerne i regelfilen og kør `python build_pools.py smolen`.
"""
from .core import build_pool
from .svar1nt import byg, spoergsmaal as S

ROLLER = {'svarer_over_1nt_smolen': 'Svarer', 'aabner_efter_stayman_smolen': 'Åbner', 'svarer_smolen_efter_2ru': 'Svarer',
          'aabner_efter_smolen_3hj': 'Åbner', 'aabner_efter_smolen_3sp': 'Åbner'}

BONUS = {
    'svarer_over_1nt_smolen': S(
        ("Hvorfor melder du Stayman med 5-4 i major og 10+ hp?", "Why do you bid Stayman with 5-4 in the majors and 10+ HCP?"),
        ("For at finde et major-fit og forberede Smolen, hvis åbner ikke har en 4-farve", "To find a major-suit fit and prepare Smolen if opener has no four-card major"),
        [("Fordi 2♣ er en overføring til klør", "Because 2♣ is a transfer to clubs"), ("For at vise en svag hånd", "To show a weak hand")],
        ("Med 5-4 i major og udgangsværdier starter svarer med 2♣: finder åbner en major, er fittet fundet; svarer åbner 2♦, springer svarer i den korte major (Smolen).",
         "With 5-4 in the majors and game values, responder starts with 2♣: if opener shows a major the fit is found; if opener answers 2♦, responder jumps in the shorter major (Smolen).")),
    'aabner_efter_stayman_smolen': S(
        ("Hvad spørger makkers 2♣ om?", "What does partner's 2♣ ask?"),
        ("Om du har en 4-farve i major", "Whether you have a four-card major"),
        [("Om du har en 5-farve i minor", "Whether you have a five-card minor"),
         ("Om du har minimum eller maksimum", "Whether you have a minimum or a maximum")],
        ("2♣ er Stayman. Åbner melder 2♥ eller 2♠ med en major (med begge: hjerter først) og 2♦ uden; 2♦ åbner for Smolen.",
         "2♣ is Stayman. Opener bids 2♥ or 2♠ with a major (with both: hearts first) and 2♦ without; 2♦ opens the door for Smolen.")),
    'svarer_smolen_efter_2ru': S(
        ("Hvad viser åbners 2♦ over Stayman?", "What does opener's 2♦ show over Stayman?"),
        ("Ingen 4-farve i major", "No four-card major"),
        [("4 ruder", "Four diamonds"), ("Minimum uden 4-farve i major – svarer må passe", "A minimum without a four-card major – responder may pass")],
        ("2♦ er det kunstige svar uden 4-farve i major. Svarer kan nu melde Smolen med 5-4 i major og udgangskrav.",
         "2♦ is the artificial answer without a four-card major. Responder can now bid Smolen with 5-4 in the majors and game-forcing values.")),
    'aabner_efter_smolen_3hj': S(
        ("Hvad viser makkers 3♥ efter 1NT – 2♣ – 2♦?", "What does partner's 3♥ show after 1NT – 2♣ – 2♦?"),
        ("Smolen: 5+ spar og 4 hjerter, udgangskrav", "Smolen: 5+ spades and 4 hearts, game forcing"),
        [("5 hjerter og 4 spar", "Five hearts and four spades"), ("Naturligt: 6+ hjerter, invit", "Natural: 6+ hearts, invitational")],
        ("Smolen springer i den korte major: 3♥ viser 5 spar og 4 hjerter, så åbner kan vælge 4♠ med 3 spar.",
         "Smolen jumps in the shorter major: 3♥ shows 5 spades and 4 hearts, so opener can choose 4♠ with three spades.")),
    'aabner_efter_smolen_3sp': S(
        ("Hvad viser makkers 3♠ efter 1NT – 2♣ – 2♦?", "What does partner's 3♠ show after 1NT – 2♣ – 2♦?"),
        ("Smolen: 5+ hjerter og 4 spar, udgangskrav", "Smolen: 5+ hearts and 4 spades, game forcing"),
        [("5 spar og 4 hjerter", "Five spades and four hearts"), ("Naturligt: 6+ spar, invit", "Natural: 6+ spades, invitational")],
        ("Smolen springer i den korte major: 3♠ viser 5 hjerter og 4 spar, så åbner kan vælge 4♥ med 3 hjerter.",
         "Smolen jumps in the shorter major: 3♠ shows 5 hearts and 4 spades, so opener can choose 4♥ with three hearts.")),
}

K, SITUATIONS, CLASSIFIERS, SAMPLERS, PER = byg('smolen.yaml', ROLLER, BONUS, ingen_major=('aabner_efter_smolen_3hj', 'aabner_efter_smolen_3sp'))
# Ingen døde regler: tools/tjek_smolen.py --huller kontrollerer det.
DOEDE = set()


def export_pool(path):
    return build_pool(path, SITUATIONS, CLASSIFIERS, SAMPLERS, PER)
