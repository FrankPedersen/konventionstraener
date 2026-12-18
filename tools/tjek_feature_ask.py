"""
Accepttest for 2NT-feature-spørgsmål-træneren (docs/specs/SPEC-feature-ask-traener.md).

    python3 tools/tjek_feature_ask.py            # regelfil, klassiske eksempler, puljen, 10.000 genererede hænder pr. situation og 200.000 tilfældige hænder pr. situation
    python3 tools/tjek_feature_ask.py --hurtig   # springer de 200.000 tilfældige hænder over

Tjekker: regelfilens opbygning (6 situationer: svarer over svag 2 og åbner efter 2NT, for 2♠, 2♥ og 2♦), meldeforløbene, styrkegrænserne uden overlap
(2NT 15+ hp; spær og pas højst 13 hp; åbner 3 i farven højst 8 hp, feature, 3NT med solid farve), klassiske eksempler, 10.000 hænder pr. situation
trukket af trænerens egen stikprøve og 200.000 helt tilfældige hænder pr. situation (0 huller, 0 overlap, 0 døde regler), at modstanderne altid
passer og rollerne i meldeforløbet er rigtige, at puljen er bygget af regelfilen, og at konventionen står i data/konventioner.json.
"""
import json
import os
import random
import sys

HER = os.path.dirname(os.path.abspath(__file__))
ROD = os.path.dirname(HER)
sys.path.insert(0, ROD)
from dealer import regelmotor as R  # noqa: E402
from dealer import feature_ask as M  # noqa: E402

K = M.K
fejl = []


def skal(ok, tekst):
    if not ok:
        fejl.append(tekst)


VAL = {'A': 14, 'K': 13, 'Q': 12, 'J': 11, 'T': 10}


def H(s, h, d, c):
    return {f: [VAL.get(x) or int(x) for x in t] for f, t in zip('SHDC', (s, h, d, c))}


# --- Regelfilen ---------------------------------------------------------------------------------------------------
SIDS = [f'{t}_2{m}' for m in ('sp', 'hj', 'ru') for t in ('svarer', 'aabner')]
skal(K.titel.startswith('2NT-feature'), f'Titlen blev {K.titel!r}')
skal(set(K.raekkefoelge) == set(SIDS) and len(K.raekkefoelge) == 6, f'Situationerne er {K.raekkefoelge}')
skal(not K.manglende_mål(), f'Løse naeste-henvisninger: {K.manglende_mål()}')
SYM = {'sp': '♠', 'hj': '♥', 'ru': '♦'}
FEATURE = {'sp': ['3♥', '3♦', '3♣'], 'hj': ['3♠', '3♦', '3♣'], 'ru': ['3♠', '3♥', '3♣']}
for sid in SIDS:
    typ, m = sid.split('_')[0], sid.split('_')[1][1:]
    sym = SYM[m]
    skal(K.situationer[sid]['forloeb'] == (f'2{sym} - Pas - ?' if typ == 'svarer' else f'2{sym} - Pas - 2NT - Pas - ?'), f'{sid}: meldeforløbet er {K.situationer[sid]["forloeb"]!r}')
    skal(K.rolle(sid) == ('Svarer' if typ == 'svarer' else 'Åbner'), f'{sid}: forkert rolle')
    kald = [r['melding'] for r in K.situationer[sid]['regler']]
    forventet = ['2NT', '4' + sym, '3' + sym, 'Pas'] if typ == 'svarer' else ['3NT'] + FEATURE[m] + ['3' + sym]
    skal(kald == forventet, f'{sid}: meldingerne er {kald}, ikke {forventet}')
    skal(all(r.get('viser') and r.get('viser_en') for r in K.situationer[sid]['regler']), f'{sid}: viser/viser_en mangler')

# --- Klassiske eksempler ------------------------------------------------------------------------------------------
EKS = [
    ('svarer_2sp', H('AQ5', 'KJ4', 'KJ74', 'Q83'), '2NT'),            # 17 hp
    ('svarer_2sp', H('J85', 'K874', 'Q93', '652'), '3♠'),             # 3 spar, 6 hp: Loven
    ('svarer_2sp', H('J852', 'K74', 'Q93', '652'), '4♠'),             # 4 spar, 6 hp: Loven
    ('svarer_2sp', H('85', 'K874', 'Q93', 'J652'), 'Pas'),            # 2 spar, 6 hp
    ('svarer_2hj', H('AQ5', 'KJ4', 'KJ74', 'Q83'), '2NT'),
    ('svarer_2ru', H('J85', 'K874', 'Q93', '652'), '3♦'),            # 3 ruder, 6 hp: Loven
    ('aabner_2sp', H('QJ9753', 'K4', '82', 'J53'), '3♠'),             # 7 hp: minimum, også med en feature
    ('aabner_2sp', H('KJ9753', 'A5', 'Q3', '642'), '3♥'),             # 10 hp, feature i hjerter
    ('aabner_2sp', H('KJ9753', '43', 'AQ', '542'), '3♦'),             # 10 hp, feature i ruder
    ('aabner_2sp', H('KJ9753', '43', 'Q3', 'AJ4'), '3♣'),             # 11 hp, feature i klør
    ('aabner_2sp', H('AKQ753', '43', 'J3', '652'), '3NT'),            # 10 hp, solid farve, ingen feature
    ('aabner_2hj', H('Q4', 'KJ9753', 'A5', '642'), '3♦'),
    ('aabner_2ru', H('64', '43', 'KQ9753', 'A42'), '3♣'),
]
for sid, h, forventet in EKS:
    mål = R.Haand(h)
    skal(sum(len(v) for v in h.values()) == 13, f'Prøvehånden {forventet} i {sid} har ikke 13 kort')
    if not K.naar_frem(sid, mål) or K.uden_for(sid, mål):
        skal(False, f'Prøvehånden {forventet} i {sid} skal kunne stå i situationen (hp {mål.hp})')
        continue
    skal(K.svar(sid, mål)[0] == forventet, f'{sid}: forventede {forventet}, fik {K.svar(sid, mål)[0]} (hp {mål.hp})')
# Uden for afgrænsningen: 14 hp og 20+ hp hos svarer, egen 6-farve, ikke-minimum uden feature og uden solid farve, feature i to farver, solid farve med feature
UDEN = [('svarer_2sp', H('AQ5', 'KJ4', 'KJ4', 'T832')), ('svarer_2sp', H('AKQ', 'AKJ', 'KQ4', 'J832')),
        ('svarer_2sp', H('A5', 'K4', 'KJT752', 'J83')), ('aabner_2sp', H('KQJ753', '43', 'J3', 'Q52')),
        ('aabner_2sp', H('KJ9753', 'A5', 'K3', '642')), ('aabner_2sp', H('AKQ753', 'A3', 'J3', '652')),
        ('aabner_2sp', H('KJ9753', '43', 'Q3', 'QJ4'))]
for sid, h in UDEN:
    mål = R.Haand(h)
    skal(sum(len(v) for v in h.values()) == 13, f'Uden-hånden i {sid} har ikke 13 kort')
    skal(not K.naar_frem(sid, mål) or K.uden_for(sid, mål), f'{sid}: hånden (hp {mål.hp}) skulle være uden for')

# --- 10.000 genererede hænder pr. situation: 0 huller, 0 overlap, 0 døde regler; modstanderne passer -------------------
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
    auk = M.auction(sid)
    skal(all(b == 'Pas' for rl, b in auk if rl == 'Modstander'), f'{sid}: modstanderne skal altid passe')
    skal(all(rl in ('Modstander', 'Dig', 'Makker') for rl, _ in auk), f'{sid}: ukendt rolle i meldeforløbet')
    skal(auk[-1][0] == 'Modstander', f'{sid}: sidste melding før ? er modstanderens')
    aab_rl = [rl for rl, b in auk if b in ('2♠', '2♥', '2♦')][0]
    skal(aab_rl == ('Dig' if K.rolle(sid) == 'Åbner' else 'Makker'), f'{sid}: svag 2 står hos {aab_rl}')
    skal('Pas' in M.SITUATIONS[sid]['calls'], f'{sid}: Pas skal stå på meldeknapperne')
    skal(len(M.SITUATIONS[sid]['calls']) >= 4, f'{sid}: mindre end fire meldeknapper')
    dak = ', '.join(f"{s['regler'][i]['melding']} {c}" for i, c in sorted(daek.items()))
    print(f'  {sid}: {n} hænder, {hul} huller, {overlap} overlap ({dak})')

# --- Styrkegrænserne: ingen hånd i stikprøven bryder dem -----------------------------------------------------------
for sid in K.raekkefoelge:
    typ, m = sid.split('_')[0], sid.split('_')[1][1:]
    sym = SYM[m]
    trumf = {'sp': 'S', 'hj': 'H', 'ru': 'D'}[m]
    base = M.sampler_for(sid)
    for _ in range(3000):
        hand, hp, sp = base()
        h = R.Haand(hand)
        melding = K.svar(sid, h)[0]
        if typ == 'svarer':
            n = len(hand[trumf])
            skal((hp >= 15 and melding == '2NT') or (hp <= 13 and melding == ('Pas' if n <= 2 else '3' + sym if n == 3 else '4' + sym)), f'{sid}: {melding} med {hp} hp og {n} trumf')
        else:
            skal(5 <= hp <= 11 and len(hand[trumf]) == 6 and (melding == '3' + sym) == (hp <= 8), f'{sid}: {melding} med {hp} hp')
            if hp >= 9:
                skal(melding != '3' + sym, f'{sid}: ikke-minimum med {melding}')

# --- Puljen -------------------------------------------------------------------------------------------------------
sti = os.path.join(ROD, 'pools', 'feature-ask.json')
skal(os.path.exists(sti), 'pools/feature-ask.json findes ikke – kør python3 build_pools.py feature-ask')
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
        skal(f'{m.hp} hp' in h['why'], f'{mærke}: forklaringen nævner ikke {m.hp} hp')
        b2 = pulje['situations'][sid]['bonus']
        skal(b2['correct'] in b2['options'], f'{sid}: bonusspørgsmålets rigtige svar er ikke blandt valgmulighederne')
        set_meld.setdefault(sid, set()).add(h['correct'])
    for sid, s in K.situationer.items():
        mangler = {r['melding'] for r in s['regler']} - set_meld.get(sid, set())
        skal(not mangler, f'{sid}: ingen hænder til {sorted(mangler)}')

# --- Konventionen -------------------------------------------------------------------------------------------------
liste = json.load(open(os.path.join(ROD, 'data', 'konventioner.json'), encoding='utf-8'))
post = [k for k in liste if k['id'] == 'feature-ask']
skal(len(post) == 1, 'data/konventioner.json skal have én post med id "feature-ask"')
if post:
    skal(post[0].get('status') == 'klar' and 'en' in post[0], 'Posten skal være klar og have et en-felt')
    skal(post[0].get('roller') == ['Åbner', 'Svarer'], 'Posten skal have rollerne Svarer og Åbner')
    skal(post[0].get('system') == 'generel', 'Posten skal være generel')

if '--hurtig' not in sys.argv:
    print('Huller og overlap (200.000 helt tilfældige hænder pr. situation; kun hænder, der kan stå i situationen og ikke er uden for):')
    for sid in K.raekkefoelge:
        r = R.huljaeger(K, sid, antal=200000)
        print(f"  {sid}: {r['n']} hænder, heraf {r['uden_for']} uden for, {r['hul_i_alt']} huller, {r['overlap']} overlap")
        skal(r['hul_i_alt'] == 0 and r['overlap'] == 0, f'{sid}: huller eller overlap')
        skal(r['n'] - r['uden_for'] >= 100, f'{sid}: for få tilfældige hænder inden for situationen ({r["n"] - r["uden_for"]})')

if fejl:
    print('FEJL:')
    for f in [x for x in fejl if x][:40]:
        print(' -', f)
    sys.exit(1)
print('2NT-feature-spørgsmål: i orden')
