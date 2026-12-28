"""
Accepttest for Grundsystem-træneren SAYC (docs/specs/SPEC-grundsystem-sayc.md).

    python3 tools/tjek_grundsystem_sayc.py            # regelfil, eksempler, 10.000 genererede og 200.000 tilfældige hænder pr. situation og puljen
    python3 tools/tjek_grundsystem_sayc.py --hurtig   # springer de 200.000 tilfældige hænder over

Tjekker: regelfilens opbygning, klassiske eksempler og hænder uden for, 0 huller, 0 overlap og 0 døde regler, at puljen er bygget af regelfilen, og at
konventionen står i data/konventioner.json.
"""
import json
import os
import random
import sys

HER = os.path.dirname(os.path.abspath(__file__))
ROD = os.path.dirname(HER)
sys.path.insert(0, ROD)
from dealer import regelmotor as R  # noqa: E402
from dealer import grundsystem_sayc as M  # noqa: E402

K = M.K
fejl = []


def skal(ok, tekst):
    if not ok:
        fejl.append(tekst)


VAL = {'A': 14, 'K': 13, 'Q': 12, 'J': 11, 'T': 10}


def H(s, h, d, c):
    return {f: [VAL.get(x) or int(x) for x in t] for f, t in zip('SHDC', (s, h, d, c))}


# --- Regelfilen ---------------------------------------------------------------------------------------------------
SIDS = ['aabning', 'svarer_1hj', 'svarer_1sp', 'svar_1nt', 'aa_1hj_1sp', 'aa_1ru_1sp', 'svarer_1kl', 'svarer_1ru', 'sv2_1hj_1nt', 'sv2_1hj_2sp', 'sv2_1hj_2hj', 'sv2_1hj_2kl', 'sv2_1ru_1nt', 'sv2_1ru_2sp', 'sv2_1ru_2ru', 'sv2_1ru_2kl']
skal(K.titel.startswith('Grundsystem SAYC'), f'Titlen blev {K.titel!r}')
skal(K.raekkefoelge == SIDS, f'Situationerne er {K.raekkefoelge}')
for sid in SIDS:
    skal(all(r.get('viser') and r.get('viser_en') for r in K.situationer[sid]['regler']), f'{sid}: viser/viser_en mangler')
    skal(K.rolle(sid) == ('Åbner' if sid == 'aabning' or sid.startswith('aa') else 'Svarer'), f'{sid}: forkert rolle')

# --- Klassiske eksempler (spar, hjerter, ruder, klør) ---------------------------------------------------------------
EKS = [
    ('aabning', H('KJ84', 'AQ72', 'K73', '96'), '1♦'),       # 13 hp, ingen 5-farve i major: 3-korts minor
    ('aabning', H('AQ84', 'K72', 'KJ3', 'Q96'), '1NT'),   # 15 hp jævn
    ('aabning', H('AQJ84', 'K72', 'KQ3', '96'), '1NT'),      # 15 hp jævn med 5-farve i major
    ('aabning', H('AKJ84', 'KQ72', 'K3', '96'), '1♠'),       # 16 hp 5-4-2-2: ikke jævn
    ('aabning', H('A84', 'K72', 'KQ73', 'J96'), '1♦'),       # 13 hp 3-3-4-3
    ('aabning', H('A84', 'K72', 'KQ7', 'J962'), '1♣'),       # 13 hp 3-3-3-4
    ('aabning', H('AKQ4', 'AKJ2', 'AQ3', 'K6'), '3NT'),      # jævn 26 hp
    ('aabning', H('AKQJ4', 'AKQ2', 'AK3', '6'), '2♣'),      # ujævn 26 hp
    ('aabning', H('KQJ872', '84', 'T73', '65'), '2♠'),       # svag 2
    ('aabning', H('K84', 'Q92', 'J73', 'QJ62'), 'Pas'),
    ('svarer_1hj', H('KJ84', 'Q2', 'K732', '962'), '1♠'),    # 9 hp
    ('svarer_1hj', H('84', 'QJ72', 'K732', '962'), '2♥'),
    ('svarer_1hj', H('A4', 'Q2', 'K732', 'KJ962'), '2♣'),
    ('svarer_1sp', H('A4', 'KQ732', 'K72', '962'), '2♥'),
    ('svar_1nt', H('84', 'QJ732', 'K73', '962'), '2♦'),
    ('svar_1nt', H('KQ84', 'A72', '873', '962'), '2♣'),      # 9 hp
    ('svar_1nt', H('K84', '872', 'K732', '962'), 'Pas'),
    ('svar_1nt', H('K84', 'A72', 'Q832', '962'), '2NT'),   # 9 hp
    ('aa_1hj_1sp', H('K84', 'AQ732', 'K7', '962'), '1NT'),   # jævn 12
    ('aa_1hj_1sp', H('KJ84', 'AQ732', 'K72', '6'), '2♠'),    # støtte
    ('aa_1ru_1sp', H('K8', 'AQ3', 'KQJ32', 'QJ6'), '2NT'),   # jævn 18
    ('svarer_1kl', H('K84', 'Q92', 'KJ73', '962'), '1♦'),
    ('svarer_1kl', H('KJ84', 'Q92', 'K73', '962'), '1♠'),
    ('svarer_1ru', H('A4', 'KQ72', 'K732', '962'), '1♥'),
    ('svarer_1ru', H('A4', 'Q92', '73', 'KQJ632'), '2♣'),
    ('sv2_1hj_2sp', H('KJ84', 'Q2', 'K732', '962'), 'Pas'),
    ('sv2_1hj_2sp', H('KQ84', 'A2', 'KJ32', '962'), '4♠'),
    ('sv2_1hj_2hj', H('KJ9762', '4', 'K73', '962'), '2♠'),
    ('sv2_1hj_1nt', H('KJ84', 'Q2', 'K732', '962'), 'Pas'),
    ('sv2_1hj_2kl', H('KJ84', 'Q2', 'K732', '962'), '2♥'),
]
for sid, h, forventet in EKS:
    mål = R.Haand(h)
    skal(sum(len(v) for v in h.values()) == 13, f'Prøvehånden {forventet} i {sid} har ikke 13 kort')
    ok = K.naar_frem(sid, mål) and not K.uden_for(sid, mål)
    skal(ok, f'Prøvehånden {forventet} i {sid} skal kunne stå i situationen (hp {mål.hp})')
    if ok:
        skal(K.svar(sid, mål)[0] == forventet, f'{sid}: forventede {forventet}, fik {K.svar(sid, mål)[0]} (hp {mål.hp})')

# --- Genererede hænder pr. situation: 0 huller, 0 overlap, 0 døde regler ---------------------------------------------
random.seed(7)
for sid in K.raekkefoelge:
    s = K.situationer[sid]
    base = M.sampler_for(sid)
    n = hul = overlap = 0
    daek = {}
    while n < 10000:
        hand, hp, _ = base()
        h = R.Haand(hand)
        skal(K.naar_frem(sid, h) and not K.uden_for(sid, h), f'{sid}: stikprøven gav en hånd uden for situationen')
        n += 1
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
    dod = [r['melding'] for i, r in enumerate(s['regler']) if i not in daek and K.svar(sid, R.Haand(M.regel_sampler(sid, r['melding'])()[0]))[1] is not r]
    skal(not dod, f'{sid}: døde regler {dod}')
    auk = M.auction(sid)
    skal(all(b == 'Pas' for rl, b in auk if rl == 'Modstander'), f'{sid}: modstanderne skal altid passe')
    skal('Pas' in M.SITUATIONS[sid]['calls'] and len(M.SITUATIONS[sid]['calls']) >= 4, f'{sid}: meldeknapperne')
    print(f"  {sid}: {n} hænder, {hul} huller, {overlap} overlap (" + ', '.join(f"{s['regler'][i]['melding']} {c}" for i, c in sorted(daek.items())) + ')')

# --- Puljen -------------------------------------------------------------------------------------------------------
sti = os.path.join(ROD, 'pools', 'grundsystem-sayc.json')
skal(os.path.exists(sti), 'pools/grundsystem-sayc.json findes ikke – kør python3 build_pools.py grundsystem-sayc')
if os.path.exists(sti):
    pulje = json.load(open(sti, encoding='utf-8'))
    skal(set(pulje['situations']) == set(K.situationer), 'Puljens situationer er ikke regelfilens')
    kald = sum(len({r['melding'] for r in s['regler']}) * M.per_call(sid) for sid, s in K.situationer.items())
    skal(len(pulje['hands']) == kald + 100, f'Puljen har {len(pulje["hands"])} hænder, ikke {kald + 100} (7 pr. melding og 100 ekstra)')
    set_meld = {}
    for i, h in enumerate(pulje['hands']):
        sid = h['situation']
        hånd = {s: h['hand'][s] for s in R.SUITS}
        kort = [(s, r) for s in R.SUITS for r in hånd[s]]
        mærke = f'hånd {i} ({sid})'
        skal(len(kort) == 13 and len(set(kort)) == 13, f'{mærke}: ikke 13 forskellige kort')
        m = R.Haand(hånd)
        skal(m.hp == h['hp'], f'{mærke}: hp {h["hp"]} skulle være {m.hp}')
        skal(K.naar_frem(sid, m) and not K.uden_for(sid, m), f'{mærke}: hånden kan ikke stå i situationen')
        svar, regel = K.svar(sid, m)
        skal(regel is not None, f'{mærke}: {svar}')
        skal(svar == h['correct'], f'{mærke}: rigtigt svar {h["correct"]}, reglerne giver {svar}')
        skal(h['correct'] in pulje['situations'][sid]['calls'], f'{mærke}: svaret står ikke på meldeknapperne')
        skal(f'{m.hp} hp' in h['why'], f'{mærke}: forklaringen nævner ikke {m.hp} hp')
        b2 = pulje['situations'][sid]['bonus']
        skal(b2['correct'] in b2['options'], f'{sid}: bonusspørgsmålets rigtige svar er ikke blandt valgmulighederne')
        set_meld.setdefault(sid, set()).add(h['correct'])
    for sid, s in K.situationer.items():
        mangler = {r['melding'] for r in s['regler']} - set_meld.get(sid, set())
        skal(not mangler, f'{sid}: ingen hænder til {sorted(mangler)}')

# --- Konventionen -------------------------------------------------------------------------------------------------
liste = json.load(open(os.path.join(ROD, 'data', 'konventioner.json'), encoding='utf-8'))
post = [k for k in liste if k['id'] == 'grundsystem-sayc']
skal(len(post) == 1, 'data/konventioner.json skal have én post med id "grundsystem-sayc"')
if post:
    skal(post[0].get('status') == 'klar' and 'en' in post[0], 'Posten skal være klar og have et en-felt')
    skal(post[0].get('roller') == ['Åbner', 'Svarer'], 'Posten skal have rollerne Åbner og Svarer')
    skal(post[0].get('system') == 'generel', 'Posten skal være generel')

if '--hurtig' not in sys.argv:
    print('Huller og overlap (200.000 helt tilfældige hænder pr. situation; kun hænder, der kan stå i situationen og ikke er uden for):')
    for sid in K.raekkefoelge:
        r = R.huljaeger(K, sid, antal=200000)
        print(f"  {sid}: {r['n']} hænder, heraf {r['uden_for']} uden for, {r['hul_i_alt']} huller, {r['overlap']} overlap")
        skal(r['hul_i_alt'] == 0 and r['overlap'] == 0, f'{sid}: huller eller overlap')
        skal(r['n'] - r['uden_for'] >= 100, f'{sid}: for få tilfældige hænder inden for situationen ({r["n"] - r["uden_for"]})')
        print(f"    andel uden for: {r['andel_uden_for']:.0%}")
        f = R.huljaeger_fuld(K, sid)
        print(f"    alle fordelinger og hp: {f['par']} par, heraf {f['uden_for']} uden for, {len(f['huller'])} huller, {len(f['overlap'])} overlap")
        skal(not f['huller'] and not f['overlap'], f"{sid}: huller {f['huller'][:3]} eller overlap {f['overlap'][:3]} i fordeling × hp")

if fejl:
    print('FEJL:')
    for f in [x for x in fejl if x][:40]:
        print(' -', f)
    sys.exit(1)
print('Grundsystem SAYC: i orden')
