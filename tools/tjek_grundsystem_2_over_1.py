"""
Accepttest for Grundsystem-træneren 2 over 1 (docs/specs/SPEC-grundsystem-2-over-1.md).

    python3 tools/tjek_grundsystem_2_over_1.py            # regelfil, klassiske eksempler, puljen, 10.000 genererede hænder pr. situation og 200.000 tilfældige hænder pr. situation
    python3 tools/tjek_grundsystem_2_over_1.py --hurtig   # springer de 200.000 tilfældige hænder over

Tjekker: regelfilens opbygning (7 situationer: svarer over 1♥ og 1♠, åbner efter 1NT, efter 1♥-1♠ og efter enkelt hævning), meldeforløbene, styrkegrænserne (2/1 13+ hp, 1NT 6–12 hp, 2M 6–9, 3M 10–12;
åbner 12–15 / 16–18 / 19+, 2NT 18–19 jævn, spring i ny farve 18+), klassiske eksempler, 10.000 hænder pr. situation trukket af trænerens egen stikprøve og 200.000 helt tilfældige hænder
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
from dealer import grundsystem_2_over_1 as M  # noqa: E402

K = M.K
fejl = []


def skal(ok, tekst):
    if not ok:
        fejl.append(tekst)


VAL = {'A': 14, 'K': 13, 'Q': 12, 'J': 11, 'T': 10}


def H(s, h, d, c):
    return {f: [VAL.get(x) or int(x) for x in t] for f, t in zip('SHDC', (s, h, d, c))}


# --- Regelfilen ---------------------------------------------------------------------------------------------------
SIDS = ['svarer_1hj', 'svarer_1sp', 'aabner_1hj', 'aabner_1sp', 'aabner_1hj_1sp', 'aabner_1hj_2hj', 'aabner_1sp_2sp']
skal(K.titel.startswith('Grundsystem'), f'Titlen blev {K.titel!r}')
skal(set(K.raekkefoelge) == set(SIDS) and len(K.raekkefoelge) == 7, f'Situationerne er {K.raekkefoelge}')
skal(not K.manglende_mål(), f'Løse naeste-henvisninger: {K.manglende_mål()}')
FORV = {'svarer_1hj': ['Pas', '2♥', '3♥', '1♠', '2♦', '2♣', '1NT'],
        'svarer_1sp': ['Pas', '2♠', '3♠', '2♥', '2♦', '2♣', '1NT'],
        'aabner_1hj': ['2NT', '4♥', '3♥', '2♥', '2♠', '3♦', '3♣', '2♦', '2♣'],
        'aabner_1sp': ['2NT', '4♠', '3♠', '2♠', '3♥', '2♥', '3♦', '3♣', '2♦', '2♣'],
        'aabner_1hj_1sp': ['4♠', '3♠', '2♠', '2NT', '4♥', '3♥', '2♥', '3♦', '3♣', '1NT', '2♦', '2♣'],
        'aabner_1hj_2hj': ['4♥', '3♥', 'Pas'],
        'aabner_1sp_2sp': ['4♠', '3♠', 'Pas']}
FORLOEB = {'svarer_1hj': '1♥ - Pas - ?', 'svarer_1sp': '1♠ - Pas - ?', 'aabner_1hj': '1♥ - Pas - 1NT - Pas - ?', 'aabner_1sp': '1♠ - Pas - 1NT - Pas - ?',
           'aabner_1hj_1sp': '1♥ - Pas - 1♠ - Pas - ?', 'aabner_1hj_2hj': '1♥ - Pas - 2♥ - Pas - ?', 'aabner_1sp_2sp': '1♠ - Pas - 2♠ - Pas - ?'}
for sid in SIDS:
    typ = sid.split('_')[0]
    skal(K.situationer[sid]['forloeb'] == FORLOEB[sid], f'{sid}: meldeforløbet er {K.situationer[sid]["forloeb"]!r}')
    skal(K.rolle(sid) == ('Svarer' if typ == 'svarer' else 'Åbner'), f'{sid}: forkert rolle')
    kald = [r['melding'] for r in K.situationer[sid]['regler']]
    skal(kald == FORV[sid], f'{sid}: meldingerne er {kald}, ikke {FORV[sid]}')
    skal(all(r.get('viser') and r.get('viser_en') for r in K.situationer[sid]['regler']), f'{sid}: viser/viser_en mangler')

# --- Klassiske eksempler ------------------------------------------------------------------------------------------
EKS = [
    ('svarer_1hj', H('84', 'K752', 'J93', 'T643'), 'Pas'),          # 4 hp
    ('svarer_1hj', H('Q84', 'K752', 'KJ3', 'T63'), '2♥'),           # 9 hp, 4 hjerter
    ('svarer_1hj', H('Q84', 'KJ52', 'KQ3', 'T63'), '3♥'),           # 11 hp, 4 hjerter
    ('svarer_1hj', H('QJ84', 'K2', 'Q953', 'T63'), '1♠'),           # 4 spar
    ('svarer_1hj', H('K4', 'J2', 'AQJ53', 'K743'), '2♦'),           # 14 hp, 5 ruder
    ('svarer_1hj', H('K4', 'J2', 'A43', 'KQJ953'), '2♣'),           # 14 hp, 6 klør
    ('svarer_1hj', H('K4', '82', 'QJ53', 'Q9843'), '1NT'),          # 8 hp, 2 trumf
    ('svarer_1hj', H('KJ', 'KJ2', 'QJ3', 'KJ643'), '2♣'),           # 15 hp jævn, 5 klør
    ('svarer_1sp', H('K4', 'AQJ52', 'K753', '93'), '2♥'),           # 13 hp, 5 hjerter
    ('svarer_1sp', H('K52', 'J2', 'QJ3', 'T9743'), '2♠'),           # 7 hp, 3 spar
    ('svarer_1sp', H('KJ52', 'J2', 'KQ3', 'T974'), '3♠'),           # 10 hp, 4 spar
    ('aabner_1hj', H('AQ4', 'AKJ53', 'KQ3', '65'), '2NT'),          # jævn 19 hp
    ('aabner_1hj', H('84', 'AKQJ53', 'A3', 'K65'), '3♥'),           # 17 hp, 6 hjerter: 16–18 er en invit
    ('aabner_1hj', H('A4', 'AKQJ53', 'AK3', '65'), '4♥'),           # 21 hp, 6 hjerter
    ('aabner_1hj', H('KJ84', 'AJ953', 'Q3', 'K6'), '2♣'),           # 5-4-2-2, 14 hp: en to-korts klør
    ('aabner_1hj', H('A4', 'AKJ53', 'AKJ3', '65'), '3♦'),           # 20 hp ubalanceret, 4 ruder: spring i ny farve
    ('aabner_1sp', H('AKJ53', 'QJ84', 'Q3', 'K6'), '2♥'),           # 5-4-2-2, 16 hp: naturlig 2♥
    ('aabner_1sp', H('AKJ53', 'AQ84', 'K3', 'K6'), '3♥'),           # 20 hp, 5-4: spring i ny farve
    ('aabner_1sp', H('AKJ53', '3', 'KQ84', 'K64'), '2♦'),           # 16 hp, 4 ruder
    ('aabner_1sp', H('AQJ532', 'K4', 'K63', '65'), '2♠'),           # 6-2, 13 hp
    ('aabner_1sp', H('AKQJ53', '4', 'K63', 'K65'), '3♠'),           # 6 spar, 16 hp
    ('aabner_1hj_1sp', H('AQ84', 'KJ953', 'Q3', '65'), '2♠'),       # 4 spar, 12 hp
    ('aabner_1hj_1sp', H('KJ84', 'AKJ53', 'Q3', 'K6'), '3♠'),       # 4 spar, 17 hp
    ('aabner_1hj_1sp', H('K4', 'AQJ53', 'KQ3', 'K65'), '2NT'),      # jævn 18 hp
    ('aabner_1hj_1sp', H('A4', 'AKJ53', 'AKJ3', '65'), '3♦'),       # 20 hp ubalanceret, 4 ruder
    ('aabner_1hj_1sp', H('Q4', 'AJ953', 'KJ72', 'K6'), '2♦'),       # 14 hp, 4 ruder
    ('aabner_1hj_2hj', H('K4', 'AQJ53', 'Q3', 'K865'), 'Pas'),      # 15 hp
    ('aabner_1hj_2hj', H('A4', 'AKJ53', 'Q3', 'K865'), '3♥'),       # 17 hp
    ('aabner_1sp_2sp', H('AQJ53', 'K4', 'Q3', 'K865'), 'Pas'),      # 15 hp
    ('aabner_1sp_2sp', H('AKJ53', 'K4', 'Q3', 'K865'), '3♠'),       # 16 hp
    ('aabner_1hj', H('3', 'AKJ953', 'Q3', 'QJ65'), '2♥'),           # 13 hp, 6 hjerter
    ('aabner_1hj', H('AK84', 'AJ953', 'Q3', 'K6'), '2♠'),           # reverse, 17 hp
    ('aabner_1hj', H('84', 'AJ953', 'KJ72', 'K6'), '2♦'),           # 4 ruder
    ('aabner_1hj', H('Q4', 'AJ953', 'Q72', 'K63'), '2♣'),           # 3-3 minor, 12 hp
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
# Uden for afgrænsningen: 13+ uden 5-farve, 4 spar og 5 ruder, Jacoby 2NT, 10–12 hp med 3 trumf, 5-5 i majorerne, jævn 20 hp
UDEN = [('svarer_1hj', H('A84', 'KJ2', 'QJ3', 'KJ64')), ('svarer_1hj', H('AJ84', 'K2', 'AJ953', 'K4')),
        ('svarer_1hj', H('A84', 'KJ52', 'AQ3', 'KJ6')), ('svarer_1hj', H('A84', 'KJ2', 'Q3', 'J9643')),
        ('svarer_1sp', H('K4', 'AQJ52', 'AQJ53', '3')), ('aabner_1hj', H('AQJ84', 'AKJ953', '3', 'K')), ('aabner_1hj_2hj', H('AK', 'AKJ53', 'Q32', 'K65'))]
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
    aab_rl = [rl for rl, b in auk if b in ('1♠', '1♥')][0]
    skal(aab_rl == ('Dig' if K.rolle(sid) == 'Åbner' else 'Makker'), f'{sid}: 1-åbningen står hos {aab_rl}')
    skal('Pas' in M.SITUATIONS[sid]['calls'], f'{sid}: Pas skal stå på meldeknapperne')
    skal(len(M.SITUATIONS[sid]['calls']) >= 4, f'{sid}: mindre end fire meldeknapper')
    dak = ', '.join(f"{s['regler'][i]['melding']} {c}" for i, c in sorted(daek.items()))
    print(f'  {sid}: {n} hænder, {hul} huller, {overlap} overlap ({dak})')

# --- Styrkegrænserne: ingen hånd i stikprøven bryder dem -----------------------------------------------------------
for sid in K.raekkefoelge:
    typ, m = sid.split('_')[0], sid.split('_')[1]
    sym = '♥' if m == '1hj' else '♠'
    trumf = 'H' if m == '1hj' else 'S'
    base = M.sampler_for(sid)
    for _ in range(3000):
        hand, hp, sp = base()
        h = R.Haand(hand)
        melding = K.svar(sid, h)[0]
        n = len(hand[trumf])
        if typ == 'svarer':
            if melding == 'Pas':
                skal(hp <= 5, f'{sid}: Pas med {hp} hp')
            elif melding == '2' + sym:
                skal(6 <= hp <= 9 and n >= 3, f'{sid}: {melding} med {hp} hp og {n} trumf')
            elif melding == '3' + sym:
                skal(10 <= hp <= 12 and n >= 4 and n <= 5 and all(1 <= len(v) <= 4 for s, v in hand.items() if s != trumf), f'{sid}: {melding} med {hp} hp og {n} trumf (en ren invit har 4–5 trumf, ingen renonce og ingen 5-farve ved siden af)')
            elif melding == '1NT':
                skal(6 <= hp <= 12 and n <= 3, f'{sid}: 1NT med {hp} hp og {n} trumf')
            elif melding == '1♠':
                skal(hp >= 6 and len(hand['S']) >= 4, f'{sid}: 1♠ med {hp} hp')
            else:
                skal(hp >= 13 and len(hand[{'2♣': 'C', '2♦': 'D', '2♥': 'H'}[melding]]) >= 5, f'{sid}: {melding} med {hp} hp')
        else:
            M2 = sid.split('_')[2] if sid.count('_') == 2 else ''
            ovr = {'1hj': 'S', '1sp': 'H'}.get(m) if M2 == '1sp' or sid in ('aabner_1hj', 'aabner_1sp') else None
            if melding == 'Pas':
                skal(hp <= 15 and M2 in ('2hj', '2sp'), f'{sid}: Pas med {hp} hp')
            elif melding == '2NT':
                skal(18 <= hp <= 19 and h.jaevn, f'{sid}: 2NT med {hp} hp')
            elif melding == '4' + sym:
                skal(hp >= 19, f'{sid}: {melding} med {hp} hp')
            elif melding == '3' + sym:
                skal(16 <= hp <= 18, f'{sid}: {melding} med {hp} hp')
            elif melding == '2' + sym and M2 != '2hj' and M2 != '2sp':
                skal(hp <= 15 and n >= 6, f'{sid}: {melding} med {hp} hp og {n} trumf')
            elif melding == '1NT':
                skal(h.jaevn and hp <= 14 and len(hand['S']) <= 3, f'{sid}: 1NT med {hp} hp')
            elif melding in ('4♠', '3♠', '2♠') and M2 == '1sp':
                skal(len(hand['S']) >= 4, f'{sid}: {melding} uden 4 spar')
                skal({'2♠': hp <= 15, '3♠': 16 <= hp <= 18, '4♠': hp >= 19}[melding], f'{sid}: {melding} med {hp} hp')
            elif melding in ('3♣', '3♦', '3♥') and not (melding == '3' + sym):
                skal(hp >= 18 and not h.jaevn, f'{sid}: spring i ny farve {melding} med {hp} hp')
            elif melding == '2♠' and sym == '♥':
                skal(len(hand['S']) == 4 and hp >= 17, f'{sid}: reverse med {hp} hp og {len(hand["S"])} spar')
            elif melding == '2♥' and sym == '♠':
                skal(len(hand['H']) >= 4 and hp <= 17, f'{sid}: 2♥ med {hp} hp og {len(hand["H"])} hjerter')
            else:
                skal(melding in ('2♣', '2♦') and hp <= 17 and n <= 5 and not (h.jaevn and hp >= 15), f'{sid}: {melding} med {hp} hp og {n} trumf')

# --- Puljen -------------------------------------------------------------------------------------------------------
sti = os.path.join(ROD, 'pools', 'grundsystem-2-over-1.json')
skal(os.path.exists(sti), 'pools/grundsystem-2-over-1.json findes ikke – kør python3 build_pools.py grundsystem-2-over-1')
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
post = [k for k in liste if k['id'] == 'grundsystem-2-over-1']
skal(len(post) == 1, 'data/konventioner.json skal have én post med id "grundsystem-2-over-1"')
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
print('Grundsystem 2 over 1: i orden')
