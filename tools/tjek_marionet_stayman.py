"""
Accepttest for Marionet Stayman-træneren (docs/specs/SPEC-marionet-stayman-traener.md).

    python3 tools/tjek_marionet_stayman.py            # tjekker regelfil, klassiske eksempler, puljen og 10.000 genererede spil pr. situation
    python3 tools/tjek_marionet_stayman.py --huller   # skriver desuden hullerne, overlap og døde regler på 200.000 helt tilfældige hænder

Tjekker: regelfilens opbygning (15 situationer, 38 meldinger), klassiske eksempler efter ACBL (3♦ = en 4-korts major, svarer melder den anden
major, 4♦ med begge), 10.000 hænder pr. situation (0 huller, 0 overlap, 0 døde regler), at puljen er bygget af regelfilen (13 kort, rigtigt hp,
hånden kan stå i situationen, svaret er det, reglerne giver; 266 + 100 ekstra = 366 hænder), og at konventionen står i data/konventioner.json.
"""
import json
import os
import random
import sys

HER = os.path.dirname(os.path.abspath(__file__))
ROD = os.path.dirname(HER)
sys.path.insert(0, ROD)
from dealer import regelmotor as R  # noqa: E402
from dealer import marionet_stayman as M  # noqa: E402

K = M.K
fejl = []


def skal(ok, tekst):
    if not ok:
        fejl.append(tekst)


VAL = {'A': 14, 'K': 13, 'Q': 12, 'J': 11, 'T': 10}


def H(s, h, d, c):
    return {f: [VAL.get(x) or int(x) for x in t] for f, t in zip('SHDC', (s, h, d, c))}


# --- Regelfilen ---------------------------------------------------------------------------------------------------
SITUATIONER = {
    'svarer_puppet': ['3♣', '3NT', 'Pas'],
    'aabner_efter_3kl': ['3♥', '3♠', '3♦', '3NT'],
    'svarer_efter_3ru': ['4♦', '3♠', '3♥', '3NT'],
    'aabner_efter_3sp': ['4♥', '3NT'],
    'aabner_efter_3hj': ['4♠', '3NT'],
    'aabner_efter_4ru': ['4♥', '4♠'],
    'svarer_efter_3hj': ['4♥', '3NT'],
    'svarer_efter_3sp': ['4♠', '3NT'],
    'svarer_puppet_1nt': ['2♣', '3♣', '3NT'],
    'aabner_efter_3kl_1nt': ['3♥', '3♠', '3♦'],
    'svarer_efter_3ru_1nt': ['3♠', '3♥', '3NT'],
    'aabner_efter_3sp_1nt': ['4♥', '3NT'],
    'aabner_efter_3hj_1nt': ['4♠', '3NT'],
    'svarer_efter_3hj_1nt': ['4♥', '3NT'],
    'svarer_efter_3sp_1nt': ['4♠', '3NT'],
}
FORLOEB = {
    'svarer_puppet': ['2NT', 'Pas', '?'],
    'aabner_efter_3kl': ['2NT', 'Pas', '3♣', 'Pas', '?'],
    'svarer_efter_3ru': ['2NT', 'Pas', '3♣', 'Pas', '3♦', 'Pas', '?'],
    'aabner_efter_3sp': ['2NT', 'Pas', '3♣', 'Pas', '3♦', 'Pas', '3♠', 'Pas', '?'],
    'aabner_efter_3hj': ['2NT', 'Pas', '3♣', 'Pas', '3♦', 'Pas', '3♥', 'Pas', '?'],
    'aabner_efter_4ru': ['2NT', 'Pas', '3♣', 'Pas', '3♦', 'Pas', '4♦', 'Pas', '?'],
    'svarer_efter_3hj': ['2NT', 'Pas', '3♣', 'Pas', '3♥', 'Pas', '?'],
    'svarer_efter_3sp': ['2NT', 'Pas', '3♣', 'Pas', '3♠', 'Pas', '?'],
    'svarer_puppet_1nt': ['1NT', 'Pas', '?'],
    'aabner_efter_3kl_1nt': ['1NT', 'Pas', '3♣', 'Pas', '?'],
    'svarer_efter_3ru_1nt': ['1NT', 'Pas', '3♣', 'Pas', '3♦', 'Pas', '?'],
    'aabner_efter_3sp_1nt': ['1NT', 'Pas', '3♣', 'Pas', '3♦', 'Pas', '3♠', 'Pas', '?'],
    'aabner_efter_3hj_1nt': ['1NT', 'Pas', '3♣', 'Pas', '3♦', 'Pas', '3♥', 'Pas', '?'],
    'svarer_efter_3hj_1nt': ['1NT', 'Pas', '3♣', 'Pas', '3♥', 'Pas', '?'],
    'svarer_efter_3sp_1nt': ['1NT', 'Pas', '3♣', 'Pas', '3♠', 'Pas', '?'],
}
skal(K.titel == 'Marionet Stayman (Puppet Stayman over 2NT)', f'Titlen blev {K.titel!r}')
skal(K.raekkefoelge == list(SITUATIONER), f'Situationerne blev {K.raekkefoelge}')
skal(not K.manglende_mål(), f'Løse naeste-henvisninger: {K.manglende_mål()}')
for sid, bud in SITUATIONER.items():
    meld = [r['melding'] for r in K.situationer[sid]['regler']]
    skal(meld == bud, f'{sid}: meldingerne skulle være {bud}, er {meld}')
    skal(K.rolle(sid) == ('Svarer' if sid.startswith('svarer') else 'Åbner'), f'{sid}: forkert rolle {K.rolle(sid)}')
    skal(K.forloeb(sid) == FORLOEB[sid], f'{sid}: meldeforløbet er {K.forloeb(sid)}')
    aucs = M.auction(sid)
    skal([b for _, b in aucs] == FORLOEB[sid][:-1], f'{sid}: meldeforløbet i puljen er forkert')
    skal(all(b == 'Pas' for rl, b in aucs if rl == 'Modstander'), f'{sid}: modstanderne skal passe')

# --- Klassiske eksempler ------------------------------------------------------------------------------------------
EKS = [
    ('svarer_puppet', H('KJ73', 'Q82', 'J94', 'J73'), '3♣'),          # 5 hp? J+K+Q+J+J = 3+1+2+1+1 = 8 hp, 4 spar
    ('svarer_puppet', H('J7', 'Q8', 'J9432', 'J732'), '3NT'),         # 5 hp, højst 2 i begge major
    ('svarer_puppet', H('J73', '8', 'J943', 'J7432'), 'Pas'),         # 3 hp
    ('aabner_efter_3kl', H('AK32', 'AQ4', 'KQ3', 'Q32'), '3♦'),       # 4 spar, 20 hp
    ('aabner_efter_3kl', H('KQ', 'AKJ74', 'K43', 'AJ2'), '3♥'),
    ('aabner_efter_3kl', H('AK', 'KQ3', 'AJ72', 'KJ32'), '3NT'),
    ('svarer_efter_3ru', H('K732', 'Q842', 'J94', 'J7'), '4♦'),
    ('svarer_efter_3ru', H('Q73', 'Q842', 'J94', 'J74'), '3♠'),
    ('svarer_efter_3ru', H('KJ73', 'Q84', 'J94', 'J74'), '3♥'),
    ('aabner_efter_3sp', H('AK3', 'AKJ4', 'K43', 'Q32'), '4♥'),
    ('aabner_efter_3sp', H('AKJ4', 'AK3', 'K43', 'Q32'), '3NT'),
    ('aabner_efter_3hj', H('AKJ4', 'AK3', 'K43', 'Q32'), '4♠'),
    ('aabner_efter_4ru', H('AKJ4', 'AK3', 'K43', 'Q32'), '4♠'),
    ('svarer_efter_3hj', H('J732', 'Q84', 'J94', 'J74'), '4♥'),
    ('svarer_efter_3hj', H('KJ73', 'Q8', 'J943', 'J74'), '3NT'),
    ('svarer_efter_3sp', H('Q84', 'J732', 'J94', 'J74'), '4♠'),
    # over 1NT (15–17 hp): 10+ hp hos svarer
    ('svarer_puppet_1nt', H('KQ73', 'KJ82', 'J94', 'J7'), '2♣'),        # 4-4 i major: Stayman
    ('svarer_puppet_1nt', H('KJ73', 'Q82', 'KJ4', 'J74'), '3♣'),        # 4 spar og 3 hjerter: puppet
    ('svarer_puppet_1nt', H('K7', 'Q8', 'KJ943', 'KJ73'), '3NT'),       # højst 2 i begge major
    ('aabner_efter_3kl_1nt', H('AQ3', 'KJ742', 'KJ3', 'Q3'), '3♥'),
    ('aabner_efter_3kl_1nt', H('AQ3', 'KQ42', 'KJ3', 'Q32'), '3♦'),
    ('svarer_efter_3ru_1nt', H('KJ73', 'Q82', 'KJ4', 'J74'), '3♥'),
    ('svarer_efter_3ru_1nt', H('K73', 'QJ82', 'KJ4', 'J74'), '3♠'),
    ('svarer_efter_3ru_1nt', H('K73', 'Q82', 'KJ4', 'J742'), '3NT'),
    ('aabner_efter_3sp_1nt', H('AQ3', 'KQ42', 'KJ3', 'Q32'), '4♥'),
    ('aabner_efter_3hj_1nt', H('AQ3', 'KQ42', 'KJ3', 'Q32'), '3NT'),
    ('svarer_efter_3hj_1nt', H('KJ73', 'Q82', 'KJ4', 'J74'), '4♥'),
    ('svarer_efter_3sp_1nt', H('K7', 'QJ8', 'KJ43', 'J742'), '3NT'),
]
for sid, h, forventet in EKS:
    mål = R.Haand(h)
    skal(sum(len(v) for v in h.values()) == 13, f'Prøvehånden {forventet} i {sid} har ikke 13 kort')
    skal(K.naar_frem(sid, mål), f'Prøvehånden {forventet} i {sid} skal kunne stå i situationen (hp {mål.hp})')
    skal(K.svar(sid, mål)[0] == forventet, f'{sid}: forventede {forventet}, fik {K.svar(sid, mål)[0]} (hp {mål.hp})')

# --- 10.000 genererede spil pr. situation: 0 huller, 0 overlap, 0 døde regler -------------------------------------------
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

# --- Puljen -------------------------------------------------------------------------------------------------------
sti = os.path.join(ROD, 'pools', 'marionet-stayman.json')
skal(os.path.exists(sti), 'pools/marionet-stayman.json findes ikke – kør python3 build_pools.py marionet-stayman')
if os.path.exists(sti):
    pulje = json.load(open(sti, encoding='utf-8'))
    skal(set(pulje['situations']) == set(K.situationer), 'Puljens situationer er ikke regelfilens')
    kald = sum(len({r['melding'] for r in s['regler']}) for s in K.situationer.values())
    skal(kald == 38, f'Der skulle være 38 meldinger i alt, der er {kald}')
    skal(len(pulje['hands']) == kald * 7 + 100, f'Puljen har {len(pulje["hands"])} hænder, ikke {kald * 7 + 100} (7 pr. melding og 100 ekstra)')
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
        skal(svar == h['correct'], f'{mærke}: rigtigt svar {h["correct"]}, reglerne giver {svar}')
        skal(h['correct'] in pulje['situations'][sid]['calls'], f'{mærke}: svaret står ikke på meldeknapperne')
        skal(len(pulje['situations'][sid]['calls']) >= 6, f'{sid}: mindre end seks meldeknapper')
        skal(f'{m.hp} hp' in h['why'], f'{mærke}: forklaringen nævner ikke {m.hp} hp')
        b2 = pulje['situations'][sid]['bonus']
        skal(b2['correct'] in b2['options'], f'{sid}: bonusspørgsmålets rigtige svar er ikke blandt valgmulighederne')
        set_meld.setdefault(sid, set()).add(h['correct'])
        if sid.startswith('aabn'):
            lo, hi = (15, 17) if sid.endswith('_1nt') else (20, 21)
            skal(lo <= m.hp <= hi and m.jaevn, f'{mærke}: åbner skal have jævn hånd med {lo}–{hi} hp')
    for sid, s in K.situationer.items():
        mangler = {r['melding'] for r in s['regler']} - set_meld.get(sid, set())
        skal(not mangler, f'{sid}: ingen hænder til {sorted(mangler)}')

# --- Konventionen -------------------------------------------------------------------------------------------------
liste = json.load(open(os.path.join(ROD, 'data', 'konventioner.json'), encoding='utf-8'))
post = [k for k in liste if k['id'] == 'marionet-stayman']
skal(len(post) == 1, 'data/konventioner.json skal have én post med id "marionet-stayman"')
if post:
    skal(post[0].get('status') == 'klar' and 'en' in post[0], 'Posten skal være klar og have et en-felt')
    skal(post[0].get('roller') == ['Åbner', 'Svarer'], 'Posten skal have rollerne Åbner og Svarer')
    skal(post[0].get('system') == 'generel', 'Posten skal være generel')

if '--huller' in sys.argv:
    print('Huller, overlap og døde regler (200.000 helt tilfældige hænder pr. situation; åbnerens forudsætning rammes sjældent):')
    for sid in K.raekkefoelge:
        r = R.huljaeger(K, sid, antal=200000)
        print(f"  {sid}: {r['n']} hænder, {r['hul_i_alt']} huller, {r['overlap']} overlap")
        skal(r['hul_i_alt'] == 0 and r['overlap'] == 0, f'{sid}: huller eller overlap')

if fejl:
    print('FEJL:')
    for f in [x for x in fejl if x][:40]:
        print(' -', f)
    sys.exit(1)
print('Marionet Stayman: i orden')
