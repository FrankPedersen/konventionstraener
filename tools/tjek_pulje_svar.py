#!/usr/bin/env python3
"""Hvert facit i puljerne til traener.html skal kunne vælges med en knap (samme regler som buildQuestion)."""
import collections, glob, json, os, sys

os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
STRAINS = ['♣', '♦', '♥', '♠', 'NT']
# Kendt fejl i indholdet, som venter på kilden: 2♥ efter svarers 2♠ er ikke en lovlig melding.
KENDT = {('marionet-stayman-dk', 'aabner_efter_2sp', '2♥')}


def rang(c):
    return int(c[0]) * 5 + STRAINS.index(c[1:]) if c[:1].isdigit() and c[1:] in STRAINS else None


def knap(c):
    return 'X' if c == 'Dobl' else c


fejl = collections.Counter()
for fil in sorted(glob.glob('pools/*.json')):
    pid = os.path.basename(fil)[:-5]
    pulje = json.load(open(fil, encoding='utf-8'))
    if 'correct' not in (pulje.get('hands') or [{}])[0]:
        continue  # markeringstrænernes puljer har deres eget format
    for h in pulje['hands']:
        s = pulje['situations'][h['situation']]
        lavest = max([rang(c) for _, c in s['auction'] if rang(c) is not None] or [0]) + 1
        calls = [knap(c) for c in s['calls']]
        for facit in [h['correct']] + [h[p]['correct'] for p in ('grund', 'klub', 'turnering') if h.get(p)]:
            c = knap(facit)
            ok = (c == 'Pas' or (c == 'X' and (s.get('allowX') or 'X' in calls or knap(h['correct']) == 'X'))
                  or (c == 'XX' and s.get('allowXX')) or (rang(c) is not None and rang(c) >= lavest))
            if not ok and (pid, h['situation'], facit) not in KENDT:
                fejl[(pid, h['situation'], facit)] += 1
for (pid, sid, facit), n in sorted(fejl.items()):
    print(f'{pid} {sid}: facit {facit} har ingen knap ({n} hænder)')
print(f'{sum(fejl.values())} hænder uden knap' if fejl else 'i orden')
sys.exit(1 if fejl else 0)
