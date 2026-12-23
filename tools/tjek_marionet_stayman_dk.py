"""
Accepttest for Marionet Stayman (dansk)-træneren (docs/specs/SPEC-marionet_stayman_dk-traener.md).

    python3 tools/tjek_marionet_stayman_dk.py            # tjekker regelfil, klassiske eksempler, puljen og 10.000 genererede spil pr. situation
    python3 tools/tjek_marionet_stayman_dk.py --huller   # skriver desuden hullerne, overlap og døde regler på 200.000 helt tilfældige hænder

Tjekker: regelfilens opbygning (9 situationer), at åbner altid svarer 2♦ på 2♣, klassiske eksempler, 10.000 hænder pr. situation
(0 huller, 0 overlap, 0 døde regler), at puljen er bygget af regelfilen, og at konventionen står i data/konventioner.json.
"""
import json
import os
import random
import sys

HER = os.path.dirname(os.path.abspath(__file__))
ROD = os.path.dirname(HER)
sys.path.insert(0, ROD)
from dealer import regelmotor as R  # noqa: E402
from dealer import marionet_stayman_dk as M  # noqa: E402

K = M.K
fejl = []


def skal(ok, tekst):
    if not ok:
        fejl.append(tekst)


VAL = {'A': 14, 'K': 13, 'Q': 12, 'J': 11, 'T': 10}


def H(s, h, d, c):
    return {f: [VAL.get(x) or int(x) for x in t] for f, t in zip('SHDC', (s, h, d, c))}


# --- Regelfilen ---------------------------------------------------------------------------------------------------
skal(K.titel == 'Marionet Stayman, dansk version (2♣ over 1NT)', f'Titlen blev {K.titel!r}')
skal(not K.manglende_mål(), f'Løse naeste-henvisninger: {K.manglende_mål()}')
skal(len(K.raekkefoelge) == 9, f'Der skulle være 9 situationer, der er {len(K.raekkefoelge)}')
skal([r['melding'] for r in K.situationer['aabner_2ru']['regler']] == ['2♦'], 'Åbner skal altid svare 2♦')
skal(K.forloeb('svarer_2kl') == ['1NT', 'Pas', '?'], f'Meldeforløbet er {K.forloeb("svarer_2kl")}')

# --- Klassiske eksempler ------------------------------------------------------------------------------------------
EKS = [
    ('svarer_2kl', H('AJ74', 'A3', 'QJ1043'.replace('10', 'T'), '64'), '2♣'),      # eksemplet i teksten: 12 hp, 4 spar
    ('svarer_efter_2ru', H('AJ74', 'A3', 'QJT43', '64'), '2♥'),                  # melder den major, han ikke har
    ('svarer_efter_2ru', H('KT52', 'AJ97', '73', 'JT9'), '2NT'),                 # begge majors, 9 hp
    ('svarer_efter_2ru', H('K952', 'AQ97', '73', 'J94'), '3NT'),                 # begge majors, 11 hp
    ('svarer_efter_2ru', H('3', '653', 'J9763', '7432'), 'Pas'),                 # svag med lang ruder
    ('svarer_efter_fit_sp', H('AJ74', 'A3', 'QJT43', '64'), '4♠'),               # 12 hp: udgang
    ('aabner_efter_3sp', H('KQ54', 'K43', 'AJ5', 'Q32'), 'Pas'),                  # 15 hp, minimum
    ('aabner_efter_2sp', H('K43', 'KQ54', 'AJ5', 'Q32'), '3♥'),                   # 2♥ er ikke lovligt; minimum
    ('aabner_efter_2sp', H('K43', 'KQ54', 'AJ5', 'K32'), '4♥'),                   # maksimum
    ('svarer_efter_fit_hj', H('32', 'AJ97', 'KT52', 'J94'), 'Pas'),              # 9 hp over for minimum
]
for sid, h, forventet in EKS:
    mål = R.Haand(h)
    skal(sum(len(v) for v in h.values()) == 13, f'Prøvehånden {forventet} i {sid} har ikke 13 kort')
    skal(K.naar_frem(sid, mål), f'Prøvehånden {forventet} i {sid} skal kunne stå i situationen (hp {mål.hp})')
    skal(K.svar(sid, mål)[0] == forventet, f'{sid}: forventede {forventet}, fik {K.svar(sid, mål)[0]} (hp {mål.hp})')

# --- 10.000 genererede spil pr. situation ------------------------------------------------------------------------
random.seed(7)
for sid in K.raekkefoelge:
    s = K.situationer[sid]
    base = M.sampler_for(sid)
    n = uf = hul = overlap = 0
    daek = {}
    while n < 10000:
        res = base()
        if not res:
            continue
        hand, hp, _ = res
        h = R.Haand(hand)
        if not K.naar_frem(sid, h):
            continue
        n += 1
        if K.uden_for(sid, h):
            uf += 1
            continue
        pas = K.passer(sid, h)
        if not pas:
            hul += 1
            continue
        if len(pas) > 1:
            overlap += 1
        i = s['regler'].index(pas[0])
        daek[i] = daek.get(i, 0) + 1
    skal(hul == 0, f'{sid}: {hul} huller af {n} hænder')
    skal(overlap == 0, f'{sid}: {overlap} hænder passer til mere end én regel')
    dod = [r['melding'] for i, r in enumerate(s['regler']) if i not in daek]
    skal(not dod, f'{sid}: døde regler {dod}')
    skal(all(b in ('Pas',) for rl, b in M.auction(sid) if rl == 'Modstander'), f'{sid}: modstanderne åbner og passer')

# --- Puljen -------------------------------------------------------------------------------------------------------
sti = os.path.join(ROD, 'pools', 'marionet-stayman-dk.json')
skal(os.path.exists(sti), 'pools/marionet-stayman-dk.json findes ikke – kør python3 build_pools.py marionet-stayman-dk')
if os.path.exists(sti):
    pulje = json.load(open(sti, encoding='utf-8'))
    skal(set(pulje['situations']) == set(K.situationer), 'Puljens situationer er ikke regelfilens')
    kald = sum(len({r['melding'] for r in s['regler']}) for s in K.situationer.values())
    skal(kald == 22, f'Der skulle være 22 meldinger i alt, der er {kald}')
    skal(len(pulje['hands']) == kald * 7 + 100, f'Puljen har {len(pulje["hands"])} hænder, ikke {kald * 7 + 100}')
    set_meld = {}
    for i, h in enumerate(pulje['hands']):
        sid = h['situation']
        hånd = {s: h['hand'][s] for s in R.SUITS}
        kort = [(s, r) for s in R.SUITS for r in hånd[s]]
        mærke = f'hånd {i} ({sid})'
        skal(len(kort) == 13 and len(set(kort)) == 13, f'{mærke}: ikke 13 forskellige kort')
        m = R.Haand(hånd)
        skal(m.hp == h['hp'], f'{mærke}: hp {h["hp"]} skulle være {m.hp}')
        skal(K.naar_frem(sid, m), f'{mærke}: hånden kan ikke stå i situationen')
        svar, regel = K.svar(sid, m)
        skal(regel is not None, f'{mærke}: {svar}')
        skal(M.kald(svar) == h['correct'] or svar == h['correct'], f'{mærke}: rigtigt svar {h["correct"]}, reglerne giver {svar}')
        skal(h['correct'] in pulje['situations'][sid]['calls'], f'{mærke}: svaret står ikke på meldeknapperne')
        skal(len(pulje['situations'][sid]['calls']) >= 6, f'{sid}: mindre end seks meldeknapper')
        skal(f'{m.hp} hp' in h['why'], f'{mærke}: forklaringen nævner ikke {m.hp} hp')
        b2 = pulje['situations'][sid]['bonus']
        skal(b2['correct'] in b2['options'], f'{sid}: bonusspørgsmålets rigtige svar er ikke blandt valgmulighederne')
        set_meld.setdefault(sid, set()).add(h['correct'])
    for sid, s in K.situationer.items():
        mangler = {r['melding'] for r in s['regler']} - set_meld.get(sid, set())
        skal(not mangler, f'{sid}: ingen hænder til {sorted(mangler)}')

# --- Konventionen -------------------------------------------------------------------------------------------------
liste = json.load(open(os.path.join(ROD, 'data', 'konventioner.json'), encoding='utf-8'))
post = [k for k in liste if k['id'] == 'marionet-stayman-dk']
skal(len(post) == 1, 'data/konventioner.json skal have én post med id "marionet-stayman-dk"')
if post:
    skal(post[0].get('status') == 'klar' and 'en' in post[0], 'Posten skal være klar og have et en-felt')
    skal(post[0].get('roller') == ['Åbner', 'Svarer'], 'Posten skal have rollerne Åbner og Svarer')
    skal(post[0].get('system') == 'generel', 'Posten skal være generel')

if '--huller' in sys.argv:
    print('Huller, overlap og døde regler (200.000 helt tilfældige hænder pr. situation):')
    for sid in K.raekkefoelge:
        r = R.huljaeger(K, sid, antal=200000)
        print(f"  {sid}: {r['n']} hænder, {r['hul_i_alt']} huller, {r['overlap']} overlap")
        skal(r['hul_i_alt'] == 0 and r['overlap'] == 0, f'{sid}: huller eller overlap')

if fejl:
    print('FEJL:')
    for f in [x for x in fejl if x][:40]:
        print(' -', f)
    sys.exit(1)
print('Marionet Stayman (dansk): i orden')
