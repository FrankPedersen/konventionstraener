"""
Accepttest for Omvendt Drury-træneren (docs/specs/SPEC-omvendt-drury-traener.md).

    python3 tools/tjek_omvendt_drury.py            # regelfil, klassiske eksempler, puljen, 10.000 genererede hænder pr. situation og 200.000 tilfældige hænder pr. situation
    python3 tools/tjek_omvendt_drury.py --hurtig   # springer de 200.000 tilfældige hænder over

Tjekker: regelfilens opbygning (12 situationer: 4 svarer efter 1M, 4 åbner efter 2♣, 4 svarer efter 2♦), meldeforløbene (3. og 4. hånd),
styrkegrænserne uden overlap (Pas 0–5, 2M 6–9, 2♣ 10–11; åbner 2M 10–11 og 2♦ 12–14), klassiske eksempler, 10.000 hænder pr. situation trukket af
trænerens egen stikprøve og 200.000 helt tilfældige hænder pr. situation (0 huller, 0 overlap, 0 døde regler; hænder uden for afgrænsningen
tæller ikke), at modstanderne altid passer og rollerne i meldeforløbet er rigtige, at puljen er bygget af regelfilen (13 kort, rigtigt hp, hånden
kan stå i situationen, svaret er det, reglerne giver), og at konventionen står i data/konventioner.json.
"""
import json
import os
import random
import sys

HER = os.path.dirname(os.path.abspath(__file__))
ROD = os.path.dirname(HER)
sys.path.insert(0, ROD)
from dealer import regelmotor as R  # noqa: E402
from dealer import omvendt_drury as M  # noqa: E402

K = M.K
fejl = []


def skal(ok, tekst):
    if not ok:
        fejl.append(tekst)


VAL = {'A': 14, 'K': 13, 'Q': 12, 'J': 11, 'T': 10}


def H(s, h, d, c):
    return {f: [VAL.get(x) or int(x) for x in t] for f, t in zip('SHDC', (s, h, d, c))}


# --- Regelfilen ---------------------------------------------------------------------------------------------------
TRIN = [('svarer', 'Svarer'), ('aabner', 'Åbner'), ('videre', 'Svarer')]
SIDS = [f'{t}_1{m}_{p}' for m in ('sp', 'hj') for p in ('3', '4') for t, _ in TRIN]
skal(K.titel.startswith('Omvendt Drury'), f'Titlen blev {K.titel!r}')
skal(set(K.raekkefoelge) == set(SIDS) and len(K.raekkefoelge) == 12, f'Situationerne er {K.raekkefoelge}')
skal(not K.manglende_mål(), f'Løse naeste-henvisninger: {K.manglende_mål()}')
MAJ = {'sp': '♠', 'hj': '♥'}
for sid in SIDS:
    typ, m, plads = sid.split('_')[0], sid.split('_')[1][1:], sid.split('_')[2]
    op = '1' + MAJ[m]
    start = 'Pas - Pas - ' + ('Pas - ' if plads == '4' else '') + op + ' - Pas'
    efter = {'svarer': ' - ?', 'aabner': ' - 2♣ - Pas - ?', 'videre': ' - 2♣ - Pas - 2♦ - Pas - ?'}[typ]
    skal(K.situationer[sid]['forloeb'] == start + efter, f'{sid}: meldeforløbet er {K.situationer[sid]["forloeb"]!r}')
    skal(K.rolle(sid) == ('Åbner' if typ == 'aabner' else 'Svarer'), f'{sid}: forkert rolle')
    kald = [r['melding'] for r in K.situationer[sid]['regler']]
    forventet = {'svarer': ['2♣', '2' + MAJ[m], 'Pas'], 'aabner': ['2' + MAJ[m], '2♦'], 'videre': ['4' + MAJ[m], '3' + MAJ[m]]}[typ]
    skal(kald == forventet, f'{sid}: meldingerne er {kald}, ikke {forventet}')
    skal(all(r.get('viser') and r.get('viser_en') for r in K.situationer[sid]['regler']), f'{sid}: viser/viser_en mangler')

# --- Klassiske eksempler ------------------------------------------------------------------------------------------
EKS = [
    ('svarer_1sp_3', H('KJ5', 'Q874', 'AJ3', 'T52'), '2♣'),            # 11 hp, 3 spar
    ('svarer_1sp_3', H('KJ52', 'Q74', 'AJ3', 'T52'), '2♣'),           # 11 hp, 4 spar jævn
    ('svarer_1sp_3', H('KJ52', 'Q74', 'QJ3', 'T52'), '2♠'),           # 9 hp: højst 9 hp
    ('svarer_1sp_3', H('Q52', 'K74', 'J83', 'T852'), '2♠'),            # 6 hp
    ('svarer_1sp_3', H('J52', 'Q74', 'Q83', 'T852'), 'Pas'),           # 5 hp: under 6
    ('svarer_1sp_3', H('J52', '874', 'Q83', 'T852'), 'Pas'),
    ('svarer_1sp_4', H('KQ5', 'J74', 'AJ83', 'T52'), '2♣'),
    ('svarer_1hj_3', H('QJ5', 'KJ4', 'T83', 'K752'), '2♣'),            # 10 hp, 3 hjerter
    ('svarer_1hj_4', H('842', 'Q874', 'K83', 'J52'), '2♥'),
    ('svarer_1hj_4', H('842', 'T874', 'K83', 'J52'), 'Pas'),
    ('aabner_1sp_3', H('KQJ52', '74', 'AT83', '52'), '2♠'),            # 10 hp: let åbning
    ('aabner_1sp_3', H('AKJ52', '74', 'AT83', '52'), '2♦'),           # 12 hp: fuld åbning
    ('aabner_1sp_4', H('AQJ52', 'T74', 'K83', 'Q2'), '2♦'),
    ('aabner_1hj_3', H('Q2', 'KJ872', 'AJ83', '52'), '2♥'),            # 11 hp
    ('aabner_1hj_3', H('K2', 'AQJ82', 'KJ83', '52'), '2♦'),           # 14 hp
    ('aabner_1hj_4', H('AJ32', 'KQJ72', '83', '52'), '2♥'),           # 11 hp og 4 spar: Rule of 15
    ('videre_1sp_3', H('KJ5', 'Q74', 'AT3', '9852'), '3♠'),             # 10 hp: invitation
    ('videre_1sp_3', H('KJ5', 'Q874', 'AJ3', 'T52'), '3♠'),           # 11 hp med 3 spar: invitation
    ('videre_1sp_3', H('KJ52', 'Q74', 'AJ3', 'T52'), '4♠'),            # 11 hp med 4 spar: udgang
    ('videre_1hj_4', H('842', 'AQ74', 'K83', 'J52'), '3♥'),
    ('videre_1hj_4', H('J42', 'AQ74', 'K83', 'J52'), '4♥'),
]
for sid, h, forventet in EKS:
    mål = R.Haand(h)
    skal(sum(len(v) for v in h.values()) == 13, f'Prøvehånden {forventet} i {sid} har ikke 13 kort')
    skal(K.naar_frem(sid, mål) and not K.uden_for(sid, mål), f'Prøvehånden {forventet} i {sid} skal kunne stå i situationen (hp {mål.hp})')
    skal(K.svar(sid, mål)[0] == forventet, f'{sid}: forventede {forventet}, fik {K.svar(sid, mål)[0]} (hp {mål.hp})')
# Uden for afgrænsningen: 4+ trumf med singleton (splinter eller Drury efter støttepoint), lang sidefarve, 4-korts anden major med 12+ hp, 15+ hp, under 10 hp
UDEN = [('svarer_1sp_3', H('KJ52', '2', 'Q863', 'A752')), ('svarer_1sp_3', H('K52', '74', 'QJ98543', '2')),
        ('aabner_1hj_4', H('AQ32', 'KQJ72', 'K8', '52')), ('aabner_1sp_3', H('AKJ52', 'Q874', 'K3', '52'))]
for sid, h in UDEN:
    mål = R.Haand(h)
    skal(not K.naar_frem(sid, mål) or K.uden_for(sid, mål), f'{sid}: hånden (hp {mål.hp}) skulle være uden for')
skal(not K.naar_frem('svarer_1sp_3', R.Haand(H('KJ', 'Q874', 'AJ32', 'T52'))), 'svarer_1sp_3: 2 spar er ikke støtte')
skal(not K.naar_frem('aabner_1sp_3', R.Haand(H('AKJ52', '74', 'AKT3', 'A2'))), 'aabner_1sp_3: 19 hp er uden for')
skal(not K.naar_frem('aabner_1hj_4', R.Haand(H('KJ2', 'KJ872', 'J83', '52'))), 'aabner_1hj_4: 10 hp med 5-3 opfylder ikke Rule of 15')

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
    typ = sid.split('_')[0]
    # Åbners 1M står hos Dig for åbner og hos Makker for svarer
    aab = [b for rl, b in auk if b in ('1♠', '1♥')][0]
    aab_rl = [rl for rl, b in auk if b == aab][0]
    skal(aab_rl == ('Dig' if typ == 'aabner' else 'Makker'), f'{sid}: åbningen står hos {aab_rl}')
    skal('Pas' in M.SITUATIONS[sid]['calls'], f'{sid}: Pas skal stå på meldeknapperne')
    skal(len(M.SITUATIONS[sid]['calls']) >= 7, f'{sid}: mindre end syv meldeknapper')
    dak = ', '.join(f"{s['regler'][i]['melding']} {c}" for i, c in sorted(daek.items()))
    print(f'  {sid}: {n} hænder, {hul} huller, {overlap} overlap ({dak})')

# --- Styrkegrænserne: ingen hånd i puljen eller stikprøven bryder dem -----------------------------------------------
GRAENSE = {'svarer': {'2♣': (10, 11), 'Pas': (0, 5)}, 'aabner': {'2♦': (12, 14)}, 'videre': {}}
for sid in K.raekkefoelge:
    typ = sid.split('_')[0]
    base = M.sampler_for(sid)
    for _ in range(3000):
        hand, hp, _x = base()
        h = R.Haand(hand)
        m, regel = K.svar(sid, h)
        if typ == 'svarer':
            skal({'2♣': 10 <= hp <= 11, 'Pas': hp <= 5}.get(m, 6 <= hp <= 9), f'{sid}: {m} med {hp} hp')
        elif typ == 'aabner':
            skal((hp >= 12) == (m == '2♦') and 10 <= hp <= 14, f'{sid}: {m} med {hp} hp')
        else:
            skal(hp in (10, 11), f'{sid}: {hp} hp')

# --- Puljen -------------------------------------------------------------------------------------------------------
sti = os.path.join(ROD, 'pools', 'omvendt-drury.json')
skal(os.path.exists(sti), 'pools/omvendt-drury.json findes ikke – kør python3 build_pools.py omvendt-drury')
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
post = [k for k in liste if k['id'] == 'omvendt-drury']
skal(len(post) == 1, 'data/konventioner.json skal have én post med id "omvendt-drury"')
if post:
    skal(post[0].get('status') == 'klar' and 'en' in post[0], 'Posten skal være klar og have et en-felt')
    skal(post[0].get('roller') == ['Svarer', 'Åbner'], 'Posten skal have rollerne Svarer og Åbner')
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
print('Omvendt Drury: i orden')
