"""
Accepttest for Revers-træneren (docs/specs/SPEC-revers-traener.md).

    python3 tools/tjek_revers.py            # regelfil, klassiske eksempler, puljen, 10.000 genererede spil pr. situation og 200.000 tilfældige hænder pr. situation
    python3 tools/tjek_revers.py --hurtig   # springer de 200.000 tilfældige hænder over

Tjekker: regelfilens opbygning (3 åbnersituationer og 4 svarersituationer), klassiske eksempler, 10.000 hænder pr. situation trukket af trænerens
egen stikprøve (0 huller, 0 overlap, 0 døde regler), 200.000 helt tilfældige hænder pr. situation (0 huller, 0 overlap; hænder uden for
afgrænsningen tæller ikke), at svarer aldrig kan passe (Pas er ikke en regel), at modstanderne altid passer, at puljen er bygget af regelfilen
(13 kort, rigtigt hp, hånden kan stå i situationen, svaret er det, reglerne giver), og at konventionen står i data/konventioner.json.
"""
import json
import os
import random
import sys

HER = os.path.dirname(os.path.abspath(__file__))
ROD = os.path.dirname(HER)
sys.path.insert(0, ROD)
from dealer import regelmotor as R  # noqa: E402
from dealer import revers as M  # noqa: E402

K = M.K
fejl = []


def skal(ok, tekst):
    if not ok:
        fejl.append(tekst)


VAL = {'A': 14, 'K': 13, 'Q': 12, 'J': 11, 'T': 10}


def H(s, h, d, c):
    return {f: [VAL.get(x) or int(x) for x in t] for f, t in zip('SHDC', (s, h, d, c))}


# --- Regelfilen ---------------------------------------------------------------------------------------------------
AABNER = ['aabner_1ru_1sp', 'aabner_1kl_1sp', 'aabner_1kl_1hj']
SVARER = ['svarer_1ru_1sp_2hj', 'svarer_1kl_1sp_2hj', 'svarer_1kl_1sp_2ru', 'svarer_1kl_1hj_2ru']
skal(K.titel == 'Revers (åbners omvendte genmelding)', f'Titlen blev {K.titel!r}')
skal(K.raekkefoelge == AABNER + SVARER, f'Situationerne er {K.raekkefoelge}')
skal(not K.manglende_mål(), f'Løse naeste-henvisninger: {K.manglende_mål()}')
FORLOEB = {
    'aabner_1ru_1sp': '1♦ - Pas - 1♠ - Pas - ?', 'aabner_1kl_1sp': '1♣ - Pas - 1♠ - Pas - ?', 'aabner_1kl_1hj': '1♣ - Pas - 1♥ - Pas - ?',
    'svarer_1ru_1sp_2hj': '1♦ - Pas - 1♠ - Pas - 2♥ - Pas - ?', 'svarer_1kl_1sp_2hj': '1♣ - Pas - 1♠ - Pas - 2♥ - Pas - ?',
    'svarer_1kl_1sp_2ru': '1♣ - Pas - 1♠ - Pas - 2♦ - Pas - ?', 'svarer_1kl_1hj_2ru': '1♣ - Pas - 1♥ - Pas - 2♦ - Pas - ?',
}
for sid, f in FORLOEB.items():
    skal(K.situationer[sid]['forloeb'] == f, f'{sid}: meldeforløbet er {K.situationer[sid]["forloeb"]!r}')
    skal(K.rolle(sid) == ('Åbner' if sid.startswith('aabner') else 'Svarer'), f'{sid}: forkert rolle')
    skal(not any(r['melding'] == 'Pas' for r in K.situationer[sid]['regler']), f'{sid}: Pas må ikke være en regel (revers er rundekrav)')
    skal(all(r.get('viser') and r.get('viser_en') for r in K.situationer[sid]['regler']), f'{sid}: viser/viser_en mangler')
for sid in AABNER:
    kald = [r['melding'] for r in K.situationer[sid]['regler']]
    skal(kald[0] in ('2♥', '2♦') and 'Pas' not in kald, f'{sid}: {kald}')
    skal({'1NT'} <= set(kald), f'{sid}: 1NT mangler')
skal([r['melding'] for r in K.situationer['aabner_1kl_1sp']['regler']] == ['2♦', '2♥', '1NT', '2♣'], 'aabner_1kl_1sp: meldingerne')

# --- Klassiske eksempler ------------------------------------------------------------------------------------------
EKS = [
    # åbner
    ('aabner_1ru_1sp', H('A5', 'KQ74', 'AKJ87', '32'), '2♥'),          # 17 hp, 5-4 ruder-hjerter: revers
    ('aabner_1ru_1sp', H('AK', 'K974', 'AQJ87', '32'), '2♥'),          # 17 hp
    ('aabner_1ru_1sp', H('A5', 'Q974', 'KQJ87', '32'), '2♦'),          # 12 hp, 5-4: reverserer ikke, gentager ruder
    ('aabner_1ru_1sp', H('KJ2', 'Q74', 'AJ87', 'K32'), '1NT'),         # 14 hp jævn
    ('aabner_1kl_1sp', H('A5', 'KQ74', '32', 'AKJ87'), '2♥'),          # 17 hp, 5-4 klør-hjerter
    ('aabner_1kl_1sp', H('A5', '32', 'KQ74', 'AKJ87'), '2♦'),          # 17 hp, 5-4 klør-ruder
    ('aabner_1kl_1sp', H('A5', 'Q974', '32', 'KQJ87'), '2♣'),          # 12 hp, 5-4: gentager klør
    ('aabner_1kl_1sp', H('KJ2', 'Q74', 'K32', 'AJ87'), '1NT'),         # 14 hp jævn
    ('aabner_1kl_1hj', H('A5', '32', 'KQ74', 'AKJ87'), '2♦'),
    ('aabner_1kl_1hj', H('A5', '32', 'KQ74', 'AQJ87'), '2♣'),          # 16 hp: reverserer ikke
    ('aabner_1kl_1hj', H('A5', '32', 'Q974', 'KQJ87'), '2♣'),
    # svarer
    ('svarer_1ru_1sp_2hj', H('QJ752', '83', 'K32', 'T73'), '3♦'),      # 6 hp: svag præference
    ('svarer_1ru_1sp_2hj', H('KJ9752', '83', 'J32', 'T7'), '2♠'),      # 5 hp og 6 spar: svag
    ('svarer_1ru_1sp_2hj', H('KJ975', 'KJ92', '32', 'T7'), '4♥'),      # 8 hp, 4 støtte
    ('svarer_1ru_1sp_2hj', H('AKJ75', 'KJ92', '32', 'Q7'), '3♥'),      # 14 hp, 4 støtte: slemforsøg
    ('svarer_1ru_1sp_2hj', H('AKJ975', '83', 'J32', 'T7'), '3♠'),
    ('svarer_1ru_1sp_2hj', H('KJ75', '83', 'J32', 'AQ73'), '3NT'),     # hold i klør
    ('svarer_1ru_1sp_2hj', H('KJ75', 'Q83', 'KJ2', '987'), '3♣'),      # intet hold i klør: fjerde farve
    ('svarer_1kl_1sp_2ru', H('KJ75', '83', 'KQ32', 'T73'), '3♦'),      # 4 ruder
    ('svarer_1kl_1sp_2ru', H('KJ75', 'Q83', '32', 'AT73'), '3NT'),     # hold i hjerter
    ('svarer_1kl_1sp_2ru', H('KJ75', '843', '32', 'AT73'), '2♥'),      # intet hold i hjerter
    ('svarer_1kl_1hj_2ru', H('T84', 'KJ752', 'Q2', 'T73'), '3♣'),      # 6 hp: svag præference
    ('svarer_1kl_1hj_2ru', H('KJ75', 'AQ752', '32', '97'), '3NT'),
    ('svarer_1kl_1hj_2ru', H('943', 'AQ752', '32', 'K73'), '2♠'),      # intet hold i spar
]
for sid, h, forventet in EKS:
    mål = R.Haand(h)
    skal(sum(len(v) for v in h.values()) == 13, f'Prøvehånden {forventet} i {sid} har ikke 13 kort')
    skal(K.naar_frem(sid, mål) and not K.uden_for(sid, mål), f'Prøvehånden {forventet} i {sid} skal kunne stå i situationen (hp {mål.hp})')
    skal(K.svar(sid, mål)[0] == forventet, f'{sid}: forventede {forventet}, fik {K.svar(sid, mål)[0]} (hp {mål.hp})')
# Uden for afgrænsningen: 17+ uden revers-fordeling og jævn med 15+
for sid, h in [('aabner_1kl_1sp', H('AK', 'K74', '32', 'AKQJ87')), ('aabner_1kl_1sp', H('AQ5', 'KJ4', 'K32', 'AQJ7'))]:
    skal(K.uden_for(sid, R.Haand(h)), f'{sid}: hånden skulle være uden for')

# --- 10.000 genererede spil pr. situation: 0 huller, 0 overlap, 0 døde regler; modstanderne passer ---------------------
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
    dod = [r['melding'] for i, r in enumerate(s['regler']) if i not in daek]
    skal(not dod, f'{sid}: døde regler {dod}')
    skal(all(b == 'Pas' for rl, b in M.auction(sid) if rl == 'Modstander'), f'{sid}: modstanderne skal altid passe')
    skal('Pas' in M.SITUATIONS[sid]['calls'], f'{sid}: Pas skal stå på meldeknapperne (som forkert svar)')
    dak = ', '.join(f"{s['regler'][i]['melding']} {c}" for i, c in sorted(daek.items()))
    print(f'  {sid}: {n} hænder, {hul} huller, {overlap} overlap ({dak})')

# --- Puljen -------------------------------------------------------------------------------------------------------
sti = os.path.join(ROD, 'pools', 'revers.json')
skal(os.path.exists(sti), 'pools/revers.json findes ikke – kør python3 build_pools.py revers')
if os.path.exists(sti):
    pulje = json.load(open(sti, encoding='utf-8'))
    skal(set(pulje['situations']) == set(K.situationer), 'Puljens situationer er ikke regelfilens')
    kald = sum(len({r['melding'] for r in s['regler']}) for s in K.situationer.values())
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
        skal(K.naar_frem(sid, m) and not K.uden_for(sid, m), f'{mærke}: hånden kan ikke stå i situationen')
        svar, regel = K.svar(sid, m)
        skal(regel is not None, f'{mærke}: {svar}')
        skal(svar == h['correct'], f'{mærke}: rigtigt svar {h["correct"]}, reglerne giver {svar}')
        skal(h['correct'] in pulje['situations'][sid]['calls'], f'{mærke}: svaret står ikke på meldeknapperne')
        skal(len(pulje['situations'][sid]['calls']) >= 7, f'{sid}: mindre end syv meldeknapper')
        skal(f'{m.hp} hp' in h['why'], f'{mærke}: forklaringen nævner ikke {m.hp} hp')
        b2 = pulje['situations'][sid]['bonus']
        skal(b2['correct'] in b2['options'], f'{sid}: bonusspørgsmålets rigtige svar er ikke blandt valgmulighederne')
        set_meld.setdefault(sid, set()).add(h['correct'])
        if sid.startswith('aabner'):
            skal(12 <= m.hp <= 21, f'{mærke}: åbner skal have 12–21 hp')
            if h['correct'] in ('2♥', '2♦') and sid != 'aabner_1ru_1sp' or (sid == 'aabner_1ru_1sp' and h['correct'] == '2♥'):
                skal(m.hp >= 17, f'{mærke}: en revers kræver 17+ hp')
            else:
                skal(m.hp <= 16, f'{mærke}: uden revers har åbner højst 16 hp')
        else:
            skal(5 <= m.hp <= 15, f'{mærke}: svarer skal have 5–15 hp')
            skal(h['correct'] != 'Pas', f'{mærke}: svarer må aldrig passe')
    for sid, s in K.situationer.items():
        mangler = {r['melding'] for r in s['regler']} - set_meld.get(sid, set())
        skal(not mangler, f'{sid}: ingen hænder til {sorted(mangler)}')

# --- Konventionen -------------------------------------------------------------------------------------------------
liste = json.load(open(os.path.join(ROD, 'data', 'konventioner.json'), encoding='utf-8'))
post = [k for k in liste if k['id'] == 'revers']
skal(len(post) == 1, 'data/konventioner.json skal have én post med id "revers"')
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
        skal(r['n'] - r['uden_for'] >= 500, f'{sid}: for få tilfældige hænder inden for situationen ({r["n"] - r["uden_for"]})')

if fejl:
    print('FEJL:')
    for f in [x for x in fejl if x][:40]:
        print(' -', f)
    sys.exit(1)
print('Revers: i orden')
