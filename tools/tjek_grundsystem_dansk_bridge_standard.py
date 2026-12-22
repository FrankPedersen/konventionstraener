"""
Accepttest for Grundsystem-træneren Dansk Bridge Standard (docs/specs/SPEC-grundsystem-dansk-bridge-standard.md og SPEC-dbs-svarers-2-melding.md).

    python3 tools/tjek_grundsystem_dansk_bridge_standard.py            # regelfil, klassiske eksempler, puljen, genererede hænder pr. situation og 200.000 tilfældige hænder pr. situation
    python3 tools/tjek_grundsystem_dansk_bridge_standard.py --hurtig   # springer de 200.000 tilfældige hænder over

Tjekker: regelfilens opbygning (138 situationer: svarers 1. melding, åbners 2. melding, svarers 2. melding og fortsættelserne), meldeforløbene, styrkegrænserne i de to første situationer (2M 6–9,
3M 12–15 uden renonce, 1NT 6–9, ny farve på 2-trinnet 10+, 2NT 10–12), klassiske eksempler, hænder trukket af trænerens egen stikprøve pr. situation og 200.000 helt tilfældige hænder
pr. situation (0 huller, 0 overlap, 0 døde regler), at modstanderne altid passer og rollerne er rigtige, at puljen er bygget af regelfilen, og at konventionen står
i data/konventioner.json og har et kort.
"""
import json
import os
import random
import sys

HER = os.path.dirname(os.path.abspath(__file__))
ROD = os.path.dirname(HER)
sys.path.insert(0, ROD)
from dealer import regelmotor as R  # noqa: E402
from dealer import grundsystem_dansk_bridge_standard as M  # noqa: E402

K = M.K
fejl = []


def skal(ok, tekst):
    if not ok:
        fejl.append(tekst)


VAL = {'A': 14, 'K': 13, 'Q': 12, 'J': 11, 'T': 10}


def H(s, h, d, c):
    return {f: [VAL.get(x) or int(x) for x in t] for f, t in zip('SHDC', (s, h, d, c))}


# --- Regelfilen ---------------------------------------------------------------------------------------------------
SIDS = ['svarer_1hj', 'svarer_1sp']
skal(K.titel.startswith('Grundsystem'), f'Titlen blev {K.titel!r}')
skal(set(SIDS) <= set(K.raekkefoelge) and len(K.raekkefoelge) == 138, f'{len(K.raekkefoelge)} situationer (138 ventet)')
skal(not K.manglende_mål(), f'Løse naeste-henvisninger: {K.manglende_mål()}')
FORV = {'svarer_1hj': ['Pas', '2♥', '3♥', '1♠', '2♦', '2♣', '1NT', '2NT'],
        'svarer_1sp': ['Pas', '2♠', '3♠', '2♥', '2♦', '2♣', '1NT', '2NT']}
for sid in SIDS:
    sym = '♥' if sid.endswith('hj') else '♠'
    skal(K.situationer[sid]['forloeb'] == f'1{sym} - Pas - ?', f'{sid}: meldeforløbet er {K.situationer[sid]["forloeb"]!r}')
    skal(K.rolle(sid) == 'Svarer', f'{sid}: forkert rolle')
    kald = [r['melding'] for r in K.situationer[sid]['regler']]
    skal(kald == FORV[sid], f'{sid}: meldingerne er {kald}, ikke {FORV[sid]}')

for sid in K.raekkefoelge:
    skal(all(r.get('viser') and r.get('viser_en') for r in K.situationer[sid]['regler']), f'{sid}: viser/viser_en mangler')
    skal(K.rolle(sid) == ('Åbner' if sid.startswith('aa') else 'Svarer'), f'{sid}: forkert rolle')

# --- Klassiske eksempler ------------------------------------------------------------------------------------------
EKS = [
    ('svarer_1hj', H('84', 'K752', 'J93', 'T643'), 'Pas'),          # 4 hp
    ('svarer_1hj', H('Q84', 'K752', 'KJ3', 'T63'), '2♥'),           # 9 hp, 4 hjerter
    ('svarer_1hj', H('AQ4', 'KJ52', 'QJ3', 'T63'), '3♥'),           # 13 hp, 4 hjerter
    ('svarer_1hj', H('QJ84', 'K2', 'Q953', 'T63'), '1♠'),           # 4 spar
    ('svarer_1hj', H('K4', 'J2', 'AQJ53', 'T743'), '2♦'),           # 11 hp, 5 ruder
    ('svarer_1hj', H('K4', 'J2', 'A43', 'QJ9753'), '2♣'),           # 11 hp, 6 klør
    ('svarer_1hj', H('K4', '82', 'QJ53', 'Q9843'), '1NT'),          # 8 hp, 2 trumf
    ('svarer_1hj', H('K42', '82', 'AQ53', 'QJ84'), '2NT'),          # 12 hp, ingen 5-farve
    ('svarer_1hj', H('K4', 'QJ52', 'AJ953', '84'), '2♦'),           # 11 hp og 4 trumf: ny farve først, støtten næste gang
    ('svarer_1sp', H('K4', 'AJ952', 'Q753', '93'), '2♥'),           # 10 hp, 5 hjerter
    ('svarer_1sp', H('K52', 'J2', 'QJ3', 'T9743'), '2♠'),           # 7 hp, 3 spar
    ('svarer_1sp', H('KJ52', 'J2', 'AK3', 'T974'), '3♠'),           # 12 hp, 4 spar
    ('svarer_1sp', H('42', 'KJ2', 'AQ3', 'T9743'), '2♣'),           # 10 hp, 5 klør
    ('svarer_1sp', H('K52', 'AJ4', 'Q932', 'K43'), '2♦'),           # 13 hp og 3 trumf: ny farve først
    # åbners 2. melding og de senere meldinger (forslaget, 22. december 2026)
    ('aa_1hj_2hj', H('A4', 'AKJ532', 'KQ3', '92'), '3♥'),           # 19 point
    ('aa_1hj_2hj', H('4', 'AKJ53', 'KQ32', 'A92'), '4♥'),           # 20 point
    ('aa_1hj_1sp', H('KJ84', 'AJ953', 'QJ3', '6'), '2♠'),           # 15 point, 4 spar
    ('aa_1hj_1sp', H('KJ84', 'AJ953', 'Q3', 'K6'), '3♠'),           # 16 point, 4 spar
    ('aa_1hj_1nt', H('Q84', 'KQJ5', 'A95', 'Q72'), 'Pas'),          # jævn 14 hp
    ('aa_1hj_2kl', H('K84', 'KJ952', 'A95', 'Q7'), '2NT'),          # jævn 13 hp
    ('sv2_1hj_1sp_2nt', H('QJ84', 'K2', 'Q953', 'T63'), '3NT'),     # 8 hp: 2NT er krav
    ('sv2_1hj_2hj_3hj', H('854', 'K842', 'Q32', 'K54'), '4♥'),      # 8 point
    ('aa3_1hj_1sp_1nt_2nt', H('Q84', 'KQJ5', 'A95', 'Q72'), '3NT'),  # 14 hp: tager invitten
    ('sv3_1hj_1nt_2kl_2hj_2nt', H('854', 'J4', 'KQ32', 'Q854'), '3NT'),  # 8 hp
]
for sid, h, forventet in EKS:
    mål = R.Haand(h)
    if sum(len(v) for v in h.values()) != 13:
        skal(False, f'Prøvehånden {forventet} i {sid} har ikke 13 kort')
        continue
    if not K.naar_frem(sid, mål) or K.uden_for(sid, mål):
        skal(False, f'Prøvehånden {forventet} i {sid} skal kunne stå i situationen (hp {mål.hp})')
        continue
    skal(K.svar(sid, mål)[0] == forventet, f'{sid}: forventede {forventet}, fik {K.svar(sid, mål)[0]} (hp {mål.hp})')
# Uden for afgrænsningen: 3M med renonce, 16+ hp med 4 trumf uden sidefarve, og 13+ hp med 3 trumf uden farve over 1♠
UDEN = [('svarer_1hj', H('', 'KQJ5', 'K9753', 'K842')), ('svarer_1hj', H('AK4', 'KJ52', 'AQ3', 'Q64')), ('svarer_1sp', H('A84', 'KQJ2', 'QJ3', 'KJ6'))]
for sid, h in UDEN:
    mål = R.Haand(h)
    skal(sum(len(v) for v in h.values()) == 13, f'Uden-hånden i {sid} har ikke 13 kort')
    skal(not K.naar_frem(sid, mål) or K.uden_for(sid, mål), f'{sid}: hånden (hp {mål.hp}) skulle være uden for')

# --- Genererede hænder pr. situation (10.000 i de 7 første, 500 i resten): 0 huller, 0 overlap, 0 døde regler; modstanderne passer -------------------
random.seed(7)
for sid in K.raekkefoelge:
    s = K.situationer[sid]
    base = M.sampler_for(sid)
    n = hul = overlap = 0
    daek = {}
    mange = 10000 if sid in SIDS else 500
    while n < mange:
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
    # sjældne meldinger (fx Pas efter et spring) kan mangle i 500 trukne hænder: så trækkes der målrettet efter reglen
    dod = [r['melding'] for i, r in enumerate(s['regler']) if i not in daek and K.svar(sid, R.Haand(M.regel_sampler(sid, r['melding'])()[0]))[1] is not r]
    skal(not dod, f'{sid}: døde regler {dod}')
    auk = M.auction(sid)
    skal(all(b == 'Pas' for rl, b in auk if rl == 'Modstander'), f'{sid}: modstanderne skal altid passe')
    skal(all(rl in ('Modstander', 'Dig', 'Makker') for rl, _ in auk), f'{sid}: ukendt rolle i meldeforløbet')
    skal(auk[-1][0] == 'Modstander', f'{sid}: sidste melding før ? er modstanderens')
    aab_rl = [rl for rl, b in auk if b in ('1♠', '1♥')][0]
    skal(aab_rl == ('Dig' if K.rolle(sid) == 'Åbner' else 'Makker'), f'{sid}: 1-åbningen står hos {aab_rl}')
    skal('Pas' in M.SITUATIONS[sid]['calls'], f'{sid}: Pas skal stå på meldeknapperne')
    skal(len(M.SITUATIONS[sid]['calls']) >= 4, f'{sid}: mindre end fire meldeknapper')
    dak = ', '.join(f"{s['regler'][i]['melding']} {c}" for i, c in sorted(daek.items()))
    print(f'  {sid}: {n} hænder, {hul} huller, {overlap} overlap ({dak})')

# --- Styrkegrænserne i de to første situationer: ingen hånd i stikprøven bryder dem -----------------------------------
for sid in SIDS:
    hj = sid == 'svarer_1hj'
    trumf = 'H' if hj else 'S'
    sym = '♥' if hj else '♠'
    base = M.sampler_for(sid)
    for _ in range(3000):
        hand, hp, sp = base()
        h = R.Haand(hand)
        melding = K.svar(sid, h)[0]
        n = len(hand[trumf])
        if melding == 'Pas':
            skal(hp <= 5, f'{sid}: Pas med {hp} hp')
        elif melding == '2' + sym:
            skal(6 <= hp <= 9 and n >= (4 if hj else 3), f'{sid}: {melding} med {hp} hp og {n} trumf')
        elif melding == '3' + sym:
            skal(12 <= hp <= 15 and n >= 4 and all(len(v) >= 1 for k, v in hand.items() if k != trumf), f'{sid}: {melding} med {hp} hp og {n} trumf (3M uden renonce)')
        elif melding == '1NT':
            skal(6 <= hp <= 9 and (n <= 3 and len(hand['S']) <= 3 if hj else n <= 2), f'{sid}: 1NT med {hp} hp og {n} trumf')
        elif melding == '2NT':
            skal(10 <= hp <= 12, f'{sid}: 2NT med {hp} hp')
        elif melding == '1♠':
            skal(hp >= 6 and len(hand['S']) >= 4, f'{sid}: 1♠ med {hp} hp')
        else:
            farve = {'2♣': 'C', '2♦': 'D', '2♥': 'H'}[melding]
            skal(hp >= 10 and len(hand[farve]) >= (5 if melding == '2♥' else 4), f'{sid}: {melding} med {hp} hp og {len(hand[farve])} kort')

# --- Puljen -------------------------------------------------------------------------------------------------------
sti = os.path.join(ROD, 'pools', 'grundsystem-dansk-bridge-standard.json')
skal(os.path.exists(sti), 'pools/grundsystem-dansk-bridge-standard.json findes ikke – kør python3 build_pools.py grundsystem-dansk-bridge-standard')
if os.path.exists(sti):
    pulje = json.load(open(sti, encoding='utf-8'))
    skal(set(pulje['situations']) == set(K.situationer), 'Puljens situationer er ikke regelfilens')
    kald = sum(len({r['melding'] for r in s['regler']}) * M.per_call(sid) for sid, s in K.situationer.items())
    skal(len(pulje['hands']) == kald + 100, f'Puljen har {len(pulje["hands"])} hænder, ikke {kald + 100} (7, 4 eller 2 pr. melding og 100 ekstra)')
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
post = [k for k in liste if k['id'] == 'grundsystem-dansk-bridge-standard']
skal(len(post) == 1, 'data/konventioner.json skal have én post med id "grundsystem-dansk-bridge-standard"')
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
print('Grundsystem Dansk Bridge Standard: i orden')
