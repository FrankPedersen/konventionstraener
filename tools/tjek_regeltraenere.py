"""
Accepttest for trænerne bygget med dealer/regeltraener.py (Ostot, USP, Minor Swiss, gående minor, spær med relæ, svag springstøtte, svagt springskift, Steens 2NT).

    python3 tools/tjek_regeltraenere.py          # 200.000 tilfældige hænder pr. situation: 0 huller, 0 overlap, 0 døde regler,
                                                 # og hver hånd i puljen giver det svar, reglerne giver
"""
import importlib
import json
import os
import sys

ROD = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROD)
from dealer import regelmotor as R  # noqa: E402
from dealer.brozel import kald  # noqa: E402

TRAENERE = {'ostot': 'ostot', 'usp': 'usp', 'minor-swiss': 'minor_swiss',
            'gaaende-minor': 'gaaende_minor', 'spaer-relae': 'spaer_relae', 'svag-springstoette': 'svag_springstoette', 'svagt-springskift': 'svagt_springskift', 'steens-2nt': 'steens_2nt', 'stenberg-2nt': 'stenberg_2nt',
            'koebenhavn': 'koebenhavn', 'garbage-stayman': 'garbage_stayman', 'kelsey': 'kelsey', 'pointsvar-2kl': 'pointsvar_2kl',
            'maksimaldobling': 'maksimaldobling', 'strafpas': 'strafpas', 'udspilsdirigerende-dobling': 'udspilsdirigerende_dobling',
            'svar-2nt': 'svar_2nt', 'dopi-ropi': 'dopi_ropi', 'stayman-invit': 'stayman_invit',
            'minorwood': 'minorwood', 'mixed-raise': 'mixed_raise', 'walsh': 'walsh', 'bart': 'bart', 'blackwood': 'blackwood',
            'transfer-walsh': 'transfer_walsh', 'overfoeringer-2nt': 'overfoeringer_2nt'}
fejl = []
liste = {k['id']: k for k in json.load(open(os.path.join(ROD, 'data', 'konventioner.json'), encoding='utf-8'))}

for cid, modul in TRAENERE.items():
    K = importlib.import_module('dealer.' + modul).K
    for sid in K.raekkefoelge:
        r = R.huljaeger(K, sid, antal=200000)
        regler = K.situationer[sid]['regler']
        doede = [x['melding'] for i, x in enumerate(regler) if i not in r['dækning']]
        print(f"{cid} {sid}: {r['n']} hænder, {r['hul_i_alt']} huller, {r['overlap']} overlap, døde {doede}")
        if r['hul_i_alt'] or r['overlap'] or doede:
            fejl.append(f'{cid} {sid}: huller, overlap eller døde regler')
    pulje = json.load(open(os.path.join(ROD, 'pools', f'{cid}.json'), encoding='utf-8'))
    set_ = set()
    for i, h in enumerate(pulje['hands']):
        sid, m = h['situation'], R.Haand(h['hand'])
        kort = [(s, x) for s in h['hand'] for x in h['hand'][s]]
        svar = kald(K.svar(sid, m)[0])
        if len(kort) != 13 or len(set(kort)) != 13 or m.hp != h['hp'] or svar != h['correct'] or h['correct'] not in pulje['situations'][sid]['calls']:
            fejl.append(f'{cid} hånd {i}: passer ikke til reglerne')
        set_.add((sid, h['correct']))
    for sid, s in K.situationer.items():
        for r_ in s['regler']:
            if (sid, kald(r_['melding'])) not in set_:
                fejl.append(f"{cid} {sid}: ingen hænder til {r_['melding']}")
    if liste.get(cid, {}).get('status') != 'klar':
        fejl.append(f'{cid}: mangler i data/konventioner.json')

if fejl:
    print('FEJL:')
    for f in fejl[:40]:
        print(' -', f)
    sys.exit(1)
print('Regeltrænerne: i orden')
