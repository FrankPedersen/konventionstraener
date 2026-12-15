"""Invariantstest for 2♣ med kontrolsvar: fire konsistente hænder i 1.000 spil.

Kør: python3 -m pytest tests/test_kontrolsvar_invarianter.py
Pr. spil: kontrollerne (es = 2, konge = 1) på de fire hænder summerer til præcis 12, og ingen melding i
meldeforløbet lover flere kontroller, end den hånd faktisk har (makkers 2♦/2♥/2♠ i meldeforløbet og
svarerens egen facit-melding i svar_1).
"""
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from dealer import kontrolsvar as k
from dealer.core import SUITS

ANTAL = 1000


def _spil(antal=ANTAL, seed=20261215):
    random.seed(seed)
    rng = random.Random(seed)
    situationer = list(k.SAMPLERS)
    out = []
    while len(out) < antal:
        sit = situationer[len(out) % len(situationer)]
        call = rng.choice(list(k.SAMPLERS[sit]))
        r = k.SAMPLERS[sit][call]()
        if not r:
            continue
        hand, hp, sp = r
        res = k.CLASSIFIERS[sit](hand, hp)
        if not res:
            continue
        entry = {"situation": sit, "hand": hand, "correct": res[0]}
        hands = k.deal_consistent(entry, rng)
        assert hands, f"kunne ikke dele konsistent: {sit} {res[0]}"
        out.append((entry, hands))
    return out


def test_summen_af_kontroller_er_12():
    for entry, hands in _spil():
        assert sum(k.controls(h) for h in hands.values()) == 12, entry


def test_ingen_melding_lover_for_mange_kontroller():
    for entry, hands in _spil():
        sit, call = entry["situation"], entry["correct"]
        lo_hi = k.claimed_controls(sit, call)
        if lo_hi:
            c = k.controls(hands["Makker"])
            assert lo_hi[0] <= c <= lo_hi[1], (entry, c)
            # åbner kan højst have resten af de 12
            assert k.controls(hands["Dig"]) <= 12 - lo_hi[0], entry
        own = k.own_claim(sit, call)
        if own:
            assert own[0] <= k.controls(hands["Dig"]) <= own[1], entry


def test_aabner_pulje_har_ikke_umulige_kontroller():
    """Åbners hånd i de tre aabner_*-situationer: kontroller + makkers lovede minimum højst 12."""
    for entry, _ in _spil():
        sit = entry["situation"]
        if sit in k.PARTNER_CALL:
            lo = k.PARTNER_CTRL[k.PARTNER_CALL[sit]][0]
            assert k.controls(entry["hand"]) + lo <= 12, entry
